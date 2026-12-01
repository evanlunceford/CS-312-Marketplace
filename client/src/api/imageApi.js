import { httpClient } from "./httpClient.js";

// Upload an image for an existing listing
export async function uploadListingImage(listingId, image) {
  const formData = new FormData();

  formData.append("image", image);

  const response = await httpClient.post(
    `/listings/${listingId}/image`,
    formData
  );

  return response.data.listing;
}