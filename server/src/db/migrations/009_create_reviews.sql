-- Reviews left after a transaction. Each participant (buyer or seller) may review
-- the other participant once per transaction. Whether a review rates someone as a
-- buyer or as a seller is derived from the transaction, so it is never stored twice.
CREATE TABLE reviews (
  id SERIAL PRIMARY KEY,

  transaction_id INTEGER NOT NULL
    REFERENCES transactions(id)
    ON DELETE CASCADE,

  reviewer_id TEXT NOT NULL
    REFERENCES users(user_id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  reviewee_id TEXT NOT NULL
    REFERENCES users(user_id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  rating SMALLINT NOT NULL
    CHECK (rating BETWEEN 1 AND 5),

  comment TEXT NOT NULL DEFAULT ''
    CHECK (char_length(comment) <= 1000),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT reviews_one_per_reviewer_per_transaction
    UNIQUE (transaction_id, reviewer_id),

  CHECK (reviewer_id <> reviewee_id)
);

CREATE INDEX reviews_reviewee_id_index
  ON reviews(reviewee_id);
