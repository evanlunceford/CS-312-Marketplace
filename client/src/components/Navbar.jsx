import { useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../api/httpClient.js";
import "../styles/components/Navbar.css";

export default function Navbar() {
  const { currentUser, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState("");

  // Sign out and return to the sign-in page
  async function handleSignOut() {
    setIsSigningOut(true);
    setError("");

    try {
      await signOut();
      navigate("/signin", { replace: true });
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <header className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand">
          Marketplace
        </Link>

        <nav className="navbar-links" aria-label="Main navigation">
          <NavLink to="/" end>
            Home
          </NavLink>

          <NavLink
            to="/listings"
            end
            className={({ isActive }) =>
              isActive ||
                (
                  location.pathname.startsWith("/listings/") &&
                  location.pathname !== "/listings/new"
                )
                  ? "active"
                  : ""
              }
          >           
            Browse
          </NavLink>

          <NavLink to="/listings/new">
            Sell
          </NavLink>

          <NavLink to="/profile">
            My Profile
          </NavLink>
        </nav>

        <div className="navbar-account">
          <Link to="/profile" className="navbar-user">
            <span className="navbar-avatar">
              {currentUser.userId.charAt(0).toUpperCase()}
            </span>

            <span>@{currentUser.userId}</span>
          </Link>

          <button
            type="button"
            className="navbar-signout"
            onClick={handleSignOut}
            disabled={isSigningOut}
          >
            {isSigningOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </div>

      {error && (
        <p className="navbar-error" role="alert">
          {error}
        </p>
      )}
    </header>
  );
}