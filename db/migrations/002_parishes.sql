BEGIN;

CREATE TABLE public.parishes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE
    CHECK (length(slug) <= 64 AND slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text NOT NULL CHECK (name ~ '[^[:space:]]'),
  contact text,
  phone text,
  address text,
  city text,
  state text CHECK (state IN (
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
    'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
  )),
  time_zone text NOT NULL DEFAULT 'America/Sao_Paulo' CHECK (time_zone ~ '[^[:space:]]'),
  -- Existing public API shapes. Validate permitted keys and values at the API boundary.
  home_header jsonb CHECK (jsonb_typeof(home_header) = 'object'),
  home_actions jsonb CHECK (jsonb_typeof(home_actions) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.parish_confession_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parish_id uuid NOT NULL REFERENCES public.parishes (id) ON DELETE RESTRICT,
  day_label text NOT NULL CHECK (day_label ~ '[^[:space:]]'),
  start_time time without time zone NOT NULL,
  end_time time without time zone NOT NULL CHECK (end_time > start_time),
  sort_order integer NOT NULL CHECK (sort_order >= 0),
  UNIQUE (parish_id, sort_order)
);

COMMIT;
