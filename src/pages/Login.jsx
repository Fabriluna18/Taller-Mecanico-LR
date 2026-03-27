import { FaUser, FaLock } from "react-icons/fa"
import "./login.css"
import fondo from "../assets/fondo.jpg"
import logo from "../assets/LogoTaller2.png"

function Login() {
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

          <div className="fields">
            <div className="input-group">
              <FaUser className="icon" />
              <input type="text" placeholder="Usuario" autoComplete="username" />
            </div>

            <div className="input-group">
              <FaLock className="icon" />
              <input type="password" placeholder="Contraseña" autoComplete="current-password" />
            </div>
          </div>

          <button className="login-btn">Ingresar</button>

        </div>

      </div>
    </div>
  )
}

export default Login