import { NextResponse } from "next/server";
import { db, CURRENT_USER_ID } from "@/lib/db";

export async function POST() {
  await db.notification.updateMany({ where: { userId: CURRENT_USER_ID, read: false }, data: { read: true } });
  return NextResponse.json({ ok: true });
}
