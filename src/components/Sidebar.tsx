"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "创作台", icon: "✍️", match: (p: string) => p === "/" || p.startsWith("/new") },
  { href: "/wiki", label: "维基百科", icon: "📖", match: (p: string) => p.startsWith("/wiki") },
  { href: "/workspace", label: "我的工作台", icon: "🗂️", match: (p: string) => p.startsWith("/workspace") },
  { href: "/assets", label: "我的资产", icon: "🎬", match: (p: string) => p.startsWith("/assets") },
  { href: "/notifications", label: "通知中心", icon: "🔔", match: (p: string) => p.startsWith("/notifications") },
];

export default function Sidebar({ unread }: { unread: number }) {
  const path = usePathname();
  return (
    <aside className="w-56 shrink-0 border-r border-line bg-paper2 flex flex-col sticky top-0 h-screen">
      <Link href="/" className="px-5 py-5 flex items-center gap-2.5">
        <span
          className="w-8 h-8 rounded-[10px] text-white grid place-items-center text-base font-bold"
          style={{ background: "linear-gradient(135deg,var(--accent),var(--accent-ink))" }}
        >
          讲
        </span>
        <div>
          <div className="text-[15px] font-bold text-ink leading-none">讲名画</div>
          <div className="text-[10px] text-inksoft mt-1 tracking-wide">AI 内容工作台</div>
        </div>
      </Link>
      <nav className="flex-1 px-3 space-y-1">
        {NAV.map((n) => {
          const active = n.match(path);
          return (
            <Link
              key={n.href}
              href={n.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${
                active ? "bg-accentsoft text-accent font-semibold" : "text-ink hover:bg-paper"
              }`}
            >
              <span className="text-base">{n.icon}</span>
              <span className="flex-1">{n.label}</span>
              {n.href === "/notifications" && unread > 0 && (
                <span className="text-[10px] bg-accent text-white rounded-full px-1.5 py-0.5 font-bold">
                  {unread}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="px-5 py-4 text-[11px] text-inksoft border-t border-line">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-accent text-white grid place-items-center font-bold">我</span>
          <span>单人工作区 · MVP</span>
        </div>
      </div>
    </aside>
  );
}
