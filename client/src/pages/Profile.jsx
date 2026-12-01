import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../api/httpClient.js";
import * as profileApi from "../api/profileApi.js";
import * as transactionApi from "../api/transactionApi.js";
import * as reviewApi from "../api/reviewApi.js";
import StarRating from "../components/StarRating.jsx";
import ReviewForm from "../components/ReviewForm.jsx";
import ReviewList from "../components/ReviewList.jsx";
import "../styles/pages/Profile.css";

// Format a date for display
function formatDate(date) {
  if (!date) {
    return "";
  }

  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}

// Format a price for display
function formatPrice(price) {
  return Number(price).toLocaleString("en-US", {
    style: "currency",
    currency: "USD"
  });
}

// Generate initials from a display name
function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

// Listing photo that falls back to a placeholder when there is no image or it fails to load
function ListingThumbnail({ imagePath, title }) {
  const [hasFailed, setHasFailed] = useState(false);

  if (!imagePath || hasFailed) {
    return (
      <div className="profile-listing-placeholder">
        {hasFailed ? "Image unavailable" : "No photo"}
      </div>
    );
  }

  return (
    <img
      src={imagePath}
      alt={title}
      className="profile-listing-image"
      loading="lazy"
      onError={() => setHasFailed(true)}
    />
  );
}

// One rating figure in the stats row: the average, its stars and how many reviews it is based on
function RatingStat({ label, average, count }) {
  return (
    <div className="profile-stat">
      <strong>{count > 0 ? average.toFixed(1) : "–"}</strong>
      <span>{label}</span>
      {count > 0 ? (
        <span className="profile-rating-detail">
          <StarRating value={average} />
          {count} {count === 1 ? "review" : "reviews"}
        </span>
      ) : (
        <span className="profile-rating-detail">No reviews yet</span>
      )}
    </div>
  );
}

// Lets the signed-in user review the other person in one of their transactions,
// or edit and delete the review they already left.
function TransactionReview({ transaction, isSale, onReviewChange }) {
  const [mode, setMode] = useState("closed");
  const [existingReview, setExistingReview] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  const otherPartyName = isSale ? transaction.buyerName : transaction.sellerName;
  const otherPartyRole = isSale ? "buyer" : "seller";
  const hasReviewed = transaction.myReviewId != null;

  async function openForm() {
    setErrorMessage("");
    setStatusMessage("");

    if (!hasReviewed) {
      setExistingReview(null);
      setMode("open");
      return;
    }

    // Load the review being edited so its rating and comment can be prefilled
    setMode("loading");

    try {
      const reviews = await reviewApi.getTransactionReviews(transaction.id);
      const ownReview = reviews.find((review) => review.id === transaction.myReviewId);

      if (!ownReview) {
        throw new Error("your review could not be found");
      }

      setExistingReview(ownReview);
      setMode("open");
    } catch (error) {
      setErrorMessage(
        error.response ? getErrorMessage(error) : `Failed to load review: ${error.message}`
      );
      setMode("closed");
    }
  }

  async function handleSubmit({ rating, comment }) {
    if (existingReview) {
      await reviewApi.updateReview(existingReview.id, { rating, comment });
      setStatusMessage("Review updated.");
    } else {
      const review = await reviewApi.createReview(transaction.id, { rating, comment });
      onReviewChange(transaction.id, review.id);
      setStatusMessage("Review posted.");
    }

    setMode("closed");
  }

  async function handleDelete() {
    await reviewApi.deleteReview(existingReview.id);
    onReviewChange(transaction.id, null);
    setExistingReview(null);
    setStatusMessage("Review deleted.");
    setMode("closed");
  }

  if (mode === "open") {
    return (
      <ReviewForm
        title={`Review ${otherPartyName} as a ${otherPartyRole}`}
        initialRating={existingReview?.rating}
        initialComment={existingReview?.comment}
        submitLabel={existingReview ? "Save review" : "Post review"}
        onSubmit={handleSubmit}
        onCancel={() => setMode("closed")}
        onDelete={existingReview ? handleDelete : undefined}
      />
    );
  }

  return (
    <div className="profile-transaction-review">
      {hasReviewed && (
        <span className="profile-muted">You reviewed this {isSale ? "sale" : "purchase"}.</span>
      )}

      <button
        type="button"
        className="profile-button-secondary profile-button-small"
        disabled={mode === "loading"}
        onClick={openForm}
      >
        {mode === "loading"
          ? "Loading review..."
          : hasReviewed
            ? "Edit review"
            : `Review ${otherPartyName}`}
      </button>

      {statusMessage && (
        <span className="profile-success" role="status">{statusMessage}</span>
      )}

      {errorMessage && (
        <span className="profile-error" role="alert">{errorMessage}</span>
      )}
    </div>
  );
}

