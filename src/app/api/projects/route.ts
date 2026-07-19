import { NextResponse } from "next/server";
import { db, CURRENT_USER_ID } from "@/lib/db";

// 发起生产：从词条创建一个 Project（可带自然语言预填的 config/ipId，stage 仍为 draft）
export async function POST(req: Request) {
  const { entryId, title, config, ipId } = await req.json();
  const entry = await db.entry.findUnique({ where: { id: entryId } });
  if (!entry) return NextResponse.json({ error: "entry not found" }, { status: 404 });

  const project = await db.project.create({
    data: {
      title: title || `讲一讲《${entry.name}》`,
      userId: CURRENT_USER_ID,
      entryId,
      stage: "draft",
      config: config ?? undefined,
      ipId: ipId ?? undefined,
    },
  });
  return NextResponse.json({ ok: true, project });
}
