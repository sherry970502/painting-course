import { NextResponse } from "next/server";
import { db, CURRENT_USER_ID } from "@/lib/db";

// 轮询任务进度：每次调用推进进度，到 100% 时落地副作用 + 通知。
// （用轮询推进模拟异步队列，无需服务端定时器，保证确定性。）
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const task = await db.task.findUnique({ where: { id } });
  if (!task) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (task.status !== "running") return NextResponse.json({ task });

  const progress = Math.min(100, task.progress + 34);

  if (progress < 100) {
    const updated = await db.task.update({ where: { id }, data: { progress } });
    return NextResponse.json({ task: updated });
  }

  // 完成：按类型落地副作用
  const r = task.result as any;
  if (task.kind === "enrich") {
    const v = await db.variant.create({
      data: {
        dimensionId: r.dimensionId,
        variantType: "ai",
        audience: "general",
        content: `【AI 补采】关于「${r.dimTitle}」的结构化资料已采集并整理成稿，可作为「AI 版」内容使用。`,
        source: "AI 联网采集 · 多来源交叉核对",
      },
    });
    r.createdVariant = { id: v.id, type: "ai", content: v.content };
    await db.notification.create({
      data: {
        userId: CURRENT_USER_ID,
        kind: "task_done",
        title: "维度补采完成",
        body: `《${r.entryName}》的「${r.dimTitle}」已补采，请在词条页采纳。`,
        link: `/wiki/${r.entryId}`,
      },
    });
  } else if (task.kind === "render") {
    await db.project.update({
      where: { id: r.projectId },
      data: {
        stage: "rendered",
        output: { videoUrl: "mock://rendered.mp4", bgm: r.bgm, ttsVoice: r.ttsVoice, subtitle: r.subtitle },
      },
    });
    await db.notification.create({
      data: {
        userId: CURRENT_USER_ID,
        kind: "render_done",
        title: "成片渲染完成 🎬",
        body: `《${r.title}》已渲染完成，去预览并决定是否发布。`,
        link: `/workspace/${r.projectId}`,
      },
    });
  }

  const done = await db.task.update({
    where: { id },
    data: { status: "done", progress: 100, doneAt: new Date(), result: r },
  });
  return NextResponse.json({ task: done });
}
