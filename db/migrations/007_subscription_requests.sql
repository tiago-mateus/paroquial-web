BEGIN;

-- Records of received requests. Opening WhatsApp does not prove that a message was sent.
CREATE TABLE public.subscription_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id text NOT NULL CHECK (plan_id IN ('basic', 'premium', 'pro')),
  contact_name text NOT NULL CHECK (contact_name ~ '[^[:space:]]'),
  contact_email text NOT NULL CHECK (contact_email ~ '[^[:space:]]'),
  contact_phone text NOT NULL CHECK (contact_phone ~ '[^[:space:]]'),
  parish_name text NOT NULL CHECK (parish_name ~ '[^[:space:]]'),
  city text NOT NULL CHECK (city ~ '[^[:space:]]'),
  state text NOT NULL CHECK (state IN (
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
    'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
  )),
  requested_slug text NOT NULL
    CHECK (length(requested_slug) BETWEEN 3 AND 64 AND requested_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'in_contact', 'accepted', 'closed')),
  parish_id uuid REFERENCES public.parishes (id) ON DELETE RESTRICT,
  received_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX subscription_requests_status_received_idx ON public.subscription_requests (status, received_at DESC);

COMMIT;
