import { getAuth } from "@clerk/express";
import {
  CreateOrderBody,
  CreateProductBody,
  DeleteProductParams,
  GetProductParams,
  UpdateOrderBody,
  UpdateOrderParams,
  UpdateProductBody,
  UpdateProductParams,
} from "@workspace/api-zod";
import { db, ordersTable, productsTable, shopOwnerTable } from "@workspace/db";
import { desc, eq, inArray } from "drizzle-orm";
import { Router, type IRouter } from "express";
import { ownerStatus, requireOwner } from "../lib/owner";

const router: IRouter = Router();

const serialize = <T extends { createdAt: Date }>(row: T) => ({
  ...row,
  createdAt: row.createdAt.toISOString(),
});
const badImage = (path: string | null | undefined) =>
  path != null && !/^\/objects\/uploads\/[\w-]+$/.test(path);
const invalid = { error: "Please check the details and try again." };
const missing = { error: "Item not found." };

router.get("/products", async (_req, res) => {
  const rows = await db.select().from(productsTable).orderBy(desc(productsTable.createdAt));
  res.json(rows.map(serialize));
});

router.get("/products/:id", async (req, res) => {
  const params = GetProductParams.safeParse(req.params);
  const [row] = params.success
    ? await db.select().from(productsTable).where(eq(productsTable.id, params.data.id))
    : [];
  if (!row) {
    res.status(404).json(missing);
    return;
  }
  res.json(serialize(row));
});

router.post("/products", requireOwner, async (req, res) => {
  const body = CreateProductBody.safeParse(req.body);
  if (!body.success || badImage(body.data.imagePath)) {
    res.status(400).json(invalid);
    return;
  }
  const [row] = await db.insert(productsTable).values(body.data).returning();
  res.status(201).json(serialize(row));
});

router.patch("/products/:id", requireOwner, async (req, res) => {
  const params = UpdateProductParams.safeParse(req.params);
  const body = UpdateProductBody.safeParse(req.body);
  if (!params.success || !body.success || badImage(body.data.imagePath) || !Object.keys(body.data).length) {
    res.status(400).json(invalid);
    return;
  }
  const [row] = await db.update(productsTable).set(body.data).where(eq(productsTable.id, params.data.id)).returning();
  if (!row) {
    res.status(404).json(missing);
    return;
  }
  res.json(serialize(row));
});

router.delete("/products/:id", requireOwner, async (req, res) => {
  const params = DeleteProductParams.safeParse(req.params);
  const rows = params.success
    ? await db.delete(productsTable).where(eq(productsTable.id, params.data.id)).returning()
    : [];
  if (!rows.length) {
    res.status(404).json(missing);
    return;
  }
  res.status(204).end();
});

// Basic spam brake for the public order form (per server instance).
const recentOrders = new Map<string, number[]>();

router.post("/orders", async (req, res) => {
  const body = CreateOrderBody.safeParse(req.body);
  if (!body.success || !/^\S+@\S+\.\S+$/.test(body.data.email)) {
    res.status(400).json(invalid);
    return;
  }
  const key = req.ip ?? "unknown";
  const hits = (recentOrders.get(key) ?? []).filter((t) => Date.now() - t < 3_600_000);
  if (hits.length >= 5) {
    res.status(429).json({ error: "Too many requests. Please try again later." });
    return;
  }

  const quantities = new Map<number, number>();
  for (const item of body.data.items) {
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  }
  const products = await db.select().from(productsTable).where(inArray(productsTable.id, [...quantities.keys()]));
  if (products.length !== quantities.size || products.some((p) => !p.available)) {
    res.status(409).json({ error: "Something in your basket is no longer available." });
    return;
  }

  // Prices always come from the database, never from the shopper.
  const items = products.map((p) => ({
    productId: p.id,
    name: p.name,
    priceCents: p.priceCents,
    quantity: quantities.get(p.id)!,
  }));
  const totalCents = items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);
  const { customerName, email, note } = body.data;
  const [order] = await db.insert(ordersTable).values({ customerName, email, note, items, totalCents }).returning();
  recentOrders.set(key, [...hits, Date.now()]);
  res.status(201).json({ id: order.id, totalCents });
});

router.get("/orders", requireOwner, async (_req, res) => {
  const rows = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));
  res.json(rows.map(serialize));
});

router.patch("/orders/:id", requireOwner, async (req, res) => {
  const params = UpdateOrderParams.safeParse(req.params);
  const body = UpdateOrderBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json(invalid);
    return;
  }
  const [row] = await db.update(ordersTable).set(body.data).where(eq(ordersTable.id, params.data.id)).returning();
  if (!row) {
    res.status(404).json({ error: "Order not found." });
    return;
  }
  res.json(serialize(row));
});

router.get("/owner/status", async (req, res) => {
  res.json(await ownerStatus(req));
});

router.post("/owner/claim", async (req, res) => {
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "Please sign in." });
    return;
  }
  await db.insert(shopOwnerTable).values({ id: 1, userId }).onConflictDoNothing();
  const status = await ownerStatus(req);
  if (!status.isOwner) {
    res.status(409).json({ error: "This shop already has an owner." });
    return;
  }
  res.json(status);
});

export default router;
