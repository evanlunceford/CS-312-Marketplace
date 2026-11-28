import * as reviewRepository from "../repositories/reviewRepository.js";
import * as profileRepository from "../repositories/profileRepository.js";
import { HttpError } from "../utils/httpError.js";

const USER_ID_PATTERN = /^[A-Za-z0-9_]{3,30}$/;
const MAX_ID = 2147483647;
const MIN_RATING = 1;
const MAX_RATING = 5;
const MAX_COMMENT_LENGTH = 1000;

// Validate a numeric database ID
function validateId(value, action, fieldName) {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    !/^[0-9]+$/.test(String(value)) ||
    !Number.isSafeInteger(Number(value)) ||
    Number(value) < 1 ||
    Number(value) > MAX_ID
  ) {
    throw new HttpError(400, action, `invalid ${fieldName}`);
  }

  return Number(value);
}

// Validate the request body is a plain object
function validateBody(body, action) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, action, "invalid request body");
  }
}

// Validate a rating is a whole number from 1 to 5
function validateRating(rating, action) {
  if (
    typeof rating !== "number" ||
    !Number.isInteger(rating) ||
    rating < MIN_RATING ||
    rating > MAX_RATING
  ) {
    throw new HttpError(
      400,
      action,
      `rating must be a whole number from ${MIN_RATING} to ${MAX_RATING}`
    );
  }

  return rating;
}

// Validate an optional comment and return it trimmed
function validateComment(comment, action) {
  if (comment === undefined || comment === null) {
    return "";
  }

  if (typeof comment !== "string") {
    throw new HttpError(400, action, "comment must be text");
  }

  const trimmedComment = comment.trim();

  if (trimmedComment.length > MAX_COMMENT_LENGTH) {
    throw new HttpError(
      400,
      action,
      `comment cannot exceed ${MAX_COMMENT_LENGTH} characters`
    );
  }

  return trimmedComment;
}

// Load a review and confirm the signed-in user wrote it
async function findOwnReview(userId, reviewId, action) {
  const id = validateId(reviewId, action, "review ID");

  const review = await reviewRepository.findReviewById(id);

  if (!review) {
    throw new HttpError(404, action, "review does not exist");
  }

  if (review.reviewerId !== userId) {
    throw new HttpError(403, action, "you can only change your own reviews");
  }

  return review;
}

// Leave a review for the other participant of a transaction
export async function createReview(reviewerId, transactionId, body) {
  const action = "post review";

  const id = validateId(transactionId, action, "transaction ID");
  validateBody(body, action);
  const rating = validateRating(body.rating, action);
  const comment = validateComment(body.comment, action);

  // The transaction must exist
  const transaction = await reviewRepository.findTransactionParticipants(id);

  if (!transaction) {
    throw new HttpError(404, action, "transaction does not exist");
  }

  // Only the buyer or the seller may review, and they review the other party
  let revieweeId;

  if (reviewerId === transaction.buyerId) {
    revieweeId = transaction.sellerId;
  } else if (reviewerId === transaction.sellerId) {
    revieweeId = transaction.buyerId;
  } else {
    throw new HttpError(
      403,
      action,
      "only the buyer or seller can review this transaction"
    );
  }

  // Each participant reviews a transaction at most once
  const existingReview =
    await reviewRepository.findReviewByTransactionAndReviewer(id, reviewerId);

  if (existingReview) {
    throw new HttpError(
      409,
      action,
      "you have already reviewed this transaction"
    );
  }

  let review;

  try {
    review = await reviewRepository.insertReview({
      transactionId: id,
      reviewerId,
      revieweeId,
      rating,
      comment
    });
  } catch (error) {
    // Two requests raced past the duplicate check
    if (
      error.code === "23505" &&
      error.constraint === "reviews_one_per_reviewer_per_transaction"
    ) {
      throw new HttpError(
        409,
        action,
        "you have already reviewed this transaction"
      );
    }

    // The transaction or a participant was deleted meanwhile
    if (error.code === "23503") {
      throw new HttpError(
        409,
        action,
        "transaction or user is no longer available"
      );
    }

    throw error;
  }

  // Verify the review was saved as requested
  if (
    !review ||
    review.transactionId !== id ||
    review.reviewerId !== reviewerId ||
    review.revieweeId !== revieweeId ||
    review.rating !== rating ||
    review.comment !== comment
  ) {
    throw new HttpError(500, action, "review was not saved correctly");
  }

  return review;
}

// Retrieve every review left on a transaction
export async function getTransactionReviews(transactionId) {
  const action = "load reviews";

  const id = validateId(transactionId, action, "transaction ID");

  const transaction = await reviewRepository.findTransactionParticipants(id);

  if (!transaction) {
    throw new HttpError(404, action, "transaction does not exist");
  }

  return await reviewRepository.findReviewsByTransactionId(id);
}

// Retrieve the reviews a user has received and their rating summary
export async function getUserReviews(userId) {
  const action = "load reviews";

  if (typeof userId !== "string" || !USER_ID_PATTERN.test(userId)) {
    throw new HttpError(400, action, "invalid user ID");
  }

  // user_id lookups are case-insensitive, so use the stored spelling afterwards
  const user = await profileRepository.findProfileByUserId(userId);

  if (!user) {
    throw new HttpError(404, action, "user does not exist");
  }

  const [reviews, summary] = await Promise.all([
    reviewRepository.findReviewsByRevieweeId(user.userId),
    reviewRepository.findRatingSummaryByUserId(user.userId)
  ]);

  // Post-condition: the summary must agree with the reviews returned
  if (!summary || summary.reviewCount !== reviews.length) {
    throw new HttpError(500, action, "rating summary does not match reviews");
  }

  return { reviews, summary };
}

// Retrieve a user's rating summary without the individual reviews
export async function getRatingSummary(userId) {
  return await reviewRepository.findRatingSummaryByUserId(userId);
}

// Change the rating or comment of the signed-in user's review
export async function updateReview(userId, reviewId, body) {
  const action = "update review";

  validateBody(body, action);

  if (body.rating === undefined && body.comment === undefined) {
    throw new HttpError(400, action, "no review changes provided");
  }

  const review = await findOwnReview(userId, reviewId, action);

  const rating =
    body.rating === undefined
      ? review.rating
      : validateRating(body.rating, action);

  const comment =
    body.comment === undefined
      ? review.comment
      : validateComment(body.comment, action);

  const updatedReview = await reviewRepository.updateReview(review.id, {
    rating,
    comment
  });

  // Verify the change was saved
  if (
    !updatedReview ||
    updatedReview.id !== review.id ||
    updatedReview.rating !== rating ||
    updatedReview.comment !== comment
  ) {
    throw new HttpError(500, action, "review was not saved correctly");
  }

  return updatedReview;
}

// Delete the signed-in user's review
export async function deleteReview(userId, reviewId) {
  const action = "delete review";

  const review = await findOwnReview(userId, reviewId, action);

  const deleted = await reviewRepository.deleteReview(review.id);

  // Verify the row is gone
  if (!deleted) {
    throw new HttpError(404, action, "review does not exist");
  }
}
