import { API } from "../../config/api";

import { useState, useEffect, useMemo } from "react";
import "./servicios.css";

const TOKEN = () => localStorage.getItem("token");

const EMPTY_FORM = { nombre: "", descripcion: "", precio_base: "", tiempo_estimado: "" };

export default function Servicios() {
  const rol = localStorage.getItem("rol");
  const esDueno = rol === "dueno";
  const [servicios, setServicios]   = useState([]);
  const [modalOpen, setModalOpen]   = useState(false);
  const [editando, setEditando]     = useState(null);
  const [cargando, setCargando] = useState(true);
  const [confirmDel, setConfirmDel] = useState(null);
  const [form, setForm]             = useState(EMPTY_FORM);
  const [errors, setErrors]         = useState({});
  const [guardando, setGuardando]   = useState(false);
  const [busqueda, setBusqueda]     = useState("");
  const [paginaActual, setPaginaActual] = useState(1);
  const serviciosPorPagina = 12;

  useEffect(() => { cargar(); }, []);

  const cargar = async () => {
    setCargando(true);

    try {
      const res = await fetch(`${API}/servicios/all`, {
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });

      const data = await res.json();
      setServicios(data);

    } catch (err) {
      console.error(err);
      alert("Error al cargar servicios");

    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    setPaginaActual(1);
  }, [busqueda]);



  const serviciosFiltrados = useMemo(() => {
  return servicios.filter(s =>
    s.nombre.toLowerCase().includes(busqueda.toLowerCase())
  );
}, [servicios, busqueda]);

const totalPaginas = useMemo(() => {
  return Math.max(
    1,
    Math.ceil(serviciosFiltrados.length / serviciosPorPagina)
  );
}, [serviciosFiltrados.length]);

const serviciosPaginados = useMemo(() => {
  const indicePrimero = (paginaActual - 1) * serviciosPorPagina;
  const indiceUltimo = indicePrimero + serviciosPorPagina;

  return serviciosFiltrados.slice(indicePrimero, indiceUltimo);
}, [serviciosFiltrados, paginaActual]);


  useEffect(() => {
    if (paginaActual > totalPaginas) {
      setPaginaActual(totalPaginas);
    }
  }, [paginaActual, totalPaginas]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const validate = () => {
    const e = {};
    if (!form.nombre.trim())    e.nombre     = "Requerido";
    if (!form.precio_base)      e.precio_base = "Requerido";
    return e;
  };

  const abrirNuevo = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setEditando(null);
    setModalOpen(true);
  };

  const abrirEditar = (s) => {
    setForm({
      nombre:           s.nombre,
      descripcion:      s.descripcion || "",
      precio_base:      s.precio_base,
      tiempo_estimado:  s.tiempo_estimado || "",
    });
    setErrors({});
    setEditando(s);
    setModalOpen(true);
  };

  const handleGuardar = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setGuardando(true);
    try {
      const url    = editando
        ? `${API}/servicios/${editando.id_servicio}`
        : `${API}/servicios`;
      const method = editando ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${TOKEN()}` },
        body: JSON.stringify({
          nombre:          form.nombre,
          descripcion:     form.descripcion,
          precio_base:     parseFloat(form.precio_base),
          tiempo_estimado: form.tiempo_estimado ? parseInt(form.tiempo_estimado) : null,
        }),
      });
      if (res.ok) { cargar(); setModalOpen(false); }
      else { const d = await res.json(); alert(d.message || "Error al guardar"); }
    } catch { alert("Error de conexión"); }
    finally { setGuardando(false); }
  };

  const handleDesactivar = async () => {
    try {
      await fetch(`${API}/servicios/${confirmDel.id_servicio}/desactivar`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      cargar();
    } catch { alert("Error de conexión"); }
    finally { setConfirmDel(null); }
  };

  const handleReactivar = async (s) => {
    try {
      await fetch(`${API}/servicios/${s.id_servicio}/reactivar`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      cargar();
    } catch { alert("Error de conexión"); }
  };

  const formatARS = (v) =>
    new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(v);

  return (
    <div className="servicios-page">
      <div className="page-header"><h1>Servicios</h1></div>

      <div className="clientes-toolbar">
        {!esDueno && (
        <button className="btn-nuevo" onClick={abrirNuevo}>+ Nuevo Servicio</button>
        )}
        <input
          className="search-input"
          placeholder="🔍  Buscar servicio"
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
        />
      </div>

        {cargando && (
          <p style={{ color: "#64748b", padding: "20px 0" }}>
            Cargando servicios...
          </p>
        )}

      <div className="clientes-table-wrap">
        <table className="clientes-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Descripción</th>
              <th>Precio Base</th>
              <th>Tiempo Est.</th>
              <th>Estado</th>
                {!esDueno && <th>Acciones</th>}
            </tr>
          </thead>

          <tbody>
            {serviciosFiltrados.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-muted text-center">
                  Sin servicios registrados
                </td>
              </tr>
            ) : (
              serviciosPaginados.map(s => (
                <tr key={s.id_servicio}>
                  <td className="col-nombre">{s.nombre}</td>
                  <td className="text-muted">{s.descripcion || "—"}</td>
                  <td>{formatARS(s.precio_base)}</td>
                  <td>
                    {s.tiempo_estimado
                      ? `${s.tiempo_estimado} min`
                      : "—"}
                  </td>

                  <td>
                    <span
                      className={`estado-badge ${
                        s.activo
                          ? "badge-activo"
                          : "badge-inactivo"
                      }`}
                    >
                      {s.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>

                  <td className="orden-acciones">
                    {!esDueno && (
                      <>
                        <button
                          className="btn-edit btn-sm"
                          onClick={() => abrirEditar(s)}
                        >
                          ✏ Editar
                        </button>

                        {!!s.activo ? (
                          <button
                            className="btn-danger btn-sm"
                            onClick={() => setConfirmDel(s)}
                          >
                            🚫 Desactivar
                          </button>
                        ) : (
                          <button
                            className="btn-primary btn-sm"
                            onClick={() => handleReactivar(s)}
                          >
                            ✅ Reactivar
                          </button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {serviciosFiltrados.length > 0 && (
          <div className="paginacion">
            <button
              className="btn-outline"
              disabled={paginaActual === 1}
              onClick={() => setPaginaActual(prev => prev - 1)}
            >
              ← Anterior
            </button>

            <span style={{ alignSelf: "center" }}>
              Página {paginaActual} de {totalPaginas}
            </span>

            <button
              className="btn-outline"
              disabled={paginaActual >= totalPaginas}
              onClick={() => setPaginaActual(prev => prev + 1)}
            >
              Siguiente →
            </button>
          </div>
        )}
      </div>

      {/* Modal nuevo / editar */}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">{editando ? "Editar Servicio" : "Nuevo Servicio"}</h2>

            <div className="modal-section">
              <p className="modal-section-title">🔧 Información del Servicio</p>
              <div className="modal-grid">
                <div className="field" style={{ gridColumn: "1 / -1" }}>
                  <label>Nombre <span className="required">*</span></label>
                  <input
                    name="nombre"
                    placeholder="Ej. Cambio de aceite"
                    value={form.nombre}
                    onChange={handleChange}
                    className={errors.nombre ? "input-error" : ""}
                  />
                  {errors.nombre && <span className="error-msg">{errors.nombre}</span>}
                </div>
                <div className="field">
                  <label>Precio Base <span className="required">*</span></label>
                  <input
                    name="precio_base"
                    type="number"
                    placeholder="Ej. 5000"
                    value={form.precio_base}
                    onChange={handleChange}
                    className={errors.precio_base ? "input-error" : ""}
                  />
                  {errors.precio_base && <span className="error-msg">{errors.precio_base}</span>}
                </div>
                <div className="field">
                  <label>Tiempo Estimado (minutos)</label>
                  <input
                    name="tiempo_estimado"
                    type="number"
                    placeholder="Ej. 60"
                    value={form.tiempo_estimado}
                    onChange={handleChange}
                  />
                </div>
                <div className="field" style={{ gridColumn: "1 / -1" }}>
                  <label>Descripción</label>
                  <textarea
                    name="descripcion"
                    placeholder="Descripción del servicio..."
                    value={form.descripcion}
                    onChange={handleChange}
                    rows={3}
                  />
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn-outline" onClick={() => setModalOpen(false)}>Cancelar</button>
              <button className="btn-primary" onClick={handleGuardar} disabled={guardando}>
                {guardando ? "Guardando..." : "💾 Guardar Servicio"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal confirmar desactivar */}
      {confirmDel && (
        <div className="modal-overlay" onClick={() => setConfirmDel(null)}>
          <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">¿Desactivar servicio?</h2>
            <p className="modal-desc">
              El servicio <strong>{confirmDel.nombre}</strong> será desactivado y no aparecerá
              en nuevas órdenes, pero el historial quedará guardado.
            </p>
            <div className="modal-footer">
              <button className="btn-outline" onClick={() => setConfirmDel(null)}>Cancelar</button>
              <button className="btn-danger" onClick={handleDesactivar}>🚫 Sí, desactivar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}