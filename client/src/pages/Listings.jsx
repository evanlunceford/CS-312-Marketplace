import { useEffect, useState } from "react";
import { Link } from "react-router";
import { listingApi } from "../api/listingApi.js";
import { getErrorMessage } from "../api/httpClient.js";
import ListingCard from "../components/ListingCard.jsx";
import "../styles/pages/Listings.css";

export default function Listings() {
  const [listings, setListings] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("active");
  const [sort, setSort] = useState("newest");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Retrieve listings from the server
  useEffect(() => {
    let cancelled = false;

    async function loadListings() {
      try {
        const response = await listingApi.getAll();

        if (!cancelled) {
          setListings(response.data);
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

    loadListings();

    return () => {
      cancelled = true;
    };
  }, []);

  // Generate categories from existing listings
  const categories = [
    ...new Set(listings.map(listing => listing.category))
  ].sort((first, second) => first.localeCompare(second));

  const normalizedSearch = search.trim().toLowerCase();

  // Filter listings using the selected options
  const filteredListings = listings.filter(listing => {
    const searchableText = [
      listing.title,
      listing.description,
      listing.category,
      listing.seller_name,
      listing.user_id
    ].join(" ").toLowerCase();

    const matchesSearch =
      searchableText.includes(normalizedSearch);

    const matchesCategory =
      !category || listing.category === category;

    const matchesStatus =
      status === "all" || listing.status === status;

    return matchesSearch &&
      matchesCategory &&
      matchesStatus;
  });

  // Sort the filtered listings
  filteredListings.sort((first, second) => {
    switch (sort) {
      case "price-low":
        return Number(first.price) - Number(second.price);

      case "price-high":
        return Number(second.price) - Number(first.price);

      case "oldest":
        return new Date(first.created_at) -
          new Date(second.created_at);

      case "title":
        return first.title.localeCompare(second.title);

      default:
        return new Date(second.created_at) -
          new Date(first.created_at);
    }
  });

  // Restore the default filters
  function clearFilters() {
    setSearch("");
    setCategory("");
    setStatus("active");
    setSort("newest");
  }

  return (
    <main className="listings-page">
      <header className="listings-header">
        <div>
          <h1>Explore Marketplace</h1>

          <p>
            Discover items, find great deals, and connect
            with other sellers.
          </p>
        </div>

        <Link
          to="/listings/new"
          className="listings-create-button"
        >
          + Sell an item
        </Link>
      </header>

      <section
        className="listings-filters"
        aria-label="Listing filters"
      >
        <div className="listings-search">
          <label htmlFor="listing-search">
            Search marketplace
          </label>

          <input
            id="listing-search"
            type="search"
            placeholder="Search items, categories or sellers..."
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
        </div>

        <div className="listings-filter-row">
          <div className="listings-filter-field">
            <label htmlFor="listing-category">Category</label>

            <select
              id="listing-category"
              value={category}
              onChange={event => setCategory(event.target.value)}
            >
              <option value="">All categories</option>

              {categories.map(item => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="listings-filter-field">
            <label htmlFor="listing-status">Availability</label>

            <select
              id="listing-status"
              value={status}
              onChange={event => setStatus(event.target.value)}
            >
              <option value="active">Available</option>
              <option value="sold">Sold</option>
              <option value="all">All listings</option>
            </select>
          </div>

          <div className="listings-filter-field">
            <label htmlFor="listing-sort">Sort by</label>

            <select
              id="listing-sort"
              value={sort}
              onChange={event => setSort(event.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
              <option value="title">Title: A to Z</option>
            </select>
          </div>

          <button
            type="button"
            className="listings-clear-button"
            onClick={clearFilters}
          >
            Reset filters
          </button>
        </div>
      </section>

      {isLoading && (
        <p className="listings-message" role="status">
          Loading listings...
        </p>
      )}

      {error && (
        <p className="listings-error" role="alert">
          {error}
        </p>
      )}

      {!isLoading && !error && (
        <>
          <div className="listings-results-header">
            <p role="status">
              {filteredListings.length}{" "}
              {filteredListings.length === 1
                ? "listing"
                : "listings"} found
            </p>
          </div>

          {filteredListings.length > 0 ? (
            <div className="listings-grid">
              {filteredListings.map(listing => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                />
              ))}
            </div>
          ) : (
            <div className="listings-empty">
              <h2>No listings found</h2>

              <p>
                Try changing your search or filter options.
              </p>

              <button
                type="button"
                className="listings-clear-button"
                onClick={clearFilters}
              >
                Reset filters
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}