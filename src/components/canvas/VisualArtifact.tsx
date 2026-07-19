"use client";
import { SOLUTIONS } from "@/lib/mockAI";

const SOL = Object.fromEntries(SOLUTIONS.map((s) => [s.key, s]));
const CARDS: [string, string][] = [["costume", "IP 造型"], ["scene", "场景"], ["props", "道具"]];

export default function VisualArtifact({
  visual, targetSec, busy, onRegenCostume, onSetSolution,
}: {
  visual: any;
  targetSec: number;
  busy: boolean;
  onRegenCostume: (which: string) => void;
  onSetSolution: (shots: number[], solution: string) => void;
}) {
  const cp = visual.costumeProps ?? {};
  const sb: any[] = visual.storyboard ?? [];
  const total = sb.reduce((a, s) => a + s.duration, 0);
  const diff = total - targetSec;

  return (
    <div className="space-y-4">
      {/* 服化道总览 */}
      <div>
        <div className="text-[13px] font-semibold mb-2">服化道总览</div>
        <div className="grid md:grid-cols-3 gap-2">
          {CARDS.map(([k, label]) => {
            const it = cp[k] ?? { desc: "生成中…", reason: "" };
            return (
              <div key={k} className="card p-2.5">
                <div className="text-[12px] font-semibold mb-0.5">{label}</div>
                <p className="text-[12px] text-ink">{it.desc}</p>
                {it.reason && <p className="reason mt-0.5">{it.reason}</p>}
                <button className="text-[11px] text-accent mt-1" disabled={busy} onClick={() => onRegenCostume(k)}>更换</button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 分镜 board */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <div className="text-[13px] font-semibold">分镜（{sb.length} 镜）</div>
          <span className="text-[11px] text-inksoft">
            总 {total}s / 目标 {targetSec}s
            {diff !== 0 && <span className="text-warn"> （{diff > 0 ? "超" : "差"} {Math.abs(diff)}s）</span>}
          </span>
        </div>
        {sb.length === 0 ? (
          <div className="text-[13px] text-inksoft py-6 text-center">分镜生成中…</div>
        ) : (
          <div className="space-y-2">
            {sb.map((s) => (
              <div key={s.shot} className="card p-2.5 flex gap-3">
                <div className="w-16 h-12 shrink-0 rounded-lg grid place-items-center text-xl" style={{ background: "var(--accent-soft)" }}>{SOL[s.solution]?.sample ?? "🎬"}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="chip">第 {s.shot} 镜</span>
                    <span className="text-[11px] text-inksoft">{s.duration}s</span>
                  </div>
                  <p className="text-[12px] mt-0.5">{s.desc}</p>
                  <p className="text-[11px] text-inksoft mt-0.5">旁白：{s.lines}</p>
                  <div className="flex gap-1 flex-wrap mt-1 items-center">
                    <span className="text-[10px] text-inksoft">方案：</span>
                    {SOLUTIONS.map((sol) => (
                      <button key={sol.key} onClick={() => onSetSolution([s.shot], sol.key)} className={`chip text-[10px] py-0 ${s.solution === sol.key ? "chip-on" : ""}`}>{sol.sample} {sol.label}</button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
