import { useState } from "react";
import { useNavigate, Link } from "react-router";
import { listingApi } from "../api/listingApi.js";
import { createTransaction } from "../api/transactionApi.js";
import { getErrorMessage } from "../api/httpClient.js";
import EditListingForm from "./EditListingForm.jsx";
import ImageUpload from "./ImageUpload.jsx";

export default function ListingOwnerControls({
  listing,
  onUpdated,
  onSold
}) {
  const navigate = useNavigate();

  const [activePanel, setActivePanel] = useState("");
  const [buyerId, setBuyerId] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Open or close a management panel
  function togglePanel(panel) {
    setError("");
    setSuccess("");

    setActivePanel(previous =>
      previous === panel ? "" : panel
    );
  }

  // Apply an edited listing
  function handleUpdated(updatedListing) {
    onUpdated(updatedListing);
    setActivePanel("");
    setSuccess("Listing updated successfully.");
  }

  // Delete the current listing
  async function handleDelete() {
    if (isBusy) return;

    const confirmed = window.confirm(
      `Delete "${listing.title}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setIsBusy(true);
    setError("");

    try {
      await listingApi.delete(listing.id);

      navigate("/listings", { replace: true });
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  // Record a sale arranged by the seller
  async function handleRecordSale(event) {
    event.preventDefault();

    if (isBusy) return;

    const confirmed = window.confirm(
      `Record the sale of "${listing.title}" to @${buyerId.trim()}?`
    );

    if (!confirmed) return;

    setIsBusy(true);
    setError("");

    try {
      const transaction = await createTransaction({
        listingId: listing.id,
        buyerId: buyerId.trim()
      });

      onSold(transaction);

      setActivePanel("");
      setBuyerId("");
      setSuccess("Sale recorded successfully.");
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <section className="listing-owner-panel">
      <h2>Manage your listing</h2>

      {success && (
        <p className="listing-detail-success" role="status">
          {success}
        </p>
      )}

      {error && (
        <p className="listing-detail-error" role="alert">
          {error}
        </p>
      )}

      {listing.status !== "active" ? (
        <>
          <p>
            This listing is no longer active and cannot
            be edited or deleted.
          </p>

          <Link
            to="/profile?tab=sales"
            className="listing-button"
          >
            View sales history
          </Link>
        </>
      ) : (
        <>
          <div className="listing-action-buttons">
            <button
              type="button"
              className="listing-button"
              onClick={() => togglePanel("edit")}
              disabled={isBusy}
            >
              Edit listing
            </button>

            <button
              type="button"
              className="listing-button listing-button-secondary"
              onClick={() => togglePanel("image")}
              disabled={isBusy}
            >
              Change image
            </button>

            <button
              type="button"
              className="listing-button listing-button-secondary"
              onClick={() => togglePanel("sale")}
              disabled={isBusy}
            >
              Record sale
            </button>

            <button
              type="button"
              className="listing-button listing-button-danger"
              onClick={handleDelete}
              disabled={isBusy || Boolean(activePanel)}
            >
              Delete listing
            </button>
          </div>

          {activePanel === "edit" && (
            <EditListingForm
              listing={listing}
              onUpdated={handleUpdated}
              onCancel={() => setActivePanel("")}
            />
          )}

          {activePanel === "image" && (
            <ImageUpload
              listingId={listing.id}
              onUpdated={onUpdated}
              disabled={isBusy}
            />
          )}

          {activePanel === "sale" && (
            <form
              className="listing-action-form"
              onSubmit={handleRecordSale}
            >
              <h3>Record a sale</h3>

              <p className="listing-action-hint">
                Use this option if you have already
                arranged a sale with another marketplace
                user.
              </p>

              <label htmlFor="sale-buyer">
                Buyer's username
              </label>

              <input
                id="sale-buyer"
                value={buyerId}
                onChange={event =>
                  setBuyerId(event.target.value)
                }
                placeholder="Enter buyer's username"
                pattern="[A-Za-z0-9_]{3,30}"
                minLength={3}
                maxLength={30}
                disabled={isBusy}
                required
              />

              <button
                type="submit"
                className="listing-button"
                disabled={isBusy}
              >
                {isBusy ? "Recording..." : "Complete sale"}
              </button>
            </form>
          )}
        </>
      )}
    </section>
  );
}