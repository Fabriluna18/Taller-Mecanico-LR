import { API } from "../../config/api";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FaUser, FaLock } from "react-icons/fa";
import "./login.css";
import fondo from "../../assets/fondo.png";
import logo from "../../assets/LogoTaller2.png";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // Si ya hay sesión activa, redirigir
  useEffect(() => {
    const token = localStorage.getItem("token");
    const rol = localStorage.getItem("rol");
    const rutas = { dueno: "/dueno", admin: "/admin", personal: "/personal" };
    if (token && rol && rutas[rol]) {
      navigate(rutas[rol]);
    }
  }, []);

  const handleLogin = async () => {
    setError("");

    // Validación básica
    if (!email || !password) {
      setError("Por favor completá todos los campos.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("rol", data.rol);

        const rutas = { dueno: "/dueno", admin: "/admin", personal: "/personal" };
        navigate(rutas[data.rol] || "/");
      } else {
        setError(data.message || "Credenciales incorrectas.");
      }
    } catch (error) {
      console.error(error);
      setError("No se pudo conectar con el servidor. Intentá de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  // Permite usar Enter para loguarse
  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleLogin();
  };

  return (
    <div
      className="login-container"
      style={{ backgroundImage: `url(${fondo})` }}
    >
      <div className="login-wrapper">

        {/* Logo */}
        <div className="logo-wrap">
          <img src={logo} alt="Taller Luis Roldan" className="logo-img" />
        </div>

        {/* Card */}
        <div className="login-box">
          <h1>Iniciar Sesión</h1>
          <p className="subtitle">Sistema Taller LR</p>

          

          {/* Mensaje de error */}
          {error && <p className="error-msg">{error}</p>}

          <div className="fields">
            <div className="input-group">
              <FaUser className="icon" />
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
              />
            </div>

            <div className="input-group">
              <FaLock className="icon" />
              <input
                type="password"
                placeholder="Contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
              />
            </div>
          </div>
          
          
          <button
            className="login-btn"
            onClick={handleLogin}
            disabled={loading}
          >
            {loading ? "Ingresando..." : "Ingresar"}
          </button>

          <div className="forgot-password-link">
            <button
              type="button"
              className="link-btn"
              onClick={() => navigate("/forgot-password")}
            >
              ¿Olvidaste tu contraseña?
            </button>
          </div>
          
        </div> 

        

      </div>
    </div>
  );
}

export default Login;