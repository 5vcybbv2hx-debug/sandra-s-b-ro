export const FLOW_LABELS = {
  zeit_erfassen: 'Zeit erfassen',
  fahrt_erfassen: 'Fahrt erfassen',
  telefonat_dokumentieren: 'Telefonat dokumentieren',
  aufgabe_anlegen: 'Aufgabe anlegen',
  projekt_anlegen: 'Projekt anlegen',
};

export function flowLabel(flow) {
  return FLOW_LABELS[flow] || flow;
}

export function formatDuration(ms) {
  if (!ms) return '0 s';
  if (ms < 60000) return `${Math.round(ms / 1000)} s`;
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.round((ms % 60000) / 1000);
  return `${minutes}:${String(seconds).padStart(2, '0')} min`;
}

export function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

// Ein Datensatz pro Ablauf: Abschlussquote, Median-Dauer, Klicks, Abbrüche, Fehler.
// `score` gewichtet Handlungsbedarf: Abbrüche und Fehler zuerst, dann Dauer und Klicks.
export function summarizeByFlow(events) {
  const groups = new Map();
  events.forEach((event) => {
    const key = event.flow || 'unbekannt';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(event);
  });

  return [...groups.entries()]
    .map(([flow, list]) => {
      const total = list.length;
      const done = list.filter((e) => e.outcome === 'done').length;
      const abandoned = list.filter((e) => e.outcome === 'abandoned').length;
      const errorList = list.filter((e) => e.outcome === 'error');
      const durations = list.map((e) => e.duration_ms || 0).filter((d) => d > 0);
      const clickSum = list.reduce((sum, e) => sum + (e.clicks || 0), 0);

      const errorKinds = [];
      errorList.forEach((e) => {
        const kind = e.error_kind || 'unbekannt';
        const hit = errorKinds.find((k) => k.kind === kind);
        if (hit) hit.count += 1;
        else errorKinds.push({ kind, count: 1 });
      });
      errorKinds.sort((a, b) => b.count - a.count);

      const abandonRate = total ? abandoned / total : 0;
      const errorRate = total ? errorList.length / total : 0;
      const medianDuration = median(durations);
      const avgClicks = total ? clickSum / total : 0;

      return {
        flow,
        label: flowLabel(flow),
        total,
        done,
        abandoned,
        errors: errorList.length,
        errorKinds,
        completionRate: total ? done / total : 0,
        abandonRate,
        errorRate,
        medianDuration,
        avgClicks,
        score: Math.round(abandonRate * 120 + errorRate * 140 + (medianDuration / 1000) * 1.2 + avgClicks * 3),
      };
    })
    .sort((a, b) => b.score - a.score);
}

// Klartext-Hinweise, gewichtet nach Handlungsbedarf.
export function buildFrictionPoints(rows, limit = 10) {
  const points = [];
  const push = (row, weight, text) => points.push({ flow: row.flow, label: row.label, weight, text });

  rows.forEach((row) => {
    if (row.abandoned >= 2 && row.abandonRate >= 0.15) {
      push(row, row.abandonRate * 100 + 40,
        `${Math.round(row.abandonRate * 100)} % werden abgebrochen (${row.abandoned} von ${row.total}) – Einstieg oder Pflichtfelder sind zu aufwendig.`);
    }
    if (row.errors >= 2) {
      const main = row.errorKinds[0];
      push(row, row.errorRate * 100 + 35,
        `${row.errors} Fehler, am häufigsten „${main.kind}" (${main.count}×) – dort bricht das Speichern ab.`);
    }
    if (row.avgClicks >= 5) {
      push(row, row.avgClicks * 4,
        `Durchschnittlich ${row.avgClicks.toFixed(1)} Klicks – es gibt zu viele Bedienschritte, gut für Vorbelegungen.`);
    }
    if (row.medianDuration >= 60000) {
      push(row, (row.medianDuration / 60000) * 6,
        `Median-Dauer ${formatDuration(row.medianDuration)} – der Ablauf zieht sich, meist wegen Suchen und Nachschlagen.`);
    }
  });

  return points.sort((a, b) => b.weight - a.weight).slice(0, limit);
}