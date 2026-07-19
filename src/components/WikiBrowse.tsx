"use client";
import Link from "next/link";
import { useMemo, useState } from "react";

type Item = { id: string; kind: string; name: string; cover: string; movement: string; category: string; author: string; sub: string };

const GRAD: Record<string, string> = {
  后印象派: "linear-gradient(150deg,#f6a15a,#c25b3a)",
  文艺复兴: "linear-gradient(150deg,#caa06a,#7c5a34)",
  印象派: "linear-gradient(150deg,#8ec5fc,#5b7fc7)",
  巴洛克: "linear-gradient(150deg,#4b4f55,#22242a)",
  现实主义: "linear-gradient(150deg,#c79a5f,#6f5330)",
  浪漫主义: "linear-gradient(150deg,#cb356b,#a5301f)",
  表现主义: "linear-gradient(150deg,#7b5cc0,#c26fa6)",
  点彩派: "linear-gradient(150deg,#6fce8f,#3f9f74)",
};
const grad = (m: string) => GRAD[m] ?? "linear-gradient(150deg,#7d7fe0,#5a4bab)";

const CATEGORY_ORDER = ["肖像", "风景", "静物", "人物", "宗教神话", "历史"];
const MOVEMENT_ORDER = ["后印象派", "文艺复兴", "印象派", "巴洛克", "现实主义", "浪漫主义", "表现主义", "点彩派", "其他"];

export default function WikiBrowse({ items }: { items: Item[] }) {
  const [tab, setTab] = useState<"artwork" | "artist">("artwork");
  const [cat, setCat] = useState("");
  const [mv, setMv] = useState("");
  const [q, setQ] = useState("");

  const tabItems = useMemo(() => items.filter((i) => i.kind === tab), [items, tab]);
  const cats = CATEGORY_ORDER.filter((c) => tabItems.some((i) => i.category === c));
  const movements = MOVEMENT_ORDER.filter((m) => tabItems.some((i) => i.movement === m));

  const filtered = tabItems.filter((i) => {
    const hitCat = !cat || i.category === cat;
    const hitMv = !mv || i.movement === mv;
    const hitQ = (i.name + i.author + i.movement + i.category).toLowerCase().includes(q.trim().toLowerCase());
    return hitCat && hitMv && hitQ;
  });

  function switchTab(k: "artwork" | "artist") { setTab(k); setCat(""); setMv(""); }

  return (
    <div className="px-6 py-6">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h1 className="font-serif text-lg leading-tight">维基百科</h1>
          <p className="text-inksoft text-[12px]">共 {items.length} 条词条</p>
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索名称 / 作者 / 流派…" className="w-64" />
      </div>

      {/* 主分类：画作 / 艺术家 */}
      <div className="flex gap-1 mb-3 border-b border-line">
        {([["artwork", "画作"], ["artist", "艺术家"]] as const).map(([k, label]) => (
          <button key={k} onClick={() => switchTab(k)} className={`px-3 py-1.5 text-[13px] font-semibold -mb-px border-b-2 ${tab === k ? "border-accent text-accent" : "border-transparent text-inksoft hover:text-ink"}`}>
            {label}<span className="text-[11px] font-normal ml-1 text-inksoft">{items.filter((i) => i.kind === k).length}</span>
          </button>
        ))}
      </div>

      {/* 标签筛选：画作有 类型+流派，艺术家有 流派 */}
      <div className="space-y-1.5 mb-4">
        {tab === "artwork" && cats.length > 0 && (
          <div className="flex gap-1.5 flex-wrap items-center">
            <span className="text-[11px] text-inksoft w-8">类型</span>
            <button onClick={() => setCat("")} className={`chip ${cat === "" ? "chip-on" : ""}`}>全部</button>
            {cats.map((c) => <button key={c} onClick={() => setCat(c)} className={`chip ${cat === c ? "chip-on" : ""}`}>{c}</button>)}
          </div>
        )}
        <div className="flex gap-1.5 flex-wrap items-center">
          <span className="text-[11px] text-inksoft w-8">流派</span>
          <button onClick={() => setMv("")} className={`chip ${mv === "" ? "chip-on" : ""}`}>全部</button>
          {movements.map((m) => <button key={m} onClick={() => setMv(m)} className={`chip ${mv === m ? "chip-on" : ""}`}>{m}</button>)}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card px-4 py-8 text-center text-inksoft text-[13px]">没有找到相关词条。</div>
      ) : tab === "artwork" ? (
        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(158px,1fr))" }}>
          {filtered.map((it) => <ArtworkTile key={it.id} it={it} />)}
        </div>
      ) : (
        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(132px,1fr))" }}>
          {filtered.map((it) => <ArtistCard key={it.id} it={it} />)}
        </div>
      )}
    </div>
  );
}

function ArtworkTile({ it }: { it: Item }) {
  return (
    <Link href={`/wiki/${it.id}`} className="card overflow-hidden group hover:border-accent transition">
      <div className="aspect-[4/3] relative" style={{ background: grad(it.movement) }}>
        <div className="absolute inset-0 grid place-items-center text-5xl transition-transform duration-300 group-hover:scale-110">{it.cover}</div>
      </div>
      <div className="p-2.5">
        <div className="text-[13px] font-semibold truncate">{it.name}</div>
        <div className="text-[11px] text-inksoft truncate">{it.author}</div>
        <div className="flex gap-1 mt-1.5 flex-wrap">
          {it.category && <span className="chip text-[10px] py-0">{it.category}</span>}
          <span className="chip text-[10px] py-0">{it.movement}</span>
        </div>
      </div>
    </Link>
  );
}

function ArtistCard({ it }: { it: Item }) {
  return (
    <Link href={`/wiki/${it.id}`} className="card p-3 flex flex-col items-center text-center group hover:border-accent transition">
      <div className="w-16 h-16 rounded-full grid place-items-center text-3xl" style={{ background: "var(--accent-soft)" }}>{it.cover}</div>
      <div className="text-[13px] font-semibold mt-2 truncate w-full">{it.name}</div>
      <div className="text-[11px] text-inksoft">{it.movement}</div>
      {it.sub && <div className="text-[11px] text-inksoft">{it.sub}</div>}
    </Link>
  );
}
