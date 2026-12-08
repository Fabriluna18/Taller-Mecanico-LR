import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, rolPermitido }) {
  const token = localStorage.getItem("token");
  const rol = localStorage.getItem("rol");

  if (!token) return <Navigate to="/" />;

  if (rolPermitido && rol !== rolPermitido) return <Navigate to="/" />;

  return children;
}

export default ProtectedRoute;