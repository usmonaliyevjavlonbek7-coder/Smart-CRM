var e=`-- SMARTMIZ Education Center Management System
-- PostgreSQL / Supabase Schema Reference

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  password_hash text not null,
  role text not null check (role in ('admin', 'teacher')),
  full_name text not null,
  teacher_id uuid,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now()
);

create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  first_name text not null,
  last_name text not null,
  username text unique not null,
  phone text not null,
  specialization text not null,
  avatar_url text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  teacher_id uuid references public.teachers(id) on delete set null,
  course text not null,
  lesson_days text[] not null,
  start_time text not null,
  end_time text not null,
  start_date date not null,
  room text,
  description text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  phone text not null,
  parent_phone text,
  group_id uuid references public.groups(id) on delete set null,
  registration_date date not null,
  status text not null default 'active' check (status in ('active', 'inactive', 'paused', 'graduated')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.group_enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete set null,
  group_name_snapshot text not null,
  joined_at date not null,
  left_at date,
  status text not null default 'active' check (status in ('active', 'transferred', 'removed'))
);

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete set null,
  group_name_snapshot text not null,
  teacher_id uuid references public.teachers(id) on delete set null,
  date date not null,
  status text not null check (status in ('keldi', 'sababli', 'sababsiz')),
  excuse_reason text,
  custom_reason text,
  marked_by_user_id uuid references public.users(id),
  marked_by_name text not null,
  corrected_by_admin boolean not null default false,
  updated_at timestamptz not null default now(),
  unique(student_id, group_id, date)
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  action_type text not null,
  user_id uuid references public.users(id),
  user_name text not null,
  user_role text not null,
  target_type text not null,
  target_id text not null,
  target_name text not null,
  description text not null,
  created_at timestamptz not null default now()
);
`;export{e as default};