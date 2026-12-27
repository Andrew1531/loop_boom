import { boolean, integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const productsTable = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  category: text("category", { enum: ["crochet", "other"] }).notNull(),
  priceCents: integer("price_cents").notNull(),
  imagePath: text("image_path"),
  available: boolean("available").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type OrderLineRow = { productId: number; name: string; priceCents: number; quantity: number };

export const ordersTable = pgTable("orders", {
  id: serial("id").primaryKey(),
  customerName: text("customer_name").notNull(),
  email: text("email").notNull(),
  note: text("note").notNull(),
  items: jsonb("items").$type<OrderLineRow[]>().notNull(),
  totalCents: integer("total_cents").notNull(),
  status: text("status", { enum: ["new", "contacted", "completed", "cancelled"] }).notNull().default("new"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Single row (id = 1): the one account allowed to manage the shop.
export const shopOwnerTable = pgTable("shop_owner", {
  id: integer("id").primaryKey(),
  userId: text("user_id").notNull(),
});
