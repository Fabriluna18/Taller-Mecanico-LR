import { API } from "../../config/api";
import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FaLock, FaCheckCircle } from "react-icons/fa";
import "./login.css";
import fondo from "../../assets/fondo.png";
import logo from "../../assets/LogoTaller2.png";

function ResetPassword() {
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [tokenValid, setTokenValid] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const navigate = useNavigate();

  // Verificar token al cargar
  useEffect(() => {
    const verificarToken = async () => {
      try {
        const res = await fetch(
          `${API}/password-reset/verify/${token}`
        );
        const data = await res.json();

        if (data.valid) {
          setTokenValid(true);
          setUserEmail(data.email);
        } else {
          setError(data.message || "Token inválido o expirado");
        }
      } catch (error) {
        console.error(error);
        setError("Error al verificar el token");
      } finally {
        setVerifying(false);
      }
    };

    verificarToken();
  }, [token]);

  const handleSubmit = async () => {
    setError("");

    if (!password || !confirmPassword) {
      setError("Por favor completá todos los campos");
      return;
    }

    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres");
      return;
    }

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(
        `${API}/password-reset/reset/${token}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password }),
        }
      );

      const data = await res.json();

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => navigate("/"), 3000);
      } else {
        setError(data.message || "Error al restablecer la contraseña");
      }
    } catch (error) {
      console.error(error);
      setError("No se pudo conectar con el servidor");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSubmit();
  };

  if (verifying) {
    return (
      <div
        className="login-container"
        style={{ backgroundImage: `url(${fondo})` }}
      >
        <div className="login-wrapper">
          <div className="logo-wrap">
            <img src={logo} alt="Taller Luis Roldan" className="logo-img" />
          </div>
          <div className="login-box">
            <p className="subtitle">Verificando token...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!tokenValid) {
    return (
      <div
        className="login-container"
        style={{ backgroundImage: `url(${fondo})` }}
      >
        <div className="login-wrapper">
          <div className="logo-wrap">
            <img src={logo} alt="Taller Luis Roldan" className="logo-img" />
          </div>
          <div className="login-box">
            <h1>❌ Token Inválido</h1>
            <p className="error-msg">{error}</p>
            <button className="login-btn" onClick={() => navigate("/")}>
              Volver al Inicio
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div
        className="login-container"
        style={{ backgroundImage: `url(${fondo})` }}
      >
        <div className="login-wrapper">
          <div className="logo-wrap">
            <img src={logo} alt="Taller Luis Roldan" className="logo-img" />
          </div>
          <div className="login-box">
            <FaCheckCircle
              style={{ fontSize: "64px", color: "#4caf50", marginBottom: "20px" }}
            />
            <h1>¡Contraseña Actualizada!</h1>
            <p className="success-msg">
              Tu contraseña ha sido restablecida correctamente.
            </p>
            <p className="subtitle">Redirigiendo al login...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="login-container"
      style={{ backgroundImage: `url(${fondo})` }}
    >
      <div className="login-wrapper">
        <div className="logo-wrap">
          <img src={logo} alt="Taller Luis Roldan" className="logo-img" />
        </div>

        <div className="login-box">
          <h1>Nueva Contraseña</h1>
          <p className="subtitle">Establecé una contraseña segura</p>
          {userEmail && (
            <p className="email-display">Para: {userEmail}</p>
          )}

          {error && <p className="error-msg">{error}</p>}

          <div className="fields">
            <div className="input-group">
              <FaLock className="icon" />
              <input
                type="password"
                placeholder="Nueva Contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                autoFocus
              />
            </div>

            <div className="input-group">
              <FaLock className="icon" />
              <input
                type="password"
                placeholder="Confirmar Contraseña"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
              />
            </div>
          </div>

          <button
            className="login-btn"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? "Guardando..." : "Restablecer Contraseña"}
          </button>

          <div className="forgot-password-link">
            <button
              type="button"
              className="link-btn"
              onClick={() => navigate("/")}
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResetPassword;