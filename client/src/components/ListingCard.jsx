import { useState } from "react";
import { Link } from "react-router";
import "../styles/components/ListingCard.css";
import SellerRating from "./SellerRating.jsx";

export default function ListingCard({ listing }) {
  const [failedImage, setFailedImage] = useState(null);

  const hasImage =
    listing.image_path &&
    failedImage !== listing.image_path;

  const price = Number(listing.price).toLocaleString(
    "en-US",
    {
      style: "currency",
      currency: "USD"
    }
  );

  return (
    <article className="listing-card">
      <Link
        to={`/listings/${listing.id}`}
        className="listing-card-image-link"
        aria-label={`View ${listing.title}`}
      >
        {hasImage ? (
          <img
            className="listing-card-image"
            src={listing.image_path}
            alt={listing.title}
            loading="lazy"
            onError={() => setFailedImage(listing.image_path)}
          />
        ) : (
          <div className="listing-card-placeholder">
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="m21 15-5-5L5 21" />
            </svg>
            <span>No image available</span>
          </div>
        )}

        <span
          className={`listing-card-status ${
            listing.status === "active"
              ? "listing-card-status-active"
              : "listing-card-status-inactive"
          }`}
        >
          {listing.status === "active"
            ? "Available"
            : listing.status}
        </span>
      </Link>

      <div className="listing-card-content">
        <span className="listing-card-category">
          {listing.category}
        </span>

        <Link
          to={`/listings/${listing.id}`}
          className="listing-card-title"
        >
          {listing.title}
        </Link>

        <p className="listing-card-price">{price}</p>

        <p className="listing-card-description">
          {listing.description}
        </p>

        <div className="listing-card-seller">
            <span>Listed by </span>

            <Link to={`/profiles/${encodeURIComponent(listing.user_id)}`}>
                {listing.seller_name || listing.user_id}
            </Link>

            <SellerRating
                rating={listing.seller_rating}
                count={listing.seller_review_count}
                compact
            />
        </div>

        <Link
          to={`/listings/${listing.id}`}
          className="listing-card-view"
        >
          View listing →
        </Link>
      </div>
    </article>
  );
}