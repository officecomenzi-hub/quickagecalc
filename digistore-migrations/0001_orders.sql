CREATE TABLE digistore_orders (
  sale_id TEXT PRIMARY KEY,
  product_type TEXT NOT NULL CHECK (product_type = 'annual'),
  created_at INTEGER NOT NULL,
  sent INTEGER NOT NULL DEFAULT 0 CHECK (sent IN (0, 1)),
  revoked INTEGER NOT NULL DEFAULT 0 CHECK (revoked IN (0, 1)),
  reports TEXT
);
