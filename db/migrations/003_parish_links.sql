BEGIN;

CREATE TABLE public.parish_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parish_id uuid NOT NULL REFERENCES public.parishes (id) ON DELETE RESTRICT,
  title text NOT NULL CHECK (title ~ '[^[:space:]]'),
  url text NOT NULL CHECK (url ~ '[^[:space:]]'),
  icon_key text,
  color_key text,
  color text CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  variant text NOT NULL DEFAULT 'default'
    CHECK (variant IN ('default', 'square', 'outline', 'soft', 'filled', 'pill')),
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX parish_links_parish_order_idx
  ON public.parish_links (parish_id, sort_order, id);

-- Totals only. The application does not need to retain visitor IDs or referrers.
CREATE TABLE public.parish_link_daily_clicks (
  link_id uuid NOT NULL REFERENCES public.parish_links (id) ON DELETE CASCADE,
  clicked_on date NOT NULL,
  click_count bigint NOT NULL DEFAULT 0 CHECK (click_count >= 0),
  PRIMARY KEY (link_id, clicked_on)
);

COMMIT;
