import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { listingApi } from "../api/listingApi.js";
import { uploadListingImage } from "../api/imageApi.js";
import { getErrorMessage } from "../api/httpClient.js";
import "../styles/pages/CreateListing.css";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp"
];

const CATEGORIES = [
  "Electronics",
  "Books",
  "Clothing",
  "Furniture",
  "Gaming",
  "Musical Instruments",
  "School Supplies",
  "Sports",
  "Home and Kitchen",
  "Other"
];

export default function CreateListing() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    category: ""
  });

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [createdListingId, setCreatedListingId] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState("");

  // Create and clean up the local image preview
  useEffect(() => {
    if (!image) {
      setPreview("");
      return;
    }

    const imageUrl = URL.createObjectURL(image);
    setPreview(imageUrl);

    return () => {
      URL.revokeObjectURL(imageUrl);
    };
  }, [image]);

  // Update an individual listing field
  function handleChange(event) {
    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));
  }

  // Validate the selected image
  function handleImageChange(event) {
    const file = event.target.files[0];

    setImageError("");
    setImage(null);

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setImageError("Please select a JPEG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setImageError("Images must be no larger than 5 MB.");
      event.target.value = "";
      return;
    }

    setImage(file);
  }

  // Create the listing and upload its image
  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting || imageError) return;

    setIsSubmitting(true);
    setError("");

    let listingId = createdListingId;

    try {
      // Avoid creating a duplicate listing if upload fails
      if (listingId === null) {
        const response = await listingApi.create(form);

        listingId = response.data.id;

        setCreatedListingId(listingId);
      }

      if (image) {
        await uploadListingImage(listingId, image);
      }

      navigate(`/listings/${listingId}`, {
        replace: true
      });
    } catch (error) {
      if (listingId !== null) {
        setError(
          "Your listing was created, but the image could not " +
          "be uploaded. " + getErrorMessage(error)
        );
      } else {
        setError(getErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="create-listing-page">
      <Link
        to="/listings"
        className="create-listing-back"
      >
        ← Back to marketplace
      </Link>

      <header className="create-listing-header">
        <h1>Sell an item</h1>

        <p>
          Add information about your item to create a
          marketplace listing.
        </p>
      </header>

      <form
        className="create-listing-form"
        onSubmit={handleSubmit}
      >
        <section className="create-listing-section">
          <h2>Item information</h2>

          <fieldset
            disabled={
              isSubmitting || createdListingId !== null
            }
          >
            <div className="create-listing-field">
              <label htmlFor="listing-title">Title</label>

              <input
                id="listing-title"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Mechanical keyboard"
                maxLength={255}
                required
              />
            </div>

            <div className="create-listing-field">
              <label htmlFor="listing-description">
                Description
              </label>

              <textarea
                id="listing-description"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the item and its condition..."
                rows={6}
                required
              />
            </div>

            <div className="create-listing-row">
              <div className="create-listing-field">
                <label htmlFor="listing-price">
                  Price ($)
                </label>

                <input
                  id="listing-price"
                  name="price"
                  type="number"
                  min="0"
                  max="99999999.99"
                  step="0.01"
                  value={form.price}
                  onChange={handleChange}
                  placeholder="0.00"
                  required
                />
              </div>

              <div className="create-listing-field">
                <label htmlFor="listing-category">
                  Category
                </label>

                <select
                  id="listing-category"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select a category</option>

                  {CATEGORIES.map(category => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>
        </section>

        <section className="create-listing-section">
          <h2>Item photo</h2>

          <p className="create-listing-hint">
            Adding a photo is optional, but helps buyers
            understand what you're selling.
          </p>

          {preview ? (
            <img
              className="create-listing-preview"
              src={preview}
              alt="Selected listing preview"
            />
          ) : (
            <div className="create-listing-placeholder">
              <span>No photo selected</span>
            </div>
          )}

          <div className="create-listing-field">
            <label htmlFor="listing-image">
              Choose an image
            </label>

            <input
              id="listing-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              disabled={isSubmitting}
            />

            <span className="create-listing-hint">
              JPEG, PNG, or WebP. Maximum size: 5 MB.
            </span>
          </div>

          {imageError && (
            <p className="create-listing-error" role="alert">
              {imageError}
            </p>
          )}
        </section>

        {error && (
          <p className="create-listing-error" role="alert">
            {error}
          </p>
        )}

        <div className="create-listing-actions">
          <Link
            to={
              createdListingId !== null
                ? `/listings/${createdListingId}`
                : "/listings"
            }
            className="create-listing-cancel"
          >
            {createdListingId !== null
              ? "Continue without image"
              : "Cancel"}
          </Link>

          <button
            type="submit"
            className="create-listing-submit"
            disabled={isSubmitting || Boolean(imageError)}
          >
            {isSubmitting
              ? "Saving..."
              : createdListingId !== null
                ? "Finish listing"
                : "Publish listing"}
          </button>
        </div>
      </form>
    </main>
  );
}