import { API } from "../../config/api";
import { useState, useEffect, useMemo } from "react";
import "./clientes.css";

const EMPTY_FORM = {
  nombre: "", dni: "", telefono: "", email: "",
  marca: "", modelo: "", anio: "", patente: "", nota: "",
};

const EMPTY_VEHICULO = {
  marca: "", modelo: "", anio: "", patente: "",
};

const ESTADO_LABEL = {
  pendiente:  "Pendiente",
  en_proceso: "En Proceso",
  finalizado: "Finalizado",
};

const ESTADO_CLASS = {
  pendiente:  "estado-pendiente",
  en_proceso: "estado-proceso",
  finalizado: "estado-terminado",
};

const TOKEN = () => localStorage.getItem("token");


export default function Clientes() {
  const rol = localStorage.getItem("rol");
  const esDueno = rol === "dueno";
  const [clientes, setClientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [paginaActual, setPaginaActual] = useState(1);
  const clientesPorPagina = 12;
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [perfilId, setPerfilId] = useState(null);
  const [ordenesCliente, setOrdenesCliente] = useState([]);
  const [editando, setEditando] = useState(false);
  const [confirmDesactivar, setConfirmDesactivar] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [verDesactivados, setVerDesactivados] = useState(false);
  const [ordenDetalle, setOrdenDetalle] = useState(null);
  const [verTodasOrdenes, setVerTodasOrdenes] = useState(false);
  const [modalNuevoVehiculo, setModalNuevoVehiculo] = useState(false);
  const [formVehiculo, setFormVehiculo] = useState(EMPTY_VEHICULO);
  const [vehiculosPerfil, setVehiculosPerfil] = useState([]);

  // ── Cargar clientes ──
  useEffect(() => {
    fetch(`${API}/clientes`, {
      headers: { Authorization: `Bearer ${TOKEN()}` },
    })
      .then(r => r.json())
      .then(data => { 
        setClientes(data); 
        setCargando(false); 
      })
      .catch(() => setCargando(false));
  }, []);

  // ── Cargar órdenes del cliente al abrir perfil ──
  useEffect(() => {
    if (!perfilId) return;
    setOrdenesCliente([]);
    fetch(`${API}/ordenes/cliente/${perfilId}`, {
      headers: { Authorization: `Bearer ${TOKEN()}` },
    })
      .then(r => r.json())
      .then(setOrdenesCliente)
      .catch(() => setOrdenesCliente([]));
  }, [perfilId]);

  // ── Cargar vehículos del cliente al abrir perfil ──
  useEffect(() => {
    if (!perfilId) return;
    setVehiculosPerfil([]);
    fetch(`${API}/clientes/${perfilId}/vehiculos`, {
      headers: { Authorization: `Bearer ${TOKEN()}` },
    })
      .then(r => r.json())
      .then(data => {
        // Si el endpoint devuelve vehículos, los usamos
        // Si no existe el endpoint, usamos el vehículo principal del cliente
        setVehiculosPerfil(data);
      })
      .catch(() => {
        // Si falla, usar el vehículo del perfil como fallback
        const cliente = clientes.find(c => c.id === perfilId);
        if (cliente?.vehiculos?.length > 0) {
          setVehiculosPerfil(cliente.vehiculos);
        }
      });
  }, [perfilId, clientes]);

  // ── Resetear página al cambiar búsqueda o filtro ──
  useEffect(() => {
    setPaginaActual(1);
  }, [busqueda, verDesactivados]);

  // ── Filtrado de clientes usando useMemo ──
  const clientesFiltrados = useMemo(() => {
    return clientes.filter(c => {
      const cumpleFiltroActivo = verDesactivados ? !c.activo : !!c.activo;
      const cumpleBusqueda = busqueda === "" || 
        c.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        c.telefono.includes(busqueda);
      return cumpleFiltroActivo && cumpleBusqueda;
    });
  }, [clientes, busqueda, verDesactivados]);

  // ── Cálculos de paginación usando useMemo ──
  const totalPaginas = useMemo(() => {
    return Math.max(1, Math.ceil(clientesFiltrados.length / clientesPorPagina));
  }, [clientesFiltrados.length]);

  const clientesActuales = useMemo(() => {
    const indexPrimero = (paginaActual - 1) * clientesPorPagina;
    const indexUltimo = indexPrimero + clientesPorPagina;
    return clientesFiltrados.slice(indexPrimero, indexUltimo);
  }, [clientesFiltrados, paginaActual]);

  const clientePerfil = useMemo(() => {
    return clientes.find(c => c.id === perfilId);
  }, [clientes, perfilId]);

  // ── Ajustar página si excede el total ──
  useEffect(() => {
    if (paginaActual > totalPaginas && totalPaginas > 0) {
      setPaginaActual(totalPaginas);
    }
  }, [totalPaginas, paginaActual]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const handleChangeVehiculo = (e) => {
    setFormVehiculo({ ...formVehiculo, [e.target.name]: e.target.value });
  };

  const validate = () => {
    const e = {};
    if (!form.nombre.trim()) e.nombre = "Requerido";
    if (!form.dni.trim()) e.dni = "Requerido";
    if (!form.telefono.trim()) e.telefono = "Requerido";
    if (!form.email.trim()) e.email = "Requerido";
    return e;
  };

  const handleGuardar = async () => {
    const e = validate();
    if (Object.keys(e).length) { 
      setErrors(e); 
      return; 
    }
    
    setGuardando(true);
    try {
      const res = await fetch(`${API}/clientes`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json", 
          Authorization: `Bearer ${TOKEN()}` 
        },
        body: JSON.stringify({
          nombre: form.nombre, 
          dni: form.dni,
          telefono: form.telefono, 
          email: form.email,
          vehiculos: [{
            marca: form.marca, 
            modelo: form.modelo, 
            patente: form.patente, 
            anio: form.anio 
          }],
          nota: form.nota,
        }),
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setClientes(prev => [...prev, { ...data, activo: true }]);
        setModalOpen(false);
        setForm(EMPTY_FORM);
        setErrors({});
      } else {
        alert(data.message || "Error al guardar");
      }
    } catch (error) {
      alert("Error de conexión al guardar el cliente");
    } finally {
      setGuardando(false);
    }
  };

  const handleAbrirEditar = () => {
    if (!clientePerfil) return;
    setForm({
      nombre: clientePerfil.nombre || "",
      dni: clientePerfil.dni || "",
      telefono: clientePerfil.telefono || "",
      email: clientePerfil.email || "",
      marca: clientePerfil.vehiculos?.[0]?.marca || "",
      modelo: clientePerfil.vehiculos?.[0]?.modelo || "",
      anio: clientePerfil.vehiculos?.[0]?.anio || "",
      patente: clientePerfil.vehiculos?.[0]?.patente || "",
      nota: clientePerfil.nota || "",
    });
    setErrors({});
    setEditando(true);
  };

  const handleGuardarEdicion = async () => {
    if (!clientePerfil) return;
    
    const e = validate();
    if (Object.keys(e).length) { 
      setErrors(e); 
      return; 
    }
    
    setGuardando(true);
    try {
      const res = await fetch(`${API}/clientes/${clientePerfil.id}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json", 
          Authorization: `Bearer ${TOKEN()}` 
        },
        body: JSON.stringify({
          nombre: form.nombre, 
          dni: form.dni,
          telefono: form.telefono, 
          email: form.email,
          vehiculos: [{ 
            marca: form.marca, 
            modelo: form.modelo, 
            patente: form.patente, 
            anio: form.anio 
          }],
          nota: form.nota,
        }),
      });

      if (res.ok) {
        setClientes(prev => prev.map(c =>
          c.id === clientePerfil.id
            ? { 
                ...c,
                nombre: form.nombre,
                dni: form.dni,
                telefono: form.telefono,
                email: form.email,
                vehiculos: [{
                  marca: form.marca,
                  modelo: form.modelo,
                  patente: form.patente,
                  anio: form.anio
                }],
                nota: form.nota 
              }
            : c
        ));
        setEditando(false);
      } else {
        alert("Error al actualizar el cliente");
      }
    } catch (error) {
      alert("Error de conexión al actualizar");
    } finally {
      setGuardando(false);
    }
  };

  const handleDesactivar = async () => {
    if (!clientePerfil) return;
    
    try {
      const res = await fetch(`${API}/clientes/${clientePerfil.id}/desactivar`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });

      if (res.ok) {
        setClientes(prev => prev.map(c =>
          c.id === clientePerfil.id ? { ...c, activo: false } : c
        ));
        setConfirmDesactivar(false);
        setPerfilId(null);
      }
    } catch (error) {
      alert("Error al desactivar el cliente");
    }
  };

  const handleReactivar = async (id) => {
    try {
      const res = await fetch(`${API}/clientes/${id}/reactivar`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });

      if (res.ok) {
        setClientes(prev => prev.map(c =>
          c.id === id ? { ...c, activo: true } : c
        ));
      }
    } catch (error) {
      alert("Error al reactivar el cliente");
    }
  };

  const handleCambiarPagina = (direccion) => {
    setPaginaActual(prev => {
      if (direccion === 'anterior' && prev > 1) {
        return prev - 1;
      }
      if (direccion === 'siguiente' && prev < totalPaginas) {
        return prev + 1;
      }
      return prev;
    });
  };

  const handleAgregarVehiculo = async () => {
    if (!formVehiculo.marca || !formVehiculo.modelo || !formVehiculo.patente) {
      alert("Por favor completa marca, modelo y patente");
      return;
    }

    setGuardando(true);
    try {
      const res = await fetch(`${API}/clientes/${perfilId}/vehiculos`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${TOKEN()}` 
        },
        body: JSON.stringify(formVehiculo),
      });

      const data = await res.json();

      if (res.ok) {
        setVehiculosPerfil(prev => [...prev, data]);
        setModalNuevoVehiculo(false);
        setFormVehiculo(EMPTY_VEHICULO);
      } else {
        alert(data.message || "Error al agregar vehículo");
      }
    } catch (error) {
      alert("Error de conexión al agregar vehículo");
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarVehiculo = async (vehiculoId) => {
    if (!window.confirm("¿Eliminar este vehículo?")) return;

    try {
      const res = await fetch(`${API}/vehiculos/${vehiculoId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });

      if (res.ok) {
        setVehiculosPerfil(prev => prev.filter(v => v.id !== vehiculoId));
      }
    } catch (error) {
      alert("Error al eliminar vehículo");
    }
  };

  // ════════════════════════════════════
  // Vista: PERFIL
  // ════════════════════════════════════
  if (perfilId && clientePerfil) {
    return (
      <div className="clientes-page">
        <div className="page-header"><h1>Clientes</h1></div>

        <div className="breadcrumb">
          <span 
            className="breadcrumb-link" 
            onClick={() => { 
              setPerfilId(null); 
              setOrdenesCliente([]); 
              setVehiculosPerfil([]);
            }}
          >
            Clientes
          </span>
          <span className="breadcrumb-sep">›</span>
          <span>{clientePerfil.nombre}</span>
          <div className="perfil-header-actions">
            {!esDueno && (
            <>
            <button className="btn-primary" onClick={handleAbrirEditar}>✏ Editar</button>
            <button className="btn-danger" onClick={() => setConfirmDesactivar(true)}>🚫 Desactivar</button>
            </>
            )}
          </div>
        </div>

        <button 
          className="btn-volver" 
          onClick={() => { 
            setPerfilId(null); 
            setOrdenesCliente([]); 
            setVehiculosPerfil([]);
          }}
        >
          ← Volver a Clientes
        </button>

        <div className="perfil-card">
          <div className="perfil-left">
            <div className="perfil-avatar">{clientePerfil?.nombre?.charAt(0) || "?"}</div>
            <h2 className="perfil-nombre">{clientePerfil.nombre}</h2>
            <p className="perfil-sub">DNI: {clientePerfil.dni}</p>
          </div>

          <div className="perfil-right">
            <div className="perfil-info-box">
              <p className="perfil-info-title">Información de Contacto</p>
              <div className="perfil-info-row">
                <span className="perfil-info-icon">📞</span>
                <p className="perfil-info-main">{clientePerfil.telefono}</p>
              </div>
              <div className="perfil-info-row">
                <span className="perfil-info-icon">✉</span>
                <p className="perfil-info-main">{clientePerfil.email}</p>
              </div>
            </div>

            {/* Sección de Vehículos */}
            <div className="perfil-info-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <p className="perfil-info-title">Vehículos</p>
                {!esDueno && (
                <button 
                  className="btn-primary btn-sm" 
                  onClick={() => setModalNuevoVehiculo(true)}
                  style={{ fontSize: '0.875rem', padding: '0.25rem 0.75rem' }}
                >
                  + Agregar Vehículo
                </button>
                )}
              </div>
              
              {vehiculosPerfil.length === 0 ? (
                <p className="text-muted">Sin vehículos registrados</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {vehiculosPerfil.map((v, idx) => (
                    <div 
                      key={v.id || idx} 
                      className="perfil-info-row"
                      style={{ 
                        border: '1px solid #e2e8f0', 
                        borderRadius: '8px', 
                        padding: '0.75rem',
                        position: 'relative'
                      }}
                    >
                      <span className="perfil-info-icon">🚗</span>
                      <div style={{ flex: 1 }}>
                        <p className="perfil-info-main">
                          {v.marca || "—"} {v.modelo || ""}
                        </p>
                        <p className="perfil-info-muted">
                          {v.patente || "—"} • {v.anio || "—"}
                        </p>
                      </div>
                      {vehiculosPerfil.length > 1 && !esDueno && (
                        <button
                          onClick={() => handleEliminarVehiculo(v.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#ef4444',
                            cursor: 'pointer',
                            fontSize: '1.2rem',
                            padding: '0.25rem'
                          }}
                          title="Eliminar vehículo"
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="ordenes-section">
              <h3>Órdenes Recientes</h3>
              {ordenesCliente.length === 0 ? (
                <p className="text-muted">Sin órdenes registradas.</p>
              ) : (
                <table className="ordenes-table">
                  <thead>
                    <tr>
                      <th>Orden</th>
                      <th>Estado</th>
                      <th>Fecha Entrada</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordenesCliente.slice(0, 3).map(o => (
                      <tr key={o.id_orden}>
                        <td className="orden-id">#{o.id_orden}</td>
                        <td>
                          <span className={`estado-badge ${ESTADO_CLASS[o.estado] || ""}`}>
                            {ESTADO_LABEL[o.estado] || o.estado}
                          </span>
                        </td>
                        <td>
                          {o.fecha_ingreso ? new Date(o.fecha_ingreso).toLocaleDateString("es-AR") : "—"}
                        </td>
                        <td className="orden-acciones">
                          <button className="btn-primary btn-sm" onClick={() => setOrdenDetalle(o)}>
                            👁 Ver
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {ordenesCliente.length > 3 && (
                <p className="ver-todas" onClick={() => setVerTodasOrdenes(true)}>
                  Ver todas las órdenes ({ordenesCliente.length})
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Modal Agregar Vehículo */}
        {modalNuevoVehiculo && (
          <div className="modal-overlay" onClick={() => setModalNuevoVehiculo(false)}>
            <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
              <h2 className="modal-title">Agregar Vehículo</h2>
              <div className="modal-section">
                <div className="modal-grid">
                  <div className="field">
                    <label>Marca <span className="required">*</span></label>
                    <input 
                      name="marca" 
                      placeholder="Ej. Toyota"
                      value={formVehiculo.marca} 
                      onChange={handleChangeVehiculo} 
                    />
                  </div>
                  <div className="field">
                    <label>Modelo <span className="required">*</span></label>
                    <input 
                      name="modelo" 
                      placeholder="Ej. Corolla"
                      value={formVehiculo.modelo} 
                      onChange={handleChangeVehiculo} 
                    />
                  </div>
                  <div className="field">
                    <label>Año</label>
                    <input 
                      name="anio" 
                      placeholder="Ej. 2020"
                      value={formVehiculo.anio} 
                      onChange={handleChangeVehiculo} 
                    />
                  </div>
                  <div className="field">
                    <label>Patente <span className="required">*</span></label>
                    <input 
                      name="patente" 
                      placeholder="Ej. ABC-123"
                      value={formVehiculo.patente} 
                      onChange={handleChangeVehiculo} 
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  className="btn-outline" 
                  onClick={() => {
                    setModalNuevoVehiculo(false);
                    setFormVehiculo(EMPTY_VEHICULO);
                  }}
                >
                  Cancelar
                </button>
                <button 
                  className="btn-primary" 
                  onClick={handleAgregarVehiculo}
                  disabled={guardando}
                >
                  {guardando ? "Guardando..." : "💾 Guardar Vehículo"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Editar */}
        {editando && (
          <div className="modal-overlay" onClick={() => setEditando(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <h2 className="modal-title">Editar Cliente</h2>
              <div className="modal-section">
                <p className="modal-section-title">👤 Información Personal</p>
                <div className="modal-grid">
                  <div className="field">
                    <label>Nombre Completo <span className="required">*</span></label>
                    <input 
                      name="nombre" 
                      value={form.nombre} 
                      onChange={handleChange} 
                      className={errors.nombre ? "input-error" : ""} 
                    />
                    {errors.nombre && <span className="error-msg">{errors.nombre}</span>}
                  </div>
                  <div className="field">
                    <label>Número de identidad <span className="required">*</span></label>
                    <input 
                      name="dni" 
                      value={form.dni} 
                      onChange={handleChange} 
                      className={errors.dni ? "input-error" : ""} 
                    />
                    {errors.dni && <span className="error-msg">{errors.dni}</span>}
                  </div>
                  <div className="field">
                    <label>Teléfono <span className="required">*</span></label>
                    <input 
                      name="telefono" 
                      value={form.telefono} 
                      onChange={handleChange} 
                      className={errors.telefono ? "input-error" : ""} 
                    />
                    {errors.telefono && <span className="error-msg">{errors.telefono}</span>}
                  </div>
                  <div className="field">
                    <label>Correo Electrónico <span className="required">*</span></label>
                    <input 
                      name="email" 
                      value={form.email} 
                      onChange={handleChange} 
                      className={errors.email ? "input-error" : ""} 
                    />
                    {errors.email && <span className="error-msg">{errors.email}</span>}
                  </div>
                </div>
              </div>
              <div className="modal-section">
                <p className="modal-section-title">🚗 Información del Vehículo Principal</p>
                <div className="modal-grid">
                  <div className="field">
                    <label>Marca</label>
                    <input name="marca" value={form.marca} onChange={handleChange} />
                  </div>
                  <div className="field">
                    <label>Modelo</label>
                    <input name="modelo" value={form.modelo} onChange={handleChange} />
                  </div>
                  <div className="field">
                    <label>Año</label>
                    <input name="anio" value={form.anio} onChange={handleChange} />
                  </div>
                  <div className="field">
                    <label>Patente</label>
                    <input name="patente" value={form.patente} onChange={handleChange} />
                  </div>
                </div>
                <div className="field field-full">
                  <label>Nota</label>
                  <textarea name="nota" value={form.nota} onChange={handleChange} rows={3} />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn-outline" onClick={() => setEditando(false)}>Cancelar</button>
                <button className="btn-primary" onClick={handleGuardarEdicion} disabled={guardando}>
                  {guardando ? "Guardando..." : "💾 Guardar Cambios"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Confirmar Desactivar */}
        {confirmDesactivar && (
          <div className="modal-overlay" onClick={() => setConfirmDesactivar(false)}>
            <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
              <h2 className="modal-title">¿Desactivar cliente?</h2>
              <p className="modal-desc">
                El cliente <strong>{clientePerfil.nombre}</strong> será desactivado y no aparecerá en la lista,
                pero su historial quedará guardado en la base de datos.
              </p>
              <div className="modal-footer">
                <button className="btn-outline" onClick={() => setConfirmDesactivar(false)}>Cancelar</button>
                <button className="btn-danger" onClick={handleDesactivar}>🚫 Sí, desactivar</button>
              </div>
            </div>
          </div>
        )}

        {/* Modal detalle orden */}
        {ordenDetalle && (
          <div className="modal-overlay" onClick={() => setOrdenDetalle(null)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <h2 className="modal-title">Orden #{ordenDetalle.id_orden}</h2>
              <div className="modal-section">
                <div className="perfil-info-row">
                  <span className="perfil-info-icon">🔧</span>
                  <div>
                    <p className="perfil-info-main">{ordenDetalle.servicio_nombre || "Sin servicio"}</p>
                    <p className="perfil-info-muted">Tipo de trabajo</p>
                  </div>
                </div>
                <div className="perfil-info-row">
                  <span className="perfil-info-icon">📊</span>
                  <div>
                    <span className={`estado-badge ${ESTADO_CLASS[ordenDetalle.estado] || ""}`}>
                      {ESTADO_LABEL[ordenDetalle.estado] || ordenDetalle.estado}
                    </span>
                    <p className="perfil-info-muted" style={{ marginTop: 4 }}>Estado</p>
                  </div>
                </div>
                <div className="perfil-info-row">
                  <span className="perfil-info-icon">📅</span>
                  <div>
                    <p className="perfil-info-main">
                      {ordenDetalle.fecha_ingreso ? new Date(ordenDetalle.fecha_ingreso).toLocaleDateString("es-AR") : "—"}
                    </p>
                    <p className="perfil-info-muted">Fecha de ingreso</p>
                  </div>
                </div>
                {ordenDetalle.fecha_finalizacion && (
                  <div className="perfil-info-row">
                    <span className="perfil-info-icon">✅</span>
                    <div>
                      <p className="perfil-info-main">
                        {new Date(ordenDetalle.fecha_finalizacion).toLocaleDateString("es-AR")}
                      </p>
                      <p className="perfil-info-muted">Fecha de finalización</p>
                    </div>
                  </div>
                )}
                {ordenDetalle.mecanico_nombre && (
                  <div className="perfil-info-row">
                    <span className="perfil-info-icon">👤</span>
                    <div>
                      <p className="perfil-info-main">{ordenDetalle.mecanico_nombre}</p>
                      <p className="perfil-info-muted">Mecánico</p>
                    </div>
                  </div>
                )}
                {ordenDetalle.observaciones && (
                  <div className="perfil-info-row">
                    <span className="perfil-info-icon">📝</span>
                    <div>
                      <p className="perfil-info-main">{ordenDetalle.observaciones}</p>
                      <p className="perfil-info-muted">Observaciones</p>
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button className="btn-primary" onClick={() => setOrdenDetalle(null)}>Cerrar</button>
              </div>
            </div>
          </div>
        )}

        {/* Modal ver todas las órdenes */}
        {verTodasOrdenes && (
          <div className="modal-overlay" onClick={() => setVerTodasOrdenes(false)}>
            <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
              <h2 className="modal-title">Todas las órdenes — {clientePerfil.nombre}</h2>
              <div className="modal-section">
                <table className="ordenes-table">
                  <thead>
                    <tr>
                      <th>Orden</th>
                      <th>Servicio</th>
                      <th>Estado</th>
                      <th>Ingreso</th>
                      <th>Finalización</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordenesCliente.map(o => (
                      <tr key={o.id_orden}>
                        <td className="orden-id">#{o.id_orden}</td>
                        <td>{o.servicio_nombre || "—"}</td>
                        <td>
                          <span className={`estado-badge ${ESTADO_CLASS[o.estado] || ""}`}>
                            {ESTADO_LABEL[o.estado] || o.estado}
                          </span>
                        </td>
                        <td>
                          {o.fecha_ingreso ? new Date(o.fecha_ingreso).toLocaleDateString("es-AR") : "—"}
                        </td>
                        <td>
                          {o.fecha_finalizacion ? new Date(o.fecha_finalizacion).toLocaleDateString("es-AR") : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="modal-footer">
                <button className="btn-primary" onClick={() => setVerTodasOrdenes(false)}>Cerrar</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ════════════════════════════════════
  // Vista: LISTA
  // ════════════════════════════════════
  return (
    <div className="clientes-page">
      <div className="page-header"><h1>Clientes</h1></div>

      {cargando && <p style={{ color: "#64748b", padding: "20px 0" }}>Cargando clientes...</p>}

      <div className="clientes-toolbar">
        <div className="toolbar-left">
          {!esDueno && (
          <button className="btn-nuevo" onClick={() => setModalOpen(true)}>
            + Nuevo Cliente
          </button>
          )}
          <input
            className="search-input"
            placeholder="🔍 Buscar cliente o teléfono..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        <div className="toolbar-right">
          <button
            className={`btn-outline ${verDesactivados ? "btn-outline--active" : ""}`}
            onClick={() => {
              setVerDesactivados(!verDesactivados);
              setBusqueda("");
            }}
          >
            {verDesactivados ? "👁 Ver activos" : "🚫 Ver desactivados"}
          </button>
        </div>
      </div>

      <div className="clientes-table-wrap">
        <div className="table-scroll">
        <table className="clientes-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Teléfono</th>
              <th>Vehículo</th>
              <th>Acciones</th>
            </tr>
          </thead>

          <tbody>
            {clientesActuales.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-muted text-center">
                  {busqueda
                    ? "No se encontraron resultados"
                    : "Sin clientes registrados"}
                </td>
              </tr>
            ) : (
              clientesActuales.map(c => (
                <tr key={c.id}>
                  <td className="col-nombre">{c.nombre}</td>

                  <td>{c.telefono}</td>

                  <td>
                    {c.vehiculos?.length > 0 ? (
                      <>
                        <span className="vehiculo-modelo">
                          {c.vehiculos[0].modelo}
                        </span>

                        <span className="vehiculo-marca">
                          {c.vehiculos[0].marca}{" "}
                          {c.vehiculos[0].modelo}
                        </span>
                      </>
                    ) : (
                      <span className="vehiculo-modelo">—</span>
                    )}
                  </td>

                  <td>
                    {verDesactivados ? (
                      <button
                        className="btn-primary btn-sm"
                        onClick={() => handleReactivar(c.id)}
                      >
                        ✅ Reactivar
                      </button>
                    ) : (
                      <button
                        className="btn-ver-perfil"
                        onClick={() => setPerfilId(c.id)}
                      >
                        📋 ver perfil
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
        {clientesFiltrados.length > 0 && (
          <div className="paginacion">
            <button
              className="btn-outline"
              onClick={() => handleCambiarPagina("anterior")}
              disabled={paginaActual === 1}
            >
              ← Anterior
            </button>

            <span>
              Página {paginaActual} de {totalPaginas}
            </span>

            <button
              className="btn-outline"
              onClick={() => handleCambiarPagina("siguiente")}
              disabled={paginaActual >= totalPaginas}
            >
              Siguiente →
            </button>
          </div>
        )}
      </div>


      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">Nuevo Cliente</h2>
            <div className="modal-section">
              <p className="modal-section-title">👤 Información Personal</p>
              <div className="modal-grid">
                <div className="field">
                  <label>Nombre Completo <span className="required">*</span></label>
                  <input 
                    name="nombre" 
                    placeholder="Ej. Juan Perez" 
                    value={form.nombre} 
                    onChange={handleChange} 
                    className={errors.nombre ? "input-error" : ""} 
                  />
                  {errors.nombre && <span className="error-msg">{errors.nombre}</span>}
                </div>
                <div className="field">
                  <label>Número de identidad <span className="required">*</span></label>
                  <input 
                    name="dni" 
                    placeholder="Ej. 25999999" 
                    value={form.dni} 
                    onChange={handleChange} 
                    className={errors.dni ? "input-error" : ""} 
                  />
                  {errors.dni && <span className="error-msg">{errors.dni}</span>}
                </div>
                <div className="field">
                  <label>Teléfono <span className="required">*</span></label>
                  <input 
                    name="telefono" 
                    placeholder="Ej. 3863-999999" 
                    value={form.telefono} 
                    onChange={handleChange} 
                    className={errors.telefono ? "input-error" : ""} 
                  />
                  {errors.telefono && <span className="error-msg">{errors.telefono}</span>}
                </div>
                <div className="field">
                  <label>Correo Electrónico <span className="required">*</span></label>
                  <input 
                    name="email" 
                    placeholder="Ej. juanperez99@gmail.com" 
                    value={form.email} 
                    onChange={handleChange} 
                    className={errors.email ? "input-error" : ""} 
                  />
                  {errors.email && <span className="error-msg">{errors.email}</span>}
                </div>
              </div>
            </div>
            <div className="modal-section">
              <p className="modal-section-title">🚗 Información del Vehículo (Opcional)</p>
              <div className="modal-grid">
                <div className="field">
                  <label>Marca</label>
                  <input 
                    name="marca" 
                    placeholder="Ej. Volkswagen, Nissan" 
                    value={form.marca} 
                    onChange={handleChange} 
                  />
                </div>
                <div className="field">
                  <label>Modelo</label>
                  <input 
                    name="modelo" 
                    placeholder="Ej. Gol, Corolla, Civic" 
                    value={form.modelo} 
                    onChange={handleChange} 
                  />
                </div>
                <div className="field">
                  <label>Año</label>
                  <input 
                    name="anio" 
                    placeholder="Ej. 2020" 
                    value={form.anio} 
                    onChange={handleChange} 
                  />
                </div>
                <div className="field">
                  <label>Patente</label>
                  <input 
                    name="patente" 
                    placeholder="Ej. ABC-1234" 
                    value={form.patente} 
                    onChange={handleChange} 
                  />
                </div>
              </div>
              <div className="field field-full">
                <label>Nota</label>
                <textarea 
                  name="nota" 
                  placeholder="Notas adicionales..." 
                  value={form.nota} 
                  onChange={handleChange} 
                  rows={3} 
                />
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-outline" 
                onClick={() => { 
                  setModalOpen(false); 
                  setForm(EMPTY_FORM); 
                  setErrors({}); 
                }}
              >
                Cancelar
              </button>
              <button className="btn-primary" onClick={handleGuardar} disabled={guardando}>
                {guardando ? "Guardando..." : "💾 Guardar Cliente"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}