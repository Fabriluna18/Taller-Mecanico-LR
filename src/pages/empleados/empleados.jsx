import { API } from "../../config/api";
import { useState, useEffect } from "react";
import "./empleados.css";

// ─────────────────────────────────────────
// Constantes
// ─────────────────────────────────────────
const TOKEN      = () => localStorage.getItem("token");
const EMPTY_FORM = { nombre: "", email: "", password: "", dni: "", codigo: "", rol: "personal" };
const PAD_KEYS   = ["1","2","3","4","5","6","7","8","9","0","⌫"];

// ─────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────
const formatFechaHora = (f) => {
  if (!f) return "—";
  return new Date(f).toLocaleString("es-AR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
};

const authFetch = (url, options = {}) =>
  fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${TOKEN()}`,
      ...(options.headers || {}),
    },
  });

// ─────────────────────────────────────────
// Sub-componentes
// ─────────────────────────────────────────

function StatCard({ label, valor, color }) {
  return (
    <div className={`stat-card stat-${color}`}>
      <div className="stat-icon">✓</div>
      <div>
        <p className="stat-label">{label}</p>
        <p className="stat-num">{valor}</p>
      </div>
    </div>
  );
}

function TablaAsistencias({ asistencias, filtroEmp }) {
  const filtradas = asistencias.filter(a =>
    filtroEmp === "todos" || a.usuario_id === parseInt(filtroEmp)
  );

  return (
    <div className="tabla-wrap">
      <table className="emp-table">
        <thead>
          <tr><th>Nombre</th><th>Acción</th><th>Fecha y Hora</th></tr>
        </thead>
        <tbody>
          {filtradas.length === 0 ? (
            <tr><td colSpan={3} className="text-center text-muted">Sin registros hoy</td></tr>
          ) : filtradas.map((a, i) => (
            <tr key={i}>
              <td className="fw-600">{a.nombre}</td>
              <td>
                <span className={`badge ${a.tipo === "entrada" ? "badge-entrada" : "badge-salida"}`}>
                  {a.tipo === "entrada" ? "Ingresó" : "Salió"}
                </span>
              </td>
              <td className="text-muted">{formatFechaHora(a.hora_entrada || a.hora_salida)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TablaGestion({ empleados, onCambiarCodigo, onDesactivar, onReactivar }) {
  const rol = localStorage.getItem("rol");
  const esDueno = rol === "dueno";
  return (
    <div className="tabla-wrap" style={{ marginTop: 20 }}>
      <div className="tabla-titulo">Gestión de Empleados</div>
      <table className="emp-table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Email</th>
            <th>Estado</th>

            {!esDueno && <th>Acciones</th>}
          </tr>
        </thead>
        <tbody>
          {empleados.length === 0 ? (
            <tr>
              <td colSpan={!esDueno ? 4 : 3} className="text-center text-muted">
                Sin empleados registrados
              </td>
            </tr>
          ) : empleados.map(emp => (
            <tr key={emp.id_usuario} className={!emp.activo ? "row-inactivo" : ""}>
              <td className="fw-600">{emp.nombre}</td>

              <td className="text-muted">{emp.email}</td>

              <td>
                <span className={`badge ${emp.activo ? "badge-entrada" : "badge-salida"}`}>
                  {emp.activo ? "Activo" : "Inactivo"}
                </span>
              </td>

              {!esDueno && (
                <td>
                  <div className="acciones-row">
                    <button
                      className="btn-codigo btn-sm"
                      onClick={() => onCambiarCodigo(emp)}
                    >
                      🔑 Código
                    </button>

                    {emp.activo ? (
                      <button
                        className="btn-danger btn-sm"
                        onClick={() => onDesactivar(emp)}
                      >
                        🚫 Desactivar
                      </button>
                    ) : (
                      <button
                        className="btn-primary btn-sm"
                        onClick={() => onReactivar(emp)}
                      >
                        ✅ Reactivar
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PadNumerico({ onRegistrar }) {
  const [codigo, setCodigo]   = useState("");
  const [mensaje, setMensaje] = useState(null);

  const presionar = (k) => {
    if (k === "⌫") setCodigo(p => p.slice(0, -1));
    else setCodigo(p => p + k);
  };

  const ingresar = async () => {
    if (!codigo) return;
    const result = await onRegistrar(codigo);
    setMensaje(result);
    setCodigo("");
    setTimeout(() => setMensaje(null), 3000);
  };

  return (
    <div className="pad-card">
      <p className="pad-title">Ingresar Código</p>

      {mensaje && (
        <div className={`pad-mensaje ${mensaje.tipo === "ok" ? "pad-ok" : "pad-error"}`}>
          {mensaje.texto}
        </div>
      )}

      <div className="pad-display">
        {codigo
          ? "•".repeat(codigo.length)
          : <span className="pad-placeholder">••••</span>
        }
      </div>

      <div className="pad-grid">
        {PAD_KEYS.map(k => (
          <button
            key={k}
            className={`pad-key ${k === "⌫" ? "pad-key-del" : ""}`}
            onClick={() => presionar(k)}
          >
            {k}
          </button>
        ))}
      </div>

      <button className="btn-ingresar" onClick={ingresar} disabled={!codigo}>
        Ingresar
      </button>
    </div>
  );
}

// ─────────────────────────────────────────
// Modales
// ─────────────────────────────────────────

function ModalCrearEmpleado({ onClose, onCreado }) {
  const [form, setForm]       = useState(EMPTY_FORM);
  const [errorGeneral, setErrorGeneral] = useState("");
  const [errors, setErrors]   = useState({});
  const [guardando, setGuardando] = useState(false);

  const handleChange = (e) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    setErrors(er => ({ ...er, [e.target.name]: "" }));
  };

  const validate = () => {
    const e = {};
    if (!form.nombre.trim())   e.nombre   = "Requerido";
    if (!form.email.trim())    e.email    = "Requerido";
    if (!form.password.trim()) e.password = "Requerido";
    if (!form.codigo.trim())   e.codigo   = "Requerido";
    return e;
  };

  const handleGuardar = async () => {
  const e = validate();
  if (Object.keys(e).length) { setErrors(e); return; }

  setGuardando(true);
  setErrorGeneral("");

  try {
    const res  = await authFetch(`${API}/empleados`, {
      method: "POST",
      body: JSON.stringify(form)
    });

    const data = await res.json();

    if (res.ok) {
      onCreado();
      onClose();
    } else {
      setErrorGeneral(data.message || "Error al crear empleado");
    }

  } catch {
    setErrorGeneral("Error de conexión");
  } finally {
    setGuardando(false);
  }
};

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">Crear Perfil de Empleado</h2>
        {errorGeneral && (
          <div className="alert-error">
            {errorGeneral}
          </div>
        )}
        <div className="modal-section">
          <p className="modal-section-title">👤 Datos del Empleado</p>
          <div className="modal-grid">
            <div className="field">
              <label>Nombre completo <span className="required">*</span></label>
              <input name="nombre" placeholder="Ej. Juan Perez" value={form.nombre} onChange={handleChange} className={errors.nombre ? "input-error" : ""} />
              {errors.nombre && <span className="error-msg">{errors.nombre}</span>}
            </div>
            <div className="field">
              <label>DNI</label>
              <input name="dni" placeholder="Ej. 25999999" value={form.dni} onChange={handleChange} />
            </div>
            <div className="field">
              <label>Email <span className="required">*</span></label>
              <input name="email" type="email" placeholder="Ej. juan@taller.com" value={form.email} onChange={handleChange} className={errors.email ? "input-error" : ""} />
              {errors.email && <span className="error-msg">{errors.email}</span>}
            </div>
            <div className="field">
              <label>Contraseña <span className="required">*</span></label>
              <input name="password" type="password" placeholder="Contraseña de acceso" value={form.password} onChange={handleChange} className={errors.password ? "input-error" : ""} />
              {errors.password && <span className="error-msg">{errors.password}</span>}
            </div>
            <div className="field">
              <label>Código numérico <span className="required">*</span></label>
              <input name="codigo" placeholder="Ej. 1234" value={form.codigo} onChange={handleChange} className={errors.codigo ? "input-error" : ""} />
              {errors.codigo && <span className="error-msg">{errors.codigo}</span>}
            </div>
            <div className="field">
              <label>Rol</label>
              <select name="rol" value={form.rol} onChange={handleChange}>
                <option value="personal">Personal</option>
                <option value="admin">Admin</option>
                <option value="dueno">Dueño</option>
              </select>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-outline" onClick={onClose}>Cancelar</button>
          <button className="btn-primary" onClick={handleGuardar} disabled={guardando}>
            {guardando ? "Creando..." : "💾 Crear Empleado"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ModalCambiarCodigo({ empleado, onClose, onGuardado }) {
  const [codigo, setCodigo] = useState("");

  const handleGuardar = async () => {
    if (!codigo.trim()) { alert("Ingresá el nuevo código"); return; }
    try {
      const res  = await authFetch(`${API}/empleados/${empleado.id_usuario}/codigo`, {
        method: "PATCH",
        body: JSON.stringify({ codigo }),
      });
      const data = await res.json();
      if (res.ok) { onGuardado(); onClose(); }
      else alert(data.message || "Error al cambiar código");
    } catch { alert("Error de conexión"); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">Cambiar Código — {empleado.nombre}</h2>
        <div className="modal-section">
          <div className="field">
            <label>Nuevo código numérico</label>
            <input
              type="text"
              placeholder="Ej. 9876"
              value={codigo}
              onChange={e => setCodigo(e.target.value)}
            />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-outline" onClick={onClose}>Cancelar</button>
          <button className="btn-primary" onClick={handleGuardar}>🔑 Guardar Código</button>
        </div>
      </div>
    </div>
  );
}

function ModalConfirmarDesactivar({ empleado, onClose, onConfirmar }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">¿Desactivar empleado?</h2>
        <p className="modal-desc">
          <strong>{empleado.nombre}</strong> no podrá iniciar sesión ni registrar asistencia,
          pero su historial quedará guardado en la base de datos.
        </p>
        <div className="modal-footer">
          <button className="btn-outline" onClick={onClose}>Cancelar</button>
          <button className="btn-danger" onClick={onConfirmar}>🚫 Sí, desactivar</button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────
// Componente principal
// ─────────────────────────────────────────
export default function Empleados() {
  const rol = localStorage.getItem("rol");
  const esDueno = rol === "dueno";
  const [asistencias, setAsistencias]       = useState([]);
  const [empleados, setEmpleados]           = useState([]);   
  const [todosEmpleados, setTodosEmpleados] = useState([]);  
  const [stats, setStats]                   = useState({ presentes: 0, salieron: 0 });
  const [filtroEmp, setFiltroEmp]           = useState("todos");
  const [refresh, setRefresh] = useState(false);
  const [cargando, setCargando] = useState(true);

  // Modales
  const [modalCrear, setModalCrear]         = useState(false);
  const [modalCodigo, setModalCodigo]       = useState(null);
  const [confirmDes, setConfirmDes]         = useState(null);

  useEffect(() => {
  cargarDatos();
}, [refresh]);

  const cargarDatos = async () => {
    setCargando(true);

    try {
      const [resHoy, resActivos, resTodos] = await Promise.all([
        authFetch(`${API}/empleados/asistencias-hoy`),
        authFetch(`${API}/empleados`),
        authFetch(`${API}/empleados/todos`),
      ]);

      const hoy     = await resHoy.json();
      const activos = await resActivos.json();
      const todos   = await resTodos.json();

      setAsistencias(hoy.asistencias || []);
      setStats(hoy.stats || { presentes: 0, salieron: 0 });

      setEmpleados(Array.isArray(activos) ? activos : []);
      setTodosEmpleados(Array.isArray(todos) ? todos : []);

    } catch (error) {
      console.log("Error cargando empleados:", error);
    } finally {
      setCargando(false);
    }
  };

  const handleRegistrar = async (codigo) => {
    try {
      const res  = await authFetch(`${API}/empleados/registrar`, { method: "POST", body: JSON.stringify({ codigo }) });
      const data = await res.json();
      if (res.ok) {
        setRefresh(prev => !prev);
      }
      return { texto: data.message, tipo: res.ok ? "ok" : "error" };
    } catch {
      return { texto: "Error de conexión", tipo: "error" };
    }
  };

  const handleToggle = async (emp, accion) => {
    try {
      await authFetch(`${API}/empleados/${emp.id_usuario}/${accion}`, { method: "PATCH" });
      setRefresh(prev => !prev);
    } catch { alert("Error de conexión"); }
  };

  if (cargando) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <p>Cargando empleados...</p>
      </div>
    );
  }

  return (
    <div className="empleados-page">

      {/* ── Header ── */}
      <div className="emp-header">
        <h1>Empleados</h1>
        <div className="filtro-wrap">
          <label className="filtro-label">Filtrar por empleo:</label>
          <select className="filtro-select" value={filtroEmp} onChange={e => setFiltroEmp(e.target.value)}>
            <option value="todos">Todos</option>
            {empleados.map(e => (
              <option key={e.id_usuario} value={e.id_usuario}>{e.nombre}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="emp-body">

        {/* Columna izquierda */}
        <div className="emp-left">

          {/* Stats */}
          <div className="stats-row">
            <StatCard label="Presentes Hoy" valor={stats.presentes} color="green" />
            <StatCard label="Salieron Hoy"  valor={stats.salieron}  color="red"   />
          </div>

          {/* Asistencias del día */}
          <TablaAsistencias asistencias={asistencias} filtroEmp={filtroEmp} />

          {/* Botón crear */}
          {!esDueno && (
          <button className="btn-crear-perfil" onClick={() => setModalCrear(true)}>
            + Crear Perfil de Empleado
          </button>
          )}

          {/* Gestión */}
          <TablaGestion
            empleados={todosEmpleados}
            onCambiarCodigo={(emp) => setModalCodigo(emp)}
            onDesactivar={(emp)    => setConfirmDes(emp)}
            onReactivar={(emp)     => handleToggle(emp, "reactivar")}
          />
        </div>

        {/* Columna derecha — Pad */}
        <div className="emp-right">
          <PadNumerico onRegistrar={handleRegistrar} />
        </div>
      </div>

      {/* ── Modales ── */}
      {modalCrear && (
        <ModalCrearEmpleado
          onClose={() => setModalCrear(false)}
          onCreado={() => setRefresh(prev => !prev)}
        />
      )}

      {modalCodigo && (
        <ModalCambiarCodigo
          empleado={modalCodigo}
          onClose={() => setModalCodigo(null)}
          onGuardado={() => setRefresh(prev => !prev)}
        />
      )}

      {confirmDes && (
        <ModalConfirmarDesactivar
          empleado={confirmDes}
          onClose={() => setConfirmDes(null)}
          onConfirmar={() => { handleToggle(confirmDes, "desactivar"); setConfirmDes(null); }}
        />
      )}
    </div>
  );
}