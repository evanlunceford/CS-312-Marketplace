import { pool } from "../db/pool.js";

// Every review query joins its transaction so callers know which listing it was for
// and whether the reviewee was the buyer or the seller.
const REVIEW_SELECT = `
  SELECT
    r.id,
    r.transaction_id AS "transactionId",
    t.listing_id AS "listingId",
    l.title AS "listingTitle",
    r.reviewer_id AS "reviewerId",
    reviewer.name AS "reviewerName",
    r.reviewee_id AS "revieweeId",
    reviewee.name AS "revieweeName",
    CASE WHEN r.reviewee_id = t.seller_id THEN 'seller' ELSE 'buyer' END AS "revieweeRole",
    r.rating,
    r.comment,
    r.created_at AS "createdAt",
    r.updated_at AS "updatedAt"
  FROM reviews r
  JOIN transactions t ON r.transaction_id = t.id
  JOIN listings l ON t.listing_id = l.id
  JOIN users reviewer ON r.reviewer_id = reviewer.user_id
  JOIN users reviewee ON r.reviewee_id = reviewee.user_id
`;

// Retrieve the buyer and seller of a transaction
export async function findTransactionParticipants(transactionId) {
  const result = await pool.query(
    `SELECT id, buyer_id AS "buyerId", seller_id AS "sellerId"
     FROM transactions
     WHERE id = $1`,
    [transactionId]
  );

  return result.rows[0] ?? null;
}

// Retrieve a review by its ID
export async function findReviewById(reviewId) {
  const result = await pool.query(
    `${REVIEW_SELECT} WHERE r.id = $1`,
    [reviewId]
  );

  return result.rows[0] ?? null;
}

// Retrieve a participant's review of a transaction, if they left one
export async function findReviewByTransactionAndReviewer(transactionId, reviewerId) {
  const result = await pool.query(
    `${REVIEW_SELECT} WHERE r.transaction_id = $1 AND r.reviewer_id = $2`,
    [transactionId, reviewerId]
  );

  return result.rows[0] ?? null;
}

// Retrieve every review left on a transaction
export async function findReviewsByTransactionId(transactionId) {
  const result = await pool.query(
    `${REVIEW_SELECT} WHERE r.transaction_id = $1 ORDER BY r.created_at, r.id`,
    [transactionId]
  );

  return result.rows;
}

// Retrieve every review a user has received, newest first
export async function findReviewsByRevieweeId(revieweeId) {
  const result = await pool.query(
    `${REVIEW_SELECT} WHERE r.reviewee_id = $1 ORDER BY r.created_at DESC, r.id DESC`,
    [revieweeId]
  );

  return result.rows;
}

// Average rating a user has received overall, as a seller and as a buyer
export async function findRatingSummaryByUserId(userId) {
  const result = await pool.query(
    `SELECT
       COUNT(*)::int AS "reviewCount",
       ROUND(AVG(r.rating), 2)::float8 AS "averageRating",
       COUNT(*) FILTER (WHERE r.reviewee_id = t.seller_id)::int AS "sellerReviewCount",
       ROUND(AVG(r.rating) FILTER (WHERE r.reviewee_id = t.seller_id), 2)::float8 AS "sellerAverageRating",
       COUNT(*) FILTER (WHERE r.reviewee_id = t.buyer_id)::int AS "buyerReviewCount",
       ROUND(AVG(r.rating) FILTER (WHERE r.reviewee_id = t.buyer_id), 2)::float8 AS "buyerAverageRating"
     FROM reviews r
     JOIN transactions t ON r.transaction_id = t.id
     WHERE r.reviewee_id = $1`,
    [userId]
  );

  return result.rows[0];
}

// Create a review and return it in the shared shape
export async function insertReview({ transactionId, reviewerId, revieweeId, rating, comment }) {
  const result = await pool.query(
    `INSERT INTO reviews (transaction_id, reviewer_id, reviewee_id, rating, comment)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [transactionId, reviewerId, revieweeId, rating, comment]
  );

  return result.rows[0] ? await findReviewById(result.rows[0].id) : null;
}

// Change a review's rating and comment
export async function updateReview(reviewId, { rating, comment }) {
  const result = await pool.query(
    `UPDATE reviews
     SET rating = $2, comment = $3, updated_at = NOW()
     WHERE id = $1
     RETURNING id`,
    [reviewId, rating, comment]
  );

  return result.rows[0] ? await findReviewById(reviewId) : null;
}

// Delete a review; returns true when a row was removed
export async function deleteReview(reviewId) {
  const result = await pool.query(
    "DELETE FROM reviews WHERE id = $1",
    [reviewId]
  );

  return result.rowCount === 1;
}
