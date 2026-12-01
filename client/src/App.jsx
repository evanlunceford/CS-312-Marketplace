import { Route, Routes } from "react-router";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import MarketplaceLayout from "./components/MarketplaceLayout.jsx";
import Home from "./pages/Home.jsx";
import Listings from "./pages/Listings.jsx";
import NotFound from "./pages/NotFound.jsx";
import SignIn from "./pages/SignIn.jsx";
import SignUp from "./pages/SignUp.jsx";
import Profile from "./pages/Profile.jsx";
import CreateListing from "./pages/CreateListing.jsx";
import ListingDetail from "./pages/ListingDetail.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/signin" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />

      {/* Pages requiring authentication */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MarketplaceLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/listings" element={<Listings />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profiles/:userId" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
          <Route path="/listings" element={<Listings />} />
          <Route path="/listings/new" element={<CreateListing />} />
          <Route path="/listings/:id" element={<ListingDetail />} />
        </Route>
      </Route>
    </Routes>
  );
}