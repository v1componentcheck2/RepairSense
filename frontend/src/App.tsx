import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Admin from "./pages/Admin";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Landing from "./pages/Landing";
import { getMe } from "./services/api";

function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const [state, setState] = useState<"loading" | "ok" | "nologin" | "denied">("loading");

  useEffect(() => {
    getMe()
      .then((user) =>
        setState(admin && user.role.toLowerCase() !== "admin" ? "denied" : "ok"),
      )
      .catch(() => setState("nologin"));
  }, [admin]);

  if (state === "loading") return <p style={{ padding: 24 }}>Loading...</p>;
  if (state === "nologin") return <Navigate to="/login" replace />;
  if (state === "denied") return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Auth key="login" />} />
      <Route path="/signup" element={<Auth key="signup" signup />} />
      <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
      <Route path="/admin" element={<RequireAuth admin><Admin /></RequireAuth>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;