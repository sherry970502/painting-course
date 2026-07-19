"use client";
import { useState } from "react";
import { projectAction } from "@/lib/pollTask";
import { SOLUTIONS, PLATFORMS } from "@/lib/mockAI";
import type { StageProps } from "./types";

const SOL = Object.fromEntries(SOLUTIONS.map((s) => [s.key, s]));

export default function StageVisual({ project, setProject }: StageProps) {
  const visual = project.visual ?? {};
  const cp = visual.costumeProps ?? {};
  const storyboard = visual.storyboard ?? [];
  const targetSec = PLATFORMS[project.config?.platform]?.sec ?? 60;

  const [passed, setPassed] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState("");
  const [editShot, setEditShot] = useState<number | null>(null);
  const [editText, setEditText] = useState("");

  async function act(action: string, payload?: any) {
    setBusy(action + JSON.stringify(payload ?? ""));
    const { project: p } = await projectAction(project.id, action, payload);
    setProject(p);
    setBusy("");
  }

  // —— 4.1 服化道确认 ——
  if (storyboard.length === 0) {
    const cards: { key: "costume" | "scene" | "props"; label: string }[] = [
      { key: "costume", label: "IP 形象（本期造型）" },
      { key: "scene", label: "场景布局" },
      { key: "props", label: "道具设计" },
    ];
    const allPassed = cards.every((c) => passed[c.key]);
    return (
      <div>
        <h2 className="font-serif text-lg mb-1">④ 视觉与分镜 · 服化道确认</h2>
        <p className="text-inksoft text-sm mb-4">三项全部通过后解锁分镜拆分。</p>
        <div className="grid md:grid-cols-3 gap-3">
          {cards.map((c) => {
            const item = cp[c.key] ?? { desc: "", reason: "" };
            const ok = passed[c.key];
            return (
              <div key={c.key} className={`card p-4 ${ok ? "border-accent" : ""}`} style={ok ? { borderColor: "var(--ok)" } : {}}>
                <div className="text-sm font-semibold mb-1">{c.label}</div>
                <p className="text-sm text-inksoft min-h-[48px]">{item.desc}</p>
                <p className="reason mb-3">{item.reason}</p>
                {ok ? (
                  <div className="text-ok text-sm font-semibold">✅ 已通过</div>
                ) : (
                  <div className="flex gap-2">
                    <button className="btn btn-primary text-xs py-1.5 flex-1" onClick={() => setPassed((s) => ({ ...s, [c.key]: true }))}>通过</button>
                    <button className="btn btn-ghost text-xs py-1.5 flex-1" disabled={busy.startsWith("regenCostume")} onClick={() => act("regenCostume", { which: c.key })}>🔄 更换</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="flex justify-end mt-6">
          <button className="btn btn-primary" disabled={!allPassed || busy === "genStoryboard"} onClick={() => act("genStoryboard")}>
            {busy === "genStoryboard" ? "拆分分镜中…" : "✂️ 拆分分镜 →"}
          </button>
        </div>
      </div>
    );
  }

  // —— 4.2 + 4.3 分镜 + 方案选型 ——
  const total = storyboard.reduce((a: number, s: any) => a + s.duration, 0);
  const diff = total - targetSec;

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <h2 className="font-serif text-lg">④ 视觉与分镜 · Storyboard</h2>
        <div className="flex gap-1">
          {SOLUTIONS.map((s) => (
            <button key={s.key} title={`全部设为「${s.label}」`} className="chip" onClick={() => act("setSolution", { shots: storyboard.map((x: any) => x.shot), solution: s.key })}>{s.sample}</button>
          ))}
        </div>
      </div>
      <p className="text-sm mb-4">
        共 {storyboard.length} 镜 · 总时长 <b>{total}s</b> / 目标 {targetSec}s
        <span className={diff === 0 ? "text-ok" : "text-warn"}> （{diff > 0 ? `超 ${diff}s` : diff < 0 ? `差 ${-diff}s` : "刚好"}）</span>
      </p>

      <div className="space-y-3">
        {storyboard.map((s: any) => (
          <div key={s.shot} className="card p-4">
            <div className="flex gap-4">
              <div className="w-24 h-16 shrink-0 rounded-lg bg-accentsoft grid place-items-center text-2xl">{SOL[s.solution]?.sample ?? "🎬"}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="chip">第 {s.shot} 镜</span>
                  <span className="text-xs text-inksoft">{s.duration}s</span>
                  {s.status === "ok" && <span className="text-xs text-ok">已确认</span>}
                </div>
                {editShot === s.shot ? (
                  <div className="mt-2">
                    <textarea value={editText} onChange={(e) => setEditText(e.target.value)} rows={2} className="w-full text-sm" />
                    <div className="flex gap-2 justify-end mt-1">
                      <button className="btn btn-ghost text-xs py-1" onClick={() => setEditShot(null)}>取消</button>
                      <button className="btn btn-primary text-xs py-1" onClick={() => { act("updateShot", { shot: s.shot, patch: { desc: editText } }); setEditShot(null); }}>保存</button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm mt-1">{s.desc}</p>
                )}
                <p className="text-xs text-inksoft mt-1">旁白：{s.lines}</p>

                {/* 方案选型 */}
                <div className="flex items-center gap-1 mt-2 flex-wrap">
                  <span className="text-xs text-inksoft mr-1">方案：</span>
                  {SOLUTIONS.map((sol) => (
                    <button key={sol.key} onClick={() => act("setSolution", { shots: [s.shot], solution: sol.key })} className={`chip ${s.solution === sol.key ? "!bg-accentsoft !text-accent !border-accent" : ""}`}>{sol.sample} {sol.label}</button>
                  ))}
                </div>
                <p className="reason mt-1">推荐理由：{s.solutionReason}</p>

                <div className="flex gap-2 mt-2">
                  <button className="btn btn-ghost text-xs py-1" onClick={() => act("updateShot", { shot: s.shot, patch: { status: "ok" } })}>满意</button>
                  <button className="btn btn-ghost text-xs py-1" onClick={() => act("updateShot", { shot: s.shot, patch: { status: "ok" } })}>🔄 重新生成</button>
                  <button className="btn btn-ghost text-xs py-1" onClick={() => { setEditShot(s.shot); setEditText(s.desc); }}>✏️ 文字修改</button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-3 mt-4 text-xs text-inksoft">
        💡 每种方案都对应「名画视频节目」解决方案库里的一类实现（2D / AIGC / 图层叠加 / 镜头式 / 3D）。画面描述面向用户，Prompt 仅后台使用、对你隐藏。
      </div>

      <div className="flex justify-end mt-6">
        <button className="btn btn-primary" disabled={busy !== ""} onClick={() => act("lockStoryboard")}>
          🔒 锁定分镜，进入组装 →
        </button>
      </div>
    </div>
  );
}
