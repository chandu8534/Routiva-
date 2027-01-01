-- Optional Supabase / PostgreSQL Schema for Encrypted Cloud Backup Sync
-- Apply only if enabling optional cross-device encrypted backup storage.
-- Plaintext health data is NEVER stored on the server; payloads are encrypted client-side (AES-256-GCM).

create table if not exists public.encrypted_backups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Manual Backup',
  envelope_json jsonb not null, -- { format, version, kdf, iterations, cipher, salt, iv, ciphertext }
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 15728640),
  created_at timestamptz not null default now()
);

create index if not exists idx_encrypted_backups_user_created
  on public.encrypted_backups (user_id, created_at desc);

alter table public.encrypted_backups enable row level security;

create policy "Users can view own encrypted backups"
  on public.encrypted_backups for select
  using (auth.uid() = user_id);

create policy "Users can insert own encrypted backups"
  on public.encrypted_backups for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own encrypted backups"
  on public.encrypted_backups for delete
  using (auth.uid() = user_id);

-- Minimal consent audit log without sensitive health metrics
create table if not exists public.consent_audit (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_type text not null,
  granted boolean not null,
  recorded_at timestamptz not null default now()
);

alter table public.consent_audit enable row level security;

create policy "Users manage own consent log"
  on public.consent_audit for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
