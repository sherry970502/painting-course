import Link from "next/link";
import { db, CURRENT_USER_ID } from "@/lib/db";
import { pipelineStepOf, PIPELINE, STAGE_LABELS } from "@/lib/stateMachine";

export const dynamic = "force-dynamic";

export default async function WorkspacePage() {
  const projects = await db.project.findMany({
    where: { userId: CURRENT_USER_ID },
    orderBy: { updatedAt: "desc" },
    include: { ip: true, entry: true },
  });

  const groups = {
    doing: projects.filter((p) => !["private", "draft"].includes(p.stage)),
    done: projects.filter((p) => p.stage === "private"),
    draft: projects.filter((p) => p.stage === "draft"),
  };

  return (
    <div className="max-w-3xl mx-auto px-8 py-8">
      <h1 className="font-serif text-lg mb-4">我的项目</h1>

      {projects.length === 0 && (
        <div className="card p-10 text-center text-inksoft">
          <div className="text-4xl mb-3">📽️</div>
          <p className="text-sm">还没有项目。去 Wiki 选一个主题，发起你的第一次生产吧。</p>
          <Link href="/wiki" className="btn btn-primary mt-4">去 Wiki</Link>
        </div>
      )}

      {(["draft", "doing", "done"] as const).map((k) =>
        groups[k].length > 0 ? (
          <section key={k} className="mb-8">
            <h2 className="text-sm font-semibold text-inksoft mb-3">
              {{ draft: "草稿", doing: "进行中", done: "已完成" }[k]}（{groups[k].length}）
            </h2>
            <div className="space-y-3">
              {groups[k].map((p) => {
                const step = pipelineStepOf(p.stage);
                return (
                  <Link key={p.id} href={`/workspace/${p.id}`} className="card p-4 flex items-center gap-4 hover:border-accent transition">
                    <span className="text-3xl">{p.ip?.avatar ?? p.entry.cover ?? "🎬"}</span>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm">{p.title}</div>
                      <div className="text-xs text-inksoft">{STAGE_LABELS[p.stage] ?? p.stage}</div>
                      <div className="flex gap-1 mt-2">
                        {PIPELINE.map((pl, i) => (
                          <div
                            key={pl.key}
                            className="h-1.5 flex-1 rounded-full"
                            style={{ background: i <= step ? "var(--accent)" : "var(--line)" }}
                            title={pl.label}
                          />
                        ))}
                      </div>
                    </div>
                    <span className="text-xs text-accent shrink-0">继续 →</span>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null
      )}
    </div>
  );
}
