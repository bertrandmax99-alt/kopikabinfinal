import express from 'express';
import { betterAuth } from 'better-auth';
import { Pool } from 'pg';
import { toNodeHandler } from 'better-auth/node';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { applyApprovedTransfer, applySaleToCourierStock, LedgerItem } from './src/services/ledgerLogic';

dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export const auth = betterAuth({
  database: pool,
  emailAndPassword: { enabled: true },
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: 'http://localhost:3001',
  trustedOrigins: ['http://localhost:3000'],
});

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } },
);

const app = express();

// Better Auth handler must come before express.json()
app.all('/api/auth/*', toNodeHandler(auth));

app.use(express.json());

type StaffRole = 'admin' | 'kurir';
type StaffProfile = {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  status: 'active' | 'inactive';
};

async function requireProfile(req: express.Request, res: express.Response, role?: StaffRole) {
  const session = await auth.api.getSession({ headers: req.headers as any });
  if (!session) {
    res.status(401).json({ error: 'Unauthorized' });
    return null;
  }

  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('id, email, name, role, status')
    .eq('id', session.user.id)
    .maybeSingle();

  if (!profile || (profile as StaffProfile).status !== 'active') {
    res.status(403).json({ error: 'Inactive or unregistered account' });
    return null;
  }
  if (role && (profile as StaffProfile).role !== role) {
    res.status(403).json({ error: `${role} access required` });
    return null;
  }

  return profile as StaffProfile;
}

async function loadStockMap(table: 'inventory' | 'courier_stock', ids: string[], kurirId?: string) {
  if (ids.length === 0) return {};

  let query = supabaseAdmin
    .from(table)
    .select(table === 'inventory' ? 'id, stock_level' : 'inventory_id, quantity')
    .in(table === 'inventory' ? 'id' : 'inventory_id', ids);

  if (table === 'courier_stock' && kurirId) query = query.eq('kurir_id', kurirId);

  const { data, error } = await query;
  if (error) throw error;

  return Object.fromEntries(
    (data ?? []).map((row: any) => [
      table === 'inventory' ? row.id : row.inventory_id,
      table === 'inventory' ? row.stock_level : row.quantity,
    ]),
  ) as Record<string, number>;
}

async function upsertCourierStock(kurirId: string, stock: Record<string, number>) {
  const rows = Object.entries(stock).map(([inventoryId, quantity]) => ({
    kurir_id: kurirId,
    inventory_id: inventoryId,
    quantity,
  }));
  if (rows.length === 0) return;
  const { error } = await supabaseAdmin
    .from('courier_stock')
    .upsert(rows, { onConflict: 'kurir_id,inventory_id' });
  if (error) throw error;
}

function normalizeLedgerItems(items: any[]): LedgerItem[] {
  return (items ?? []).map(item => ({
    inventoryId: String(item.inventoryId ?? item.inventory_id ?? ''),
    quantity: Number(item.quantity ?? 0),
  }));
}

app.get('/api/me', async (req, res) => {
  const profile = await requireProfile(req, res);
  if (!profile) return;
  res.json(profile);
});

app.get('/api/users', async (req, res) => {
  const profile = await requireProfile(req, res, 'admin');
  if (!profile) return;
  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('id, email, name, role, status')
    .order('created_at');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post('/api/users', async (req, res) => {
  const profile = await requireProfile(req, res, 'admin');
  if (!profile) return;
  const { email, name, password, role } = req.body as {
    email: string; name: string; password: string; role: 'admin' | 'kurir';
  };
  try {
    const signUpResponse = await auth.api.signUpEmail({
      body: { email, password, name },
    });
    const signUpData = await (signUpResponse as any).json();
    const userId = signUpData?.user?.id;
    if (!userId) throw new Error(signUpData?.message ?? 'Failed to create auth user');

    const { error } = await supabaseAdmin
      .from('profiles')
      .insert({ id: userId, email, name, role, status: 'active' });

    if (error) {
      await pool.query('DELETE FROM "user" WHERE id = $1', [userId]);
      throw error;
    }

    res.json({ id: userId });
  } catch (err: any) {
    res.status(400).json({ error: err?.message ?? 'Failed to create user' });
  }
});

app.delete('/api/users/:id', async (req, res) => {
  const profile = await requireProfile(req, res, 'admin');
  if (!profile) return;
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM "user" WHERE id = $1', [id]);
    await supabaseAdmin.from('profiles').delete().eq('id', id);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.message ?? 'Failed to delete user' });
  }
});

