"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

type Item = { id: string; kind: string; name: string; cover: string; movement: string; category: string; featured: boolean; author: string };

const GRAD: Record<string, string> = {
  后印象派: "linear-gradient(150deg,#f6a15a,#c25b3a)",
  文艺复兴: "linear-gradient(150deg,#caa06a,#7c5a34)",
  印象派: "linear-gradient(150deg,#8ec5fc,#5b7fc7)",
  巴洛克: "linear-gradient(150deg,#4b4f55,#22242a)",
  现实主义: "linear-gradient(150deg,#c79a5f,#6f5330)",
  浪漫主义: "linear-gradient(150deg,#cb356b,#a5301f)",
  表现主义: "linear-gradient(150deg,#7b5cc0,#c26fa6)",
  点彩派: "linear-gradient(150deg,#6fce8f,#3f9f74)",
  肖像: "linear-gradient(150deg,#8a7fe0,#5a4bab)",
  风景: "linear-gradient(150deg,#5eb6d6,#2f7fa0)",
  静物: "linear-gradient(150deg,#e0a95e,#b06f2a)",
  人物: "linear-gradient(150deg,#e07f9a,#a53f5f)",
  宗教神话: "linear-gradient(150deg,#c9a24b,#8a6a1f)",
  历史: "linear-gradient(150deg,#b0574b,#7a2f26)",
  精选: "linear-gradient(150deg,#6d5de8,#3f2fb0)",
};

const TYPES = ["肖像", "风景", "静物", "人物", "宗教神话", "历史"];
const MOVEMENTS = ["后印象派", "文艺复兴", "印象派", "巴洛克", "现实主义", "浪漫主义", "表现主义", "点彩派"];

export default function ProductionPicker({ items }: { items: Item[] }) {
  const router = useRouter();
  const artworks = useMemo(() => items.filter((i) => i.kind === "artwork"), [items]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<{ key: string; label: string; items: Item[] } | null>(null);
  const [starting, setStarting] = useState<string | null>(null);

  async function start(entryId: string) {
    setStarting(entryId);
    const res = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ entryId }) });
    const { project } = await res.json();
    router.push(`/workspace/${project.id}`);
  }

  const searching = q.trim().length > 0;
  const searchHits = artworks.filter((a) => (a.name + a.author + a.movement + a.category).toLowerCase().includes(q.trim().toLowerCase()));

  const collections = (grouper: (a: Item) => boolean, label: string, key: string, gradKey: string) => {
    const list = artworks.filter(grouper);
    return list.length ? { key, label, grad: GRAD[gradKey], items: list } : null;
  };
  const featured = collections((a) => a.featured, "精选世界名画", "featured", "精选");
  const byType = TYPES.map((t) => collections((a) => a.category === t, `${t}类`, "t_" + t, t)).filter(Boolean) as any[];
  const byMovement = MOVEMENTS.map((m) => collections((a) => a.movement === m, m, "m_" + m, m)).filter(Boolean) as any[];

  // 画作网格（钻取后 / 搜索）
  const WorkGrid = ({ list }: { list: Item[] }) => (
    <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))" }}>
      {list.map((it) => (
        <button key={it.id} onClick={() => start(it.id)} disabled={starting === it.id} className="group text-left disabled:opacity-60">
          <div className="relative rounded-xl overflow-hidden aspect-[3/4]" style={{ background: GRAD[it.movement] ?? GRAD["精选"] }}>
            <div className="absolute inset-0 grid place-items-center text-5xl transition-transform duration-300 group-hover:scale-110">{it.cover}</div>
            <div className="absolute inset-0 grid place-items-center opacity-0 group-hover:opacity-100 transition" style={{ background: "rgba(0,0,0,.35)" }}>
              <span className="text-white text-[13px] font-semibold px-3 py-1.5 rounded-full" style={{ background: "var(--accent)" }}>{starting === it.id ? "创建中…" : "选定 →"}</span>
            </div>
            <div className="absolute inset-x-0 bottom-0 p-2.5" style={{ background: "linear-gradient(to top,rgba(0,0,0,.62),transparent)" }}>
              <div className="text-white text-[13px] font-semibold leading-tight line-clamp-2">{it.name}</div>
              <div className="text-white/75 text-[11px] mt-0.5 truncate">{it.author || it.movement}</div>
            </div>
          </div>
        </button>
      ))}
    </div>
  );

  // 合集卡片
  const CollectionCard = ({ c }: { c: any }) => (
    <button onClick={() => setOpen(c)} className="text-left group">
      <div className="relative rounded-xl overflow-hidden aspect-[4/3] p-3 flex flex-col justify-end" style={{ background: c.grad }}>
        <div className="absolute top-2 right-2.5 flex gap-0.5 text-2xl opacity-80">
          {c.items.slice(0, 3).map((x: Item) => <span key={x.id}>{x.cover}</span>)}
        </div>
        <div className="text-white text-[15px] font-bold leading-tight relative z-10">{c.label}</div>
        <div className="text-white/80 text-[11px] relative z-10">{c.items.length} 幅</div>
        <div className="absolute inset-0 group-hover:bg-black/10 transition" />
      </div>
    </button>
  );

  const Section = ({ title, cs }: { title: string; cs: any[] }) =>
    cs.length ? (
      <section className="mb-6">
        <h2 className="text-[13px] font-semibold text-inksoft mb-2.5">{title}</h2>
        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))" }}>
          {cs.map((c) => <CollectionCard key={c.key} c={c} />)}
        </div>
      </section>
    ) : null;

  return (
    <div className="px-6 py-6">
      <div className="flex items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="font-serif text-lg leading-tight">讲哪一幅画？</h1>
          <p className="text-inksoft text-[12px]">从合集里挑，或直接搜索。选中即进入需求配置。</p>
        </div>
        <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(null); }} placeholder="搜索画作 / 艺术家…" className="w-64" autoFocus />
      </div>

      {searching ? (
        searchHits.length ? <WorkGrid list={searchHits} /> : <div className="card px-4 py-8 text-center text-inksoft text-[13px]">没有找到「{q}」。</div>
      ) : open ? (
        <div>
          <button onClick={() => setOpen(null)} className="text-[13px] text-inksoft hover:text-accent mb-3">← 全部合集</button>
          <h2 className="font-serif text-base mb-3">{open.label}<span className="text-inksoft text-[12px] font-normal ml-2">{open.items.length} 幅</span></h2>
          <WorkGrid list={open.items} />
        </div>
      ) : (
        <div>
          <Section title="精选" cs={featured ? [featured] : []} />
          <Section title="按类型" cs={byType} />
          <Section title="按流派" cs={byMovement} />
        </div>
      )}
    </div>
  );
}