export default function Profile() {
  const { userId } = useParams();
  const { currentUser } = useAuth();

  const isOwnProfile =
    !userId ||
    userId.toLowerCase() ===
      currentUser.userId.toLowerCase();

  return (
    <ProfileContent
      key={`${currentUser.userId}:${userId ?? "me"}`}
      userId={userId}
      currentUser={currentUser}
      isOwnProfile={isOwnProfile}
    />
  );
}

function ProfileContent({
  userId,
  currentUser,
  isOwnProfile
}) {
  const [profile, setProfile] = useState(null);
  const [transactions, setTransactions] = useState([]);

  const [searchParams, setSearchParams] = useSearchParams();

  const requestedTab = searchParams.get("tab");

  const allowedTabs = isOwnProfile
    ? ["listings", "purchases", "sales", "reviews"]
    : ["listings", "reviews"];

  const activeTab = allowedTabs.includes(requestedTab)
    ? requestedTab
    : "listings";

  // Update the selected profile tab
  function setActiveTab(tab) {
    setSearchParams(previous => {
      const updated = new URLSearchParams(previous);

      updated.set("tab", tab);

      return updated;
    });
  }
  const [listingFilter, setListingFilter] = useState("all");

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [error, setError] = useState("");
  const [transactionError, setTransactionError] =
    useState("");
  const [isLoadingTransactions, setIsLoadingTransactions] =
    useState(isOwnProfile);
  const [success, setSuccess] = useState("");

  // Load the requested profile
  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setIsLoading(true);
      setError("");

      try {
        const data = isOwnProfile
          ? await profileApi.getOwnProfile()
          : await profileApi.getProfile(userId);

        if (cancelled) {
          return;
        }

        setProfile(data);
        setName(data.name);
        setBio(data.bio ?? "");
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

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [userId, isOwnProfile]);

  // Load private transaction history
  useEffect(() => {
    let cancelled = false;

    async function loadTransactions() {
      if (!isOwnProfile) {
        return;
      }

      try {
        const data =
          await transactionApi.getOwnTransactions();

        if (!cancelled) {
          setTransactions(data);
        }
      } catch (error) {
        if (!cancelled) {
          setTransactionError(getErrorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setIsLoadingTransactions(false);
        }
      }
    }

    loadTransactions();

    return () => {
      cancelled = true;
    };
  }, [isOwnProfile]);

  // Save profile changes
  async function handleSave(event) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setIsSaving(true);

    try {
      const updatedProfile =
        await profileApi.updateProfile({
          name,
          bio
        });

      setProfile(updatedProfile);
      setName(updatedProfile.name);
      setBio(updatedProfile.bio);
      setIsEditing(false);

      setSuccess("Profile updated successfully.");
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  // Cancel profile editing
  function handleCancel() {
    setName(profile.name);
    setBio(profile.bio ?? "");
    setIsEditing(false);
    setError("");
  }

  if (isLoading) {
    return (
      <main className="profile-page">
        <p>Loading profile...</p>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="profile-page">
        <Link to="/">Back to marketplace</Link>
        <p className="profile-error">
          {error || "Profile could not be loaded."}
        </p>
      </main>
    );
  }

  const listings = profile.listings ?? [];
  const ratings = profile.ratings ?? {};

  // Remember which transactions the user has reviewed after posting or deleting
  function handleReviewChange(transactionId, reviewId) {
    setTransactions((current) =>
      current.map((transaction) =>
        transaction.id === transactionId
          ? { ...transaction, myReviewId: reviewId }
          : transaction
      )
    );
  }

  const sales = transactions.filter(
    (transaction) =>
      transaction.sellerId === currentUser.userId
  );

  const purchases = transactions.filter(
    (transaction) =>
      transaction.buyerId === currentUser.userId
  );

  // Determine which tabs the current user can access
const tabs = [
  {
    id: "listings",
    label: "Listings",
    count: listings.length
  },

  ...(isOwnProfile
    ? [
        {
          id: "purchases",
          label: "Purchases",
          count: purchases.length
        },
        {
          id: "sales",
          label: "Sales",
          count: sales.length
        }
      ]
    : []),

  {
    id: "reviews",
    label: "Reviews",
    count: ratings.reviewCount ?? 0
  }
];

// Filter the displayed listings
const filteredListings = listings.filter(
  listing =>
    listingFilter === "all" ||
    listing.status === listingFilter
);

// Select the appropriate transaction history
const visibleTransactions =
  activeTab === "sales" ? sales : purchases;

  return (
    <main className="profile-page">
      <nav className="profile-navigation">
        <Link to="/">Back to marketplace</Link>

        {!isOwnProfile && (
          <Link to="/profile">My profile</Link>
        )}
      </nav>

      {error && (
        <p className="profile-error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="profile-success" role="status">
          {success}
        </p>
      )}

      <section className="profile-card">
        <div className="profile-header">
          <div className="profile-avatar">
            {getInitials(profile.name)}
          </div>

          <div className="profile-identity">
            <h1>{profile.name}</h1>

            <p className="profile-username">
              @{profile.userId}
            </p>

            <p className="profile-muted">
              Member since {formatDate(profile.createdAt)}
            </p>
          </div>

          {isOwnProfile && !isEditing && (
            <button
              type="button"
              className="profile-button"
              onClick={() => {
                setIsEditing(true);
                setSuccess("");
                setError("");
              }}
            >
              Edit Profile
            </button>
          )}
        </div>

        {isEditing ? (
          <form
            className="profile-form"
            onSubmit={handleSave}
          >
            <label htmlFor="profile-name">
              Display name
            </label>

            <input
              id="profile-name"
              type="text"
              value={name}
              maxLength={100}
              required
              disabled={isSaving}
              onChange={(event) =>
                setName(event.target.value)
              }
            />

            <label htmlFor="profile-bio">
              Bio <span className="profile-optional">(optional)</span>
            </label>

            <textarea
              id="profile-bio"
              value={bio}
              maxLength={1000}
              rows={5}
              disabled={isSaving}
              onChange={(event) =>
                setBio(event.target.value)
              }
            />

            <p className="profile-muted">
              {bio.length}/1000 characters
            </p>

            <div className="profile-actions">
              <button
                type="submit"
                className="profile-button"
                disabled={isSaving}
              >
                {isSaving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                className="profile-button-secondary"
                disabled={isSaving}
                onClick={handleCancel}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="profile-about">
            <h2>About</h2>

            {profile.bio ? (
              <p className="profile-bio">{profile.bio}</p>
            ) : (
              <p className="profile-muted">
                {isOwnProfile
                  ? "You haven't written a bio yet. Use Edit Profile to tell buyers what you sell and where you meet up."
                  : `${profile.name} hasn't written a bio yet.`}
              </p>
            )}
          </div>
        )}

        <div className="profile-stats">
          <div className="profile-stat">
            <strong>{listings.length}</strong>
            <span>Listings</span>
          </div>

          <RatingStat
            label="Seller rating"
            average={ratings.sellerAverageRating}
            count={ratings.sellerReviewCount ?? 0}
          />

          <RatingStat
            label="Buyer rating"
            average={ratings.buyerAverageRating}
            count={ratings.buyerReviewCount ?? 0}
          />

          {isOwnProfile && !transactionError && !isLoadingTransactions && (
            <>
              <div className="profile-stat">
                <strong>{sales.length}</strong>
                <span>Sales</span>
              </div>

              <div className="profile-stat">
                <strong>{purchases.length}</strong>
                <span>Purchases</span>
              </div>
            </>
          )}
        </div>
      </section>
      <nav
  className="profile-tabs"
  aria-label="Profile sections"
>
  {tabs.map(tab => (
    <button
      key={tab.id}
      type="button"
      className={`profile-tab ${
        activeTab === tab.id
          ? "profile-tab-active"
          : ""
      }`}
      aria-pressed={activeTab === tab.id}
      onClick={() => setActiveTab(tab.id)}
    >
      {tab.label}

      <span className="profile-tab-count">
        {tab.count}
      </span>
    </button>
  ))}
</nav>
      {activeTab === "listings" && (
  <section className="profile-card">
    <div className="profile-section-header">
      <h2>
        {isOwnProfile
          ? "My Listings"
          : `${profile.name}'s Listings`}
      </h2>

      {isOwnProfile && (
        <Link
          to="/listings/new"
          className="profile-button"
        >
          + New listing
        </Link>
      )}
    </div>

    <div className="profile-listing-filters">
      <label htmlFor="profile-listing-filter">
        Availability
      </label>

      <select
        id="profile-listing-filter"
        value={listingFilter}
        onChange={event =>
          setListingFilter(event.target.value)
        }
      >
        <option value="all">All listings</option>
        <option value="active">Available</option>
        <option value="sold">Sold</option>
      </select>
    </div>

    {filteredListings.length === 0 ? (
      <div className="profile-empty">
        <h3>No listings to display</h3>

        <p className="profile-muted">
          {isOwnProfile
            ? "Create a listing or change your filter."
            : "This user has no matching listings."}
        </p>

        {isOwnProfile && (
          <Link
            to="/listings/new"
            className="profile-button"
          >
            Sell an item
          </Link>
        )}
      </div>
    ) : (
      <div className="profile-listings">
        {filteredListings.map(listing => (
          <Link
            key={listing.id}
            to={`/listings/${listing.id}`}
            className="profile-listing"
          >
            <ListingThumbnail
              imagePath={listing.image_path}
              title={listing.title}
            />

            <div className="profile-listing-content">
              <h3>{listing.title}</h3>

              <p className="profile-listing-price">
                {formatPrice(listing.price)}
              </p>

              <p className="profile-muted">
                {listing.category}
              </p>

              <span
                className={
                  listing.status === "active"
                    ? "profile-status-active"
                    : "profile-status-other"
                }
              >
                {listing.status === "active"
                  ? "Available"
                  : listing.status}
              </span>
            </div>
          </Link>
        ))}
      </div>
    )}
  </section>
)}

      {activeTab === "reviews" && (
  <section className="profile-card">
    <div className="profile-section-header">
      <h2>Reviews received</h2>

      <span className="profile-muted">
        {ratings.reviewCount ?? 0} reviews
      </span>
    </div>

    <div className="profile-review-overview">
      <RatingStat
        label="Overall rating"
        average={ratings.averageRating}
        count={ratings.reviewCount ?? 0}
      />

      <RatingStat
        label="Seller rating"
        average={ratings.sellerAverageRating}
        count={ratings.sellerReviewCount ?? 0}
      />

      <RatingStat
        label="Buyer rating"
        average={ratings.buyerAverageRating}
        count={ratings.buyerReviewCount ?? 0}
      />
    </div>

    <ReviewList
      userId={profile.userId}
      emptyMessage={
        isOwnProfile
          ? "No reviews yet. People you buy from or sell to can review you after a sale."
          : `${profile.name} has no reviews yet.`
      }
    />
  </section>
)}

      {isOwnProfile &&
  (activeTab === "purchases" ||
    activeTab === "sales") && (
    <section className="profile-card">
      <div className="profile-section-header">
        <h2>
          {activeTab === "sales"
            ? "My Sales"
            : "My Purchases"}
        </h2>

        {!isLoadingTransactions && !transactionError && (
          <span className="profile-muted">
            {visibleTransactions.length} completed
          </span>
        )}
      </div>

      {isLoadingTransactions ? (
        <p className="profile-muted" role="status">
          Loading transactions...
        </p>
      ) : transactionError ? (
        <p className="profile-error" role="alert">
          {transactionError}
        </p>
      ) : visibleTransactions.length === 0 ? (
        <div className="profile-empty">
          <h3>
            {activeTab === "sales"
              ? "No completed sales"
              : "No completed purchases"}
          </h3>

          <p className="profile-muted">
            {activeTab === "sales"
              ? "Your completed sales will appear here."
              : "Items you purchase will appear here."}
          </p>

          <Link
            to={
              activeTab === "sales"
                ? "/listings/new"
                : "/listings"
            }
            className="profile-button"
          >
            {activeTab === "sales"
              ? "Sell an item"
              : "Browse marketplace"}
          </Link>
        </div>
      ) : (
        <>
          <div className="profile-transaction-total">
            <span>
              {activeTab === "sales"
                ? "Total sales value"
                : "Total purchase value"}
            </span>

            <strong>
              {formatPrice(
                visibleTransactions.reduce(
                  (total, transaction) =>
                    total + Number(transaction.salePrice),
                  0
                )
              )}
            </strong>

            <span className="profile-muted">
              Simulated transactions
            </span>
          </div>

          <div className="profile-transactions">
            {visibleTransactions.map(transaction => {
              const isSale =
                transaction.sellerId ===
                currentUser.userId;

              const otherUserId = isSale
                ? transaction.buyerId
                : transaction.sellerId;

              const otherUserName = isSale
                ? transaction.buyerName
                : transaction.sellerName;

              return (
                <div
                  className="profile-transaction"
                  key={transaction.id}
                >
                  <div className="profile-transaction-summary">
                    <div>
                      <span className="profile-transaction-completed">
                        Completed
                      </span>

                      <h3 className="profile-transaction-title">
                        <Link
                          to={`/listings/${transaction.listingId}`}
                        >
                          {transaction.listingTitle}
                        </Link>
                      </h3>

                      <p className="profile-muted">
                        {isSale
                          ? "Sold to "
                          : "Purchased from "}

                        <Link
                          to={`/profiles/${encodeURIComponent(otherUserId)}`}
                        >
                          {otherUserName}
                        </Link>
                      </p>

                      <p className="profile-muted">
                        {formatDate(transaction.createdAt)}
                      </p>

                      <p className="profile-muted">
                        Transaction #{transaction.id}
                      </p>
                    </div>

                    <div
                      className={
                        isSale
                          ? "profile-transaction-sale"
                          : "profile-transaction-purchase"
                      }
                    >
                      {isSale ? "+" : "-"}
                      {formatPrice(transaction.salePrice)}
                    </div>
                  </div>

                  <TransactionReview
                    transaction={transaction}
                    isSale={isSale}
                    onReviewChange={handleReviewChange}
                  />
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  )}
    </main>
  );
}