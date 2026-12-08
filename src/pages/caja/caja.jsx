import { API } from "../../config/api";
import { useState, useEffect } from "react";
import "./caja.css";

// ─────────────────────────────────────────
// Config
// ─────────────────────────────────────────

const TOKEN = () => localStorage.getItem("token");


const METODOS_PAGO = [
  "Efectivo",
  "Transferencia",
  "Tarjeta",
];

const TIPO_CLASS = {
  apertura: "tipo-apertura",
  venta: "tipo-venta",
  gasto: "tipo-gasto",
  retiro: "tipo-retiro",
  cierre: "tipo-cierre",
};

const EMPTY_MOV = {
  tipo: "venta",
  concepto: "",
  monto: "",
  metodo: "Efectivo",
};

// ─────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────

const formatARS = (v) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(Number(v) || 0);

const formatHora = (fecha) => {
  if (!fecha) return "—";

  return new Date(fecha).toLocaleTimeString(
    "es-AR",
    {
      hour: "2-digit",
      minute: "2-digit",
    }
  );
};

const authFetch = async (
  url,
  options = {}
) => {

  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${TOKEN()}`,
      ...(options.headers || {}),
    },
  });

  return response;
};

const formatearRol = (rol) => {
  const roles = {
    'admin': 'Personal Administrativo',
    'dueno': 'Dueño',
    'empleado': 'Empleado',
  };
  
  return roles[rol?.toLowerCase()] || rol;
};

// ─────────────────────────────────────────
// COMPONENTES
// ─────────────────────────────────────────

function ResumenRapido({
  resumen,
  total,
}) {

  return (
    <div className="resumen-card">

      <p className="resumen-titulo">
        Resumen rápido
      </p>

      <div className="resumen-fila">
        <span>Efectivo</span>
        <span>
          {formatARS(resumen.efectivo)}
        </span>
      </div>

      <div className="resumen-fila">
        <span>Transferencias</span>
        <span>
          {formatARS(resumen.transferencia)}
        </span>
      </div>

      <div className="resumen-fila">
        <span>Tarjetas</span>
        <span>
          {formatARS(resumen.tarjeta)}
        </span>
      </div>

      <div className="resumen-total">
        <span>Total</span>

        <span className="total-num">
          {formatARS(total)}
        </span>
      </div>

    </div>
  );
}

function ModalMovimiento({
  titulo,
  tipos,
  onClose,
  onGuardar,
}) {

  const [form, setForm] =
    useState({
      ...EMPTY_MOV,
      tipo: tipos[0],
    });

  const [guardando, setGuardando] =
    useState(false);
    
  const [errors, setErrors] =
    useState({});

  const handleChange = (e) => {

    setForm((prev) => ({
      ...prev,
      [e.target.name]:
        e.target.value,
    }));

    setErrors((prev) => ({
      ...prev,
      [e.target.name]: "",
    }));
  };

  const validar = () => {

    const err = {};

    if (!form.concepto.trim()) {
      err.concepto =
        "Ingresá un concepto";
    }

    if (
      !form.monto ||
      Number(form.monto) <= 0
    ) {
      err.monto =
        "Monto inválido";
    }

    return err;
  };

  const guardar = async () => {

    const err = validar();

    if (
      Object.keys(err).length > 0
    ) {
      setErrors(err);
      return;
    }

    setGuardando(true);

    await onGuardar({
      ...form,
      tipo:
        form.tipo.toLowerCase(),
      metodo:
        form.metodo.toLowerCase(),
      monto:
        Number(form.monto),
    });

    setGuardando(false);
  };

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
    >

      <div
        className="modal"
        onClick={(e) =>
          e.stopPropagation()
        }
      >

        <h2 className="modal-title">
          {titulo}
        </h2>

        <div className="modal-section">

          <div className="modal-grid">

            <div className="field">
              <label>Tipo</label>

              <select
                name="tipo"
                value={form.tipo}
                onChange={handleChange}
              >
                {tipos.map((t) => (
                  <option key={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Método</label>

              <select
                name="metodo"
                value={form.metodo}
                onChange={handleChange}
              >
                {METODOS_PAGO.map((m) => (
                  <option key={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div
              className="field"
              style={{
                gridColumn:
                  "1 / -1",
              }}
            >

              <label>
                Concepto
              </label>

              <input
                name="concepto"
                value={form.concepto}
                onChange={handleChange}
                placeholder="Ej. Venta de productos"
                className={
                  errors.concepto
                    ? "input-error"
                    : ""
                }
              />

              {errors.concepto && (
                <span className="error-msg">
                  {
                    errors.concepto
                  }
                </span>
              )}

            </div>

            <div
              className="field"
              style={{
                gridColumn:
                  "1 / -1",
              }}
            >

              <label>
                Monto
              </label>

              <input
                type="number"
                min="0"
                name="monto"
                value={form.monto}
                onChange={handleChange}
                placeholder="Ej. 5000"
                className={
                  errors.monto
                    ? "input-error"
                    : ""
                }
              />

              {errors.monto && (
                <span className="error-msg">
                  {errors.monto}
                </span>
              )}

            </div>

          </div>

        </div>

        <div className="modal-footer">

          <button
            className="btn-outline"
            onClick={onClose}
          >
            Cancelar
          </button>

          <button
            className="btn-primary"
            onClick={guardar}
            disabled={guardando}
          >
            {guardando
              ? "Guardando..."
              : "Guardar"}
          </button>

        </div>

      </div>

    </div>
  );
}

function ModalApertura({
  onClose,
  onGuardar,
  esReapertura = false,
}) {

  const [form, setForm] =
    useState({
      motivo: "",
      monto: "",
    });

  const [guardando, setGuardando] =
    useState(false);

  const [errors, setErrors] =
    useState({});

  const handleChange = (e) => {

    setForm((prev) => ({
      ...prev,
      [e.target.name]:
        e.target.value,
    }));

    setErrors((prev) => ({
      ...prev,
      [e.target.name]: "",
    }));
  };

  const validar = () => {

    const err = {};

    if (!form.motivo.trim()) {
      err.motivo =
        "Ingresá un motivo";
    }

    if (
      !form.monto ||
      Number(form.monto) < 0
    ) {
      err.monto =
        "Monto inválido";
    }

    return err;
  };

  const guardar = async () => {

    const err = validar();

    if (
      Object.keys(err).length > 0
    ) {
      setErrors(err);
      return;
    }

    setGuardando(true);

    await onGuardar({
      motivo: form.motivo,
      monto: Number(form.monto),
    });

    setGuardando(false);
  };

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
    >

      <div
        className="modal"
        onClick={(e) =>
          e.stopPropagation()
        }
      >

        <h2 className="modal-title">
          {esReapertura ? "Reabrir caja" : "Abrir caja"}
        </h2>

        <div className="modal-section">

          <div className="modal-grid">

            <div
              className="field"
              style={{
                gridColumn:
                  "1 / -1",
              }}
            >

              <label>
                Motivo {esReapertura ? "de reapertura" : "de apertura"}
              </label>

              <input
                name="motivo"
                value={form.motivo}
                onChange={handleChange}
                placeholder={esReapertura ? "Ej. Error en cierre anterior" : "Ej. Inicio de jornada"}
                className={
                  errors.motivo
                    ? "input-error"
                    : ""
                }
              />

              {errors.motivo && (
                <span className="error-msg">
                  {
                    errors.motivo
                  }
                </span>
              )}

            </div>

            <div
              className="field"
              style={{
                gridColumn:
                  "1 / -1",
              }}
            >

              <label>
                Monto inicial en caja
              </label>

              <input
                type="number"
                min="0"
                name="monto"
                value={form.monto}
                onChange={handleChange}
                placeholder="Ej. 10000"
                className={
                  errors.monto
                    ? "input-error"
                    : ""
                }
              />

              {errors.monto && (
                <span className="error-msg">
                  {errors.monto}
                </span>
              )}

            </div>

          </div>

        </div>

        <div className="modal-footer">

          <button
            className="btn-outline"
            onClick={onClose}
          >
            Cancelar
          </button>

          <button
            className="btn-primary"
            onClick={guardar}
            disabled={guardando}
          >
            {guardando
              ? "Abriendo..."
              : esReapertura ? "Reabrir" : "Abrir"}
          </button>

        </div>

      </div>

    </div>
  );
}

function ModalCierre({
  onClose,
  onGuardar,
  totalSistema,
}) {

  const [form, setForm] =
    useState({
      motivo: "",
      monto: "",
    });

  const [guardando, setGuardando] =
    useState(false);

  const [errors, setErrors] =
    useState({});

  const handleChange = (e) => {

    setForm((prev) => ({
      ...prev,
      [e.target.name]:
        e.target.value,
    }));

    setErrors((prev) => ({
      ...prev,
      [e.target.name]: "",
    }));
  };

  const validar = () => {

    const err = {};

    if (!form.motivo.trim()) {
      err.motivo =
        "Ingresá un motivo";
    }

    if (
      !form.monto ||
      Number(form.monto) < 0
    ) {
      err.monto =
        "Monto inválido";
    }

    return err;
  };

  const guardar = async () => {

    const err = validar();

    if (
      Object.keys(err).length > 0
    ) {
      setErrors(err);
      return;
    }

    setGuardando(true);

    await onGuardar({
      motivo: form.motivo,
      monto_real: Number(form.monto),
    });

    setGuardando(false);
  };

  const diferencia = form.monto
    ? Number(form.monto) - totalSistema
    : -totalSistema;

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
    >

      <div
        className="modal"
        onClick={(e) =>
          e.stopPropagation()
        }
      >

        <h2 className="modal-title">
          Cerrar caja
        </h2>

        <div className="modal-section">

          <div className="modal-grid">

            <div
              className="field"
              style={{
                gridColumn:
                  "1 / -1",
              }}
            >

              <label>
                Motivo de cierre
              </label>

              <input
                name="motivo"
                value={form.motivo}
                onChange={handleChange}
                placeholder="Ej. Cierre de día"
                className={
                  errors.motivo
                    ? "input-error"
                    : ""
                }
              />

              {errors.motivo && (
                <span className="error-msg">
                  {
                    errors.motivo
                  }
                </span>
              )}

            </div>

            <div
              className="field"
              style={{
                gridColumn:
                  "1 / -1",
              }}
            >

              <label>
                Monto real en caja
              </label>

              <input
                type="number"
                min="0"
                name="monto"
                value={form.monto}
                onChange={handleChange}
                placeholder="Ej. 50000"
                className={
                  errors.monto
                    ? "input-error"
                    : ""
                }
              />

              {errors.monto && (
                <span className="error-msg">
                  {errors.monto}
                </span>
              )}

            </div>

            {/* ✅ SIEMPRE VISIBLE */}
            <div
              className="field"
              style={{
                gridColumn:
                  "1 / -1",
                background:
                  "#a30404",
                padding: "12px",
                borderRadius:
                  "6px",
              }}
            >

              <div
                style={{
                  display: "flex",
                  justifyContent:
                    "space-between",
                  marginBottom:
                    "8px",
                }}
              >
                <span>
                  Total sistema:
                </span>

                <span
                  className="fw-600"
                >
                  {formatARS(
                    totalSistema
                  )}
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent:
                    "space-between",
                  marginBottom:
                    "8px",
                }}
              >
                <span>
                  Total real:
                </span>

                <span
                  className="fw-600"
                >
                  {form.monto ? formatARS(form.monto) : "$ 0"}
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent:
                    "space-between",
                  paddingTop: "8px",
                  borderTop:
                    "1px solid #ddd",
                }}
              >
                <span
                  className="fw-600"
                >
                  Diferencia:
                </span>

                <span
                  className={`fw-600 ${
                    diferencia >= 0
                      ? "monto-pos"
                      : "monto-neg"
                  }`}
                >
                  {formatARS(
                    diferencia
                  )}
                </span>
              </div>

            </div>

          </div>

        </div>

        <div className="modal-footer">

          <button
            className="btn-outline"
            onClick={onClose}
          >
            Cancelar
          </button>

          <button
            className="btn-primary"
            onClick={guardar}
            disabled={guardando}
          >
            {guardando
              ? "Cerrando..."
              : "Cerrar caja"}
          </button>

        </div>

      </div>

    </div>
  );
}

// ─────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────

export default function Caja() {

  const [estado, setEstado] =
  useState("sin_apertura");

  const [caja, setCaja] =
    useState(null);

  const [
    movimientos,
    setMovimientos,
  ] = useState([]);

  const [resumen, setResumen] =
    useState({
      efectivo: 0,
      transferencia: 0,
      tarjeta: 0,
    });

  const [total, setTotal] =
    useState(0);

  const fondoInicial =
  caja?.monto_apertura || 0;

  const totalOperaciones =
  total - fondoInicial;  

  const [
    totalReal,
    setTotalReal,
  ] = useState(null);

  const [
    diferencia,
    setDiferencia,
  ] = useState(null);

  const [loading, setLoading] =
    useState(true);

  const [usuario, setUsuario] =
    useState("");

  const [periodo, setPeriodo] =
    useState("dia");

  const rol =
    localStorage.getItem("rol") ||
    localStorage.getItem("tipo_usuario");

  const esDueno =
    rol?.toLowerCase() === "dueno";
  const esAdmin =
    rol?.toLowerCase() === "admin";

  const puedeGestionarCaja =
    esDueno || esAdmin;

  // modales
  const [
    modalMovimiento,
    setModalMovimiento,
  ] = useState(false);

  const [
    modalApertura,
    setModalApertura,
  ] = useState(false);

  const [
    modalCierre,
    setModalCierre,
  ] = useState(false);

  useEffect(() => {

    cargarCaja();

    // ✅ CAMBIADO - Usar el rol para mostrar
    const rol = localStorage.getItem("rol") || localStorage.getItem("tipo_usuario");
    
    const roles = {
      'admin': 'Personal Administrativo',
      'dueno': 'Dueño',
      'empleado': 'Empleado',
    };

    const usuarioDisplay = roles[rol?.toLowerCase()] || 
                           localStorage.getItem("nombre") || 
                           localStorage.getItem("username") || 
                           "Usuario";

    setUsuario(usuarioDisplay);

  }, [periodo]);

  const cargarCaja = async () => {

    try {

      setLoading(true);

      const res =
        await authFetch(
          `${API}/caja/hoy?periodo=${periodo}`
        );

      const data =
        await res.json();

      // DEBUG: Ver qué está devolviendo el backend
      console.log("📊 Datos recibidos del backend:", data);
      console.log("💰 total_sistema:", data.total_sistema);
      console.log("💵 fondo_inicial:", data.fondo_inicial);
      console.log("🧮 total_operaciones:", data.total_operaciones);
      console.log("📋 Movimientos:", data.movimientos);

      setEstado(
        data.estado ||
          "sin_apertura"
      );

      setCaja(data.caja);

      setMovimientos(
        data.movimientos || []
      );

      setResumen(
        data.resumen || {
          efectivo: 0,
          transferencia: 0,
          tarjeta: 0,
        }
      );

      setTotal(
        data.total_sistema || 0
      );

      setTotalReal(
        data.total_real
      );

      setDiferencia(
        data.diferencia
      );

    } catch (error) {

      console.error(error);

      alert(
        "Error al cargar caja"
      );

    } finally {

      setLoading(false);
    }
  };

  // ─────────────────────────────────────────
  // ABRIR / REABRIR
  // ─────────────────────────────────────────

  const abrirCaja = async (form) => {

    try {

      const endpoint =
        estado === "cerrada"
          ? `${API}/caja/reabrir`
          : `${API}/caja/abrir`;

      const res =
        await authFetch(
          endpoint,
          {
            method: "POST",

            body: JSON.stringify({
              monto: form.monto,
              metodo: "efectivo",
              motivo: form.motivo,
            }),
          }
        );

      const data =
        await res.json();

      if (!res.ok) {
        alert(data.message);
        return;
      }

      setModalApertura(false);

      cargarCaja();

    } catch {

      alert(
        "Error al abrir caja"
      );
    }
  };

  // ─────────────────────────────────────────
  // MOVIMIENTO
  // ─────────────────────────────────────────

  const registrarMovimiento =
    async (form) => {

      try {

        const res =
          await authFetch(
            `${API}/caja/movimiento`,
            {
              method: "POST",

              body: JSON.stringify(
                form
              ),
            }
          );

        const data =
          await res.json();

        if (!res.ok) {
          alert(data.message);
          return;
        }

        setModalMovimiento(false);

        cargarCaja();

      } catch {

        alert(
          "Error al registrar movimiento"
        );
      }
    };

  // ─────────────────────────────────────────
  // CERRAR
  // ─────────────────────────────────────────

  const cerrarCaja =
    async (form) => {

      try {

        const res =
          await authFetch(
            `${API}/caja/cerrar`,
            {
              method: "POST",

              body: JSON.stringify(form),
            }
          );

        const data =
          await res.json();

        if (!res.ok) {
          alert(data.message);
          return;
        }

        setModalCierre(false);

        cargarCaja();

      } catch {

        alert(
          "Error al cerrar caja"
        );
      }
    };

  // ─────────────────────────────────────────
  // EXPORT CSV
  // ─────────────────────────────────────────

  const exportarCSV = () => {

    if (
      movimientos.length === 0
    ) {
      alert(
        "No hay movimientos"
      );

      return;
    }

    const encabezado = [
      "Hora",
      "Usuario",
      "Tipo",
      "Concepto",
      "Método",
      "Monto",
    ];

    const filas =
      movimientos.map((m) => [
        formatHora(m.fecha),
        formatearRol(m.usuario_rol) || m.usuario_nombre,
        m.tipo,
        m.concepto,
        m.metodo,
        m.monto,
      ]);

    const csv = [
      encabezado,
      ...filas,
    ]
      .map((f) =>
        f.join(";")
      )
      .join("\n");

    const blob =
      new Blob(
        ["\uFEFF" + csv],
        {
          type: "text/csv;charset=utf-8;",
        }
      );

    const url =
      URL.createObjectURL(
        blob
      );

    const a =
      document.createElement(
        "a"
      );

    a.href = url;

    a.download =
      "caja.csv";

    a.click();

    URL.revokeObjectURL(
      url
    );
  };

  // ─────────────────────────────────────────

  const cajaAbierta =
    estado === "abierta";

  if (loading) {
    return (
      <div className="loading-page">
        Cargando caja...
      </div>
    );
  }

  return (
    <div className="caja-page">

      <div className="page-header">
        <h1>Caja</h1>
      </div>

      <div className="caja-body">

        {/* izquierda */}

        <div className="caja-left">

          <div className="caja-info-card">

            <div className="caja-info-top">

              <div>

                <span className="caja-info-label">
                  Caja actual
                </span>

                <span className="caja-monto-total">
                  {formatARS(totalOperaciones)}
                  <p className="caja-apertura-info">
                    Fondo inicial: {formatARS(fondoInicial)}
                  </p>
                </span>

              </div>

            </div>

            <div className="caja-info-grid">

              <div>

                <p className="caja-info-label">
                  Estado
                </p>

                <p
                  className={`caja-estado ${
                    cajaAbierta
                      ? "estado-abierto"
                      : "estado-cerrado"
                  }`}
                >
                  {cajaAbierta
                    ? "● Abierta"
                    : "● Cerrada"}
                </p>

              </div>

              <div>

                <p className="caja-info-label">
                  Usuario
                </p>

                <p className="fw-600">
                  {usuario}
                </p>

              </div>

              <div>

                <p className="caja-info-label">
                  Apertura
                </p>

                <p className="fw-600">
                  {formatHora(
                    caja?.hora_apertura
                  )}
                </p>

              </div>

            </div>

          </div>

          {/* tabla */}

          <div className="movimientos-card">

            <div className="movimientos-header">

              <p className="movimientos-titulo">
                Movimientos
              </p>

              {puedeGestionarCaja && (
                <div className="filtro-periodo">
                  <button
                    className={periodo === "dia" ? "activo" : ""}
                    onClick={() => setPeriodo("dia")}
                  >
                    Día
                  </button>

                  <button
                    className={periodo === "semana" ? "activo" : ""}
                    onClick={() => setPeriodo("semana")}
                  >
                    Semana
                  </button>

                  <button
                    className={periodo === "mes" ? "activo" : ""}
                    onClick={() => setPeriodo("mes")}
                  >
                    Mes
                  </button>
                </div>
              )}

              <div className="movimientos-acciones">
                {puedeGestionarCaja && (
                  <>
                    {estado === "sin_apertura" ? (
                      <button
                        className="btn-abrir"
                        onClick={() =>
                          setModalApertura(true)
                        }
                      >
                        Abrir caja
                      </button>
                    ) : estado === "cerrada" ? (
                      <button
                        className="btn-abrir"
                        onClick={() =>
                          setModalApertura(true)
                        }
                      >
                        Reabrir caja
                      </button>
                    ) : (
                      <>
                        <button
                          className="btn-cerrar-caja"
                          onClick={() =>
                            setModalCierre(true)
                          }
                        >
                          Cerrar caja
                        </button>

                        <button
                          className="btn-venta"
                          onClick={() =>
                            setModalMovimiento(
                              true
                            )
                          }
                        >
                          Agregar movimiento
                        </button>
                      </>
                    )}
                  </>
                )}

              </div>

            </div>

            <table className="caja-table">

              <thead>

                <tr>
                  <th>Hora</th>
                  <th>Usuario</th>
                  <th>Tipo</th>
                  <th>Concepto</th>
                  <th>Monto</th>
                </tr>

              </thead>

              <tbody>

                {movimientos.length ===
                0 ? (

                  <tr>

                    <td
                      colSpan={5}
                      className="text-center text-muted"
                    >
                      No hay movimientos
                    </td>

                  </tr>

                ) : (

                  movimientos.map(
                    (m, i) => (

                      <tr key={i}>

                        <td>
                          {formatHora(
                            m.fecha
                          )}
                        </td>

                        <td>
                          {formatearRol(m.usuario_rol) || m.usuario_nombre}
                        </td>

                        <td>

                          <span
                            className={`tipo-badge ${
                              TIPO_CLASS[
                                m.tipo
                              ] || ""
                            }`}
                          >
                            {m.tipo}
                          </span>

                        </td>

                        <td>
                          {m.concepto}
                        </td>

                        <td
                          className={
                            m.monto >= 0
                              ? "monto-pos"
                              : "monto-neg"
                          }
                        >
                          {formatARS(
                            m.monto
                          )}
                        </td>

                      </tr>
                    )
                  )
                )}

              </tbody>

            </table>

          </div>

        </div>

        {/* derecha */}

        <div className="caja-right">

          <ResumenRapido
            resumen={resumen}
            total={totalOperaciones}
          />

          {totalReal !== null && (
            <div className="resumen-card">

              <p className="resumen-titulo">
                Cierre
              </p>

              <div className="resumen-fila">
                <span>
                  Total real
                </span>

                <span>
                  {formatARS(
                    totalReal
                  )}
                </span>
              </div>

              <div className="resumen-fila">
                <span>
                  Diferencia
                </span>

                <span
                  className={
                    diferencia >= 0
                      ? "monto-pos"
                      : "monto-neg"
                  }
                >
                  {formatARS(
                    diferencia
                  )}
                </span>
              </div>

            </div>
          )}

          <div className="caja-botones">

            {puedeGestionarCaja && (
              <button
                className="btn-accion btn-accion-venta"
                disabled={
                  !cajaAbierta
                }
                onClick={() =>
                  setModalMovimiento(
                    true
                  )
                }
              >
                Registrar movimiento
              </button>
            )}

            <button
              className="btn-accion btn-accion-csv"
              onClick={
                exportarCSV
              }
            >
              Exportar CSV
            </button>

          </div>

        </div>

      </div>

      {/* modales */}

      {modalMovimiento && (
        <ModalMovimiento
          titulo="Registrar movimiento"
          tipos={[
            "venta",
            "gasto",
            "retiro",
          ]}
          onClose={() =>
            setModalMovimiento(
              false
            )
          }
          onGuardar={
            registrarMovimiento
          }
        />
      )}

      {modalApertura && (
        <ModalApertura
          esReapertura={estado === "cerrada"}
          onClose={() =>
            setModalApertura(false)
          }
          onGuardar={abrirCaja}
        />
      )}

      {modalCierre && (
        <ModalCierre
          totalSistema={total}
          onClose={() =>
            setModalCierre(false)
          }
          onGuardar={cerrarCaja}
        />
      )}

    </div>
  );
}