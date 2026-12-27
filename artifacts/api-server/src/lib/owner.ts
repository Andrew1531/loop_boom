import { getAuth } from "@clerk/express";
import { db, shopOwnerTable } from "@workspace/db";
import type { NextFunction, Request, Response } from "express";

export async function ownerStatus(req: Request) {
  const userId = getAuth(req).userId;
  const [owner] = await db.select().from(shopOwnerTable).limit(1);
  return {
    signedIn: Boolean(userId),
    claimed: Boolean(owner),
    isOwner: Boolean(userId) && owner?.userId === userId,
  };
}

export async function requireOwner(req: Request, res: Response, next: NextFunction) {
  const status = await ownerStatus(req);
  if (!status.signedIn) {
    res.status(401).json({ error: "Please sign in." });
    return;
  }
  if (!status.isOwner) {
    res.status(403).json({ error: "Only the shop owner can do that." });
    return;
  }
  next();
}
