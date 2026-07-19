"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { pollTask } from "@/lib/pollTask";

type Variant = { id: string; type: string; content: string; source?: string | null };
type Dim = { id: string; title: string; empty: boolean; variants: Variant[] };
type Group = { name: string; dims: Dim[] };
type Entry = { id: string; kind: string; name: string; cover: string; movement: string; meta: Record<string, string> };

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
const TYPE_LABEL: Record<string, string> = { ai: "AI 版", expert: "专家版", user: "我的版本" };

export default function EntryClient({ entry, groups }: { entry: Entry; groups: Group[] }) {
  const router = useRouter();
  const [activeGroup, setActiveGroup] = useState(groups[0]?.name ?? "");
  const [activeDim, setActiveDim] = useState<string>(groups[0]?.dims[0]?.id ?? "");
  const [enriching, setEnriching] = useState(0);
  const [busy, setBusy] = useState(false);

  const group = groups.find((g) => g.name === activeGroup) ?? groups[0];
  const dim = group?.dims.find((d) => d.id === activeDim) ?? group?.dims[0];

  async function enrich() {
    if (!dim) return;
    setBusy(true);
    setEnriching(1);
    const res = await fetch(`/api/entries/${entry.id}/enrich`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dimensionId: dim.id }),
    });
    const { taskId } = await res.json();
    await pollTask(taskId, setEnriching);
    router.refresh();
    setBusy(false);
    setEnriching(0);
  }

  return (
    <div className="px-6 py-6">
      <button onClick={() => router.push("/wiki")} className="text-[13px] text-inksoft mb-3 hover:text-accent">← 维基百科</button>

      {/* 头部：大图 + 基础信息 */}
      <div className="flex gap-5 items-stretch">
        <div className="w-[220px] shrink-0 rounded-2xl grid place-items-center text-[92px] aspect-[4/5]" style={{ background: GRAD[entry.movement] ?? "linear-gradient(150deg,#7d7fe0,#5a4bab)" }}>
          {entry.cover}
        </div>
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-2xl">{entry.name}</h1>
            <span className="chip">{entry.kind === "artist" ? "艺术家" : "画作"}</span>
            <span className="chip chip-on">{entry.movement}</span>
          </div>
          <div className="grid grid-cols-2 gap-x-8 gap-y-1 mt-3 text-[13px] max-w-lg">
            {Object.entries(entry.meta).map(([k, v]) => (
              <div key={k} className="flex gap-2">
                <span className="text-inksoft w-16 shrink-0">{k}</span>
                <span>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 学习目标：左大类/小类导航 + 右内容联动 */}
      <div className="text-[13px] font-semibold mt-6 mb-2">学习目标</div>
      <div className="flex gap-4 items-start">
        {/* 侧边栏 */}
        <div className="w-[200px] shrink-0 card p-1.5">
          {groups.map((g) => {
            const active = g.name === activeGroup;
            return (
              <div key={g.name}>
                <button
                  onClick={() => { setActiveGroup(g.name); setActiveDim(g.dims[0]?.id ?? ""); }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-md text-[13px] font-semibold flex items-center justify-between ${active ? "bg-accent-soft text-accent-ink" : "hover:bg-paper3"}`}
                  style={active ? { background: "var(--accent-soft)", color: "var(--accent-ink)" } : {}}
                >
                  <span>{g.name}</span>
                  <span className="text-[11px] text-inksoft font-normal">{g.dims.length}</span>
                </button>
                {active && (
                  <div className="ml-2 my-1 border-l border-line">
                    {g.dims.map((d) => (
                      <button
                        key={d.id}
                        onClick={() => setActiveDim(d.id)}
                        className={`w-full text-left pl-3 pr-2 py-1 text-[12px] truncate ${d.id === activeDim ? "text-accent font-semibold" : "text-inksoft hover:text-ink"}`}
                      >
                        {d.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 内容区 */}
        <div className="flex-1 min-w-0 card p-5">
          {dim ? (
            <>
              <div className="flex items-center gap-3 mb-3">
                <div className="min-w-0">
                  <div className="text-[11px] text-inksoft">{activeGroup}</div>
                  <h2 className="font-serif text-lg truncate">{dim.title}</h2>
                </div>
                <button className="btn btn-ghost text-[12px] py-1.5 ml-auto shrink-0" onClick={enrich} disabled={busy}>
                  {busy ? `AI 补采 ${enriching}%` : "🤖 AI 补采"}
                </button>
              </div>
              {busy && (
                <div className="h-1 rounded-full bg-line overflow-hidden mb-3">
                  <div className="h-full bg-accent transition-all" style={{ width: `${enriching}%` }} />
                </div>
              )}
              {dim.empty ? (
                <div className="text-[13px] text-inksoft py-6 text-center">此维度暂无内容，点右上「AI 补采」让 AI 采集。</div>
              ) : (
                <div className="space-y-3">
                  {dim.variants.map((v) => (
                    <div key={v.id}>
                      <span className="chip mb-1">{TYPE_LABEL[v.type] ?? v.type}</span>
                      <p className="text-[14px] leading-relaxed mt-1">{v.content}</p>
                      {v.source && <p className="text-[11px] text-inksoft mt-1">来源：{v.source}</p>}
                    </div>
                  ))}
                </div>
              )}

              {/* 同大类其它小类快速跳转 */}
              {group.dims.length > 1 && (
                <div className="mt-5 pt-3 border-t border-line">
                  <div className="text-[11px] text-inksoft mb-1.5">同类其它维度</div>
                  <div className="flex gap-1.5 flex-wrap">
                    {group.dims.filter((d) => d.id !== activeDim).map((d) => (
                      <button key={d.id} onClick={() => setActiveDim(d.id)} className="chip">{d.title}</button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-inksoft text-[13px]">暂无维度。</div>
          )}
        </div>
      </div>
    </div>
  );
}
