BEGIN;

-- Future online contracting flow. The WhatsApp flow can run without these tables.
CREATE TABLE public.legal_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('terms', 'privacy')),
  version text NOT NULL CHECK (version ~ '[^[:space:]]'),
  title text NOT NULL CHECK (title ~ '[^[:space:]]'),
  content text NOT NULL CHECK (content ~ '[^[:space:]]'),
  published_at timestamptz NOT NULL,
  UNIQUE (kind, version)
);

CREATE TABLE public.onboarding_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.paroquial_users (id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'account' CHECK (status IN (
    'account', 'verify_email', 'parish', 'review', 'payment_pending',
    'payment_failed', 'checkout_expired', 'provisioning', 'active'
  )),
  plan_id text NOT NULL CHECK (plan_id IN ('basic', 'premium', 'pro')),
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  currency text NOT NULL DEFAULT 'BRL' CHECK (currency = 'BRL'),
  price_version text NOT NULL CHECK (price_version ~ '[^[:space:]]'),
  parish_draft jsonb CHECK (jsonb_typeof(parish_draft) = 'object'),
  parish_id uuid REFERENCES public.parishes (id) ON DELETE RESTRICT,
  terms_document_id uuid REFERENCES public.legal_documents (id) ON DELETE RESTRICT,
  terms_accepted_at timestamptz,
  provider_checkout_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((terms_document_id IS NULL) = (terms_accepted_at IS NULL)),
  CHECK (status <> 'active' OR parish_id IS NOT NULL)
);

CREATE TABLE public.parish_subscriptions (
  parish_id uuid PRIMARY KEY REFERENCES public.parishes (id) ON DELETE RESTRICT,
  plan_id text NOT NULL CHECK (plan_id IN ('basic', 'premium', 'pro')),
  status text NOT NULL CHECK (status IN ('active', 'past_due', 'canceled')),
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  currency text NOT NULL DEFAULT 'BRL' CHECK (currency = 'BRL'),
  price_version text NOT NULL CHECK (price_version ~ '[^[:space:]]'),
  current_period_end timestamptz NOT NULL,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  provider_customer_id text,
  provider_subscription_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMIT;
