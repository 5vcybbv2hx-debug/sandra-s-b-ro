import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card } from '@/components/ui/card';
import { summarizeByFlow, buildFrictionPoints, formatDuration } from '@/lib/frictionStats';
import ReibungFlowCard from '@/components/reibung/ReibungFlowCard';
import ReibungTopList from '@/components/reibung/ReibungTopList';
import { cn } from '@/lib/utils';

const PERIODS = [
  { days: 7, label: '7 Tage' },
  { days: 30, label: '30 Tage' },
];

export default function Reibung() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [days, setDays] = useState(30);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    base44.entities.FrictionEvent.filter({ created_date: { $gte: since } }, { sort: '-created_date', limit: 1000 })
      .then((page) => { if (!cancelled) setEvents(page.items || []); })
      .catch(() => { if (!cancelled) setEvents([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [days, isAdmin]);

  const rows = useMemo(() => summarizeByFlow(events), [events]);
  const points = useMemo(() => buildFrictionPoints(rows), [rows]);
  const total = events.length;
  const overallCompletion = total ? Math.round((events.filter((e) => e.outcome === 'done').length / total) * 100) : 0;
  const overallMedian = useMemo(() => {
    const durations = events.map((e) => e.duration_ms || 0).filter((d) => d > 0).sort((a, b) => a - b);
    if (!durations.length) return 0;
    return durations[Math.floor(durations.length / 2)];
  }, [events]);

  if (!isAdmin) {
    return (
      <div className="p-4 md:p-8 max-w-5xl mx-auto">
        <Card className="p-6 text-sm text-muted-foreground">Diese Auswertung ist nur für Admin-Konten sichtbar.</Card>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-heading font-semibold">Reibung</h1>
          <p className="text-sm text-muted-foreground">Wo Abläufe zu viele Klicks, zu lange oder gar nicht zu Ende laufen.</p>
        </div>
        <div className="flex gap-1 p-1 bg-cardbg rounded-xl">
          {PERIODS.map((period) => (
            <button
              key={period.days}
              onClick={() => setDays(period.days)}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium transition-colors min-h-[40px]',
                days === period.days ? 'bg-white shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {period.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="p-4 shadow-sm">
          <p className="text-xs text-muted-foreground">Abläufe gesamt</p>
          <p className="text-2xl font-semibold">{total}</p>
        </Card>
        <Card className="p-4 shadow-sm">
          <p className="text-xs text-muted-foreground">Abschlussquote</p>
          <p className="text-2xl font-semibold">{overallCompletion} %</p>
        </Card>
        <Card className="p-4 shadow-sm">
          <p className="text-xs text-muted-foreground">Median-Dauer</p>
          <p className="text-2xl font-semibold">{formatDuration(overallMedian)}</p>
        </Card>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Lädt…</p>
      ) : total === 0 ? (
        <Card className="p-6 text-sm text-muted-foreground">Im Zeitraum wurden keine Abläufe erfasst.</Card>
      ) : (
        <>
          <ReibungTopList points={points} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {rows.map((row) => <ReibungFlowCard key={row.flow} row={row} />)}
          </div>
        </>
      )}
    </div>
  );
}