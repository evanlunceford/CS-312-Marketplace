import { useEffect, useState } from "react";
import { Link } from "react-router";
import { getErrorMessage } from "../api/httpClient.js";
import * as commentApi from "../api/commentApi.js";
import { useAuth } from "../context/AuthContext.jsx";
import "../styles/components/CommentSection.css";

const MAX_COMMENT_LENGTH = 1000;

function formatDateTime(date) {
  return new Date(date).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

// Questions and offers on a listing. Drop it into the listing detail page:
//   <CommentSection listingId={listing.id} sellerId={listing.user_id} isActive={listing.status === "active"} />
export default function CommentSection({ listingId, sellerId, isActive = true }) {
  const { currentUser } = useAuth();
  const [comments, setComments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [content, setContent] = useState("");
  const [postError, setPostError] = useState("");
  const [isPosting, setIsPosting] = useState(false);

  const isSeller = currentUser?.userId === sellerId;

  useEffect(() => {
    let cancelled = false;

    commentApi
      .getComments(listingId)
      .then((data) => {
        if (!cancelled) setComments(data);
      })
      .catch((error) => {
        if (!cancelled) setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [listingId]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (content.trim() === "") {
      setPostError("Failed to post comment: write a question or reply before posting");
      return;
    }

    setPostError("");
    setIsPosting(true);

    try {
      const comment = await commentApi.createComment(listingId, content);
      setComments((current) => [...current, comment]);
      setContent("");
    } catch (error) {
      // Keep the typed comment so it can be posted again
      setPostError(getErrorMessage(error));
    } finally {
      setIsPosting(false);
    }
  }

  return (
    <section className="comment-section" aria-labelledby="comment-section-title">
      <h2 className="comment-section-title" id="comment-section-title">
        Questions and offers
        {!isLoading && !loadError && comments.length > 0 && (
          <span className="comment-section-count"> ({comments.length})</span>
        )}
      </h2>

      {isLoading ? (
        <p className="comment-section-message" role="status">Loading comments...</p>
      ) : loadError ? (
        <p className="comment-section-error" role="alert">{loadError}</p>
      ) : comments.length === 0 ? (
        <p className="comment-section-message">
          {isActive
            ? isSeller
              ? "No questions yet. Buyers' questions about your listing will show up here."
              : "No questions yet. Ask the seller about condition, pickup or price below."
            : "No one commented on this listing."}
        </p>
      ) : (
        <ol className="comment-section-list">
          {comments.map((comment) => (
            <li key={comment.id} className="comment-section-item">
              <p className="comment-section-meta">
                <Link className="comment-section-author" to={`/profiles/${comment.userId}`}>
                  {comment.authorName}
                </Link>
                {comment.userId === sellerId && (
                  <span className="comment-section-seller-tag">Seller</span>
                )}
                <time className="comment-section-time" dateTime={comment.createdAt}>
                  {formatDateTime(comment.createdAt)}
                </time>
              </p>
              <p className="comment-section-content">{comment.content}</p>
            </li>
          ))}
        </ol>
      )}

      {isActive ? (
        <form className="comment-section-form" onSubmit={handleSubmit} noValidate>
          <label className="comment-section-label" htmlFor={`comment-section-input-${listingId}`}>
            {isSeller ? "Reply to buyers" : "Ask a question or make an offer"}
          </label>
          <textarea
            id={`comment-section-input-${listingId}`}
            className={
              postError
                ? "comment-section-input comment-section-input-invalid"
                : "comment-section-input"
            }
            value={content}
            maxLength={MAX_COMMENT_LENGTH}
            rows={3}
            disabled={isPosting}
            aria-invalid={postError ? true : undefined}
            aria-describedby={postError ? `comment-section-error-${listingId}` : undefined}
            onChange={(event) => setContent(event.target.value)}
          />

          {postError && (
            <p
              className="comment-section-field-error"
              id={`comment-section-error-${listingId}`}
              role="alert"
            >
              {postError}
            </p>
          )}

          <div className="comment-section-form-footer">
            <span className="comment-section-counter">
              {content.length}/{MAX_COMMENT_LENGTH}
            </span>
            <button className="comment-section-button" type="submit" disabled={isPosting}>
              {isPosting ? "Posting..." : "Post comment"}
            </button>
          </div>
        </form>
      ) : (
        <p className="comment-section-closed">
          Comments are closed because this listing is no longer for sale.
        </p>
      )}
    </section>
  );
}
