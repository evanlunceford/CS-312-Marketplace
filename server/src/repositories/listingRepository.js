import { pool } from '../db/pool.js';

// Retrieve listings together with seller rating information
const LISTING_SELECT = `
  SELECT
    l.*,
    u.name AS seller_name,
    COALESCE(ratings.review_count, 0) AS seller_review_count,
    ratings.average_rating AS seller_rating
  FROM listings l
  JOIN users u
    ON l.user_id = u.user_id
  LEFT JOIN (
    SELECT
      r.reviewee_id,
      COUNT(*)::int AS review_count,
      ROUND(AVG(r.rating), 2)::float8 AS average_rating
    FROM reviews r
    JOIN transactions t
      ON r.transaction_id = t.id
    WHERE r.reviewee_id = t.seller_id
    GROUP BY r.reviewee_id
  ) ratings
    ON ratings.reviewee_id = l.user_id
`;

class ListingRepository {
  async findAll() {
  const result = await pool.query(
    `${LISTING_SELECT}
     ORDER BY l.created_at DESC`
  );

  return result.rows;
}

async findById(id) {
  const result = await pool.query(
    `${LISTING_SELECT}
     WHERE l.id = $1`,
    [id]
  );

  return result.rows[0];
}

  async create({ userId, title, description, price, category }) {
    const result = await pool.query(
      `INSERT INTO listings (user_id, title, description, price, category) 
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [userId, title, description, price, category]
    );
    return result.rows[0];
  }

  // Update an active listing
async update(id, { title, description, price, category }) {
  const result = await pool.query(
    `UPDATE listings
     SET title = COALESCE($1, title),
         description = COALESCE($2, description),
         price = COALESCE($3, price),
         category = COALESCE($4, category),
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $5
       AND status = 'active'
     RETURNING *`,
    [title, description, price, category, id]
  );

  return result.rows[0];
}

// Delete an active listing
async delete(id) {
  const result = await pool.query(
    `DELETE FROM listings
     WHERE id = $1
       AND status = 'active'
     RETURNING *`,
    [id]
  );

  return result.rows[0];
}
}

export default new ListingRepository();
