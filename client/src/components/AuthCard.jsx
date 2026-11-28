import "../styles/components/AuthCard.css";

// Shared frame for the sign in and sign up screens. The form classes in AuthCard.css
// (auth-card-form, auth-card-field, ...) are shared by both pages.
export default function AuthCard({ title, errorMessage, children }) {
  return (
    <div className="auth-card-page">
      <p className="auth-card-brand">Marketplace</p>

      <main className="auth-card">
        <h1 className="auth-card-title">{title}</h1>

        {errorMessage && (
          <p className="auth-card-error" role="alert">
            {errorMessage}
          </p>
        )}

        {children}
      </main>
    </div>
  );
}
