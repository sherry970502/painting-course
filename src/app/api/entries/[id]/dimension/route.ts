import { NextResponse } from "next/server";
import { db, CURRENT_USER_ID } from "@/lib/db";

// 新增维度（本期专属/私人）：在词条下建一个维度 + 一条「我的版本」内容
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: entryId } = await params;
  const { title, group, content } = await req.json();
  if (!title?.trim()) return NextResponse.json({ error: "title required" }, { status: 400 });

  const count = await db.dimension.count({ where: { entryId } });
  const dim = await db.dimension.create({
    data: {
      entryId,
      title: title.trim(),
      template: "用户新增",
      group: group?.trim() || "其他",
      order: count + 1000,
      variants: content?.trim()
        ? { create: { variantType: "user", ownerUid: CURRENT_USER_ID, audience: "general", content: content.trim() } }
        : undefined,
    },
    include: { variants: true },
  });

  return NextResponse.json({
    ok: true,
    dim: {
      id: dim.id,
      title: dim.title,
      group: dim.group,
      variants: dim.variants.map((v) => ({ id: v.id, type: v.variantType, content: v.content })),
    },
  });
}
