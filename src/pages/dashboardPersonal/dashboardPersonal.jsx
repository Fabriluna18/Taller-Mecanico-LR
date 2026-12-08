import { API } from "../../config/api";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "./dashboardPersonal.css";

// ─────────────────────────────────────────
// Pad Numérico
// ─────────────────────────────────────────
const PAD_KEYS = ["1","2","3","4","5","6","7","8","9","0","⌫"];

function PadNumerico({ onRegistrar }) {
  const [codigo, setCodigo]   = useState("");
  const [mensaje, setMensaje] = useState(null);

  const presionar = (k) => {
    if (k === "⌫") setCodigo(p => p.slice(0, -1));
    else if (codigo.length < 8) setCodigo(p => p + k);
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
      <p className="pad-title">⏱ Registrar Asistencia</p>
      <p className="pad-subtitle">Ingresá tu código para marcar entrada o salida</p>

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
        Registrar
      </button>
    </div>
  );
}

// ─────────────────────────────────────────
// Constantes
// ─────────────────────────────────────────
const TOKEN  = () => localStorage.getItem("token");

const ESTADOS = ["todos", "pendiente", "en_proceso", "finalizado"];

const ESTADO_LABEL = {
  todos:      "Todos",
  pendiente:  "Pendiente",
  en_proceso: "En Proceso",
  finalizado: "Finalizado",
  anulado:    "Anulado",
};

const ESTADO_CLASS = {
  pendiente:  "badge-pendiente",
  en_proceso: "badge-proceso",
  finalizado: "badge-ok",
  anulado:    "badge-anulado",
};

const ESTADO_NEXT = {
  pendiente:  "en_proceso",
  en_proceso: "finalizado",
};

const ESTADO_NEXT_LABEL = {
  pendiente:  "▶ Iniciar",
  en_proceso: "✔ Finalizar",
};

const formatFecha = (f) => {
  if (!f) return "-";
  const d = new Date(f);
  return d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
};

const formatHora = (f) => {
  if (!f) return "-";
  return new Date(f).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
};

const authFetch = (url, opts = {}) =>
  fetch(url, { ...opts, headers: { Authorization: `Bearer ${TOKEN()}`, ...opts.headers } });