app.get('/api/dashboard/admin', async (req, res) => {
  const profile = await requireProfile(req, res, 'admin');
  if (!profile) return;

  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const [requests, pending, couriers, inventory, transactions] = await Promise.all([
    supabaseAdmin.from('requests').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabaseAdmin.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'kurir').eq('status', 'active'),
    supabaseAdmin.from('inventory').select('stock_level, min_stock_level'),
    supabaseAdmin.from('transactions').select('total_amount, type').gte('created_at', start.toISOString()),
  ]);

  const lowStock = (inventory.data ?? []).filter((i: any) => i.stock_level <= i.min_stock_level).length;
  const todayRevenue = (transactions.data ?? [])
    .filter((tx: any) => tx.type === 'sale')
    .reduce((sum: number, tx: any) => sum + Number(tx.total_amount ?? 0), 0);

  res.json({
    totalRequests: requests.count ?? 0,
    pendingRequests: pending.count ?? 0,
    activeCouriers: couriers.count ?? 0,
    lowStock,
    todayRevenue,
    todayActivity: transactions.data?.length ?? 0,
  });
});

app.get('/api/dashboard/kurir', async (req, res) => {
  const profile = await requireProfile(req, res);
  if (!profile || (profile.role !== 'kurir' && profile.role !== 'admin')) return;

  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const [stock, latestRequest, transactions] = await Promise.all([
    supabaseAdmin.from('courier_stock').select('inventory_id, quantity, inventory(name, price, cat, image_url, min_stock_level)').eq('kurir_id', profile.id).order('inventory_id'),
    supabaseAdmin.from('requests').select('*').eq('kurir_id', profile.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    supabaseAdmin.from('transactions').select('total_amount, type').eq('kurir_id', profile.id).gte('created_at', start.toISOString()),
  ]);

  if (stock.error) return res.status(500).json({ error: stock.error.message });
  if (latestRequest.error) return res.status(500).json({ error: latestRequest.error.message });
  if (transactions.error) return res.status(500).json({ error: transactions.error.message });

  const todayRevenue = (transactions.data ?? [])
    .filter((tx: any) => tx.type === 'sale')
    .reduce((sum: number, tx: any) => sum + Number(tx.total_amount ?? 0), 0);

  res.json({
    stock: stock.data ?? [],
    latestRequest: latestRequest.data,
    todayRevenue,
    todayActivity: transactions.data?.length ?? 0,
  });
});

app.get('/api/courier-stock', async (req, res) => {
  const profile = await requireProfile(req, res);
  if (!profile || (profile.role !== 'kurir' && profile.role !== 'admin')) return;
  const { data, error } = await supabaseAdmin
    .from('courier_stock')
    .select('inventory_id, quantity, inventory(id, name, price, cat, power, "desc", image_url, min_stock_level)')
    .eq('kurir_id', profile.id)
    .order('inventory_id');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data ?? []);
});

