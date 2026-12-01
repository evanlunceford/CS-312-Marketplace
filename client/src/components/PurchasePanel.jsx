import { useState } from "react";
import { Link } from "react-router";
import { purchaseListing } from "../api/transactionApi.js";
import { getErrorMessage } from "../api/httpClient.js";

export default function PurchasePanel({
  listing,
  onPurchased
}) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [transaction, setTransaction] = useState(null);
  const [error, setError] = useState("");

  const price = Number(listing.price).toLocaleString(
    "en-US",
    {
      style: "currency",
      currency: "USD"
    }
  );

  // Complete the simulated purchase
  async function handlePurchase() {
    if (isPurchasing || listing.status !== "active") {
      return;
    }

    setIsPurchasing(true);
    setError("");

    try {
      const result = await purchaseListing(listing.id);

      setTransaction(result);
      setIsConfirming(false);

      onPurchased(result);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setIsPurchasing(false);
    }
  }

  if (transaction) {
    return (
      <section className="listing-purchase-success">
        <h2>Purchase successful!</h2>

        <p>
          You purchased {listing.title} for{" "}
          {Number(transaction.salePrice).toLocaleString(
            "en-US",
            {
              style: "currency",
              currency: "USD"
            }
          )}.
        </p>

        <p>Transaction #{transaction.id}</p>

        <p>
          You can view your purchase and leave a review
          for the seller from your profile.
        </p>

        <Link
          to="/profile?tab=purchases"
          className="listing-button"
        >
          View purchase history
        </Link>
      </section>
    );
  }

  if (listing.status !== "active") {
    return (
      <p className="listing-action-hint">
        This item is no longer available for purchase.
      </p>
    );
  }

  return (
    <section className="listing-purchase-panel">
      {!isConfirming ? (
        <>
          <button
            type="button"
            className="listing-button listing-buy-button"
            onClick={() => setIsConfirming(true)}
          >
            Buy Now — {price}
          </button>

          <p className="listing-action-hint">
            Simulated purchase. No real payment required.
          </p>
        </>
      ) : (
        <div className="listing-purchase-confirmation">
          <h2>Confirm purchase</h2>

          <p>
            Are you sure you want to purchase{" "}
            <strong>{listing.title}</strong> for{" "}
            <strong>{price}</strong>?
          </p>

          <p className="listing-action-hint">
            This will mark the listing as sold and create
            a transaction in your purchase history.
            No real money will be transferred.
          </p>

          <div className="listing-action-buttons">
            <button
              type="button"
              className="listing-button"
              onClick={handlePurchase}
              disabled={isPurchasing}
            >
              {isPurchasing
                ? "Purchasing..."
                : "Confirm purchase"}
            </button>

            <button
              type="button"
              className="listing-button listing-button-secondary"
              onClick={() => {
                setIsConfirming(false);
                setError("");
              }}
              disabled={isPurchasing}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="listing-detail-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}