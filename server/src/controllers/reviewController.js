import * as reviewService from "../services/reviewService.js";

// Leave a review on a transaction
export async function createReview(request, response) {
  const review = await reviewService.createReview(
    request.user.userId,
    request.params.transactionId,
    request.body
  );

  response.status(201).json({ review });
}

// Retrieve the reviews left on a transaction
export async function getTransactionReviews(request, response) {
  const reviews = await reviewService.getTransactionReviews(
    request.params.transactionId
  );

  response.json({ reviews });
}

// Retrieve the reviews a user has received
export async function getUserReviews(request, response) {
  const { reviews, summary } = await reviewService.getUserReviews(
    request.params.userId
  );

  response.json({ reviews, summary });
}

// Edit the signed-in user's review
export async function updateReview(request, response) {
  const review = await reviewService.updateReview(
    request.user.userId,
    request.params.reviewId,
    request.body
  );

  response.json({ review });
}

// Delete the signed-in user's review
export async function deleteReview(request, response) {
  await reviewService.deleteReview(
    request.user.userId,
    request.params.reviewId
  );

  response.status(204).end();
}
