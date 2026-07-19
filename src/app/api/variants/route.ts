import { NextResponse } from "next/server";
import { db, CURRENT_USER_ID } from "@/lib/db";

// 创建私人版本（Step 2.2）：写入用户命名空间，不影响主库。
export async function POST(req: Request) {
  const { dimensionId, content, audience } = await req.json();
  const variant = await db.variant.create({
    data: {
      dimensionId,
      variantType: "user",
      ownerUid: CURRENT_USER_ID,
      audience: audience ?? "general",
      content,
    },
  });
  return NextResponse.json({ ok: true, variant: { id: variant.id, type: "user", content: variant.content } });
}
