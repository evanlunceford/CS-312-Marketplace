import { useState } from "react";
import { listingApi } from "../api/listingApi.js";
import { getErrorMessage } from "../api/httpClient.js";

export default function EditListingForm({
  listing,
  onUpdated,
  onCancel
}) {
  const [form, setForm] = useState({
    title: listing.title,
    description: listing.description,
    price: listing.price,
    category: listing.category
  });

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  // Update an individual form field
  function handleChange(event) {
    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));
  }

  // Save the updated listing
  async function handleSubmit(event) {
    event.preventDefault();

    if (isSaving) return;

    setIsSaving(true);
    setError("");

    try {
      const response = await listingApi.update(
        listing.id,
        form
      );

      onUpdated(response.data);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      className="listing-action-form"
      onSubmit={handleSubmit}
    >
      <h3>Edit listing</h3>

      <fieldset disabled={isSaving}>
        <label htmlFor="edit-title">Title</label>

        <input
          id="edit-title"
          name="title"
          value={form.title}
          onChange={handleChange}
          maxLength={255}
          required
        />

        <label htmlFor="edit-description">
          Description
        </label>

        <textarea
          id="edit-description"
          name="description"
          value={form.description}
          onChange={handleChange}
          rows={5}
          required
        />

        <label htmlFor="edit-price">Price ($)</label>

        <input
          id="edit-price"
          name="price"
          type="number"
          min="0"
          max="99999999.99"
          step="0.01"
          value={form.price}
          onChange={handleChange}
          required
        />

        <label htmlFor="edit-category">Category</label>

        <input
          id="edit-category"
          name="category"
          value={form.category}
          onChange={handleChange}
          maxLength={100}
          required
        />
      </fieldset>

      {error && (
        <p className="listing-detail-error" role="alert">
          {error}
        </p>
      )}

      <div className="listing-action-buttons">
        <button
          type="submit"
          className="listing-button"
          disabled={isSaving}
        >
          {isSaving ? "Saving..." : "Save changes"}
        </button>

        <button
          type="button"
          className="listing-button listing-button-secondary"
          onClick={onCancel}
          disabled={isSaving}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}