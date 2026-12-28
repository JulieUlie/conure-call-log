CREATE TABLE IF NOT EXISTS events (
  uid TEXT NOT NULL, id TEXT NOT NULL, t INTEGER NOT NULL,
  bird TEXT NOT NULL, sound TEXT NOT NULL, body TEXT NOT NULL,
  PRIMARY KEY (uid, id)
);
CREATE INDEX IF NOT EXISTS events_pool ON events (bird, uid, t);
-- Times of wrong password attempts, kept for an hour. No IP addresses.
CREATE TABLE IF NOT EXISTS unlock_fails (t INTEGER NOT NULL);
