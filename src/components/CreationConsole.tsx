"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { parseBrief } from "@/lib/mockAI";
import ProductionPicker from "./ProductionPicker";

type Item = { id: string; kind: string; name: string; cover: string; movement: string; category: string; featured: boolean; author: string };

const EXAMPLES = [
  "给小朋友讲讲梵高的星月夜，抖音，轻松有趣",
  "B站深度讲透蒙娜丽莎，专业向",
  "小红书涨粉向，用悬疑风讲呐喊",
];

export default function CreationConsole({ items, ips }: { items: Item[]; ips: { id: string; name: string }[] }) {
  const router = useRouter();
  const artworks = items.filter((i) => i.kind === "artwork");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [needPick, setNeedPick] = useState(false);
  const [browse, setBrowse] = useState(false);
  const [rec, setRec] = useState(false);

  function matchPainting(t: string): Item | null {
    let hit = artworks.find((a) => t.includes(a.name));
    if (hit) return hit;
    const byAuthor = artworks.find((a) => a.author && t.includes(a.author));
    if (byAuthor) return byAuthor;
    const artist = items.find((i) => i.kind === "artist" && t.includes(i.name));
    if (artist) return artworks.find((a) => a.author === artist.name && a.featured) ?? artworks.find((a) => a.author === artist.name) ?? null;
    return null;
  }

  async function go(entry: Item, brief: string) {
    setBusy(true);
    const { config, understood } = parseBrief(brief, ips);
    setStatus(`识别到《${entry.name}》。${understood} 正在创建项目…`);
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entryId: entry.id, title: `讲一讲《${entry.name}》`, config, ipId: config.ipId }),
    });
    const { project } = await res.json();
    router.push(`/workspace/${project.id}`);
  }

  async function submit() {
    const t = text.trim();
    if (!t || busy) return;
    const hit = matchPainting(t);
    if (hit) return go(hit, t);
    setNeedPick(true); // 没认出画名 → 让用户点一幅
  }

  function voice() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { alert("当前浏览器不支持语音识别，请直接输入。"); return; }
    const r = new SR();
    r.lang = "zh-CN";
    r.onresult = (e: any) => setText((x) => x + e.results[0][0].transcript);
    r.onend = () => setRec(false);
    r.start(); setRec(true);
  }

  if (browse) {
    return (
      <div>
        <div className="px-6 pt-5">
          <button onClick={() => setBrowse(false)} className="text-[13px] text-inksoft hover:text-accent">← 回到创作台</button>
        </div>
        <ProductionPicker items={items} />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-0px)] flex flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-6">
          <h1 className="font-serif text-[26px] leading-tight">今天想讲哪一幅画？</h1>
          <p className="text-inksoft text-[13px] mt-1.5">用一句话说说你的想法，AI 帮你把它变成一支视频。</p>
        </div>

        {/* 输入面板 */}
        <div className="card p-3" style={{ boxShadow: "var(--shadow)" }}>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(); }}
            rows={3}
            placeholder="例如：给小朋友讲讲梵高的星月夜，发抖音，轻松有趣、短一点…"
            className="w-full !border-0 !bg-transparent resize-none text-[15px] leading-relaxed focus:!shadow-none px-1"
            autoFocus
          />
          <div className="flex items-center justify-between mt-1">
            <span className="text-[11px] text-inksoft">⌘/Ctrl + Enter 发送</span>
            <div className="flex items-center gap-2">
              <button onClick={voice} className={`chip ${rec ? "chip-on" : ""}`} title="语音输入">{rec ? "🎤…" : "🎤"}</button>
              <button className="btn btn-primary" onClick={submit} disabled={busy || !text.trim()}>
                {busy ? "创建中…" : "发起创作 →"}
              </button>
            </div>
          </div>
        </div>

        {status && <div className="text-[13px] text-muted mt-3 text-center">{status}</div>}

        {/* 没认出画名 → 提示选一幅 */}
        {needPick && !busy && (
          <div className="card p-3 mt-3" style={{ borderColor: "var(--accent)" }}>
            <div className="text-[13px] mb-2">没从你的描述里认出是哪幅画，选一幅接着做：</div>
            <div className="flex gap-1.5 flex-wrap">
              {artworks.filter((a) => a.featured).map((a) => (
                <button key={a.id} className="chip" onClick={() => go(a, text)}>{a.cover} {a.name}</button>
              ))}
              <button className="chip chip-on" onClick={() => setBrowse(true)}>浏览全部画作 →</button>
            </div>
          </div>
        )}

        {/* 示例 + 浏览入口 */}
        {!needPick && (
          <>
            <div className="flex gap-1.5 flex-wrap justify-center mt-4">
              {EXAMPLES.map((ex) => (
                <button key={ex} className="chip" onClick={() => { setText(ex); }}>{ex}</button>
              ))}
            </div>
            <div className="text-center mt-4">
              <button onClick={() => setBrowse(true)} className="text-[12px] text-inksoft hover:text-accent">没有头绪？浏览画作库挑一幅 →</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
