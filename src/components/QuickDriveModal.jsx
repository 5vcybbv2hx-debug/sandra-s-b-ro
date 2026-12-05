import { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { todayISO } from '@/lib/format';
import { toast } from 'sonner';
import { useFrictionFlow } from '@/lib/frictionLog';
import AddressInput from '@/components/fahrt/AddressInput';
import PersonSelect from '@/components/zeiten/PersonSelect';

const LAST_PERSON_KEY = 'fahrten_letzte_person';
const lastPerson = () => (typeof localStorage !== 'undefined' && localStorage.getItem(LAST_PERSON_KEY)) || '';

export default function QuickDriveModal({ open, onOpenChange, defaultProjektId, onSaved }) {
  const [startort, setStartort] = useState('');
  const [zielort, setZielort] = useState('');
  const [kilometer, setKilometer] = useState('');
  const [projekt_id, setProjektId] = useState('');
  const [mitarbeiter, setMitarbeiter] = useState([]);
  const [mitarbeiter_id, setMitarbeiterId] = useState(lastPerson());
  const [projekte, setProjekte] = useState([]);
  const [firmen, setFirmen] = useState([]);
  const [pastFahrten, setPastFahrten] = useState([]);
  const [saving, setSaving] = useState(false);
  const flow = useFrictionFlow('fahrt_erfassen', open);

  useEffect(() => {
    if (open) {
      base44.entities.Projekt.filter({ status: 'Aktiv' }, '-updated_date', 50).then(list => {
        if (defaultProjektId && !list.some(p => p.id === defaultProjektId)) {
          base44.entities.Projekt.get(defaultProjektId)
            .then(p => setProjekte([p, ...list]))
            .catch(() => setProjekte(list));
        } else {
          setProjekte(list);
        }
      }).catch(() => {});
      base44.entities.Firma.list('-created_date', 200).then(setFirmen).catch(() => {});
      base44.entities.Fahrt.list('-datum', 500).then(setPastFahrten).catch(() => {});
      base44.entities.Mitarbeiter.list('-name', 200).then(setMitarbeiter).catch(() => {});
      setStartort(''); setZielort(''); setKilometer(''); setProjektId(defaultProjektId || ''); setMitarbeiterId(lastPerson());
    }
  }, [open, defaultProjektId]);

  // Häufige Adressen aus vergangenen Fahrten
  const frequentAddresses = useMemo(() => {
    const counts = {};
    pastFahrten.forEach(f => {
      if (f.startort) counts[f.startort] = (counts[f.startort] || 0) + 1;
      if (f.zielort) counts[f.zielort] = (counts[f.zielort] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, count]) => ({ label, count }));
  }, [pastFahrten]);

  // Baustellen aus aktiven Projekten + Firmen-Adresse
  const projectAddresses = useMemo(() => {
    return projekte.map(p => {
      const firma = firmen.find(f => f.id === p.firma_id);
      return {
        label: p.projekt_name || p.name || 'Unbekannt',
        sublabel: firma?.adresse || null,
      };
    }).filter(p => p.label);
  }, [projekte, firmen]);

  const handleSave = async () => {
    flow.current?.click();
    if (!startort.trim() || !zielort.trim() || !kilometer || !mitarbeiter_id) return;
    setSaving(true);
    try {
      await base44.entities.Fahrt.create({
        datum: todayISO(),
        startort: startort.trim(),
        zielort: zielort.trim(),
        kilometer: parseFloat(kilometer),
        projekt_id: projekt_id || undefined,
        mitarbeiter_id,
        status: 'abgeschlossen',
      });
      localStorage.setItem(LAST_PERSON_KEY, mitarbeiter_id);
      flow.current?.finish('done');
      toast.success('Fahrt gespeichert');
      onSaved?.();
      onOpenChange(false);
    } catch (e) {
      flow.current?.error('save_failed');
      toast.error('Fehler beim Speichern');
    } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>🚗 Schnell-Fahrt</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Start *</Label>
            <AddressInput
              value={startort}
              onChange={setStartort}
              placeholder="z.B. Büro"
              frequentAddresses={frequentAddresses}
              projectAddresses={projectAddresses}
              autoFocus
            />
          </div>
          <div>
            <Label>Ziel *</Label>
            <AddressInput
              value={zielort}
              onChange={setZielort}
              placeholder="z.B. Baustelle"
              frequentAddresses={frequentAddresses}
              projectAddresses={projectAddresses}
            />
          </div>
          <div>
            <Label>Kilometer *</Label>
            <input
              type="number"
              step="0.1"
              value={kilometer}
              onChange={e => setKilometer(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
              className="w-full min-h-[48px] px-3 py-2 text-sm rounded-md border bg-background"
              placeholder="z.B. 12.5"
            />
          </div>
          <div>
            <Label>Person *</Label>
            <PersonSelect mitarbeiter={mitarbeiter} value={mitarbeiter_id} onValueChange={(v) => { flow.current?.click(); setMitarbeiterId(v); }} placeholder="Person wählen" className="min-h-[48px]" />
          </div>
          <div>
            <Label>Projekt (optional)</Label>
            <Select value={projekt_id || '_none'} onValueChange={v => { flow.current?.click(); setProjektId(v === '_none' ? '' : v); }}>
              <SelectTrigger className="min-h-[48px]"><SelectValue placeholder="Kein Projekt" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="_none">Kein Projekt</SelectItem>
                {projekte.map(p => <SelectItem key={p.id} value={p.id}>{p.projekt_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSave} disabled={!startort.trim() || !zielort.trim() || !kilometer || !mitarbeiter_id || saving} className="min-h-[48px] w-full bg-brand hover:bg-brand-dark text-white">
            {saving ? 'Speichert...' : 'Speichern'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}