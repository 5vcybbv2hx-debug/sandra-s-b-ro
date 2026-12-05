import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Löscht Reibungs-Einträge, die älter als 30 Tage sind (Aufbewahrungsgrenze).
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const result = await base44.asServiceRole.entities.FrictionEvent.deleteMany({
      created_date: { $lt: cutoff },
    });

    return Response.json({ ok: true, cutoff, result });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}