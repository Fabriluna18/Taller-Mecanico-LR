import { API } from "../../config/api";
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  CartesianGrid, ResponsiveContainer, Legend,
  PieChart, Pie, Cell,
} from "recharts";
import "./dashboardDueno.css";
import Clientes from "../clientes/clientes";
import Taller from "../taller/taller";
import Servicios from "../servicios/servicios";
import Inventario from "../inventario/inventario";
import Empleados from "../empleados/empleados";
import Caja from "../caja/caja";

// ─────────────────────────────────────────
// Constantes
// ─────────────────────────────────────────
const TOKEN = () => localStorage.getItem("token");

const NAV_ITEMS = [
  { label: "Resumen General", icon: "⊞" },
  { label: "Clientes",        icon: "👤" },
  { label: "Taller",          icon: "🔧" },
  { label: "Servicios",       icon: "⚙️"  },
  { label: "Inventario",      icon: "📦" },
  { label: "Empleados",       icon: "👥" },
  { label: "Caja",            icon: "💰" },
];

const PIE_COLORS = ["#22c55e", "#facc15", "#f97316"];

const formatARS = (v) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency", currency: "ARS", maximumFractionDigits: 0,
  }).format(v || 0);

const authFetch = (url) =>
  fetch(url, { headers: { Authorization: `Bearer ${TOKEN()}` } });

// ─────────────────────────────────────────
// Sub-componentes
// ─────────────────────────────────────────

function MetricCard({ label, valor, variacion, icon, iconBg }) {
  const isPositive = variacion && parseFloat(variacion) >= 0;
  return (
    <div className="metric-card">
      <div className="metric-left">
        <p className="metric-label">{label}</p>
        <p className="metric-valor">{valor}</p>
        {variacion && (
          <span className={`metric-var ${isPositive ? "var-green" : "var-red"}`}>
            {isPositive ? "↑" : "↓"} {variacion} vs. mes anterior
          </span>
        )}
      </div>
      <div className="metric-icon" style={{ background: iconBg }}>
        {icon}
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="tooltip-label">{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} style={{ color: p.stroke, margin: "2px 0" }}>
          {p.dataKey === "gastos" ? "Gastos" : "Ganancia"}: {formatARS(p.value)}
        </p>
      ))}
    </div>
  );
};

