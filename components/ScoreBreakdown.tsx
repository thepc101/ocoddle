import { CATEGORY_LABELS, JUDGE_CATEGORIES, type Judgement } from "@/lib/types";

interface Props {
  judgement: Judgement;
  labelA: string;
  labelB: string;
}

export function ScoreBreakdown({ judgement, labelA, labelB }: Props) {
  return (
    <div className="space-y-3">
      {JUDGE_CATEGORIES.map((cat) => {
        const a = judgement.a.categories[cat];
        const b = judgement.b.categories[cat];
        const aWins = a >= b;
        return (
          <div key={cat}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className={`tabular-nums font-semibold ${aWins ? "text-violet-300" : "text-white/50"}`}>
                {a}
              </span>
              <span className="text-white/50">{CATEGORY_LABELS[cat]}</span>
              <span className={`tabular-nums font-semibold ${!aWins ? "text-pink-300" : "text-white/50"}`}>
                {b}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="flex h-2 flex-1 justify-end overflow-hidden rounded-l-full bg-white/5">
                <div className="h-full rounded-l-full bg-violet-400/80" style={{ width: `${a}%` }} />
              </div>
              <div className="flex h-2 flex-1 overflow-hidden rounded-r-full bg-white/5">
                <div className="h-full rounded-r-full bg-pink-400/80" style={{ width: `${b}%` }} />
              </div>
            </div>
          </div>
        );
      })}
      <div className="flex items-center justify-between border-t border-white/10 pt-3 text-sm font-bold">
        <span className="text-violet-300">
          {labelA}: <span className="tabular-nums">{judgement.a.overall}</span>
        </span>
        <span className="text-white/40">overall</span>
        <span className="text-pink-300">
          {labelB}: <span className="tabular-nums">{judgement.b.overall}</span>
        </span>
      </div>
    </div>
  );
}
