"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { projectAction, pollTask } from "@/lib/pollTask";
import { SOLUTIONS } from "@/lib/mockAI";
import type { StageProps } from "./types";

const SOL = Object.fromEntries(SOLUTIONS.map((s) => [s.key, s]));
const BGMS = ["古典弦乐", "氛围电子", "轻快民谣", "无 BGM"];

export default function StageAssemble({ project, setProject, reload }: StageProps) {
  const router = useRouter();
  const stage = project.stage;
  const output = project.output ?? {};
  const storyboard = project.visual?.storyboard ?? [];
  const ttsVoice = project.ip?.ttsVoice ?? "默认音色";

  const [bgm, setBgm] = useState(output.bgm ?? "古典弦乐");
  const [subtitle, setSubtitle] = useState(output.subtitle ?? true);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);

  // —— 5.1 组装前一次性确认 ——
  if (stage === "storyboard_locked") {
    async function startRender() {
      setBusy(true);
      const res = await fetch(`/api/projects/${project.id}/render`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bgm, subtitle, ttsVoice }),
      });
      const { taskId } = await res.json();
      await pollTask(taskId, setProgress);
      await reload();
      setBusy(false);
    }
    return (
      <div>
        <h2 className="font-serif text-lg mb-1">⑤ 组装与成片</h2>
        <p className="text-inksoft text-sm mb-4">确认叠加元素后开始自动组装。默认采用 AI 推荐，无需逐项调。</p>
        <div className="card p-4 space-y-4">
          <div>
            <div className="text-sm font-semibold mb-2">BGM 风格</div>
            <div className="flex gap-2 flex-wrap">
              {BGMS.map((b) => <button key={b} onClick={() => setBgm(b)} className={`chip ${bgm === b ? "!bg-accentsoft !text-accent !border-accent" : ""}`}>{b}</button>)}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">字幕</span>
            <button onClick={() => setSubtitle((v: boolean) => !v)} className={`chip ${subtitle ? "!bg-accentsoft !text-accent !border-accent" : ""}`}>{subtitle ? "开启" : "关闭"}</button>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">TTS 音色</span>
            <span className="chip">🔒 {ttsVoice}（随 IP 绑定）</span>
          </div>
        </div>
        {busy && (
          <div className="mt-4">
            <div className="text-sm text-inksoft mb-1">正在渲染各分镜并拼接… {progress}%</div>
            <div className="h-2 rounded-full bg-line overflow-hidden"><div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} /></div>
          </div>
        )}
        <div className="flex justify-end mt-6">
          <button className="btn btn-primary" onClick={startRender} disabled={busy}>{busy ? "渲染中…" : "🎬 开始生成成片"}</button>
        </div>
      </div>
    );
  }

  // —— rendering（离开后返回时）——
  if (stage === "rendering") {
    return (
      <div>
        <h2 className="font-serif text-lg mb-1">⑤ 组装与成片</h2>
        <div className="card p-6 text-center">
          <div className="text-4xl mb-2">⏳</div>
          <p className="text-sm">正在后台渲染，完成后会推送到通知中心。</p>
          <button className="btn btn-ghost mt-4" onClick={reload}>刷新状态</button>
        </div>
      </div>
    );
  }

  // —— 5.2 预览 + 5.3 发布 ——
  const done = stage === "private";
  return (
    <div>
      <h2 className="font-serif text-lg mb-1">⑤ 预览与发布</h2>
      <p className="text-inksoft text-sm mb-4">成片已就绪。点时间轴任意段可回到该分镜重做（遵循回改影响提示）。</p>

      {/* 播放器 */}
      <div className="card overflow-hidden">
        <div className="aspect-video bg-gradient-to-br from-ink to-accent grid place-items-center text-white">
          <div className="text-center">
            <div className="text-5xl mb-2">▶️</div>
            <div className="text-sm opacity-80">{project.title}</div>
            <div className="text-xs opacity-60 mt-1">BGM：{output.bgm} · 字幕：{output.subtitle ? "开" : "关"} · 音色：{output.ttsVoice}</div>
          </div>
        </div>
        {/* 分镜时间轴 */}
        <div className="flex p-3 gap-1">
          {storyboard.map((s: any) => (
            <div key={s.shot} className="flex-1 group cursor-default" title={`第${s.shot}镜 · ${s.duration}s`}>
              <div className="h-8 rounded bg-accentsoft grid place-items-center text-sm">{SOL[s.solution]?.sample ?? "🎬"}</div>
              <div className="text-[10px] text-center text-inksoft mt-0.5">{s.shot}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 轻量微调 */}
      <div className="card p-3 mt-3 flex items-center gap-3 text-sm">
        <span className="text-inksoft">轻量微调（不触发重渲染）：</span>
        {BGMS.map((b) => <button key={b} onClick={() => setProject({ ...project, output: { ...output, bgm: b } })} className={`chip ${output.bgm === b ? "!bg-accentsoft !text-accent !border-accent" : ""}`}>{b}</button>)}
      </div>

      {/* 发布决策 D7 */}
      <div className="card p-4 mt-4">
        <div className="text-sm font-semibold mb-3">发布决策</div>
        {done ? (
          <div className="text-ok text-sm">✅ 已保存到「我的成片」（私有）。可在我的资产中查看。</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            <button
              className="card p-4 text-left hover:border-accent"
              disabled={busy}
              onClick={async () => { setBusy(true); const { project: p } = await projectAction(project.id, "savePrivate"); setProject(p); setBusy(false); }}
            >
              <div className="font-semibold text-sm">🔒 仅自己可见</div>
              <p className="text-xs text-inksoft mt-1">存入「我的成片」，词条页不展示。</p>
            </button>
            <div className="card p-4 opacity-50">
              <div className="font-semibold text-sm">🌐 公开发布到广场</div>
              <p className="text-xs text-inksoft mt-1">先审后发 + 词条页挂载 + fork 同款配置。P1 开放。</p>
            </div>
          </div>
        )}
      </div>

      {done && (
        <div className="flex justify-end mt-5">
          <button className="btn btn-primary" onClick={() => router.push("/assets")}>去我的资产查看 →</button>
        </div>
      )}
    </div>
  );
}
