"use client";

import {
  PRODUCTION_STAGES,
  PRODUCTION_STAGE_LABELS,
  PRODUCTION_STAGE_SHORT,
  productionStageIndex,
  type ProductionStage,
} from "@/lib/production";

export function StageBar({
  stage,
  note,
  onChange,
}: {
  stage: ProductionStage;
  note: string;
  onChange?: (stage: ProductionStage) => void;
}) {
  const current = productionStageIndex(stage);

  return (
    <div className="stage-tracker">
      <div className="stage-bar" role="list" aria-label="Production stage">
        {PRODUCTION_STAGES.map((item, index) => {
          const state = index < current ? "done" : index === current ? "current" : "todo";
          const label = PRODUCTION_STAGE_LABELS[item];
          if (!onChange) {
            return (
              <span key={item} className={`stage-step ${state}`} role="listitem" aria-current={state === "current" ? "step" : undefined}>
                {PRODUCTION_STAGE_SHORT[item]}
              </span>
            );
          }
          return (
            <button
              key={item}
              type="button"
              className={`stage-step ${state}`}
              aria-label={label}
              aria-current={state === "current" ? "step" : undefined}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onChange(item);
              }}
            >
              {PRODUCTION_STAGE_SHORT[item]}
            </button>
          );
        })}
      </div>
      <p className="stage-note">{note.trim() || PRODUCTION_STAGE_LABELS[stage]}</p>
    </div>
  );
}
