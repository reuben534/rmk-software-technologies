create extension if not exists pgcrypto;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  image_url text,
  technologies text[] not null default '{}',
  github_url text,
  demo_url text,
  category text not null default 'Web Application',
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  icon text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.projects enable row level security;
alter table public.services enable row level security;
alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.admin_users where user_id = auth.uid()); $$;

create policy "Public read published projects" on public.projects for select using (published = true or public.is_admin());
create policy "Admins insert projects" on public.projects for insert to authenticated with check (public.is_admin());
create policy "Admins update projects" on public.projects for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete projects" on public.projects for delete to authenticated using (public.is_admin());

create policy "Public read active services" on public.services for select using (active = true or public.is_admin());
create policy "Admins insert services" on public.services for insert to authenticated with check (public.is_admin());
create policy "Admins update services" on public.services for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete services" on public.services for delete to authenticated using (public.is_admin());

create policy "Admins read admin list" on public.admin_users for select to authenticated using (public.is_admin());

insert into public.services (title,description,icon,active) values
('Website Development','Responsive, polished websites that communicate your brand and help visitors take action.','Globe',true),
('Web Application Development','Interactive business tools, portals and workflow applications built around your needs.','PanelsTopLeft',true),
('Custom Software Development','Purpose-built software to streamline processes and solve specific operational problems.','Code2',true),
('Frontend Development','Modern, accessible interfaces with thoughtful UX and responsive behavior.','Monitor',true),
('Backend Development','APIs, business logic, authentication and database-backed application services.','Server',true),
('Website Maintenance','Updates, fixes, improvements, performance checks and ongoing technical support.','Wrench',true);

-- Add admin account after creating its user in Supabase Auth:
-- insert into public.admin_users(user_id) values ('AUTH_USER_UUID_HERE');