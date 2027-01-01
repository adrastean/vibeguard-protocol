# Supabase RLS Checklist

Enable Row Level Security for every table exposed through the Supabase API. Anonymous and authenticated clients must be limited to explicitly authorized rows. A public URL or anon/publishable key is not a substitute for RLS.

## Owner-Only SQL Pattern

Example for a new `public.notes` table. For an existing table, adapt the migration to its schema, audit and remove any conflicting policies, and test existing data and permissions before deployment.

```sql
begin;

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id),
  body text not null
);

alter table public.notes enable row level security;

revoke all on public.notes from anon, authenticated;
grant select, insert, update, delete on public.notes to authenticated;

create policy "Owners can read notes"
  on public.notes for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owners can create notes"
  on public.notes for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners can update notes"
  on public.notes for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners can delete notes"
  on public.notes for delete to authenticated
  using ((select auth.uid()) = owner_id);

create index notes_owner_id_idx on public.notes (owner_id);

commit;
```

## Inspect RLS and Policies

```sql
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
```

Repeat for any additional exposed schemas. Permissive policies can combine to broaden access; check all policies and grants, not just whether RLS is enabled.

## Verify Before Launch

- [ ] An anonymous client cannot read or modify private rows.
- [ ] User A can select, insert, update, and delete their own rows.
- [ ] User B cannot read or modify User A's rows or create rows with User A's ID.
- [ ] An owner cannot change a row's owner ID to another user.
- [ ] Test through the actual API with ordinary client credentials, not the SQL editor, service-role key, or an elevated connection that bypasses RLS.
- [ ] Review Storage policies, views, RPCs, and privileged functions separately; keep service-role keys out of client bundles.

For Firebase, apply equivalent least-privilege Security Rules to Firestore, Realtime Database, and Storage as applicable, and test allowed and denied operations using the Firebase Emulator Suite or an isolated test project.
