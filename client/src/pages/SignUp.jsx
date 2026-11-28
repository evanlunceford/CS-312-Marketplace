import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import AuthCard from "../components/AuthCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../api/httpClient.js";

export default function SignUp() {
  const { currentUser, signUp } = useAuth();
  const navigate = useNavigate();
  const [formValues, setFormValues] = useState({ name: "", email: "", userId: "", password: "" });
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (currentUser) return <Navigate to="/" replace />;

  function handleChange(event) {
    setFormValues({ ...formValues, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);
    try {
      await signUp(formValues);
      navigate("/");
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard title="Create your account" errorMessage={errorMessage}>
      <form className="auth-card-form" onSubmit={handleSubmit}>
        <div className="auth-card-field">
          <label className="auth-card-label" htmlFor="sign-up-name">
            Name
          </label>
          <input
            id="sign-up-name"
            className="auth-card-input"
            name="name"
            value={formValues.name}
            onChange={handleChange}
            autoComplete="name"
            maxLength={100}
            required
          />
        </div>

        <div className="auth-card-field">
          <label className="auth-card-label" htmlFor="sign-up-email">
            Email
          </label>
          <input
            id="sign-up-email"
            className="auth-card-input"
            name="email"
            type="email"
            value={formValues.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />
        </div>

        <div className="auth-card-field">
          <label className="auth-card-label" htmlFor="sign-up-user-id">
            User ID
          </label>
          <input
            id="sign-up-user-id"
            className="auth-card-input"
            name="userId"
            value={formValues.userId}
            onChange={handleChange}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            pattern="[A-Za-z0-9_]{3,30}"
            title="3-30 characters: letters, numbers and underscores"
            aria-describedby="sign-up-user-id-hint"
            required
          />
          <p className="auth-card-hint" id="sign-up-user-id-hint">
            You sign in with this. 3–30 letters, numbers or underscores.
          </p>
        </div>

        <div className="auth-card-field">
          <label className="auth-card-label" htmlFor="sign-up-password">
            Password
          </label>
          <input
            id="sign-up-password"
            className="auth-card-input"
            name="password"
            type="password"
            value={formValues.password}
            onChange={handleChange}
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            aria-describedby="sign-up-password-hint"
            required
          />
          <p className="auth-card-hint" id="sign-up-password-hint">
            At least 8 characters.
          </p>
        </div>

        <button className="auth-card-button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="auth-card-switch">
        Already have an account? <Link to="/signin">Sign in</Link>
      </p>
    </AuthCard>
  );
}