function DashboardDuenoContent({ dataDB, periodo, setPeriodo, setActiveNav }) {

  const distribucion = dataDB.distribucionIngresos || {};

  const pieData = [
    { name: "Servicios", value: distribucion.servicios || 0, pct: distribucion.pctServicios || 0 },
    { name: "Repuestos", value: distribucion.repuestos || 0, pct: distribucion.pctRepuestos || 0 },
    { name: "Otros",     value: distribucion.otros     || 0, pct: distribucion.pctOtros     || 0 },
  ];

  const totalPie = pieData.reduce((a, b) => a + b.value, 0) || 1;

  const ESTADO_CLASS = {
    pendiente:    "badge-pendiente",
    en_proceso:   "badge-proceso",
    finalizado:   "badge-completado",
    Completo:     "badge-completo",
    "En trabajo": "badge-trabajo",
  };

  return (
    <div className="dueno-content">

      {/* ── Header ── */}
      <div className="dueno-header">
        <div>
          <h1 className="dueno-title">Panel del Dueño</h1>
          <p className="dueno-sub">Vista completa y detallada del negocio</p>
        </div>
        <div className="dueno-header-right">
          <div className="date-chip">
            📅 {new Date().toLocaleDateString("es-AR", {
              weekday: "long", day: "2-digit", month: "long", year: "numeric"
            })}
          </div>
          <div className="period-btns">
            {["Hoy", "Semana", "Mes"].map(p => (
              <button
                key={p}
                className={`period-btn ${periodo === p ? "period-active" : ""}`}
                onClick={() => setPeriodo(p)}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Métricas principales ── */}
      <div className="metrics-grid">
        <MetricCard
          label="Ingresos Totales"
          valor={formatARS(dataDB.ingresosTotales || 0)}
          variacion={dataDB.pctIngresos ? `${dataDB.pctIngresos}%` : null}
          icon="$"
          iconBg="#3b82f6"
        />
        <MetricCard
          label="Gastos Totales"
          valor={formatARS(dataDB.gastosTotales || 0)}
          variacion={dataDB.pctGastos ? `${dataDB.pctGastos}%` : null}
          icon="↓"
          iconBg="#ef4444"
        />
        <MetricCard
          label="Ganancia Neta"
          valor={formatARS(dataDB.gananciaNeta || 0)}
          variacion={dataDB.pctGanancia ? `${dataDB.pctGanancia}%` : null}
          icon="📊"
          iconBg="#7c3aed"
        />
        <MetricCard
          label="Servicios Realizados"
          valor={dataDB.serviciosRealizados || 0}
          variacion={dataDB.pctServicios ? `${dataDB.pctServicios}%` : null}
          icon="🔧"
          iconBg="#f97316"
        />
        <MetricCard
          label="Horas Trabajadas"
          valor={dataDB.horasTrabajadas || "0h 0m"}
          variacion={dataDB.pctHoras ? `${dataDB.pctHoras}%` : null}
          icon="⏰"
          iconBg="#06b6d4"
        />
      </div>

      {/* ── Fila: Gráfico + Pie ── */}
      <div className="dueno-charts-row">

        {/* Gráfico de líneas */}
        <div className="dueno-chart-card chart-wide">
          <p className="chart-title">Ganancia vs Gastos — {periodo}</p>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={dataDB.chartData ?? []}>
              <CartesianGrid stroke="#1f2d45" strokeDasharray="3 3" />
              <XAxis dataKey="dia" stroke="#64748b" tick={{ fontSize: 12 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 12 }} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 13 }} formatter={v => v === "gastos" ? "Gastos" : "Ganancia"} />
              <Line type="monotone" dataKey="ganancia" stroke="#22c55e" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              <Line type="monotone" dataKey="gastos"   stroke="#facc15" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Pie chart */}
        <div className="dueno-chart-card">
          <p className="chart-title">Distribución de Ingresos</p>
          <div className="pie-container">
            <PieChart width={200} height={200}>
              <Pie
                data={pieData}
                cx={95} cy={95}
                innerRadius={60} outerRadius={90}
                dataKey="value"
                strokeWidth={0}
              >
                {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
              </Pie>
            </PieChart>
            <div className="pie-center-text">
              <p className="pie-total">{formatARS(totalPie)}</p>
              <p className="pie-label">Total</p>
            </div>
          </div>
          <div className="pie-legend">
            {pieData.map((d, i) => (
              <div key={i} className="legend-item">
                <span className="legend-dot" style={{ background: PIE_COLORS[i] }} />
                <span className="legend-name">{d.name}</span>
                <span className="legend-value">
                  {formatARS(d.value)} ({d.pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* ── Últimos Movimientos de Dinero ── */}
      <div className="dueno-table-card">
        <div className="table-header">
          <h3 className="table-title">Últimos Movimientos de Dinero</h3>
          <button className="ver-link" onClick={() => setActiveNav("Caja")}>
            Ver todos los movimientos →
          </button>
        </div>
        <div className="table-wrapper">
          <table className="dueno-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Descripción</th>
                <th>Entrada</th>
                <th>Salida</th>
                <th>Método</th>
              </tr>
            </thead>
            <tbody>
              {(dataDB.movimientosDinero || []).map((m, i) => (
                <tr key={i}>
                  <td className="text-muted">{m.fecha}</td>
                  <td>
                    <span className={`tipo-badge tipo-${m.tipo.toLowerCase()}`}>
                      {m.tipo}
                    </span>
                  </td>
                  <td>{m.descripcion}</td>
                  <td className={m.entrada > 0 ? "monto-positivo" : ""}>
                    {m.entrada > 0 ? formatARS(m.entrada) : "-"}
                  </td>
                  <td className={m.salida > 0 ? "monto-negativo" : ""}>
                    {m.salida > 0 ? formatARS(m.salida) : "-"}
                  </td>
                  <td className="text-muted">{m.metodo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Fila: Repuestos + Horas Personal ── */}
      <div className="dueno-double-row">

        {/* Movimientos de Repuestos — sin columna stockAnterior (backend no la manda) */}
        <div className="dueno-table-card">
          <div className="table-header">
            <h3 className="table-title">Movimientos de Repuestos</h3>
            <button className="ver-link" onClick={() => setActiveNav("Inventario")}>
              Ver todos los movimientos →
            </button>
          </div>
          <div className="table-wrapper">
            <table className="dueno-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Tipo</th>
                  <th>Producto</th>
                  <th>Cantidad</th>
                  <th>Stock Actual</th>
                  <th>Responsable</th>
                </tr>
              </thead>
              <tbody>
                {(dataDB.movimientosRepuestos || []).map((m, i) => (
                  <tr key={i}>
                    <td className="text-muted">{m.fecha}</td>
                    <td>
                      <span className={`tipo-badge tipo-${m.tipo.toLowerCase()}`}>
                        {m.tipo}
                      </span>
                    </td>
                    <td className="fw-600">{m.producto}</td>
                    <td>{m.cantidad}</td>
                    <td className="fw-600">{m.stockActual}</td>
                    <td className="text-muted">{m.responsable}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Horas de Personal */}
        <div className="dueno-table-card">
          <div className="table-header">
            <h3 className="table-title">Horas de Personal — Hoy</h3>
            <button className="ver-link" onClick={() => setActiveNav("Empleados")}>
              Ver todos →
            </button>
          </div>
          <div className="table-wrapper">
            <table className="dueno-table">
              <thead>
                <tr>
                  <th>Empleado</th>
                  <th>Entrada</th>
                  <th>Salida</th>
                  <th>Horas Trabajadas</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {(dataDB.horasPersonal || []).map((h, i) => (
                  <tr key={i}>
                    <td className="fw-600">{h.empleado}</td>
                    <td className="text-muted">{h.entrada}</td>
                    <td className="text-muted">{h.salida}</td>
                    <td className="fw-600">{h.horasTrabajadas}</td>
                    <td>
                      <span className={`estado-badge ${ESTADO_CLASS[h.estado] || ""}`}>
                        {h.estado}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* ── Servicios Recientes ── */}
      <div className="dueno-table-card">
        <div className="table-header">
          <h3 className="table-title">Servicios Recientes</h3>
          <button className="ver-link" onClick={() => setActiveNav("Taller")}>
            Ver todos los servicios →
          </button>
        </div>
        <div className="table-wrapper">
          <table className="dueno-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Vehículo</th>
                <th>Servicio</th>
                <th>Técnico</th>
                <th>Total</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {(dataDB.serviciosRecientes || []).map((s, i) => (
                <tr key={i}>
                  <td className="text-muted">{s.fecha}</td>
                  <td className="fw-600">{s.cliente}</td>
                  <td className="text-muted">{s.vehiculo}</td>
                  <td>{s.servicio}</td>
                  <td className="text-muted">{s.tecnico}</td>
                  <td className="fw-600">{formatARS(s.total)}</td>
                  <td>
                    <span className={`estado-badge ${ESTADO_CLASS[s.estado] || ""}`}>
                      {s.estado === "finalizado" ? "Completado"
                        : s.estado === "en_proceso" ? "En Proceso"
                        : "Pendiente"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Resumen del Negocio ── */}
      <div className="resumen-negocio">
        <h3 className="resumen-title">Resumen del Negocio</h3>
        <div className="resumen-grid">

          <div className="resumen-card resumen-clientes">
            <div className="resumen-icon">👥</div>
            <div className="resumen-info">
              <p className="resumen-label">Total Clientes</p>
              <p className="resumen-num">{dataDB.resumenNegocio?.totalClientes || 0}</p>
            </div>
          </div>

          <div className="resumen-card resumen-servicios">
            <div className="resumen-icon">🔧</div>
            <div className="resumen-info">
              <p className="resumen-label">Servicios este Mes</p>
              <p className="resumen-num">{dataDB.resumenNegocio?.serviciosEsteMes || 0}</p>
            </div>
          </div>

          <div className="resumen-card resumen-ticket">
            <div className="resumen-icon">💵</div>
            <div className="resumen-info">
              <p className="resumen-label">Ticket Promedio</p>
              <p className="resumen-num">
                {formatARS(dataDB.resumenNegocio?.ticketPromedio || 0)}
              </p>
            </div>
          </div>

          <div className="resumen-card resumen-stock">
            <div className="resumen-icon">📦</div>
            <div className="resumen-info">
              <p className="resumen-label">Repuestos en Stock</p>
              <p className="resumen-num">{dataDB.resumenNegocio?.repuestosStock || 0}</p>
              <p className="resumen-sub">
                {formatARS(dataDB.resumenNegocio?.valorStock || 0)} valor total
              </p>
            </div>
          </div>

          <div className="resumen-card resumen-personal">
            <div className="resumen-icon">👨‍🔧</div>
            <div className="resumen-info">
              <p className="resumen-label">Personal Activo</p>
              <p className="resumen-num">{dataDB.resumenNegocio?.personalActivo || 0}</p>
              <p className="resumen-sub">empleados</p>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}

// ─────────────────────────────────────────
// Componente principal
// ─────────────────────────────────────────
export default function DashboardDueno() {
  const navigate  = useNavigate();
  const [activeNav, setActiveNav] = useState("Resumen General");
  const [dataDB, setDataDB]       = useState({});
  const [periodo, setPeriodo]     = useState("Semana");

  // ─────────────────────────────────────────
  // AUTO-LOGOUT POR INACTIVIDAD (6 HORAS)
  // ─────────────────────────────────────────
  const timerRef        = useRef(null);
  const warningTimerRef = useRef(null);
  const TIEMPO_INACTIVIDAD = 6 * 60 * 60 * 1000;          // 6 horas
  const TIEMPO_ADVERTENCIA = TIEMPO_INACTIVIDAD - 5 * 60 * 1000; // 5 min antes

  const resetTimer = () => {
    if (timerRef.current)        clearTimeout(timerRef.current);
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);

    warningTimerRef.current = setTimeout(() => {
      const confirmar = window.confirm(
        "⚠️ Tu sesión se cerrará en 5 minutos por inactividad.\n\n¿Deseas continuar trabajando?"
      );
      if (confirmar) resetTimer();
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
  // ─────────────────────────────────────────
  // FIN AUTO-LOGOUT
  // ─────────────────────────────────────────

  const cargarDashboard = async () => {
    try {
      const r = await authFetch(
        `${API}/dashboard/dueno?periodo=${periodo.toLowerCase()}`
      );
      const data = await r.json();
      if (!r.ok) throw new Error("Error en backend");
      setDataDB(data);
    } catch (err) {
      console.error("Error dashboard dueño:", err);
    }
  };

  useEffect(() => {
    cargarDashboard();
    const interval = setInterval(cargarDashboard, 10000);
    return () => clearInterval(interval);
  }, [periodo]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("rol");
    localStorage.removeItem("tipo_usuario");
    localStorage.removeItem("nombre");
    localStorage.removeItem("username");
    navigate("/");
  };

  const renderContent = () => {
    switch (activeNav) {
      case "Clientes":   return <Clientes />;
      case "Taller":     return <Taller cargarDashboard={cargarDashboard} />;
      case "Servicios":  return <Servicios />;
      case "Inventario": return <Inventario />;
      case "Empleados":  return <Empleados />;
      case "Caja":       return <Caja />;
      case "Resumen General":
      default:
        return (
          <DashboardDuenoContent
            dataDB={dataDB}
            periodo={periodo}
            setPeriodo={setPeriodo}
            setActiveNav={setActiveNav}
          />
        );
    }
  };

  return (
    <div className="dashboard-dueno">

      {/* ── Sidebar ── */}
      <aside className="dueno-sidebar">
        <div className="sidebar-logo">
          <img src="/logo.png" alt="Logo" className="logo-img" />
        </div>

        <nav className="dueno-nav">
          {NAV_ITEMS.map(({ label, icon }) => (
            <button
              key={label}
              onClick={() => setActiveNav(label)}
              className={`dueno-nav-item ${activeNav === label ? "nav-active" : ""}`}
            >
              <span className="nav-icon">{icon}</span>
              <span className="nav-label">{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="logout-btn" onClick={handleLogout}>
            <span>⎋</span> Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="dueno-main">
        {renderContent()}
      </main>
    </div>
  );
}