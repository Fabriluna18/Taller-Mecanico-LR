import "./login.css"

function Login() {
  return (
    <div className="login-container">
      <div className="login-box">
        <h2>LR Taller</h2>
        <p>Iniciar sesión</p>

        <input type="text" placeholder="Usuario" />
        <input type="password" placeholder="Contraseña" />

        <button>Ingresar</button>
      </div>
    </div>
  )
}

export default Login