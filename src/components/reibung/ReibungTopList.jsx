import { Card } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';

export default function ReibungTopList({ points }) {
  return (
    <Card className="p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle className="w-4 h-4 text-brand" />
        <h3 className="font-semibold">Top 10 Reibungspunkte</h3>
      </div>
      {points.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Keine Auffälligkeiten – die Abläufe laufen im Zeitraum rund.
        </p>
      ) : (
        <ol className="space-y-2.5">
          {points.map((point, index) => (
            <li key={`${point.flow}-${index}`} className="flex gap-3 text-sm">
              <span className="shrink-0 w-5 h-5 rounded-full bg-brand-light text-brand-dark text-xs font-semibold flex items-center justify-center">
                {index + 1}
              </span>
              <span>
                <span className="font-medium">{point.label}:</span>{' '}
                <span className="text-muted-foreground">{point.text}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}