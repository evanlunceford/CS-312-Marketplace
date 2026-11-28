import { useId, useState } from "react";
import { getErrorMessage } from "../api/httpClient.js";
import "../styles/components/ReviewForm.css";

const RATING_LABELS = ["Poor", "Fair", "Good", "Very good", "Excellent"];
const MAX_COMMENT_LENGTH = 1000;

// Rate the other person in a transaction. Used both to leave a new review and to edit one.
// onSubmit({ rating, comment }) and onDelete() may throw; the error is shown and the
// typed values are kept so nothing has to be re-entered.
export default function ReviewForm({
  title,
  initialRating = 0,
  initialComment = "",
  submitLabel,
  onSubmit,
  onCancel,
  onDelete
}) {
  const formId = useId();
  const [rating, setRating] = useState(initialRating);
  const [comment, setComment] = useState(initialComment);
  const [errorMessage, setErrorMessage] = useState("");
  const [pendingAction, setPendingAction] = useState("");

  const isBusy = pendingAction !== "";

  async function handleSubmit(event) {
    event.preventDefault();

    if (rating < 1) {
      setErrorMessage("Failed to save review: choose a rating from 1 to 5 stars");
      return;
    }

    setErrorMessage("");
    setPendingAction("save");

    try {
      await onSubmit({ rating, comment });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setPendingAction("");
    }
  }

  async function handleDelete() {
    setErrorMessage("");
    setPendingAction("delete");

    try {
      await onDelete();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setPendingAction("");
    }
  }

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <h3 className="review-form-title">{title}</h3>

      {errorMessage && (
        <p className="review-form-error" role="alert">
          {errorMessage}
        </p>
      )}

      <fieldset className="review-form-rating" disabled={isBusy}>
        <legend className="review-form-label">Rating</legend>

        <div className="review-form-stars">
          {RATING_LABELS.map((ratingLabel, index) => {
            const starValue = index + 1;
            const inputId = `${formId}-star-${starValue}`;
            const isFilled = starValue <= rating;

            return (
              <span key={starValue} className="review-form-star">
                <input
                  id={inputId}
                  className="review-form-star-input"
                  type="radio"
                  name={`${formId}-rating`}
                  value={starValue}
                  checked={rating === starValue}
                  onChange={() => setRating(starValue)}
                />
                <label
                  htmlFor={inputId}
                  className={
                    isFilled
                      ? "review-form-star-label review-form-star-label-filled"
                      : "review-form-star-label"
                  }
                >
                  <span aria-hidden="true">{isFilled ? "★" : "☆"}</span>
                  <span className="review-form-visually-hidden">
                    {starValue} {starValue === 1 ? "star" : "stars"}, {ratingLabel}
                  </span>
                </label>
              </span>
            );
          })}

          <span className="review-form-rating-text" aria-hidden="true">
            {rating > 0
              ? `${rating} of 5, ${RATING_LABELS[rating - 1]}`
              : "Not rated yet"}
          </span>
        </div>
      </fieldset>

      <label className="review-form-label" htmlFor={`${formId}-comment`}>
        Comment <span className="review-form-optional">(optional)</span>
      </label>
      <textarea
        id={`${formId}-comment`}
        className="review-form-comment"
        value={comment}
        maxLength={MAX_COMMENT_LENGTH}
        rows={3}
        disabled={isBusy}
        onChange={(event) => setComment(event.target.value)}
      />
      <p className="review-form-count">
        {comment.length}/{MAX_COMMENT_LENGTH} characters
      </p>

      <div className="review-form-actions">
        <button
          type="submit"
          className="review-form-button-primary"
          disabled={isBusy}
        >
          {pendingAction === "save" ? "Saving..." : submitLabel}
        </button>

        <button
          type="button"
          className="review-form-button-secondary"
          disabled={isBusy}
          onClick={onCancel}
        >
          Cancel
        </button>

        {onDelete && (
          <button
            type="button"
            className="review-form-button-danger"
            disabled={isBusy}
            onClick={handleDelete}
          >
            {pendingAction === "delete" ? "Deleting..." : "Delete review"}
          </button>
        )}
      </div>
    </form>
  );
}
