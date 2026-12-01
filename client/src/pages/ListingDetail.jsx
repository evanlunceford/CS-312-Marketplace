import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { listingApi } from "../api/listingApi.js";
import { getErrorMessage } from "../api/httpClient.js";
import CommentSection from "../components/CommentSection.jsx";
import PurchasePanel from "../components/PurchasePanel.jsx";
import ListingOwnerControls from "../components/ListingOwnerControls.jsx";
import "../styles/pages/ListingDetail.css";
import SellerRating from "../components/SellerRating.jsx";

export default function ListingDetail() {
  const { id } = useParams();

  return <ListingDetailContent key={id} id={id} />;
}

function ListingDetailContent({ id }) {
  const { currentUser } = useAuth();

  const [listing, setListing] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [failedImage, setFailedImage] = useState(null);
  const [error, setError] = useState("");

  // Retrieve the selected listing
  useEffect(() => {
    let cancelled = false;

    async function loadListing() {
      try {
        const response = await listingApi.getById(id);

        if (!cancelled) {
          setListing(response.data);
        }
      } catch (error) {
        if (!cancelled) {
          setError(getErrorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadListing();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Merge updated listing fields into the current listing
  function handleUpdated(updatedListing) {
    setListing(previous => ({
      ...previous,
      ...updatedListing
    }));

    setFailedImage(null);
  }

  // Update the listing after a successful transaction
  function handleSold(transaction) {
    setListing(previous => ({
      ...previous,
      status: "sold",
      price: transaction.salePrice
    }));
  }

  const isOwner =
    listing &&
    currentUser?.userId === listing.user_id;

  const isActive = listing?.status === "active";

  const hasImage =
    listing?.image_path &&
    failedImage !== listing.image_path;

  return (
    <main className="listing-detail-page">
      <Link
        to="/listings"
        className="listing-detail-back"
      >
        ← Back to marketplace
      </Link>

      {isLoading && (
        <p role="status">Loading listing...</p>
      )}

      {error && (
        <p className="listing-detail-error" role="alert">
          {error}
        </p>
      )}

      {listing && (
        <>
          <section className="listing-detail-product">
            <div className="listing-detail-media">
              {hasImage ? (
                <img
                  src={listing.image_path}
                  alt={listing.title}
                  onError={() =>
                    setFailedImage(listing.image_path)
                  }
                />
              ) : (
                <div className="listing-detail-placeholder">
                  No image available
                </div>
              )}
            </div>

            <div className="listing-detail-info">
              <span className="listing-detail-category">
                {listing.category}
              </span>

              <h1>{listing.title}</h1>

              <p className="listing-detail-price">
                {Number(listing.price).toLocaleString(
                  "en-US",
                  {
                    style: "currency",
                    currency: "USD"
                  }
                )}
              </p>

              <span
                className={`listing-detail-status ${
                  isActive
                    ? "listing-detail-status-active"
                    : "listing-detail-status-inactive"
                }`}
              >
                {isActive
                  ? "Available for purchase"
                  : listing.status}
              </span>

              <h2>Description</h2>

              <p className="listing-detail-description">
                {listing.description}
              </p>

              {!isOwner && (
                <PurchasePanel
                  listing={listing}
                  onPurchased={handleSold}
                />
              )}

              {isOwner && (
                <p className="listing-action-hint">
                  This is your listing.
                </p>
              )}

              <div className="listing-detail-seller">
                <h2>Seller</h2>

                <Link
                  to={
                    isOwner
                      ? "/profile"
                      : `/profiles/${encodeURIComponent(listing.user_id)}`
                  }
                >
                  {listing.seller_name || listing.user_id}
                </Link>

                <p>@{listing.user_id}</p>

                <SellerRating
                    rating={listing.seller_rating}
                    count={listing.seller_review_count}
                />

                <Link
                    to={
                        isOwner
                            ? "/profile?tab=reviews"
                            : `/profiles/${encodeURIComponent(listing.user_id)}?tab=reviews`
                    }
                >
                  View profile and reviews →
                </Link>
              </div>
            </div>
          </section>

          {isOwner && (
            <ListingOwnerControls
              listing={listing}
              onUpdated={handleUpdated}
              onSold={handleSold}
            />
          )}

          <CommentSection
            listingId={listing.id}
            sellerId={listing.user_id}
            isActive={isActive}
          />
        </>
      )}
    </main>
  );
}