app.post('/api/inventory', async (req, res) => {
  const profile = await requireProfile(req, res, 'admin');
  if (!profile) return;

  const { data, error } = await supabaseAdmin
    .from('inventory')
    .insert(req.body)
    .select()
    .single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

app.delete('/api/inventory/:id', async (req, res) => {
  const profile = await requireProfile(req, res, 'admin');
  if (!profile) return;

  const { error } = await supabaseAdmin.from('inventory').delete().eq('id', req.params.id);
  if (error) return res.status(400).json({ error: error.message });
  res.json({ ok: true });
});

app.get('/api/requests', async (req, res) => {
  const profile = await requireProfile(req, res);
  if (!profile) return;

  let query = supabaseAdmin.from('requests').select('*').order('created_at', { ascending: false });
  if (profile.role !== 'admin') query = query.eq('kurir_id', profile.id);
  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json(data ?? []);
});

app.post('/api/requests', async (req, res) => {
  const profile = await requireProfile(req, res, 'kurir');
  if (!profile) return;

  const items = normalizeLedgerItems(req.body.items);
  try {
    if (!items.length) throw new Error('At least one item is required');
    for (const item of items) {
      if (!item.inventoryId || !Number.isFinite(item.quantity) || item.quantity <= 0) {
        throw new Error('Request items must include positive quantities');
      }
    }
    const { data, error } = await supabaseAdmin
      .from('requests')
      .insert({
        kurir_id: profile.id,
        kurir_name: profile.name || profile.email,
        items: req.body.items,
        status: 'pending',
        note: String(req.body.note ?? '').trim(),
      })
      .select()
      .single();
    if (error) throw error;
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ error: err?.message ?? 'Failed to create request' });
  }
});

app.post('/api/requests/:id/approve', async (req, res) => {
  const admin = await requireProfile(req, res, 'admin');
  if (!admin) return;

  try {
    const request = await supabaseAdmin.from('requests').select('*').eq('id', req.params.id).single();
    if (request.error) throw request.error;
    if (request.data.status !== 'pending') throw new Error('Only pending requests can be approved');

    const items = normalizeLedgerItems(request.data.items);
    const ids = items.map(item => item.inventoryId);
    const [central, courier] = await Promise.all([
      loadStockMap('inventory', ids),
      loadStockMap('courier_stock', ids, request.data.kurir_id),
    ]);
    const next = applyApprovedTransfer({ central, courier, items });

    await Promise.all(
      Object.entries(next.central).map(([id, stockLevel]) =>
        supabaseAdmin.from('inventory').update({ stock_level: stockLevel }).eq('id', id),
      ),
    );
    await upsertCourierStock(request.data.kurir_id, next.courier);

    const totalAmount = 0;
    const [updated, tx] = await Promise.all([
      supabaseAdmin.from('requests').update({ status: 'approved' }).eq('id', request.data.id).select().single(),
      supabaseAdmin.from('transactions').insert({
        kurir_id: request.data.kurir_id,
        kurir_name: request.data.kurir_name,
        items: request.data.items,
        total_amount: totalAmount,
        type: 'restock',
      }),
    ]);
    if (updated.error) throw updated.error;
    if (tx.error) throw tx.error;
    res.json(updated.data);
  } catch (err: any) {
    res.status(400).json({ error: err?.message ?? 'Failed to approve request' });
  }
});

app.post('/api/requests/:id/reject', async (req, res) => {
  const admin = await requireProfile(req, res, 'admin');
  if (!admin) return;

  const { data, error } = await supabaseAdmin
    .from('requests')
    .update({ status: 'rejected' })
    .eq('id', req.params.id)
    .eq('status', 'pending')
    .select()
    .single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

app.get('/api/transactions', async (req, res) => {
  const profile = await requireProfile(req, res);
  if (!profile) return;
  let query = supabaseAdmin.from('transactions').select('*').order('created_at', { ascending: false });
  if (profile.role !== 'admin') query = query.eq('kurir_id', profile.id);
  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json(data ?? []);
});

app.post('/api/transactions/sale', async (req, res) => {
  const profile = await requireProfile(req, res, 'kurir');
  if (!profile) return;

  try {
    const items = normalizeLedgerItems(req.body.items);
    const ids = items.map(item => item.inventoryId);
    const courier = await loadStockMap('courier_stock', ids, profile.id);
    const next = applySaleToCourierStock({ courier, items });
    await upsertCourierStock(profile.id, next.courier);

    const { data, error } = await supabaseAdmin
      .from('transactions')
      .insert({
        kurir_id: profile.id,
        kurir_name: profile.name || profile.email,
        items: req.body.items,
        total_amount: Number(req.body.totalAmount ?? 0),
        type: 'sale',
      })
      .select()
      .single();
    if (error) throw error;
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ error: err?.message ?? 'Failed to record sale' });
  }
});

app.listen(3001, () => console.log('[api] server running on :3001'));
