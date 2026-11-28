import { useEffect, useState } from "react";
import { Link } from "react-router";
import { getErrorMessage } from "../api/httpClient.js";
import * as reviewApi from "../api/reviewApi.js";
import StarRating from "./StarRating.jsx";
import "../styles/components/ReviewList.css";

function formatDate(date) {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

// Reviews a user has received from the people they bought from or sold to.
export default function ReviewList({ userId, emptyMessage }) {
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    reviewApi
      .getUserReviews(userId)
      .then((data) => {
        if (!cancelled) setReviews(data.reviews);
      })
      .catch((error) => {
        if (!cancelled) setErrorMessage(getErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (isLoading) {
    return <p className="review-list-message" role="status">Loading reviews...</p>;
  }

  if (errorMessage) {
    return <p className="review-list-error" role="alert">{errorMessage}</p>;
  }

  if (reviews.length === 0) {
    return <p className="review-list-message">{emptyMessage}</p>;
  }

  return (
    <ul className="review-list">
      {reviews.map((review) => (
        <li key={review.id} className="review-list-item">
          <div className="review-list-header">
            <StarRating value={review.rating} />
            <span className="review-list-role">
              As {review.revieweeRole}
            </span>
          </div>

          {review.comment && (
            <p className="review-list-comment">{review.comment}</p>
          )}

          <p className="review-list-meta">
            <Link to={`/profiles/${review.reviewerId}`}>{review.reviewerName}</Link>
            {" · "}
            <Link to={`/listings/${review.listingId}`}>{review.listingTitle}</Link>
            {" · "}
            <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
          </p>
        </li>
      ))}
    </ul>
  );
}
