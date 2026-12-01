import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { listingApi } from "../api/listingApi.js";
import { getErrorMessage } from "../api/httpClient.js";
import ListingCard from "../components/ListingCard.jsx";
import "../styles/pages/Home.css";

export default function Home() {
  const { currentUser } = useAuth();

  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Retrieve recent available listings
  useEffect(() => {
    async function loadListings() {
      try {
        const response = await listingApi.getAll();

        const recent = response.data
          .filter(listing => listing.status === "active")
          .sort((a, b) =>
            new Date(b.created_at) - new Date(a.created_at)
          )
          .slice(0, 4);

        setListings(recent);
      } catch (error) {
        setError(getErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    }

    loadListings();
  }, []);

  return (
    <main className="home-page">
      <section className="home-hero">
        <h1>Welcome, {currentUser.name}!</h1>

        <p>
          Buy, sell, and discover items in your community.
        </p>

        <div className="home-actions">
          <Link to="/listings" className="home-button">
            Browse Marketplace
          </Link>

          <Link
            to="/listings/new"
            className="home-button home-button-secondary"
          >
            Sell an Item
          </Link>
        </div>
      </section>

      <section className="home-section">
        <div className="home-section-header">
          <h2>Recently Added</h2>
          <Link to="/listings">View all listings →</Link>
        </div>

        {isLoading && <p>Loading listings...</p>}

        {error && (
          <p className="home-error" role="alert">
            {error}
          </p>
        )}

        {!isLoading && !error && listings.length === 0 && (
          <p>No available listings yet.</p>
        )}

        <div className="home-listings">
          {listings.map(listing => (
            <ListingCard
              key={listing.id}
              listing={listing}
            />
          ))}
        </div>
      </section>

      <section className="home-section">
        <h2>Your Account</h2>

        <div className="home-account-links">
          <Link to="/profile">My Profile</Link>
          <Link to="/profile?tab=listings">My Listings</Link>
          <Link to="/profile?tab=purchases">My Purchases</Link>
          <Link to="/profile?tab=sales">My Sales</Link>
          <Link to="/profile?tab=reviews">My Reviews</Link>
        </div>
      </section>
    </main>
  );
}