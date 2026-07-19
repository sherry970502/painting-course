"use client";
import { SOLUTIONS } from "@/lib/mockAI";

const SOL = Object.fromEntries(SOLUTIONS.map((s) => [s.key, s]));
export const BGMS = ["古典弦乐", "氛围电子", "轻快民谣", "无 BGM"];

export default function AssembleArtifact({
  stage, output, storyboard, ttsVoice, progress, busy, onBgm, onSubtitle,
}: {
  stage: string;
  output: any;
  storyboard: any[];
  ttsVoice: string;
  progress: number;
  busy: boolean;
  onBgm: (b: string) => void;
  onSubtitle: (v: boolean) => void;
}) {
  const rendered = stage === "rendered" || stage === "private";
  const done = stage === "private";

  if (stage === "rendering") {
    return (
      <div className="card p-6 text-center">
        <div className="text-[13px] mb-2">正在渲染各分镜并拼接… {progress}%</div>
        <div className="h-2 rounded-full bg-line overflow-hidden"><div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} /></div>
      </div>
    );
  }

  if (!rendered) {
    // 生成前：叠加元素设置
    return (
      <div className="space-y-3">
        <div className="card p-3 space-y-3">
          <div>
            <div className="text-[12px] font-semibold mb-1.5">BGM 风格</div>
            <div className="flex gap-1.5 flex-wrap">{BGMS.map((b) => <button key={b} onClick={() => onBgm(b)} className={`chip ${output.bgm === b ? "chip-on" : ""}`}>{b}</button>)}</div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold">字幕</span>
            <button onClick={() => onSubtitle(!output.subtitle)} className={`chip ${output.subtitle ? "chip-on" : ""}`}>{output.subtitle ? "开启" : "关闭"}</button>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold">TTS 音色</span>
            <span className="chip">🔒 {ttsVoice}（随 IP 绑定）</span>
          </div>
        </div>
        {busy && (
          <div className="card p-3">
            <div className="text-[12px] text-inksoft mb-1">渲染中… {progress}%</div>
            <div className="h-2 rounded-full bg-line overflow-hidden"><div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} /></div>
          </div>
        )}
        <p className="reason">点右上「生成成片」开始渲染；也可在左边说「换成氛围电子」调 BGM。</p>
      </div>
    );
  }

  // 已渲染 / 已保存：预览
  return (
    <div className="space-y-3">
      <div className="card overflow-hidden">
        <div className="aspect-video grid place-items-center text-white" style={{ background: "linear-gradient(135deg,var(--ink),var(--accent))" }}>
          <div className="text-center">
            <div className="text-4xl mb-1">▶</div>
            <div className="text-[12px] opacity-80">BGM：{output.bgm} · 字幕：{output.subtitle ? "开" : "关"} · 音色：{output.ttsVoice ?? ttsVoice}</div>
          </div>
        </div>
        <div className="flex p-2.5 gap-1">
          {storyboard.map((s) => (
            <div key={s.shot} className="flex-1" title={`第${s.shot}镜 · ${s.duration}s`}>
              <div className="h-7 rounded grid place-items-center text-[13px]" style={{ background: "var(--accent-soft)" }}>{SOL[s.solution]?.sample ?? "🎬"}</div>
              <div className="text-[9px] text-center text-inksoft mt-0.5">{s.shot}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="card p-2.5 flex items-center gap-2 flex-wrap text-[12px]">
        <span className="text-inksoft">轻量微调（不重渲染）：</span>
        {BGMS.map((b) => <button key={b} onClick={() => onBgm(b)} className={`chip ${output.bgm === b ? "chip-on" : ""}`}>{b}</button>)}
      </div>
      {done ? (
        <div className="card p-3 text-ok text-[13px]">✅ 已保存到「我的成片」（私有）。可在「我的资产」查看。</div>
      ) : (
        <div className="card p-3">
          <div className="text-[12px] font-semibold mb-2">发布</div>
          <div className="grid md:grid-cols-2 gap-2 text-[12px]">
            <div className="card p-2.5"><b>🔒 仅自己可见</b><p className="text-inksoft mt-0.5">存入「我的成片」。点右上「保存到我的成片」。</p></div>
            <div className="card p-2.5 opacity-50"><b>🌐 公开发布</b><p className="text-inksoft mt-0.5">先审后发 + 词条页挂载。P1 开放。</p></div>
          </div>
        </div>
      )}
    </div>
  );
}
