import Link from "next/link";
import { db, CURRENT_USER_ID } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AssetsPage() {
  const [videos, myVariants] = await Promise.all([
    db.project.findMany({
      where: { userId: CURRENT_USER_ID, stage: { in: ["rendered", "private"] } },
      orderBy: { updatedAt: "desc" },
      include: { ip: true, entry: true },
    }),
    db.variant.findMany({
      where: { ownerUid: CURRENT_USER_ID },
      include: { dimension: { include: { entry: true } } },
    }),
  ]);

  return (
    <div className="max-w-3xl mx-auto px-8 py-8">
      <h1 className="font-serif text-lg mb-4">我的资产</h1>

      <h2 className="text-[13px] font-semibold text-inksoft mb-2 mt-1">我的成片</h2>
      {videos.length === 0 ? (
        <div className="card p-6 text-center text-inksoft text-sm">还没有成片。完成一个项目的组装阶段后会出现在这里。</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {videos.map((v) => (
            <Link key={v.id} href={`/workspace/${v.id}`} className="card overflow-hidden hover:border-accent transition">
              <div className="aspect-video bg-accentsoft grid place-items-center text-4xl">{v.ip?.avatar ?? "🎬"}</div>
              <div className="p-3">
                <div className="text-sm font-semibold line-clamp-1">{v.title}</div>
                <div className="text-xs text-inksoft mt-0.5">{v.stage === "private" ? "已保存 · 私有" : "已成片"}</div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <h2 className="text-[13px] font-semibold text-inksoft mb-2 mt-7">我的私人词条版本</h2>
      {myVariants.length === 0 ? (
        <div className="card p-6 text-center text-inksoft text-sm">
          还没有私人版本。在需求配置阶段编辑某个维度内容时，会创建只对你可见的私人版本。
        </div>
      ) : (
        <div className="space-y-2">
          {myVariants.map((v) => (
            <div key={v.id} className="card p-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="chip">我的版本</span>
                <Link href={`/wiki/${v.dimension.entry.id}`} className="text-sm font-semibold hover:text-accent">
                  {v.dimension.entry.name} · {v.dimension.title}
                </Link>
              </div>
              <p className="text-sm text-inksoft">{v.content}</p>
            </div>
          ))}
        </div>
      )}

      <h2 className="text-[13px] font-semibold text-inksoft mb-2 mt-7">我的 IP 收藏</h2>
      <div className="card p-6 text-center text-inksoft text-sm">IP 收藏功能预留（P2）。</div>
    </div>
  );
}
