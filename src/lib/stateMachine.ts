// Project 状态机 + 回改影响分析（方案 §5 + 铁律 4：最低凝固层原则）
// 流程（修正版）：选画 → 需求配置 → AI 筛选知识点(调整 WikiBank) → 剧本 → 视觉 → 组装

export const STAGES = [
  "draft", // 已选画，进入需求配置
  "configured", // 完成基础需求配置，进入知识点筛选
  "knowledge_set", // 完成知识点筛选，进入剧本
  "scripting",
  "script_locked",
  "visual_confirming",
  "storyboard_locked",
  "rendering",
  "rendered",
  "private",
] as const;

export type Stage = (typeof STAGES)[number];

// 五个用户可见阶段（流水线视图）
export const PIPELINE = [
  { key: "config", label: "需求配置", stages: ["draft"] },
  { key: "knowledge", label: "知识点", stages: ["configured"] },
  { key: "script", label: "剧本生产", stages: ["knowledge_set", "scripting", "script_locked"] },
  { key: "visual", label: "视觉分镜", stages: ["visual_confirming"] },
  { key: "assemble", label: "组装发布", stages: ["storyboard_locked", "rendering", "rendered", "private"] },
] as const;

export type PipelineKey = (typeof PIPELINE)[number]["key"];

export function stageIndex(stage: string): number {
  return STAGES.indexOf(stage as Stage);
}

// 当前 project 处于哪个流水线步骤
export function pipelineStepOf(stage: string): number {
  const idx = PIPELINE.findIndex((p) => (p.stages as readonly string[]).includes(stage));
  return idx === -1 ? 0 : idx;
}

export function canAdvance(from: string, to: string): boolean {
  return stageIndex(to) === stageIndex(from) + 1;
}

// ---------- 回改影响分析 ----------
// 依赖链：config → knowledge → script → storyboard → render
export type Impact = {
  invalidated: string[];
  estimateMin: number;
};

export function analyzeRollback(currentStage: string, targetPipeline: PipelineKey): Impact {
  const order: PipelineKey[] = ["config", "knowledge", "script", "visual", "assemble"];
  const curStep = pipelineStepOf(currentStage);
  const tgtStep = order.indexOf(targetPipeline);

  const downstream: Record<PipelineKey, { label: string; min: number }> = {
    config: { label: "", min: 0 },
    knowledge: { label: "知识点筛选与权重", min: 1 },
    script: { label: "剧本全部版本", min: 4 },
    visual: { label: "全部分镜与 storyboard", min: 6 },
    assemble: { label: "成片渲染", min: 8 },
  };

  const invalidated: string[] = [];
  let estimateMin = 0;
  for (let i = tgtStep + 1; i <= curStep; i++) {
    const key = order[i];
    if (downstream[key].label) {
      invalidated.push(downstream[key].label);
      estimateMin += downstream[key].min;
    }
  }
  return { invalidated, estimateMin };
}

// 回改目标 → 落到哪个 stage（该阶段重新变为"进行中"）
export const ROLLBACK_STAGE: Record<PipelineKey, string> = {
  config: "draft",
  knowledge: "configured",
  script: "knowledge_set",
  visual: "visual_confirming",
  assemble: "rendered",
};

export const STAGE_LABELS: Record<string, string> = {
  draft: "待配置需求",
  configured: "待筛选知识点",
  knowledge_set: "待生产剧本",
  scripting: "剧本迭代中",
  script_locked: "剧本已定稿",
  visual_confirming: "视觉确认中",
  storyboard_locked: "分镜已锁定",
  rendering: "渲染中",
  rendered: "已成片",
  private: "已私有保存",
};
