"use client";
import { useMemo, useState } from "react";
import { projectAction } from "@/lib/pollTask";
import { recommendKnowledge, applyKnowledgeFeedback, DURATIONS, audienceLabel, goalLabel, type KnowledgeRec } from "@/lib/mockAI";
import AiChat from "./AiChat";
import type { StageProps } from "./types";

export default function StageKnowledge({ project, setProject, dims }: StageProps) {
  const cfg = project.config ?? {};
  const audience = cfg.audience ?? "general";
  const goal = cfg.goal ?? "popularize";
  const targetSec = DURATIONS.find((d) => d.key === cfg.duration)?.sec ?? 150;

  const dimInput = useMemo(
    () => dims.map((d) => ({ id: d.id, title: d.title, group: d.group, hasContent: d.variants.length > 0 })),
    [dims]
  );

  const initial = useMemo(() => recommendKnowledge(dimInput, audience, goal), [dimInput, audience, goal]);

  // 若之前保存过，恢复；否则用 AI 推荐
  const [recs, setRecs] = useState<KnowledgeRec[]>(() => {
    if (cfg.dimensions?.length) {
      return initial.recs.map((r) => ({
        ...r,
        selected: cfg.dimensions.includes(r.id),
        weight: cfg.weights?.[r.id] ?? r.weight,
      }));
    }
    return initial.recs;
  });
  const [summary, setSummary] = useState(initial.summary);
  const [note, setNote] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>(() => {
    const o: Record<string, boolean> = {};
    initial.recs.forEach((r) => { if (r.selected) o[r.group] = true; });
    return o;
  });
  const [showAll, setShowAll] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);

  // 分组（保留维度出现顺序）
  const groups = useMemo(() => {
    const order: string[] = [];
    dims.forEach((d) => { if (!order.includes(d.group)) order.push(d.group); });
    return order;
  }, [dims]);

  const recById = (id: string) => recs.find((r) => r.id === id)!;
  const selectedRecs = recs.filter((r) => r.selected);
  const totalW = selectedRecs.reduce((a, r) => a + (r.weight || 0), 0) || 1;
  const selCount = selectedRecs.length;

  function toggle(id: string) {
    setRecs((rs) => rs.map((r) => (r.id === id ? { ...r, selected: !r.selected, weight: !r.selected ? r.weight || 8 : 0 } : r)));
  }
  function setWeight(id: string, w: number) {
    setRecs((rs) => rs.map((r) => (r.id === id ? { ...r, weight: w } : r)));
  }
  function useAiRecommend() {
    const fresh = recommendKnowledge(dimInput, audience, goal);
    setRecs(fresh.recs);
    setSummary(fresh.summary);
    setNote("已恢复为 AI 推荐的选择与权重。");
    const o: Record<string, boolean> = {};
    fresh.recs.forEach((r) => { if (r.selected) o[r.group] = true; });
    setOpen(o);
  }
  function adjust(text: string) {
    const { recs: next, note: n } = applyKnowledgeFeedback(recs, text);
    setRecs(next);
    setNote(n);
  }

  async function finish() {
    setBusy(true);
    const norm: Record<string, number> = {};
    selectedRecs.forEach((r) => (norm[r.id] = Math.round(((r.weight || 0) / totalW) * 100)));
    const { project: p } = await projectAction(project.id, "setKnowledge", {
      dimensions: selectedRecs.map((r) => r.id),
      weights: norm,
      dimensionVersions: {},
    });
    setProject(p);
    setBusy(false);
  }

  const searching = search.trim().length > 0;

  return (
    <div>
      <h2 className="font-serif text-lg mb-0.5">② 知识点</h2>
      <p className="text-muted text-[13px] mb-3">
        面向 <b>{audienceLabel(audience)}</b> · {goalLabel(goal)}，AI 从 {dims.length} 个知识点里挑好了本期该讲的并给出默认权重。
      </p>

      {/* AI 摘要 + 采用推荐 */}
      <div className="card p-3 mb-2.5" style={{ background: "var(--accent-soft)", borderColor: "var(--accent)" }}>
        <div className="flex items-start gap-2">
          <div className="flex-1">
            <div className="text-[13px]">{summary}</div>
            <div className="text-[11px] text-muted mt-0.5">已选 <b>{selCount}</b> 个 · 目标时长 {targetSec}s</div>
          </div>
          <button className="btn btn-ghost text-[12px] py-1 shrink-0" onClick={useAiRecommend}>采用 AI 推荐</button>
        </div>
        <div className="mt-2.5">
          <AiChat compact placeholder="想多讲/少讲什么，直接说，例如：多讲技法、少讲历史" examples={["多讲技法", "少讲历史与影响", "多讲画面解读"]} onSend={adjust} />
          {note && <div className="text-[12px] text-accent mt-1.5">{note}</div>}
        </div>
      </div>

      {/* 搜索 */}
      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索知识点…" className="w-full mb-2.5" />

      {/* 分组折叠 */}
      <div className="space-y-2">
        {groups.map((g) => {
          const inGroup = recs.filter((r) => r.group === g);
          const visible = inGroup.filter((r) => !searching || r.title.includes(search.trim()));
          if (searching && visible.length === 0) return null;
          const sel = inGroup.filter((r) => r.selected);
          const groupW = Math.round((sel.reduce((a, r) => a + (r.weight || 0), 0) / totalW) * 100);
          const isOpen = searching || open[g];
          const selVisible = visible.filter((r) => r.selected);
          const unselVisible = visible.filter((r) => !r.selected);
          const showUnsel = searching || showAll[g];
          return (
            <div key={g} className="card overflow-hidden">
              <button className="w-full flex items-center gap-3 px-4 py-3 text-left" onClick={() => setOpen((o) => ({ ...o, [g]: !o[g] }))}>
                <span className="text-xs text-muted w-4">{isOpen ? "▾" : "▸"}</span>
                <span className="font-semibold text-sm flex-1">{g}</span>
                <span className="chip chip-on text-[11px]">AI 选 {sel.length}/{inGroup.length}</span>
                <span className="text-xs text-muted w-12 text-right">∑ {groupW}%</span>
              </button>
              {isOpen && (
                <div className="px-4 pb-3 space-y-1.5 border-t border-line pt-2">
                  {selVisible.map((r) => (
                    <Row key={r.id} r={r} pct={Math.round(((r.weight || 0) / totalW) * 100)} onToggle={() => toggle(r.id)} onWeight={(w) => setWeight(r.id, w)} />
                  ))}
                  {unselVisible.length > 0 && !showUnsel && (
                    <button className="text-xs text-accent" onClick={() => setShowAll((s) => ({ ...s, [g]: true }))}>
                      …展开剩余 {unselVisible.length} 项未选
                    </button>
                  )}
                  {showUnsel && unselVisible.map((r) => (
                    <Row key={r.id} r={r} pct={0} onToggle={() => toggle(r.id)} onWeight={(w) => setWeight(r.id, w)} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between mt-6">
        <span className="text-sm text-muted">已选 {selCount} 个知识点</span>
        <button className="btn btn-primary" disabled={selCount === 0 || busy} onClick={finish}>
          {busy ? "保存中…" : "确认知识点，进入剧本生产 →"}
        </button>
      </div>
    </div>
  );
}

function Row({ r, pct, onToggle, onWeight }: { r: KnowledgeRec; pct: number; onToggle: () => void; onWeight: (w: number) => void }) {
  return (
    <div className={`flex items-center gap-3 py-1 ${r.selected ? "" : "opacity-60"}`}>
      <input type="checkbox" checked={r.selected} onChange={onToggle} className="w-4 h-4 accent-[var(--accent)]" />
      <div className="flex-1 min-w-0">
        <div className="text-sm truncate">{r.title}</div>
        {!r.selected && <div className="reason truncate">{r.reason}</div>}
      </div>
      {r.selected && (
        <div className="flex items-center gap-2 w-40 shrink-0">
          <input type="range" min={1} max={40} value={r.weight || 1} onChange={(e) => onWeight(Number(e.target.value))} className="flex-1 accent-[var(--accent)]" />
          <span className="text-xs text-muted w-9 text-right">{pct}%</span>
        </div>
      )}
    </div>
  );
}
