import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function FullPageMessage({ text }: { text: string }) {
  return (
    <div
      role="status"
      className="flex flex-1 items-center justify-center py-24 text-sm text-venom-secondary"
    >
      <span className="mr-3 inline-block h-4 w-4 animate-spin rounded-full border-2 border-venom-gold border-t-transparent" />
      {text}
    </div>
  );
}

/** Only for signed-in users. The server decides (via /users/me), not localStorage. */
export default function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") return <FullPageMessage text="Checking your session…" />;
  if (status === "unauthenticated") {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}
