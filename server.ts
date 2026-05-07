import express from 'express';
import { createClerkClient } from '@clerk/backend';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY! });

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } },
);

const app = express();
app.use(express.json());

// List users from Supabase profiles
app.get('/api/users', async (_req, res) => {
  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('id, email, name, role, status')
    .order('created_at');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// Create Clerk user + Supabase profile
app.post('/api/users', async (req, res) => {
  const { email, name, password, role } = req.body as {
    email: string; name: string; password: string; role: 'admin' | 'kurir';
  };
  try {
    const clerkUser = await clerk.users.createUser({
      emailAddress: [email],
      password,
      firstName: name,
    });

    const { error } = await supabaseAdmin
      .from('profiles')
      .insert({ id: clerkUser.id, email, name, role, status: 'active' });

    if (error) {
      await clerk.users.deleteUser(clerkUser.id);
      throw error;
    }

    res.json({ id: clerkUser.id });
  } catch (err: any) {
    const msg = err?.errors?.[0]?.longMessage ?? err?.message ?? 'Failed to create user';
    res.status(400).json({ error: msg });
  }
});

// Delete Clerk user + Supabase profile
app.delete('/api/users/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await clerk.users.deleteUser(id);
    await supabaseAdmin.from('profiles').delete().eq('id', id);
    res.json({ ok: true });
  } catch (err: any) {
    const msg = err?.errors?.[0]?.longMessage ?? err?.message ?? 'Failed to delete user';
    res.status(400).json({ error: msg });
  }
});

app.listen(3001, () => console.log('[api] server running on :3001'));
