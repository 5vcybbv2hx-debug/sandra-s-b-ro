import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { formatDuration } from '@/lib/frictionStats';

export default function ReibungFlowCard({ row }) {
  const completion = Math.round(row.completionRate * 100);

  return (
    <Card className="p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="font-semibold">{row.label}</h3>
          <p className="text-xs text-muted-foreground">{row.total} Abläufe im Zeitraum</p>
        </div>
        <span className={`text-sm font-semibold ${completion >= 75 ? 'text-emerald-600' : completion >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
          {completion} %
        </span>
      </div>

      <Progress value={completion} className="h-1.5 mb-4" />

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Median-Dauer</dt>
          <dd className="font-medium">{formatDuration(row.medianDuration)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Ø Klicks</dt>
          <dd className="font-medium">{row.avgClicks.toFixed(1)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Abbrüche</dt>
          <dd className="font-medium">{row.abandoned}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Fehler</dt>
          <dd className="font-medium">{row.errors}</dd>
        </div>
      </dl>

      {row.errorKinds.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {row.errorKinds.map((kind) => (
            <span key={kind.kind} className="text-xs px-2 py-1 rounded-full bg-red-50 text-red-700">
              {kind.kind} · {kind.count}
            </span>
          ))}
        </div>
      )}
    </Card>
  );
}