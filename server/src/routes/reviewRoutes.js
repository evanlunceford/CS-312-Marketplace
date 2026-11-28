import { Router } from "express";
import * as reviewController from "../controllers/reviewController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

// Mounted at /api, so these paths sit beside the transaction and profile routes.
export const reviewRoutes = Router();

// Leave a review for the other participant of a transaction
reviewRoutes.post(
  "/transactions/:transactionId/reviews",
  requireAuth,
  reviewController.createReview
);

// Retrieve the reviews left on a transaction
reviewRoutes.get(
  "/transactions/:transactionId/reviews",
  requireAuth,
  reviewController.getTransactionReviews
);

// Retrieve the reviews a user has received, with their average ratings
reviewRoutes.get(
  "/profiles/:userId/reviews",
  requireAuth,
  reviewController.getUserReviews
);

// Edit your own review
reviewRoutes.patch(
  "/reviews/:reviewId",
  requireAuth,
  reviewController.updateReview
);

// Delete your own review
reviewRoutes.delete(
  "/reviews/:reviewId",
  requireAuth,
  reviewController.deleteReview
);
