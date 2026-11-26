BEGIN;

-- Application records reference an identity provider. Passwords and sessions stay with authentication.
CREATE TABLE public.paroquial_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_issuer text NOT NULL CHECK (auth_issuer ~ '[^[:space:]]'),
  auth_subject text NOT NULL CHECK (auth_subject ~ '[^[:space:]]'),
  name text NOT NULL CHECK (name ~ '[^[:space:]]'),
  email text NOT NULL CHECK (email ~ '[^[:space:]]'),
  email_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (auth_issuer, auth_subject)
);

CREATE TABLE public.parish_memberships (
  parish_id uuid NOT NULL REFERENCES public.parishes (id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES public.paroquial_users (id) ON DELETE RESTRICT,
  role text NOT NULL CHECK (role IN ('owner', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (parish_id, user_id)
);

CREATE INDEX parish_memberships_user_idx ON public.parish_memberships (user_id, parish_id);

COMMIT;
