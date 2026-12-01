import { Outlet } from "react-router";
import Navbar from "./Navbar.jsx";

export default function MarketplaceLayout() {
  return (
    <div className="marketplace-layout">
      <Navbar />

      <div className="marketplace-content">
        <Outlet />
      </div>
    </div>
  );
}