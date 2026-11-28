import "../styles/components/StarRating.css";

const STAR_COUNT = 5;

// Read-only row of five stars. Filled and outline stars have different shapes,
// so the rating reads without relying on color.
export default function StarRating({ value }) {
  // Round halves down so a 4.5 average never looks like a perfect 5
  const filledStars = Math.ceil((value ?? 0) - 0.5);

  return (
    <span
      className="star-rating"
      role="img"
      aria-label={`Rated ${value} out of ${STAR_COUNT}`}
    >
      {Array.from({ length: STAR_COUNT }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={
            index < filledStars
              ? "star-rating-star star-rating-star-filled"
              : "star-rating-star"
          }
        >
          {index < filledStars ? "★" : "☆"}
        </span>
      ))}
    </span>
  );
}
