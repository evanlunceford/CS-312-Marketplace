import { useState } from "react";
import { uploadListingImage } from "../api/imageApi.js";
import { getErrorMessage } from "../api/httpClient.js";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp"
];

export default function ImageUpload({
  listingId,
  onUpdated,
  disabled = false
}) {
  const [image, setImage] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Validate the selected image
  function handleChange(event) {
    const file = event.target.files[0];

    setError("");
    setSuccess("");
    setImage(null);

    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Please select a JPEG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE || file.size === 0) {
      setError("Image must be between 1 byte and 5 MB.");
      event.target.value = "";
      return;
    }

    setImage(file);
  }

  // Upload the selected image
  async function handleSubmit(event) {
    event.preventDefault();

    if (!image || isUploading || disabled) return;

    const form = event.currentTarget;

    setIsUploading(true);
    setError("");
    setSuccess("");

    try {
      const updatedListing = await uploadListingImage(
        listingId,
        image
      );

      onUpdated(updatedListing);

      setImage(null);
      form.reset();
      setSuccess("Listing image updated successfully.");
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <form
      className="listing-action-form"
      onSubmit={handleSubmit}
    >
      <h3>Listing image</h3>

      <label htmlFor="replacement-image">
        Choose a new image
      </label>

      <input
        id="replacement-image"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleChange}
        disabled={isUploading || disabled}
      />

      <p className="listing-action-hint">
        JPEG, PNG, or WebP. Maximum size: 5 MB.
      </p>

      {error && (
        <p className="listing-detail-error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="listing-detail-success" role="status">
          {success}
        </p>
      )}

      <button
        type="submit"
        className="listing-button"
        disabled={!image || isUploading || disabled}
      >
        {isUploading ? "Uploading..." : "Upload image"}
      </button>
    </form>
  );
}