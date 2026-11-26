BEGIN;

-- Store the local wall clock. The API expands occurrences using the parish time zone.
CREATE TABLE public.parish_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parish_id uuid NOT NULL REFERENCES public.parishes (id) ON DELETE RESTRICT,
  title text NOT NULL CHECK (title ~ '[^[:space:]]'),
  description text,
  location text,
  starts_at_local timestamp without time zone NOT NULL,
  ends_at_local timestamp without time zone CHECK (ends_at_local > starts_at_local),
  kind text NOT NULL DEFAULT 'outro'
    CHECK (kind IN ('missa', 'novena', 'reuniao', 'encontro', 'adoracao', 'movimento', 'outro')),
  repeat_kind text NOT NULL DEFAULT 'none' CHECK (repeat_kind IN ('none', 'weekly', 'monthly')),
  repeat_until date CHECK (repeat_until >= starts_at_local::date),
  repeat_weekdays smallint[] NOT NULL DEFAULT '{}',
  repeat_month_day smallint CHECK (repeat_month_day BETWEEN 1 AND 31),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (array_position(repeat_weekdays, NULL) IS NULL
    AND repeat_weekdays <@ ARRAY[0, 1, 2, 3, 4, 5, 6]::smallint[]
    AND cardinality(repeat_weekdays) <= 7)
);

CREATE INDEX parish_events_parish_start_idx ON public.parish_events (parish_id, starts_at_local);
CREATE INDEX parish_events_parish_repeat_until_idx ON public.parish_events (parish_id, repeat_until)
  WHERE repeat_kind <> 'none';

-- Shared reference data for the daily reading, independent of a parish.
CREATE TABLE public.liturgy_days (
  liturgical_date date PRIMARY KEY,
  reading_reference text,
  color text,
  celebration text,
  source text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMIT;
