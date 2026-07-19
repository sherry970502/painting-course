import { db, CURRENT_USER_ID } from "@/lib/db";
import NotificationsClient from "@/components/NotificationsClient";

export const dynamic = "force-dynamic";

const ICON: Record<string, string> = { task_done: "✅", render_done: "🎬", review_result: "🛡️" };

export default async function NotificationsPage() {
  const items = await db.notification.findMany({
    where: { userId: CURRENT_USER_ID },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-3xl mx-auto px-8 py-10">
      <div className="flex items-center justify-between mb-4">
        <h1 className="font-serif text-lg">通知</h1>
        <NotificationsClient hasUnread={items.some((i) => !i.read)} />
      </div>

      {items.length === 0 ? (
        <div className="card p-10 text-center text-inksoft text-sm">还没有通知。AI 任务、渲染、审核结果会推送到这里。</div>
      ) : (
        <div className="space-y-2">
          {items.map((n) => (
            <a
              key={n.id}
              href={n.link ?? "#"}
              className={`card p-4 flex gap-3 items-start hover:border-accent transition ${n.read ? "opacity-60" : ""}`}
            >
              <span className="text-xl">{ICON[n.kind] ?? "🔔"}</span>
              <div className="flex-1">
                <div className="text-sm font-semibold flex items-center gap-2">
                  {n.title}
                  {!n.read && <span className="w-2 h-2 rounded-full bg-accent inline-block" />}
                </div>
                <div className="text-sm text-inksoft mt-0.5">{n.body}</div>
                <div className="text-xs text-inksoft mt-1">{new Date(n.createdAt).toLocaleString("zh-CN")}</div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
