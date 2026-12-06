import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { FullPageMessage } from "./ProtectedRoute";
import { pathAfterLogin } from "../config/routes";

/** Login / sign-up pages: a signed-in user goes straight to the app instead. */
export default function PublicOnlyRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") return <FullPageMessage text="Checking your session…" />;
  // Signing in flips `status` before the form's own redirect runs, so honour the
  // page the user was sent here from (e.g. after an expired session).
  if (status === "authenticated") return <Navigate to={pathAfterLogin(location.state)} replace />;
  return <Outlet />;
}
