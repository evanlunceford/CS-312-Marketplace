import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import AuthCard from "../components/AuthCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../api/httpClient.js";

export default function SignIn() {
  const { currentUser, signIn } = useAuth();
  const navigate = useNavigate();
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (currentUser) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);
    try {
      await signIn({ userId, password });
      navigate("/");
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      // Keep the user ID but clear the password so it is retyped, not resubmitted
      setPassword("");
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard title="Sign in" errorMessage={errorMessage}>
      <form className="auth-card-form" onSubmit={handleSubmit}>
        <div className="auth-card-field">
          <label className="auth-card-label" htmlFor="sign-in-user-id">
            User ID
          </label>
          <input
            id="sign-in-user-id"
            className="auth-card-input"
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
          />
        </div>

        <div className="auth-card-field">
          <label className="auth-card-label" htmlFor="sign-in-password">
            Password
          </label>
          <input
            id="sign-in-password"
            className="auth-card-input"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </div>

        <button className="auth-card-button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="auth-card-switch">
        New here? <Link to="/signup">Create an account</Link>
      </p>
    </AuthCard>
  );
}
