"use client";
import { useState } from "react";

// 贯穿全流程的对话反馈输入：文字 + 语音（Web Speech API，不支持则降级为文字）
export default function AiChat({
  placeholder,
  examples,
  onSend,
  busy,
  compact,
}: {
  placeholder: string;
  examples?: string[];
  onSend: (text: string) => void;
  busy?: boolean;
  compact?: boolean;
}) {
  const [text, setText] = useState("");
  const [rec, setRec] = useState(false);

  function voice() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      alert("当前浏览器不支持语音识别，请直接输入文字（MVP 降级）。");
      return;
    }
    const r = new SR();
    r.lang = "zh-CN";
    r.onresult = (e: any) => setText((t) => t + e.results[0][0].transcript);
    r.onend = () => setRec(false);
    r.start();
    setRec(true);
  }

  function send() {
    if (!text.trim() || busy) return;
    onSend(text.trim());
    setText("");
  }

  return (
    <div>
      <div className="flex gap-2 items-end">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          rows={compact ? 1 : 2}
          placeholder={placeholder}
          className="flex-1 text-sm resize-none"
        />
        <button type="button" onClick={voice} className={`chip shrink-0 ${rec ? "chip-on" : ""}`} title="语音输入">
          {rec ? "🎤…" : "🎤"}
        </button>
        <button className="btn btn-primary shrink-0" onClick={send} disabled={busy || !text.trim()}>
          {busy ? "…" : "发送"}
        </button>
      </div>
      {examples && examples.length > 0 && (
        <div className="flex gap-1.5 flex-wrap mt-2">
          <span className="text-[11px] text-inksoft self-center">试试：</span>
          {examples.map((ex) => (
            <button key={ex} className="chip" onClick={() => onSend(ex)}>{ex}</button>
          ))}
        </div>
      )}
    </div>
  );
}
