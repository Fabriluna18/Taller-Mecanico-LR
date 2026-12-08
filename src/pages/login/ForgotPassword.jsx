import { API } from "../../config/api";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaEnvelope, FaArrowLeft } from "react-icons/fa";
import "./login.css";
import fondo from "../../assets/fondo.png";
import logo from "../../assets/LogoTaller2.png";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async () => {
    setError("");
    setMessage("");

    if (!email) {
      setError("Por favor ingresá tu email");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Por favor ingresá un email válido");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${API}/password-reset/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage(data.message);
        setEmailSent(true);
      } else {
        setError(data.message || "Error al procesar la solicitud");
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
          <h1>Recuperar Contraseña</h1>
          <p className="subtitle">
            {emailSent
              ? "Revisá tu correo"
              : "Ingresá tu email para restablecer tu contraseña"}
          </p>

          {error && <p className="error-msg">{error}</p>}
          {message && <p className="success-msg">{message}</p>}

          {!emailSent ? (
            <>
              <div className="fields">
                <div className="input-group">
                  <FaEnvelope className="icon" />
                  <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={loading}
                    autoFocus
                  />
                </div>
              </div>

              <button
                className="login-btn"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? "Enviando..." : "Enviar Instrucciones"}
              </button>
            </>
          ) : (
            <div className="email-sent-info">
              <p>
                📧 Te enviamos un correo con las instrucciones para restablecer tu
                contraseña.
              </p>
              <p className="small-text">
                Si no lo ves, revisá tu carpeta de spam.
              </p>
            </div>
          )}

          <div className="forgot-password-link">
            <button
              type="button"
              className="link-btn"
              onClick={() => navigate("/")}
            >
              <FaArrowLeft style={{ marginRight: "6px", fontSize: "12px" }} />
              Volver al inicio de sesión
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;