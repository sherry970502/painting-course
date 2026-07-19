"use client";
import Link from "next/link";
import { useState } from "react";

type Item = {
  id: string;
  kind: string;
  name: string;
  cover: string;
  meta: Record<string, string>;
  completeness: number;
  dimCount: number;
};

export default function WikiList({ items }: { items: Item[] }) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"all" | "artist" | "artwork">("all");

  const filtered = items.filter((it) => {
    const hitKind = kind === "all" || it.kind === kind;
    const hay = (it.name + " " + Object.values(it.meta).join(" ")).toLowerCase();
    return hitKind && hay.includes(q.trim().toLowerCase());
  });

  return (
    <div>
      <div className="flex gap-2 mb-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索艺术家名 / 画作名 / 流派 / 年代…" className="flex-1" />
        <select value={kind} onChange={(e) => setKind(e.target.value as any)}>
          <option value="all">全部</option>
          <option value="artwork">画作</option>
          <option value="artist">艺术家</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="card px-4 py-6 text-center text-inksoft text-[13px]">没有找到「{q}」相关词条。</div>
      ) : (
        <div className="card divide-y divide-line">
          {filtered.map((it) => (
            <Link key={it.id} href={`/wiki/${it.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-paper3 transition">
              <span className="text-2xl">{it.cover}</span>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-semibold flex items-center gap-2">
                  {it.name}
                  <span className="text-[11px] text-inksoft font-normal">{it.kind === "artist" ? "艺术家" : "画作"}</span>
                </div>
                <div className="text-[11px] text-inksoft truncate">
                  {Object.entries(it.meta).slice(0, 2).map(([k, v]) => `${k}：${v}`).join(" · ")}
                </div>
              </div>
              <span className="text-[11px] text-inksoft shrink-0 w-16 text-right">{it.dimCount} 个维度</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
