import { API } from "../../config/api";
import { useState, useEffect } from "react";
import "./taller.css";

const TOKEN = () => localStorage.getItem("token");

const ESTADOS = ["todos", "pendiente", "en_proceso", "finalizado"];


const ESTADO_LABEL = {
  todos:       "Todos",
  pendiente:   "Pendiente",
  en_proceso:  "En Proceso",
  finalizado:  "Finalizado",
  anulado: "Anulado",
};

const ESTADO_CLASS = {
  pendiente:  "estado-pendiente",
  en_proceso: "estado-proceso",
  finalizado: "estado-terminado",
  anulado: "estado-anulado",
};

const EMPTY_FORM = {
  clienteId: "", vehiculoId: "", servicioId: "",
  mecanicoId: "", descripcion: "", estado: "pendiente",
};

const formatFecha = (f) => {
  if (!f) return "-";
  return new Date(f).toLocaleDateString("es-AR");
};

export default function Taller() {
  const rol = localStorage.getItem("rol");
  const esDueno = rol === "dueno";
  const [ordenes, setOrdenes]       = useState([]);
  const [clientes, setClientes]     = useState([]);
  const [servicios, setServicios]   = useState([]);
  const [mecanicos, setMecanicos]   = useState([]);
  const [busqueda, setBusqueda]     = useState("");
  const [filtroEstado, setFiltroEstado] = useState("pendiente");
  const [verAnulados, setVerAnulados] = useState(false);
  const [modalOpen, setModalOpen]   = useState(false);
  const [verOrden, setVerOrden]     = useState(null);
  const [editOrden, setEditOrden]   = useState(null);
  const [form, setForm]             = useState(EMPTY_FORM);
  const [busqCliente, setBusqCliente] = useState("");
  const [clienteSel, setClienteSel] = useState(null);
  const [vehiculosCliente, setVehiculosCliente] = useState([]);
  const [guardando, setGuardando]   = useState(false);
  const [errors, setErrors]         = useState({});
  const [paginaActual, setPaginaActual] = useState(1);
  const ordenesPorPagina = 12;

  // ── Cargar datos iniciales ──
  useEffect(() => {
    cargarOrdenes();
    fetch(`${API}/clientes`, { headers: { Authorization: `Bearer ${TOKEN()}` } })
      .then(r => r.json()).then(setClientes).catch(() => {});
    fetch(`${API}/servicios`, { headers: { Authorization: `Bearer ${TOKEN()}` } })
      .then(r => r.json()).then(setServicios).catch(() => {});
    fetch(`${API}/mecanicos`, { headers: { Authorization: `Bearer ${TOKEN()}` } })
      .then(r => r.json()).then(setMecanicos).catch(() => {});
  }, []);

  useEffect(() => {
  if (!clienteSel?.id) {
    setVehiculosCliente([]);
    return;
  }

  fetch(`${API}/clientes/${clienteSel.id}/vehiculos`, {
    headers: { Authorization: `Bearer ${TOKEN()}` },
  })
    .then(r => r.json())
    .then(data => {
      setVehiculosCliente(data || []);
    })
    .catch(() => {
      setVehiculosCliente([]);
    });
}, [clienteSel]);


  const cargarOrdenes = () => {
    fetch(`${API}/ordenes`, { headers: { Authorization: `Bearer ${TOKEN()}` } })
      .then(r => r.json()).then(setOrdenes).catch(() => {});
  };

  const ordenesFiltradas = ordenes.filter(o => {
    const coincideBusqueda =
      o.cliente_nombre?.toLowerCase().includes(busqueda.toLowerCase()) ||
      o.vehiculo_modelo?.toLowerCase().includes(busqueda.toLowerCase()) ||
      o.vehiculo_patente?.toLowerCase().includes(busqueda.toLowerCase());

    if (verAnulados) {
      return o.estado === "anulado" && coincideBusqueda;
    }

    const coincideEstado =
      filtroEstado === "todos" || o.estado === filtroEstado;

    return o.estado !== "anulado" && coincideBusqueda && coincideEstado;
  });




  const indiceUltima = paginaActual * ordenesPorPagina;
  const indicePrimera = indiceUltima - ordenesPorPagina;

  const ordenesPaginadas = ordenesFiltradas.slice(indicePrimera, indiceUltima);

  const totalPaginas = Math.ceil(ordenesFiltradas.length / ordenesPorPagina);

  useEffect(() => {
    if (paginaActual > totalPaginas && totalPaginas > 0) {
      setPaginaActual(totalPaginas);
    }
  }, [totalPaginas, paginaActual]);



  const clientesFiltrados = clientes.filter(c =>
    c.nombre.toLowerCase().includes(busqCliente.toLowerCase())
  );

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const validate = () => {
    const e = {};
    if (!form.clienteId)  e.clienteId  = "Requerido";
    if (!form.vehiculoId) e.vehiculoId = "Requerido";
    if (!form.servicioId) e.servicioId = "Requerido";
    return e;
  };

  const abrirNuevaOrden = () => {
    setForm(EMPTY_FORM);
    setClienteSel(null);
    setBusqCliente("");
    setErrors({});
    setModalOpen(true);
  };

  // ── Guardar nueva orden ──
  const handleGuardar = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setGuardando(true);
    try {
      const res = await fetch(`${API}/ordenes`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${TOKEN()}` },
        body: JSON.stringify({
          id_vehiculo:  form.vehiculoId,
          id_servicio:  form.servicioId,
          creado_por:   form.mecanicoId || null,
          observaciones: form.descripcion,
          estado:       form.estado,
        }),
      });
      if (res.ok) { cargarOrdenes(); setModalOpen(false); }
      else { const d = await res.json(); alert(d.message || "Error al guardar"); }
    } catch { alert("Error de conexión"); }
    finally { setGuardando(false); }
  };

  // ── Guardar edición ──
  const handleGuardarEdicion = async () => {
    if (!editOrden) return;
    setGuardando(true);
    try {
      const res = await fetch(`${API}/ordenes/${editOrden.id_orden}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${TOKEN()}` },
        body: JSON.stringify({
          observaciones: form.descripcion,
          estado:        form.estado,
          creado_por:    form.mecanicoId || null,
        }),
      });
      if (res.ok) { cargarOrdenes(); setEditOrden(null); }
      else { const d = await res.json(); alert(d.message || "Error al editar"); }
    } catch { alert("Error de conexión"); }
    finally { setGuardando(false); }
  };

  // ── Anular orden ──
  const handleAnular = async (id) => {
    if (!window.confirm("¿Anular esta orden?")) return;
    try {
      await fetch(`${API}/ordenes/${id}/anular`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      cargarOrdenes();
    } catch { alert("Error de conexión"); }
  };

  const handleReactivar = async (id) => {
    try {
      await fetch(`${API}/ordenes/${id}/reactivar`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      cargarOrdenes();
    } catch { alert("Error de conexión"); }
  };

  // ── Abrir edición ──
  const abrirEditar = (o) => {
    setForm({
      clienteId:   o.id_cliente || "",
      vehiculoId:  o.id_vehiculo || "",
      servicioId:  o.id_servicio || "",
      mecanicoId:  o.creado_por || "",
      descripcion: o.observaciones || "",
      estado:      o.estado || "Pendiente",
    });
    setEditOrden(o);
  };

  // ════════════════════════════════════
  // Vista: VER ORDEN
  // ════════════════════════════════════
  if (verOrden) {
    return (
      <div className="taller-page">
        <div className="page-header"><h1>Taller</h1></div>

        <div className="breadcrumb">
          <span
            className="breadcrumb-link"
            onClick={() => setVerOrden(null)}
          >
            Taller
          </span>

          <span className="breadcrumb-sep">›</span>

          <span>Orden #{verOrden.id_orden}</span>

          <div className="perfil-header-actions">
            {!esDueno && (
              <>
                <button
                  className="btn-primary"
                  onClick={() => {
                    abrirEditar(verOrden);
                    setVerOrden(null);
                  }}
                >
                  ✏ Editar
                </button>

                <button
                  className="btn-danger"
                  onClick={() => {
                    handleAnular(verOrden.id_orden);
                    setVerOrden(null);
                  }}
                >
                  ✕ Anular
                </button>
              </>
            )}
          </div>
        </div>

        <button className="btn-volver" onClick={() => setVerOrden(null)}>← Volver a Taller</button>

        <div className="perfil-card">
          <div className="perfil-left">
            <div className="perfil-avatar">#{verOrden.id_orden}</div>
            <h2 className="perfil-nombre">{verOrden.cliente_nombre}</h2>
            <p className="perfil-sub">{verOrden.vehiculo_modelo}</p>
            <p className="perfil-sub">{verOrden.vehiculo_patente}</p>
            <span className={`estado-badge ${ESTADO_CLASS[verOrden.estado] || ""}`}>
              {ESTADO_LABEL[verOrden.estado] || verOrden.estado}
            </span>
          </div>

          <div className="perfil-right">
            <div className="perfil-info-box">
              <p className="perfil-info-title">Detalle de Orden</p>
              <div className="perfil-info-row">
                <span className="perfil-info-icon">🔧</span>
                <div>
                  <p className="perfil-info-main">{verOrden.servicio_nombre || "Sin servicio"}</p>
                  <p className="perfil-info-muted">Tipo de trabajo</p>
                </div>
              </div>
              <div className="perfil-info-row">
                <span className="perfil-info-icon">👤</span>
                <div>
                  <p className="perfil-info-main">{verOrden.mecanico_nombre || "Sin asignar"}</p>
                  <p className="perfil-info-muted">Mecánico</p>
                </div>
              </div>
              <div className="perfil-info-row">
                <span className="perfil-info-icon">📅</span>
                <div>
                  <p className="perfil-info-main">{formatFecha(verOrden.fecha_ingreso)}</p>
                  <p className="perfil-info-muted">Fecha de ingreso</p>
                </div>
              </div>
              {verOrden.fecha_finalizacion && (
                <div className="perfil-info-row">
                  <span className="perfil-info-icon">✅</span>
                  <div>
                    <p className="perfil-info-main">{formatFecha(verOrden.fecha_finalizacion)}</p>
                    <p className="perfil-info-muted">Fecha de finalización</p>
                  </div>
                </div>
              )}
              {verOrden.observaciones && (
                <div className="perfil-info-row">
                  <span className="perfil-info-icon">📝</span>
                  <p className="perfil-info-main">{verOrden.observaciones}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════
  // Vista: LISTA
  // ════════════════════════════════════
  return (
    <div className="taller-page">
      <div className="page-header"><h1>Taller</h1></div>

      <div className="taller-toolbar">
  <div className="toolbar-left">
    {!esDueno &&(
    <button className="btn-nuevo" onClick={abrirNuevaOrden}>
      + Nueva Orden
    </button>
    )}
    <input
      type="text"
      placeholder="🔍 Buscar cliente, vehículo o patente..."
      className="search-input"
      value={busqueda}
      onChange={(e) => {
        setBusqueda(e.target.value);
        setPaginaActual(1);
      }}
    />
  </div>

  <div className="toolbar-right">
      <button
        className={`btn-outline ${verAnulados ? "btn-outline--active" : ""}`}
        onClick={() => {
          setVerAnulados(!verAnulados);
          setBusqueda("");
          setPaginaActual(1);
        }}
      >
        {verAnulados ? "👁 Ver activas" : "🚫 Ver anuladas"}
      </button>

      {ESTADOS.map((e) => (
        <button
          key={e}
          className={filtroEstado === e ? "btn-primary" : "btn-outline"}
          onClick={() => {
            setFiltroEstado(e);
            setPaginaActual(1);
          }}
        >
          {ESTADO_LABEL[e]}
        </button>
      ))}
    </div>
  </div>

    <div className="taller-table-wrap">

        <table className="clientes-table">
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Vehículo</th>
              <th>Estado</th>
              <th>Fecha</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {ordenesFiltradas.length === 0 ? (
              <tr><td colSpan={5} className="text-muted text-center">Sin órdenes</td></tr>
            ) : (
              ordenesPaginadas.map((o) => (
                <tr key={o.id_orden}>
                  <td>
                    <span className="col-nombre">{o.cliente_nombre}</span>
                    <span className="vehiculo-marca">{o.vehiculo_patente}; {o.vehiculo_modelo}</span>
                  </td>
                  <td>
                    <span className="vehiculo-modelo">{o.vehiculo_marca} {o.vehiculo_modelo}</span>
                    <span className="vehiculo-marca">{o.vehiculo_anio}</span>
                  </td>
                  <td>
                    <span className={`estado-badge ${ESTADO_CLASS[o.estado] || ""}`}>{o.estado}</span>
                  </td>
                  <td>{formatFecha(o.fecha_ingreso)}</td>
                  <td className="orden-acciones">
                    {verAnulados ? (
                      <button
                        className="btn-primary btn-sm"
                        onClick={() => handleReactivar(o.id_orden)}
                      >
                        ✅ Reactivar
                      </button>
                    ) : (
                      <>
                        <button
                          className="btn-primary btn-sm"
                          onClick={() => setVerOrden(o)}
                        >
                          👁 Ver
                        </button>

                        {!esDueno && (
                          <>
                            <button
                              className="btn-edit btn-sm"
                              onClick={() => abrirEditar(o)}
                            >
                              ✏ Editar
                            </button>

                            <button
                              className="btn-danger btn-sm"
                              onClick={() => handleAnular(o.id_orden)}
                            >
                              ✕ Anular
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="paginacion">
        <button
          className="btn-outline"
          disabled={paginaActual === 1}
          onClick={() => setPaginaActual(paginaActual - 1)}
        >
          ← Anterior
        </button>

        <span style={{ alignSelf: "center" }}>
          Página {paginaActual} de {totalPaginas || 1}
        </span>

        <button
          className="btn-outline"
          disabled={paginaActual === totalPaginas || totalPaginas === 0}
          onClick={() => setPaginaActual(paginaActual + 1)}
        >
          Siguiente →
        </button>
      </div>



      {/* Modal Nueva Orden */}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">Nueva Orden</h2>

            {/* Sección cliente */}
            <div className="modal-section">
              <p className="modal-section-title">👤 Cliente</p>
              <input
                className="search-input"
                style={{ width: "100%", marginBottom: 12 }}
                placeholder="🔍 Buscar Cliente"
                value={busqCliente}
                onChange={e => { setBusqCliente(e.target.value); setClienteSel(null); setForm({ ...form, clienteId: "", vehiculoId: "" }); }}
              />
              {errors.clienteId && <span className="error-msg">{errors.clienteId}</span>}
              <div className="clientes-lista">
                {clientesFiltrados.slice(0, 5).map(c => (
                  <div
                    key={c.id}
                    className={`cliente-item ${clienteSel?.id === c.id ? "cliente-item--sel" : ""}`}
                    onClick={() => {
                      setClienteSel(c);
                      setBusqCliente(c.nombre);

                      setForm(prev => ({
                        ...prev,
                        clienteId: c.id,
                        vehiculoId: "",
                      }));
                    }}
                  >
                    <p className="cliente-item-nombre">{c.nombre}</p>
                    <p className="cliente-item-sub">
                      {c.vehiculo?.marca} {c.vehiculo?.modelo}: {c.vehiculo?.patente}
                    </p>
                    <p className="cliente-item-sub">{c.telefono}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Sección detalle */}
            <div className="modal-section">
              <p className="modal-section-title">📋 Detalle de Orden</p>
              <div className="modal-grid">
                <div className="field">
                  <label>Tipo de trabajo <span className="required">*</span></label>
                  <select name="servicioId" value={form.servicioId} onChange={handleChange} className={errors.servicioId ? "input-error" : ""}>
                    <option value="">Seleccionar...</option>
                    {servicios.map(s => <option key={s.id_servicio} value={s.id_servicio}>{s.nombre}</option>)}
                  </select>
                  {errors.servicioId && <span className="error-msg">{errors.servicioId}</span>}
                </div>
                <div className="field">
                  <label>Mecánico</label>
                  <select name="mecanicoId" value={form.mecanicoId} onChange={handleChange}>
                    <option value="">Sin asignar</option>
                    {mecanicos.map(m => <option key={m.id_usuario} value={m.id_usuario}>{m.nombre}</option>)}
                  </select>
                </div>
                <div className="field" style={{ gridColumn: "1 / -1" }}>
                  <label>Vehículo <span className="required">*</span></label>
                  <select name="vehiculoId" value={form.vehiculoId} onChange={handleChange} className={errors.vehiculoId ? "input-error" : ""}>
                    <option value="">Seleccionar cliente primero</option>
                    {vehiculosCliente.map(v => (
                      <option key={v.id} value={v.id}>{v.marca} {v.modelo} — {v.patente}</option>
                    ))}
                  </select>
                  {errors.vehiculoId && <span className="error-msg">{errors.vehiculoId}</span>}
                </div>
              </div>
              <div className="modal-grid" style={{ marginTop: 14 }}>
                <div className="field">
                  <label>Descripción</label>
                  <textarea name="descripcion" value={form.descripcion} onChange={handleChange} rows={3} placeholder="Observaciones..." />
                </div>
                <div className="field">
                  <label>Estado</label>
                  <select name="estado" value={form.estado} onChange={handleChange}>
                    {ESTADOS.filter(e => e !== "todos").map(e => (
                      <option key={e} value={e}>{ESTADO_LABEL[e]}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn-primary" onClick={handleGuardar} disabled={guardando}>
                {guardando ? "Guardando..." : "💾 Guardar Orden"}
              </button>
              <button className="btn-outline" onClick={() => setModalOpen(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Editar Orden */}
      {editOrden && (
        <div className="modal-overlay" onClick={() => setEditOrden(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">Editar Orden #{editOrden.id_orden}</h2>

            <div className="modal-section">
              <p className="modal-section-title">👤 {editOrden.cliente_nombre}</p>
              <p className="text-muted" style={{ fontSize: 13 }}>
                🚗 {editOrden.vehiculo_marca} {editOrden.vehiculo_modelo} — {editOrden.vehiculo_patente}
              </p>
            </div>

            <div className="modal-section">
              <p className="modal-section-title">📋 Detalle de Orden</p>
              <div className="modal-grid">
                <div className="field">
                  <label>Mecánico</label>
                  <select name="mecanicoId" value={form.mecanicoId} onChange={handleChange}>
                    <option value="">Sin asignar</option>
                    {mecanicos.map(m => <option key={m.id_usuario} value={m.id_usuario}>{m.nombre}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Estado</label>
                  <select name="estado" value={form.estado} onChange={handleChange}>
                    {ESTADOS.filter(e => e !== "todos").map(e => (
                      <option key={e} value={e}>{ESTADO_LABEL[e]}</option>
                    ))}
                  </select>
                </div>
                <div className="field" style={{ gridColumn: "1 / -1" }}>
                  <label>Descripción / Observaciones</label>
                  <textarea name="descripcion" value={form.descripcion} onChange={handleChange} rows={3} />
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn-outline" onClick={() => setEditOrden(null)}>Cancelar</button>
              <button className="btn-primary" onClick={handleGuardarEdicion} disabled={guardando}>
                {guardando ? "Guardando..." : "💾 Guardar Cambios"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}