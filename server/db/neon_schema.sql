CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.app_users (
  google_sub text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name text,
  avatar_url text,
  last_login_at timestamptz DEFAULT now() NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.user_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL UNIQUE,
  access_key text NOT NULL,
  owner_id text NOT NULL,
  owner_email text NOT NULL,
  title text NOT NULL,
  service_type text NOT NULL,
  report text NOT NULL,
  summary text,
  status text DEFAULT 'ready' NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS user_reports_owner_email_created_at_idx
  ON public.user_reports (owner_email, created_at DESC);

CREATE TABLE IF NOT EXISTS public.revision_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_token text NOT NULL REFERENCES public.user_reports(token) ON DELETE CASCADE,
  owner_email text NOT NULL,
  message text NOT NULL,
  status text DEFAULT 'new' NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS revision_requests_owner_email_created_at_idx
  ON public.revision_requests (owner_email, created_at DESC);

CREATE TABLE IF NOT EXISTS public.application_cases (
  id text PRIMARY KEY,
  owner_email text NOT NULL,
  application_type text NOT NULL,
  official_reference text,
  barcode text,
  submitted_at date,
  status text DEFAULT 'prepared' NOT NULL,
  note text,
  document_summary text,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS application_cases_owner_email_updated_at_idx
  ON public.application_cases (owner_email, updated_at DESC);
