export const PRODUCTION_STAGES = [
  "script",
  "creative_plan",
  "stills",
  "clips",
  "stitched",
  "ready_to_post",
  "posted",
] as const;

export type ProductionStage = (typeof PRODUCTION_STAGES)[number];

export const PRODUCTION_STAGE_LABELS: Record<ProductionStage, string> = {
  script: "Script",
  creative_plan: "Creative plan",
  stills: "Stills",
  clips: "Clips",
  stitched: "Stitched",
  ready_to_post: "Ready to post",
  posted: "Posted",
};

export const PRODUCTION_STAGE_SHORT: Record<ProductionStage, string> = {
  script: "Script",
  creative_plan: "Plan",
  stills: "Stills",
  clips: "Clips",
  stitched: "Stitch",
  ready_to_post: "Ready",
  posted: "Posted",
};

export function isProductionStage(value: unknown): value is ProductionStage {
  return typeof value === "string" && (PRODUCTION_STAGES as readonly string[]).includes(value);
}

export function productionStageIndex(stage: ProductionStage): number {
  return PRODUCTION_STAGES.indexOf(stage);
}
