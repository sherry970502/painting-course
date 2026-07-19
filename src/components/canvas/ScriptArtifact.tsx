"use client";
import { useState } from "react";
import { checkCoverage, SCRIPT_GENRES } from "@/lib/mockAI";

export default function ScriptArtifact({
  creative, dimTitles, onPick, onReroll, busy,
}: {
  creative: any;
  dimTitles: string[];
  onPick: (id: string) => void;
  onReroll: () => void;
  busy: boolean;
}) {
  const concepts = creative.concepts ?? [];
  const selectedId = creative.selectedConceptId;
  const versions = creative.scriptVersions ?? [];
  const [viewVer, setViewVer] = useState<number | null>(null);
  const [genreFilter, setGenreFilter] = useState<string | null>(null);

  // 选创意
  if (!selectedId) {
    const shownConcepts = genreFilter ? concepts.filter((c: any) => c.genre === genreFilter) : concepts;
    return (
      <div>
        {/* 剧本类型库 */}
        <div className="card p-2.5 mb-2.5">
          <div className="text-[12px] font-semibold mb-1.5">剧本类型库<span className="text-[11px] text-inksoft font-normal ml-1">点类型查看说明 / 筛选创意</span></div>
          <div className="flex gap-1.5 flex-wrap">
            <button onClick={() => setGenreFilter(null)} className={`chip ${genreFilter === null ? "chip-on" : ""}`}>全部</button>
            {SCRIPT_GENRES.map((g) => {
              const has = concepts.some((c: any) => c.genre === g.label);
              return <button key={g.label} onClick={() => setGenreFilter(g.label)} className={`chip ${genreFilter === g.label ? "chip-on" : ""} ${has ? "" : "opacity-50"}`} title={g.desc}>{g.label}</button>;
            })}
          </div>
          {genreFilter && <p className="reason mt-1.5">{SCRIPT_GENRES.find((g) => g.label === genreFilter)?.desc}</p>}
        </div>

        <div className="flex items-center justify-between mb-2">
          <span className="text-[12px] text-inksoft">AI 出了 {concepts.length} 个创意，选一个（或左边说「第二个」「换一批」）</span>
          <button className="btn btn-ghost text-[11px] py-1" onClick={onReroll} disabled={busy}>换一批</button>
        </div>
        <div className="grid md:grid-cols-2 gap-2.5">
          {shownConcepts.map((c: any) => {
            const i = concepts.indexOf(c);
            return (
            <div key={c.id} className="card p-3 flex flex-col">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="chip chip-on">{c.genre}</span>
                <span className="text-[11px] text-inksoft ml-auto">#{i + 1}</span>
              </div>
              <div className="font-semibold text-[13px]">{c.title}</div>
              <p className="text-[12px] text-inksoft mt-0.5">{c.hook}</p>
              <details className="text-[11px] mt-1.5">
                <summary className="cursor-pointer text-accent">看细节</summary>
                <div className="mt-1 space-y-0.5 text-inksoft">
                  <div><b>IP 定位：</b>{c.ipRole}</div>
                  <div><b>开头：</b>{c.opening}</div>
                  <div><b>结尾：</b>{c.ending}</div>
                  <ol className="list-decimal ml-4">{c.outline.map((o: string, j: number) => <li key={j}>{o}</li>)}</ol>
                </div>
              </details>
              <p className="reason mt-1.5">{c.reason}</p>
              <button className="btn btn-primary text-[12px] py-1 mt-2" disabled={busy} onClick={() => onPick(c.id)}>选 #{i + 1}</button>
            </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 剧本视图
  const latest = versions[versions.length - 1];
  const shown = (viewVer && versions.find((v: any) => v.version === viewVer)) || latest;
  const cov = checkCoverage(latest, dimTitles);
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2 flex-wrap">
        <span className="font-semibold text-[13px]">{shown.title}</span>
        {versions.map((v: any) => (
          <button key={v.version} onClick={() => setViewVer(v.version)} className={`chip ${(viewVer ?? latest.version) === v.version ? "chip-on" : ""}`}>v{v.version}</button>
        ))}
      </div>
      <p className="reason mb-2">{shown.note}</p>

      {/* 必讲知识点覆盖 */}
      <div className="card p-2.5 mb-2">
        <div className="text-[12px] font-semibold mb-1">必讲知识点覆盖</div>
        <div className="flex flex-wrap gap-1.5">
          {dimTitles.map((t) => {
            const ok = latest.scenes.some((s: any) => s.covers.includes(t));
            return <span key={t} className="chip text-[10px] py-0" style={ok ? {} : { color: "var(--bad)", borderColor: "var(--bad)" }}>{ok ? "✓" : "✗"} {t}</span>;
          })}
        </div>
        {!cov.ok && <div className="text-[11px] text-bad mt-1">缺失项需补齐才能定稿——左边说一句让 AI 补进去。</div>}
      </div>

      {/* 分场 */}
      <div className="space-y-2">
        {shown.scenes.map((s: any) => (
          <div key={s.no} className="card p-2.5">
            <div className="text-[12px] font-semibold">第{s.no}场 · {s.heading}</div>
            <div className="text-[12px] text-ink mt-0.5">{s.lines}</div>
            {s.covers.length > 0 && <div className="text-[10px] text-ok mt-0.5">覆盖：{s.covers.join("、")}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
