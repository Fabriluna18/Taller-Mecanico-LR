import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/login/Login";
import ForgotPassword from "./pages/login/ForgotPassword";
import ResetPassword from "./pages/login/ResetPassword";
import DashboardDueno from "./pages/dashboardDueno/DashboardDueno";
import DashboardAdmin from "./pages/dashboardAdmin/dashboardAdmin";
import DashboardPersonal from "./pages/dashboardPersonal/dashboardPersonal";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Rutas públicas */}
        <Route path="/" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />

        {/* Rutas protegidas */}
        <Route
          path="/dueno"
          element={
            <ProtectedRoute rolPermitido="dueno">
              <DashboardDueno />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute rolPermitido="admin">
              <DashboardAdmin />
            </ProtectedRoute>
          }
        />

        <Route
          path="/personal"
          element={
            <ProtectedRoute rolPermitido="personal">
              <DashboardPersonal />
            </ProtectedRoute>
          }
        />

        {/* Ruta para cualquier URL no encontrada */}
        <Route path="*" element={<Login />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;