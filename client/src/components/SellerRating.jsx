import StarRating from "./StarRating.jsx";
import "../styles/components/SellerRating.css";

export default function SellerRating({
  rating,
  count = 0,
  compact = false
}) {
  const reviewCount = Number(count);

  if (
    reviewCount === 0 ||
    rating === null ||
    rating === undefined
  ) {
    return (
      <span className="seller-rating-unrated">
        No seller reviews yet
      </span>
    );
  }

  const average = Number(rating);

  return (
    <div className="seller-rating">
      {compact ? (
        <span
          className="seller-rating-star"
          aria-hidden="true"
        >
          ★
        </span>
      ) : (
        <StarRating value={average} />
      )}

      <strong>{average.toFixed(1)}</strong>

      <span className="seller-rating-count">
        ({reviewCount}{" "}
        {reviewCount === 1 ? "review" : "reviews"})
      </span>
    </div>
  );
}