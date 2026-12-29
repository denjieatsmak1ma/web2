CREATE EXTENSION IF NOT EXISTS pg_trgm;

DROP TABLE IF EXISTS tickets, events, customers, api_cache;

CREATE TABLE events (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title         varchar(200) NOT NULL,
  category      varchar(20) NOT NULL
                CHECK (category IN ('concert', 'sport', 'theatre', 'conference', 'festival')),
  venue         varchar(100) NOT NULL,
  date          date NOT NULL,
  base_price    numeric(10, 2) NOT NULL CHECK (base_price >= 0),
  capacity      integer NOT NULL CHECK (capacity > 0),
  tickets_sold  integer NOT NULL DEFAULT 0,
  description   varchar(1000),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT events_tickets_sold_check CHECK (tickets_sold >= 0 AND tickets_sold <= capacity)
);

CREATE UNIQUE INDEX events_venue_date_key ON events (lower(venue), date);
CREATE INDEX events_title_search_idx ON events USING gin (title gin_trgm_ops);

CREATE TABLE customers (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name   varchar(100) NOT NULL,
  email       varchar(200) NOT NULL UNIQUE,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE tickets (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id     uuid NOT NULL REFERENCES events (id) ON DELETE RESTRICT,
  customer_id  uuid NOT NULL REFERENCES customers (id) ON DELETE RESTRICT,
  quantity     integer NOT NULL CHECK (quantity BETWEEN 1 AND 10),
  buyer_type   varchar(10) NOT NULL CHECK (buyer_type IN ('regular', 'student', 'senior')),
  total_price  numeric(12, 2) NOT NULL CHECK (total_price >= 0),
  status       varchar(10) NOT NULL DEFAULT 'booked'
               CHECK (status IN ('booked', 'used', 'cancelled')),
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, customer_id)
);

CREATE INDEX tickets_event_id_idx ON tickets (event_id);
CREATE INDEX tickets_customer_id_idx ON tickets (customer_id);

CREATE TABLE api_cache (
  key         text PRIMARY KEY,
  payload     jsonb NOT NULL,
  fetched_at  timestamptz NOT NULL DEFAULT now()
);
