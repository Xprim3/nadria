CREATE TABLE IF NOT EXISTS table_reservation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurant(id) ON DELETE CASCADE,
  reservation_number text NOT NULL,
  public_token text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'declined', 'cancelled', 'completed')),
  reservation_date date NOT NULL,
  reservation_time time NOT NULL,
  party_size integer NOT NULL CHECK (party_size BETWEEN 1 AND 20),
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  customer_email text,
  notes text,
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_table_reservation_date_time ON table_reservation (restaurant_id, reservation_date, reservation_time);
CREATE INDEX IF NOT EXISTS idx_table_reservation_status_created ON table_reservation (restaurant_id, status, created_at DESC);