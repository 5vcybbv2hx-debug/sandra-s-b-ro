import { useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';

// Rolle einmal pro Sitzung holen – ohne Login wird nichts geschrieben.
let rolePromise = null;
function currentRole() {
  if (!rolePromise) {
    rolePromise = base44.auth.me().then((u) => u?.role || null).catch(() => null);
  }
  return rolePromise;
}

// Fire-and-forget: kein await im UI-Pfad, Schreibfehler werden geschluckt.
function send(record) {
  currentRole()
    .then((role) => {
      if (!role) return;
      base44.entities.FrictionEvent.create({ ...record, role }).catch(() => {});
    })
    .catch(() => {});
}

export function startFlow(flow, route) {
  const startedAt = Date.now();
  const routePath = route || (typeof window !== 'undefined' ? window.location.pathname : '');
  let clicks = 0;
  let finished = false;

  const write = (outcome, errorKind) => {
    if (finished) return;
    finished = true;
    send({
      flow,
      route: routePath,
      outcome,
      duration_ms: Date.now() - startedAt,
      clicks,
      ...(errorKind ? { error_kind: errorKind } : {}),
    });
  };

  return {
    click() {
      if (!finished) clicks += 1;
    },
    finish(outcome = 'done') {
      write(outcome);
    },
    error(kind) {
      write('error', kind || 'unbekannt');
    },
    abandon() {
      write('abandoned');
    },
  };
}

// Startet den Ablauf, sobald `active` true wird; wird er ohne finish() beendet
// (Dialog zu, Seite verlassen), landet genau ein "abandoned"-Eintrag.
export function useFrictionFlow(flow, active = true) {
  const handleRef = useRef(null);

  useEffect(() => {
    if (!active) {
      handleRef.current = null;
      return undefined;
    }
    const handle = startFlow(flow);
    handleRef.current = handle;
    return () => {
      handleRef.current = null;
      handle.abandon();
    };
  }, [flow, active]);

  return handleRef;
}