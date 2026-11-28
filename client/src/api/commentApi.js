import { httpClient } from "./httpClient.js";

// Retrieve the comments on a listing, oldest first
export async function getComments(listingId) {
  const response = await httpClient.get(`/listings/${listingId}/comments`);

  return response.data.comments;
}

// Post a comment on an active listing
export async function createComment(listingId, content) {
  const response = await httpClient.post(
    `/listings/${listingId}/comments`,
    { content }
  );

  return response.data.comment;
}
