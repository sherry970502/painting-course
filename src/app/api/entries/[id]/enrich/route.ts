import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// AI 自动补采（Stage1）：为某个缺失维度发起异步采集任务。
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: entryId } = await params;
  const { dimensionId } = await req.json();
  const dim = await db.dimension.findUnique({ where: { id: dimensionId }, include: { entry: true } });
  if (!dim) return NextResponse.json({ error: "dimension not found" }, { status: 404 });

  const task = await db.task.create({
    data: {
      kind: "enrich",
      status: "running",
      label: `补采维度「${dim.title}」`,
      progress: 0,
      result: { dimensionId, entryId, dimTitle: dim.title, entryName: dim.entry.name },
    },
  });
  return NextResponse.json({ ok: true, taskId: task.id });
}
