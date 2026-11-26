BEGIN;

CREATE TABLE public.parish_churches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parish_id uuid NOT NULL REFERENCES public.parishes (id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (name ~ '[^[:space:]]'),
  address text NOT NULL DEFAULT '',
  latitude double precision CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision CHECK (longitude BETWEEN -180 AND 180),
  image_url text NOT NULL DEFAULT '',
  phone text,
  kind text NOT NULL DEFAULT 'capela' CHECK (kind ~ '[^[:space:]]'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((latitude IS NULL) = (longitude IS NULL)),
  CHECK (latitude <> 0 OR longitude <> 0)
);

CREATE INDEX parish_churches_parish_idx ON public.parish_churches (parish_id, id);

CREATE TABLE public.parish_highlights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parish_id uuid NOT NULL REFERENCES public.parishes (id) ON DELETE RESTRICT,
  kind text NOT NULL DEFAULT 'aviso' CHECK (kind ~ '[^[:space:]]'),
  title text NOT NULL CHECK (title ~ '[^[:space:]]'),
  message text,
  destination_url text,
  background_image_url text,
  background_color text,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX parish_highlights_parish_order_idx
  ON public.parish_highlights (parish_id, sort_order, id);

COMMIT;
