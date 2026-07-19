// 维度完整度：变体数 0=空, 1=部分, ≥2=完整
export type Completeness = "complete" | "partial" | "empty";

export function completenessOf(variantCount: number): Completeness {
  if (variantCount >= 2) return "complete";
  if (variantCount === 1) return "partial";
  return "empty";
}

export const COMPLETENESS_META: Record<Completeness, { icon: string; label: string; color: string }> = {
  complete: { icon: "✅", label: "完整", color: "var(--ok)" },
  partial: { icon: "⚠️", label: "部分缺失", color: "var(--warn)" },
  empty: { icon: "❌", label: "空", color: "var(--bad)" },
};

// 词条整体完整度百分比（完整=1, 部分=0.5, 空=0）
export function entryCompleteness(counts: number[]): number {
  if (counts.length === 0) return 0;
  const score = counts.reduce((a, c) => a + (c >= 2 ? 1 : c === 1 ? 0.5 : 0), 0);
  return Math.round((score / counts.length) * 100);
}

export const PRODUCE_THRESHOLD = 80; // 发起生产建议阈值
