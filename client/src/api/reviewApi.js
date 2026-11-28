import { httpClient } from "./httpClient.js";

// Leave a review for the other participant of a transaction
export async function createReview(transactionId, { rating, comment }) {
  const response = await httpClient.post(
    `/transactions/${transactionId}/reviews`,
    { rating, comment }
  );

  return response.data.review;
}

// Retrieve the reviews left on a transaction
export async function getTransactionReviews(transactionId) {
  const response = await httpClient.get(
    `/transactions/${transactionId}/reviews`
  );

  return response.data.reviews;
}

// Retrieve the reviews a user has received and their rating summary
export async function getUserReviews(userId) {
  const response = await httpClient.get(
    `/profiles/${encodeURIComponent(userId)}/reviews`
  );

  return response.data;
}

// Change the rating or comment of your own review
export async function updateReview(reviewId, { rating, comment }) {
  const response = await httpClient.patch(
    `/reviews/${reviewId}`,
    { rating, comment }
  );

  return response.data.review;
}

// Delete your own review
export async function deleteReview(reviewId) {
  await httpClient.delete(`/reviews/${reviewId}`);
}
