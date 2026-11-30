import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Info,
  ThermometerSun,
  Umbrella,
} from 'lucide-react';
import { PlanningRecommendation, RecommendationTone } from '../types/weather';

interface PlanningPanelProps {
  recommendations: PlanningRecommendation[];
}

function getToneStyles(tone: RecommendationTone) {
  switch (tone) {
    case 'alert':
      return {
        labelText: 'text-rose-700',
        surface: 'bg-rose-50/50 border-rose-200',
        iconColor: 'text-rose-600',
      };
    case 'advisory':
      return {
        labelText: 'text-amber-700',
        surface: 'bg-amber-50/50 border-amber-200',
        iconColor: 'text-amber-600',
      };
    case 'nominal':
    default:
      return {
        labelText: 'text-emerald-700',
        surface: 'bg-emerald-50/40 border-emerald-200',
        iconColor: 'text-emerald-600',
      };
  }
}

function RecommendationIcon({
  id,
  className,
}: {
  id: PlanningRecommendation['id'];
  className: string;
}) {
  if (id === 'umbrella') return <Umbrella className={className} aria-hidden="true" />;
  if (id === 'outdoor') return <Compass className={className} aria-hidden="true" />;
  return <ThermometerSun className={className} aria-hidden="true" />;
}

function StatusGlyph({ tone }: { tone: RecommendationTone }) {
  if (tone === 'alert') {
    return <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
  if (tone === 'advisory') {
    return <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
  return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
}

export function PlanningPanel({ recommendations }: PlanningPanelProps) {
  return (
    <section id="planning-guidance" aria-labelledby="planning-heading" className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
        <h2 id="planning-heading" className="text-lg font-semibold text-slate-900 tracking-tight">
          Planning Recommendations
        </h2>
        <p className="text-xs text-slate-500">
          Automated guidance derived from hourly precipitation, wind, UV, and 7-day thermal peaks
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {recommendations.map((rec) => {
          const styles = getToneStyles(rec.tone);
          return (
            <article
              key={rec.id}
              className={`rounded-xl border p-5 flex flex-col justify-between ${styles.surface}`}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                    <RecommendationIcon id={rec.id} className={`w-4 h-4 ${styles.iconColor}`} />
                    <span>{rec.title}</span>
                  </div>
                  <div
                    className={`flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 ${styles.labelText}`}
                  >
                    <StatusGlyph tone={rec.tone} />
                    <span>{rec.statusLabel}</span>
                  </div>
                </div>

                <h3 className="text-base font-semibold text-slate-900 mt-3">{rec.verdict}</h3>
                <p className="text-sm text-slate-600 leading-relaxed mt-1.5">{rec.summary}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/70 text-xs font-mono tabular-nums text-slate-500">
                {rec.supportingMetric}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