// ─────────────────────────────────────────
// Componente principal
// ─────────────────────────────────────────
export default function DashboardPersonal() {
  const navigate = useNavigate();

  const [ordenes, setOrdenes]           = useState([]);
  const [mecanicos, setMecanicos]       = useState([]);
  const [filtroEstado, setFiltroEstado] = useState("pendiente");
  const [busqueda, setBusqueda]         = useState("");
  const [verOrden, setVerOrden]         = useState(null);
  const [editOrden, setEditOrden]       = useState(null);
  const [formEdit, setFormEdit]         = useState({ estado: "", mecanicoId: "", descripcion: "" });
  const [guardando, setGuardando]       = useState(false);
  const [paginaActual, setPaginaActual] = useState(1);
  const [cargando, setCargando]         = useState(true);
  const [padVisible, setPadVisible]     = useState(false);
  const ordenesPorPagina = 10;

  // ── Auto-logout 6 horas ──
  const timerRef        = useRef(null);
  const warningTimerRef = useRef(null);
  const TIEMPO_INACTIVIDAD = 6 * 60 * 60 * 1000;
  const TIEMPO_ADVERTENCIA = TIEMPO_INACTIVIDAD - 5 * 60 * 1000;

  const resetTimer = () => {
    if (timerRef.current)        clearTimeout(timerRef.current);
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    warningTimerRef.current = setTimeout(() => {
      const ok = window.confirm("⚠️ Tu sesión se cerrará en 5 minutos por inactividad.\n\n¿Deseas continuar trabajando?");
      if (ok) resetTimer();
    }, TIEMPO_ADVERTENCIA);
    timerRef.current = setTimeout(() => {
      alert("🔒 Sesión cerrada automáticamente por inactividad (6 horas)");
      handleLogout();
    }, TIEMPO_INACTIVIDAD);
  };

  useEffect(() => {
    const eventos = ["mousedown", "keydown", "scroll", "touchstart", "click"];
    resetTimer();
    eventos.forEach(e => document.addEventListener(e, resetTimer));
    return () => {
      if (timerRef.current)        clearTimeout(timerRef.current);
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
      eventos.forEach(e => document.removeEventListener(e, resetTimer));
    };
  }, []);

  // ── Cargar datos ──
  const cargarOrdenes = async () => {
    try {
      const r = await authFetch(`${API}/ordenes`);
      const data = await r.json();
      setOrdenes(data || []);
    } catch { setOrdenes([]); }
    finally { setCargando(false); }
  };

  useEffect(() => {
    cargarOrdenes();
    authFetch(`${API}/mecanicos`).then(r => r.json()).then(setMecanicos).catch(() => {});
    const interval = setInterval(cargarOrdenes, 15000);
    return () => clearInterval(interval);
  }, []);

  // ── Filtros ──
  const ordenesFiltradas = ordenes.filter(o => {
    if (o.estado === "anulado") return false;
    const coincideEstado = filtroEstado === "todos" || o.estado === filtroEstado;
    const coincideBusqueda =
      o.cliente_nombre?.toLowerCase().includes(busqueda.toLowerCase()) ||
      o.vehiculo_modelo?.toLowerCase().includes(busqueda.toLowerCase()) ||
      o.vehiculo_patente?.toLowerCase().includes(busqueda.toLowerCase()) ||
      o.vehiculo_marca?.toLowerCase().includes(busqueda.toLowerCase());
    return coincideEstado && coincideBusqueda;
  });

  const totalPaginas    = Math.ceil(ordenesFiltradas.length / ordenesPorPagina);
  const ordenesPaginadas = ordenesFiltradas.slice(
    (paginaActual - 1) * ordenesPorPagina,
    paginaActual * ordenesPorPagina
  );

  useEffect(() => {
    if (paginaActual > totalPaginas && totalPaginas > 0) setPaginaActual(totalPaginas);
  }, [totalPaginas, paginaActual]);

  // ── Contadores por estado ──
  const contadores = {
    pendiente:  ordenes.filter(o => o.estado === "pendiente").length,
    en_proceso: ordenes.filter(o => o.estado === "en_proceso").length,
    finalizado: ordenes.filter(o => o.estado === "finalizado").length,
  };

  // ── Cambio rápido de estado ──
  const cambiarEstadoRapido = async (orden, nuevoEstado) => {
    try {
      await authFetch(`${API}/ordenes/${orden.id_orden}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estado:        nuevoEstado,
          observaciones: orden.observaciones || "",
          creado_por:    orden.creado_por || null,
        }),
      });
      cargarOrdenes();
    } catch { alert("Error de conexión"); }
  };

  // ── Abrir edición completa ──
  const abrirEditar = (o) => {
    setFormEdit({
      estado:      o.estado,
      mecanicoId:  o.creado_por || "",
      descripcion: o.observaciones || "",
    });
    setEditOrden(o);
    setVerOrden(null);
  };

  // ── Guardar edición ──
  const handleGuardarEdicion = async () => {
    if (!editOrden) return;
    setGuardando(true);
    try {
      const r = await authFetch(`${API}/ordenes/${editOrden.id_orden}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estado:        formEdit.estado,
          observaciones: formEdit.descripcion,
          creado_por:    formEdit.mecanicoId || null,
        }),
      });
      if (r.ok) { cargarOrdenes(); setEditOrden(null); }
      else { const d = await r.json(); alert(d.message || "Error al guardar"); }
    } catch { alert("Error de conexión"); }
    finally { setGuardando(false); }
  };

  const handleRegistrar = async (codigo) => {
    try {
      const r = await authFetch(`${API}/empleados/registrar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codigo }),
      });
      const data = await r.json();
      return { texto: data.message, tipo: r.ok ? "ok" : "error" };
    } catch {
      return { texto: "Error de conexión", tipo: "error" };
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("rol");
    localStorage.removeItem("tipo_usuario");
    localStorage.removeItem("nombre");
    localStorage.removeItem("username");
    navigate("/");
  };

  const nombreUsuario = localStorage.getItem("nombre") || "Personal";

  // ════════════════════════════════════
  // Vista: VER ORDEN DETALLE
  // ════════════════════════════════════
  if (verOrden) {
    return (
      <div className="personal-page">
        <header className="personal-header">
          <button className="btn-volver" onClick={() => setVerOrden(null)}>← Volver</button>
          <h1 className="personal-title">Orden #{verOrden.id_orden}</h1>
          <button className="btn-edit-header" onClick={() => abrirEditar(verOrden)}>✏ Editar</button>
        </header>

        <div className="detalle-card">

          {/* Estado prominente */}
          <div className="detalle-estado-row">
            <span className={`estado-badge-lg ${ESTADO_CLASS[verOrden.estado]}`}>
              {ESTADO_LABEL[verOrden.estado]}
            </span>
            {ESTADO_NEXT[verOrden.estado] && (
              <button
                className="btn-next-estado"
                onClick={() => { cambiarEstadoRapido(verOrden, ESTADO_NEXT[verOrden.estado]); setVerOrden(null); }}
              >
                {ESTADO_NEXT_LABEL[verOrden.estado]} → {ESTADO_LABEL[ESTADO_NEXT[verOrden.estado]]}
              </button>
            )}
          </div>

          <div className="detalle-grid">

            <div className="detalle-section">
              <p className="detalle-section-title">👤 Cliente</p>
              <p className="detalle-valor-grande">{verOrden.cliente_nombre}</p>
            </div>

            <div className="detalle-section">
              <p className="detalle-section-title">🚗 Vehículo</p>
              <p className="detalle-valor-grande">{verOrden.vehiculo_marca} {verOrden.vehiculo_modelo}</p>
              <p className="detalle-muted">{verOrden.vehiculo_patente} · {verOrden.vehiculo_anio}</p>
            </div>

            <div className="detalle-section">
              <p className="detalle-section-title">🔧 Servicio</p>
              <p className="detalle-valor-grande">{verOrden.servicio_nombre || "Sin servicio"}</p>
            </div>

            <div className="detalle-section">
              <p className="detalle-section-title">👨‍🔧 Mecánico asignado</p>
              <p className="detalle-valor-grande">{verOrden.mecanico_nombre || "Sin asignar"}</p>
            </div>

            <div className="detalle-section">
              <p className="detalle-section-title">📅 Fecha ingreso</p>
              <p className="detalle-valor-grande">{formatFecha(verOrden.fecha_ingreso)}</p>
              <p className="detalle-muted">{formatHora(verOrden.fecha_ingreso)}</p>
            </div>

            {verOrden.fecha_finalizacion && (
              <div className="detalle-section">
                <p className="detalle-section-title">✅ Fecha finalización</p>
                <p className="detalle-valor-grande">{formatFecha(verOrden.fecha_finalizacion)}</p>
              </div>
            )}

            {verOrden.observaciones && (
              <div className="detalle-section detalle-section--full">
                <p className="detalle-section-title">📝 Observaciones</p>
                <p className="detalle-observaciones">{verOrden.observaciones}</p>
              </div>
            )}

          </div>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════
  // Vista: LISTA PRINCIPAL
  // ════════════════════════════════════
  return (
    <div className="personal-page">

      {/* ── Header ── */}
      <header className="personal-header">
        <div className="personal-header-left">
          <img src="/logo.png" alt="Logo" className="personal-logo" />
          <div>
            <h1 className="personal-title">Taller</h1>
            <p className="personal-sub">Hola, {nombreUsuario} 👋 · {new Date().toLocaleDateString("es-AR", { weekday: "long", day: "2-digit", month: "long" })}</p>
          </div>
        </div>
        <div className="header-actions">
          <button className="btn-pad-toggle" onClick={() => setPadVisible(true)}>
            ⏱ Registrar Asistencia
          </button>
          <button className="logout-btn" onClick={handleLogout}>⎋ Cerrar Sesión</button>
        </div>
      </header>

      {/* ── Contadores ── */}
      <div className="contadores-row">
        <div className="contador-card contador-pendiente" onClick={() => { setFiltroEstado("pendiente"); setPaginaActual(1); }}>
          <span className="contador-icon">⏳</span>
          <div className="contador-info">
            <span className="contador-num">{contadores.pendiente}</span>
            <span className="contador-label">Pendientes</span>
          </div>
        </div>
        <div className="contador-card contador-proceso" onClick={() => { setFiltroEstado("en_proceso"); setPaginaActual(1); }}>
          <span className="contador-icon">🔧</span>
          <div className="contador-info">
            <span className="contador-num">{contadores.en_proceso}</span>
            <span className="contador-label">En Proceso</span>
          </div>
        </div>
        <div className="contador-card contador-ok" onClick={() => { setFiltroEstado("finalizado"); setPaginaActual(1); }}>
          <span className="contador-icon">✅</span>
          <div className="contador-info">
            <span className="contador-num">{contadores.finalizado}</span>
            <span className="contador-label">Finalizados</span>
          </div>
        </div>
        <div className="contador-card contador-total" onClick={() => { setFiltroEstado("todos"); setPaginaActual(1); }}>
          <span className="contador-icon">📋</span>
          <div className="contador-info">
            <span className="contador-num">{contadores.pendiente + contadores.en_proceso + contadores.finalizado}</span>
            <span className="contador-label">Total activas</span>
          </div>
        </div>
      </div>

      {/* ── Toolbar ── */}
      <div className="personal-toolbar">
        <input
          type="text"
          className="search-input"
          placeholder="🔍 Buscar cliente, vehículo o patente..."
          value={busqueda}
          onChange={e => { setBusqueda(e.target.value); setPaginaActual(1); }}
        />
        <div className="filtros-estado">
          {ESTADOS.map(e => (
            <button
              key={e}
              className={`filtro-btn ${filtroEstado === e ? "filtro-btn--active filtro-btn--" + e : ""}`}
              onClick={() => { setFiltroEstado(e); setPaginaActual(1); }}
            >
              {ESTADO_LABEL[e]}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tabla ── */}
      <div className="personal-table-wrap">
        {cargando ? (
          <div className="loading-msg">Cargando órdenes...</div>
        ) : (
          <table className="personal-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Cliente</th>
                <th>Vehículo</th>
                <th>Servicio</th>
                <th>Mecánico</th>
                <th>Hora ingreso</th>
                <th>Observaciones</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {ordenesPaginadas.length === 0 ? (
                <tr>
                  <td colSpan={9} className="empty-msg">Sin órdenes para mostrar</td>
                </tr>
              ) : (
                ordenesPaginadas.map(o => (
                  <tr key={o.id_orden}>
                    <td className="col-id">#{o.id_orden}</td>
                    <td>
                      <p className="col-nombre">{o.cliente_nombre}</p>
                    </td>
                    <td>
                      <p className="col-vehiculo">{o.vehiculo_marca} {o.vehiculo_modelo}</p>
                      <p className="col-patente">{o.vehiculo_patente} · {o.vehiculo_anio}</p>
                    </td>
                    <td>{o.servicio_nombre || <span className="text-muted">—</span>}</td>
                    <td>{o.mecanico_nombre || <span className="text-muted">Sin asignar</span>}</td>
                    <td className="text-muted">
                      <p>{formatFecha(o.fecha_ingreso)}</p>
                      <p>{formatHora(o.fecha_ingreso)}</p>
                    </td>
                    <td className="col-obs">
                      {o.observaciones
                        ? <span className="obs-text" title={o.observaciones}>{o.observaciones.slice(0, 40)}{o.observaciones.length > 40 ? "…" : ""}</span>
                        : <span className="text-muted">—</span>
                      }
                    </td>
                    <td>
                      <span className={`estado-badge ${ESTADO_CLASS[o.estado]}`}>
                        {ESTADO_LABEL[o.estado]}
                      </span>
                    </td>
                    <td className="col-acciones">
                      <button className="btn-ver" onClick={() => setVerOrden(o)}>👁 Ver</button>
                      <button className="btn-editar" onClick={() => abrirEditar(o)}>✏</button>
                      {ESTADO_NEXT[o.estado] && (
                        <button
                          className={`btn-next btn-next--${ESTADO_NEXT[o.estado]}`}
                          onClick={() => cambiarEstadoRapido(o, ESTADO_NEXT[o.estado])}
                          title={`Pasar a ${ESTADO_LABEL[ESTADO_NEXT[o.estado]]}`}
                        >
                          {ESTADO_NEXT_LABEL[o.estado]}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Paginación ── */}
      <div className="paginacion">
        <button
          className="btn-pag"
          disabled={paginaActual === 1}
          onClick={() => setPaginaActual(p => p - 1)}
        >← Anterior</button>
        <span className="pag-info">Página {paginaActual} de {totalPaginas || 1}</span>
        <button
          className="btn-pag"
          disabled={paginaActual === totalPaginas || totalPaginas === 0}
          onClick={() => setPaginaActual(p => p + 1)}
        >Siguiente →</button>
      </div>

      {/* ── Modal Editar ── */}
      {editOrden && (
        <div className="modal-overlay" onClick={() => setEditOrden(null)}>
          <div className="modal-edit" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">Editar Orden #{editOrden.id_orden}</h2>

            <div className="modal-info">
              <p className="modal-cliente">👤 {editOrden.cliente_nombre}</p>
              <p className="modal-vehiculo">🚗 {editOrden.vehiculo_marca} {editOrden.vehiculo_modelo} — {editOrden.vehiculo_patente}</p>
            </div>

            <div className="modal-fields">
              <div className="field">
                <label>Estado</label>
                <div className="estado-btns">
                  {ESTADOS.filter(e => e !== "todos").map(e => (
                    <button
                      key={e}
                      className={`estado-opt ${formEdit.estado === e ? "estado-opt--active estado-opt--" + e : ""}`}
                      onClick={() => setFormEdit(f => ({ ...f, estado: e }))}
                    >
                      {ESTADO_LABEL[e]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label>Mecánico asignado</label>
                <select
                  value={formEdit.mecanicoId}
                  onChange={e => setFormEdit(f => ({ ...f, mecanicoId: e.target.value }))}
                >
                  <option value="">Sin asignar</option>
                  {mecanicos.map(m => (
                    <option key={m.id_usuario} value={m.id_usuario}>{m.nombre}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Observaciones</label>
                <textarea
                  rows={4}
                  placeholder="Notas sobre el trabajo..."
                  value={formEdit.descripcion}
                  onChange={e => setFormEdit(f => ({ ...f, descripcion: e.target.value }))}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn-cancelar" onClick={() => setEditOrden(null)}>Cancelar</button>
              <button className="btn-guardar" onClick={handleGuardarEdicion} disabled={guardando}>
                {guardando ? "Guardando..." : "💾 Guardar Cambios"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ── Modal Pad ── */}
      {padVisible && (
        <div className="modal-overlay" onClick={() => setPadVisible(false)}>
          <div onClick={e => e.stopPropagation()}>
            <PadNumerico onRegistrar={handleRegistrar} />
          </div>
        </div>
      )}
    </div>
  );
}