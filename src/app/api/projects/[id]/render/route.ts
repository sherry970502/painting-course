import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Stage5 组装成片：发起渲染任务（异步），推进到 rendering。
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { bgm, subtitle, ttsVoice } = await req.json();
  const project = await db.project.findUnique({ where: { id } });
  if (!project) return NextResponse.json({ error: "not found" }, { status: 404 });

  await db.project.update({ where: { id }, data: { stage: "rendering" } });
  const task = await db.task.create({
    data: {
      projectId: id,
      kind: "render",
      status: "running",
      label: `渲染《${project.title}》`,
      progress: 0,
      result: { projectId: id, bgm, subtitle, ttsVoice, title: project.title },
    },
  });
  return NextResponse.json({ ok: true, taskId: task.id });
}
