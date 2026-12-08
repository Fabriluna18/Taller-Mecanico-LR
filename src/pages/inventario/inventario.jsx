import { API } from "../../config/api";
import { useState, useEffect, useMemo } from "react";
import "./inventario.css";

const TOKEN = () => localStorage.getItem("token");

const CATEGORIAS = ["Lubricante", "Frenos", "Filtros", "Eléctrico", "Suspensión", "Motor", "Carrocería", "Otro"];

const EMPTY_FORM = { nombre: "", categoria: "", stock: 0, precio: 0, stock_minimo: 0 };
const EMPTY_MOV  = { cantidad: 1, motivo: "" };

const getStockClass = (stock, minimo) => {
  if (stock <= 0)      return "stock-vacio";
  if (stock <= minimo) return "stock-bajo";
  return "stock-ok";
};

const getStockLabel = (stock, minimo) => {
  if (stock <= 0)      return "Sin Stock";
  if (stock <= minimo) return "Bajo";
  return "Adecuado";
};

const formatARS = (v) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency", currency: "ARS", maximumFractionDigits: 0,
  }).format(v);

export default function Inventario() {
  const rol = localStorage.getItem("rol");
  const esDueno = rol === "dueno";
  const [productos, setProductos]         = useState([]);
  const [busqueda, setBusqueda]           = useState("");
  const [paginaActual, setPaginaActual] = useState(1);
  const [cargando, setCargando] = useState(true);
  const productosPorPagina = 12;
  const [modalOpen, setModalOpen]         = useState(false);
  const [editando, setEditando]           = useState(null);
  const [form, setForm]                   = useState(EMPTY_FORM);
  const [errors, setErrors]               = useState({});
  const [guardando, setGuardando]         = useState(false);
  const [modalStock, setModalStock]       = useState(null);
  const [movForm, setMovForm]             = useState(EMPTY_MOV);
  const [historialProd, setHistorialProd] = useState(null);
  const [historial, setHistorial]         = useState([]);
  const [confirmDes, setConfirmDes]       = useState(null);

  useEffect(() => { cargar(); }, []);

  const cargar = async () => {
    setCargando(true);

    try {
      const res = await fetch(`${API}/inventario`, {
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });

      const data = await res.json();

      setProductos(Array.isArray(data) ? data : []);
    } catch {
      setProductos([]);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    setPaginaActual(1);
  }, [busqueda]);

  

  const productosFiltrados = useMemo(() => {
    return productos.filter(p =>
      p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      (p.categoria || "").toLowerCase().includes(busqueda.toLowerCase())
    );
  }, [productos, busqueda]);

  const totalPaginas = useMemo(() => {
    return Math.max(
      1,
      Math.ceil(productosFiltrados.length / productosPorPagina)
    );
  }, [productosFiltrados.length]);

  const productosPaginados = useMemo(() => {
    const indiceUltimo = paginaActual * productosPorPagina;
    const indicePrimero = indiceUltimo - productosPorPagina;

    return productosFiltrados.slice(
      indicePrimero,
      indiceUltimo
    );
  }, [productosFiltrados, paginaActual]);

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
    if (!form.nombre.trim()) e.nombre    = "Requerido";
    if (!form.categoria)     e.categoria = "Requerido";
    return e;
  };

  const abrirNuevo = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setEditando(null);
    setModalOpen(true);
  };

  const abrirEditar = (p) => {
    setForm({
      nombre:       p.nombre,
      categoria:    p.categoria || "",
      stock:        p.stock,
      precio:       p.precio,
      stock_minimo: p.stock_minimo || 0,
    });
    setErrors({});
    setEditando(p);
    setModalOpen(true);
  };

  const handleGuardar = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setGuardando(true);
    try {
      const url    = editando
        ? `${API}/inventario/${editando.id_producto}`
        : `${API}/inventario`;
      const method = editando ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${TOKEN()}` },
        body: JSON.stringify({
          nombre:       form.nombre,
          categoria:    form.categoria,
          stock:        parseInt(form.stock)        || 0,
          precio:       parseFloat(form.precio)     || 0,
          stock_minimo: parseInt(form.stock_minimo) || 0,
        }),
      });
      if (res.ok) { cargar(); setModalOpen(false); }
      else { const d = await res.json(); alert(d.message || "Error al guardar"); }
    } catch { alert("Error de conexión"); }
    finally { setGuardando(false); }
  };

  const abrirStock = (p, tipo) => {
    setModalStock({ producto: p, tipo });
    setMovForm(EMPTY_MOV);
  };

  const handleMovimiento = async () => {
    if (!movForm.cantidad || movForm.cantidad <= 0) {
      alert("La cantidad debe ser mayor a 0"); return;
    }
    try {
      const res = await fetch(
        `${API}/inventario/${modalStock.producto.id_producto}/stock`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${TOKEN()}` },
          body: JSON.stringify({
            tipo:     modalStock.tipo,
            cantidad: parseInt(movForm.cantidad),
            motivo:   movForm.motivo,
          }),
        }
      );
      if (res.ok) { cargar(); setModalStock(null); }
      else { const d = await res.json(); alert(d.message || "Error"); }
    } catch { alert("Error de conexión"); }
  };

  const abrirHistorial = async (p) => {
    setHistorialProd(p);
    setHistorial([]);
    try {
      const res = await fetch(
        `${API}/inventario/${p.id_producto}/historial`,
        { headers: { Authorization: `Bearer ${TOKEN()}` } }
      );
      const data = await res.json();
      setHistorial(data);
    } catch { setHistorial([]); }
  };

  const handleDesactivar = async () => {
    try {
      await fetch(`${API}/inventario/${confirmDes.id_producto}/desactivar`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      cargar();
    } catch { alert("Error de conexión"); }
    finally { setConfirmDes(null); }
  };

  const handleReactivar = async (p) => {
    try {
      await fetch(`${API}/inventario/${p.id_producto}/reactivar`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      cargar();
    } catch { alert("Error de conexión"); }
  };

  return (
    <div className="inventario-page">
      <div className="page-header"><h1>Inventario</h1></div>

      {/* Toolbar */}
      <div className="clientes-toolbar">
        {!esDueno &&(
        <button className="btn-nuevo" onClick={abrirNuevo}>+ Nuevo Producto</button>
        )}
        <input
          className="search-input"
          placeholder="🔍 Buscar Producto..."
          value={busqueda}
          onChange={e => {
            setBusqueda(e.target.value);
            setPaginaActual(1);
          }}
        />
      </div>

      {/* Tabla */}
      <div className="clientes-table-wrap">
        <table className="clientes-table">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Categoría</th>
              <th>Stock</th>
              <th>Precio</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cargando ? (
              <tr>
                <td colSpan={5} className="text-muted text-center">
                  Cargando productos...
                </td>
              </tr>
            ) : productosFiltrados.length === 0 ? (
              <tr><td colSpan={5} className="text-muted text-center">Sin productos registrados</td></tr>
            ) : (
              productosPaginados.map(p => (
                <tr
                  key={p.id_producto}
                  className={`
                    ${!p.activo ? "row-inactivo" : ""}
                    ${p.stock <= 0 ? "row-stock-vacio" : ""}
                    ${p.stock > 0 && p.stock <= p.stock_minimo ? "row-stock-bajo" : ""}
                  `}
                >
                  <td className="col-nombre">
                    {p.nombre}
                    {!p.activo && <span className="badge-inactivo-sm"> — inactivo</span>}
                  </td>
                  <td className="text-muted">{p.categoria || "—"}</td>
                  <td>
                    <div className="stock-wrap">
                      <span className="stock-num">{p.stock}</span>
                      <span className={`stock-badge ${getStockClass(p.stock, p.stock_minimo)}`}>
                        {getStockLabel(p.stock, p.stock_minimo)}
                      </span>
                    </div>
                  </td>
                  <td>{formatARS(p.precio)}</td>
                  <td>
                    <div className="inv-acciones">
                      <button
                        className="btn btn-historial btn-sm"
                        onClick={() => abrirHistorial(p)}
                      >
                        📋 Historial
                      </button>

                      {!esDueno && (
                        <>
                          <button
                            className="btn btn-edit btn-sm"
                            onClick={() => abrirEditar(p)}
                          >
                            ✏ Editar
                          </button>

                          {!!p.activo ? (
                            <>
                              <button
                                className="btn btn-stock btn-sm"
                                onClick={() => abrirStock(p, "agregar")}
                              >
                                + Stock
                              </button>

                              <button
                                className="btn btn-usar btn-sm"
                                onClick={() => abrirStock(p, "usar")}
                              >
                                − Usar
                              </button>

                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => setConfirmDes(p)}
                              >
                                🚫 Desactivar
                              </button>
                            </>
                          ) : (
                            <button
                              className="btn-primary btn-sm"
                              onClick={() => handleReactivar(p)}
                            >
                              ✅ Reactivar
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="paginacion">
          <button
            className="btn-outline"
            disabled={paginaActual >= totalPaginas}
          >
            ← Anterior
          </button>

          <span style={{ alignSelf: "center" }}>
            Página {paginaActual} de {totalPaginas || 1}
          </span>

          <button
            className="btn-outline"
            disabled={
              paginaActual === totalPaginas || totalPaginas === 0
            }
            onClick={() => setPaginaActual(prev => prev + 1)}
          >
            Siguiente →
          </button>
        </div>
      </div>

      {/* ── Modal Nuevo / Editar ── */}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">{editando ? "Editar Producto" : "Nuevo Producto"}</h2>

            <div className="modal-section">
              <div className="field" style={{ marginBottom: 14 }}>
                <label>Nombre <span className="required">*</span></label>
                <input
                  name="nombre"
                  placeholder="Ej. Aceite Sintético"
                  value={form.nombre}
                  onChange={handleChange}
                  className={errors.nombre ? "input-error" : ""}
                />
                {errors.nombre && <span className="error-msg">{errors.nombre}</span>}
              </div>

              <div className="field" style={{ marginBottom: 14 }}>
                <label>Categoría <span className="required">*</span></label>
                <select
                  name="categoria"
                  value={form.categoria}
                  onChange={handleChange}
                  className={errors.categoria ? "input-error" : ""}
                >
                  <option value="">Seleccione una categoría...</option>
                  {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                {errors.categoria && <span className="error-msg">{errors.categoria}</span>}
              </div>

              <div className="modal-grid">
                <div className="field">
                  <label>Stock Inicial</label>
                  <input name="stock" type="number" min="0" value={form.stock} onChange={handleChange} />
                </div>
                <div className="field">
                  <label>Precio</label>
                  <input name="precio" type="number" min="0" step="0.01" value={form.precio} onChange={handleChange} />
                </div>
                <div className="field" style={{ gridColumn: "1 / -1" }}>
                  <label>Stock Mínimo</label>
                  <input name="stock_minimo" type="number" min="0" value={form.stock_minimo} onChange={handleChange} />
                  <span className="field-hint">⚫ Recibirás una alerta cuando el stock sea igual o menor al mínimo.</span>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn-outline" onClick={() => setModalOpen(false)}>✕ Cancelar</button>
              <button className="btn-primary" onClick={handleGuardar} disabled={guardando}>
                {guardando ? "Guardando..." : "💾 Crear Producto"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Stock agregar / usar ── */}
      {modalStock && (
        <div className="modal-overlay" onClick={() => setModalStock(null)}>
          <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">
              {modalStock.tipo === "agregar" ? "+ Agregar Stock" : "− Usar Stock"}
            </h2>
            <div className="modal-section">
              <p className="text-muted" style={{ marginBottom: 14, fontSize: 13 }}>
                Producto: <strong>{modalStock.producto.nombre}</strong> — Stock actual: <strong>{modalStock.producto.stock}</strong>
              </p>
              <div className="field" style={{ marginBottom: 14 }}>
                <label>Cantidad</label>
                <input
                  type="number" min="1"
                  value={movForm.cantidad}
                  onChange={e => setMovForm({ ...movForm, cantidad: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Motivo (opcional)</label>
                <input
                  placeholder="Ej. Compra proveedor, Uso en orden #5..."
                  value={movForm.motivo}
                  onChange={e => setMovForm({ ...movForm, motivo: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-outline" onClick={() => setModalStock(null)}>Cancelar</button>
              <button
                className={modalStock.tipo === "agregar" ? "btn-stock-lg" : "btn-usar-lg"}
                onClick={handleMovimiento}
              >
                {modalStock.tipo === "agregar" ? "+ Agregar" : "− Usar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Historial ── */}
      {historialProd && (
        <div className="modal-overlay" onClick={() => setHistorialProd(null)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">Historial de stock — {historialProd.nombre}</h2>
            <div className="modal-section">
              {historial.length === 0 ? (
                <p className="text-muted">Sin movimientos registrados.</p>
              ) : (
                <table className="ordenes-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Tipo</th>
                      <th>Cantidad</th>
                      <th>Stock resultante</th>
                      <th>Motivo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historial.map((h, i) => (
                      <tr key={i}>
                        <td>{new Date(h.fecha).toLocaleDateString("es-AR")}</td>
                        <td>
                          <span className={`stock-badge ${h.tipo === "agregar" ? "stock-ok" : "stock-bajo"}`}>
                            {h.tipo === "agregar" ? "+ Ingreso" : "− Uso"}
                          </span>
                        </td>
                        <td>{h.cantidad}</td>
                        <td>{h.stock_resultante}</td>
                        <td className="text-muted">{h.motivo || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn-primary" onClick={() => setHistorialProd(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Confirmar Desactivar ── */}
      {confirmDes && (
        <div className="modal-overlay" onClick={() => setConfirmDes(null)}>
          <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">¿Desactivar producto?</h2>
            <p className="modal-desc">
              <strong>{confirmDes.nombre}</strong> será desactivado y no aparecerá en el inventario activo,
              pero su historial quedará guardado.
            </p>
            <div className="modal-footer">
              <button className="btn-outline" onClick={() => setConfirmDes(null)}>Cancelar</button>
              <button className="btn-danger" onClick={handleDesactivar}>🚫 Sí, desactivar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}