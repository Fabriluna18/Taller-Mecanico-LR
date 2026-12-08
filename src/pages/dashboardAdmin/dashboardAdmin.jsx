import { API } from "../../config/api";
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  CartesianGrid, ResponsiveContainer, Legend,
  PieChart, Pie, Cell,
} from "recharts";
import "./dashboardAdmin.css";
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
  { label: "Dashboard",  icon: "⊞" },
  { label: "Clientes",   icon: "👤" },
  { label: "Taller",     icon: "🔧" },
  { label: "Servicios",  icon: "⚙️"  },
  { label: "Inventario", icon: "📦" },
  { label: "Empleados",  icon: "👥" },
  { label: "Caja",       icon: "💰" },
];

const PIE_COLORS = ["#22c55e", "#facc15", "#ef4444"];

const formatARS = (v) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency", currency: "ARS", maximumFractionDigits: 0,
  }).format(v || 0);

const authFetch = (url) =>
  fetch(url, { headers: { Authorization: `Bearer ${TOKEN()}` } });

// ─────────────────────────────────────────
// Sub-componentes del Dashboard
// ─────────────────────────────────────────

function StatCard({ label, valor, tag, tagClass, icon, iconBg }) {
  return (
    <div className="stat-card">
      <div className="stat-card-left">
        <p className="stat-label">{label}</p>
        <p className="stat-valor">{valor}</p>
        <span className={`stat-tag ${tagClass}`}>{tag}</span>
      </div>
      <div className="stat-icon-wrap" style={{ background: iconBg }}>
        <span className="stat-icon">{icon}</span>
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
          {p.dataKey === "ingresos" ? "Ingresos" : "Gastos"}: {formatARS(p.value)}
        </p>
      ))}
    </div>
  );
};

function DashboardContent({
  dataDB,
  periodo,
  setPeriodo,
  setActiveNav
})  {

  const pieData = [
    { name: "Completados", value: dataDB.completados || 0 },
    { name: "En Proceso",  value: dataDB.enProceso || 0 },
    { name: "Pendientes",  value: dataDB.pendientes || 0 },
  ];

  const totalPie = pieData.reduce((a, b) => a + b.value, 0) || 1;

  const proximosTurnos = dataDB.proximosTurnos || [];

  const alertas = dataDB.alertas || [];

  const empleados = dataDB.empleadosDestacados || [];

  const ESTADO_LABEL = { pendiente: "Pendiente", en_proceso: "En Proceso", finalizado: "Finalizado" };
  const ESTADO_CLASS = { pendiente: "badge-pendiente", en_proceso: "badge-proceso", finalizado: "badge-ok" };

  return (
    <div className="dashboard-content">

      {/* ── Header ── */}
      <div className="dash-header">
        <div>
          <h1 className="dash-title">Panel de Control</h1>
          <p className="dash-sub">Resumen general de la operación</p>
        </div>
        <div className="dash-header-right">
          <div className="date-chip">📅 {new Date().toLocaleDateString("es-AR", { day:"2-digit", month:"short", year:"numeric" })}</div>
          <div className="period-select">
            {["Hoy","Semana","Mes"].map(p => (
              <button key={p} className={`period-btn ${periodo === p ? "period-btn--active" : ""}`} onClick={() => setPeriodo(p)}>{p}</button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Stat cards ── */}
      <div className="stat-cards-grid">

        <StatCard
          label="Ingresos del Mes"
          valor={formatARS(dataDB.ingresos ?? 0)}
          tag={`${dataDB.pctIngresos ?? 0}% vs. mes anterior`}
          tagClass={Number(dataDB.pctIngresos) >= 0 ? "tag-green" : "tag-red"}
          icon="$"
          iconBg="#1d4ed8"
        />

        <StatCard
          label="Gastos del Mes"
          valor={formatARS(dataDB.gastos ?? 0)}
          tag={`${dataDB.pctGastos ?? 0}% vs. mes anterior`}
          tagClass={Number(dataDB.pctGastos) >= 0 ? "tag-red" : "tag-green"}
          icon="↓"
          iconBg="#dc2626"
        />

        <StatCard
          label="Servicios Realizados"
          valor={dataDB.servicios ?? 0}
          tag={`${dataDB.pctServicios ?? 0}% vs. mes anterior`}
          tagClass={Number(dataDB.pctServicios) >= 0 ? "tag-green" : "tag-red"}
          icon="🔧"
          iconBg="#16a34a"
        />

        <StatCard
          label="Clientes Atendidos"
          valor={dataDB.clientes ?? 0}
          tag={`${dataDB.pctClientes ?? 0}% vs. mes anterior`}
          tagClass={Number(dataDB.pctClientes) >= 0 ? "tag-green" : "tag-red"}
          icon="👥"
          iconBg="#d97706"
        />

        <StatCard
          label="Ganancia Neta"
          valor={formatARS(dataDB.ganancia ?? 0)}
          tag="Balance General"
          tagClass="tag-green"
          icon="📈"
          iconBg="#7c3aed"
        />

      </div>

      {/* ── Gráfico + Pie ── */}
      <div className="charts-row">
        <div className="chart-card chart-card--wide">
          <p className="chart-title">Ingresos vs Gastos — {periodo}</p>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={dataDB.chartData ?? []}>
              <CartesianGrid stroke="#1f2d45" strokeDasharray="3 3" />
              <XAxis dataKey="dia" stroke="#64748b" tick={{ fontSize: 12 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 12 }} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 13 }} formatter={v => v === "ingresos" ? "Ingresos" : "Gastos"} />
              <Line type="monotone" dataKey="ingresos" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              <Line type="monotone" dataKey="gastos"   stroke="#facc15" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <p className="chart-title">Servicios por Estado</p>
          <div className="pie-wrap">
            <PieChart width={180} height={180}>
              <Pie data={pieData} cx={85} cy={85} innerRadius={55} outerRadius={80} dataKey="value" strokeWidth={0}>
                {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
              </Pie>
            </PieChart>
            <div className="pie-center">
              <p className="pie-total-num">{totalPie}</p>
              <p className="pie-total-label">Total</p>
            </div>
          </div>
          <div className="pie-legend">
            {pieData.map((d, i) => (
              <div key={i} className="pie-legend-item">
                <span className="pie-dot" style={{ background: PIE_COLORS[i] }} />
                <span className="pie-legend-label">{d.name}</span>
                <span className="pie-legend-val">{d.value} ({((d.value/totalPie)*100).toFixed(1)}%)</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Resumen hoy + Alertas + Empleados ── */}
      <div className="mid-row">
        <div className="mid-card">
          <p className="mid-title">Resumen de Hoy</p>
          <div className="resumen-grid">
            <div className="resumen-item resumen-blue">
              <span className="resumen-icon">🔧</span>
              <p className="resumen-label">Servicios Hoy</p>
              <p className="resumen-num">{dataDB.serviciosHoy || 0}</p>
            </div>
            <div className="resumen-item resumen-green">
              <span className="resumen-icon">👥</span>
              <p className="resumen-label">Clientes Hoy</p>
              <p className="resumen-num">{dataDB.clientesHoy || 0}</p>
            </div>
            <div className="resumen-item resumen-purple">
              <span className="resumen-icon">📅</span>
              <p className="resumen-label">Turnos Pendientes</p>
              <p className="resumen-num">{dataDB.turnosPendientes || 0}</p>
            </div>
          </div>
        </div>

        <div className="mid-card">
        <p className="mid-title">Alertas Importantes</p>

        <div className="alertas-list">
          {alertas.map((a, i) => (
            <div
              key={i}
              className={`alerta-item alerta-${a.tipo}`}
              onClick={() => {
                if (a.sub.includes("inventario")) {
                  setActiveNav("Inventario");
                } else if (a.sub.includes("taller")) {
                  setActiveNav("Taller");
                }
              }}
              style={{ cursor: "pointer" }}
            >
              <span className="alerta-icon">
                {a.tipo === "danger" ? "🔴" : "🟡"}
              </span>

              <div className="alerta-body">
                <p className="alerta-texto">{a.texto}</p>
                <p className="alerta-sub">{a.sub}</p>
              </div>

              <span className="alerta-tiempo">{a.tiempo}</span>
            </div>
          ))}
        </div>
      </div>

        <div className="mid-card">
          <div className="mid-card-header">
            <p className="mid-title">Empleados Destacados</p>
            <span className="ver-todas">Ver todos</span>
          </div>
          <table className="emp-table">
            <thead><tr><th>Empleado</th><th>Servicios</th></tr></thead>
            <tbody>
              {empleados.map((e, i) => (
                <tr key={i}>
                  <td>
                    <div className="emp-row">
                      <div className="emp-avatar">{e.nombre.charAt(0)}</div>
                      <div>
                        <p className="emp-nombre">{e.nombre}</p>
                        <div className="emp-bar-wrap">
                          <div className="emp-bar" style={{ width: `${e.pct}%` }} />
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="emp-num">{e.servicios}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Próximos turnos + Acciones rápidas ── */}
      <div className="bottom-row">
        <div className="turnos-card">
          <p className="mid-title" style={{ marginBottom: 14 }}>Próximos Turnos</p>
          <table className="turnos-table">
            <thead>
              <tr><th>Hora</th><th>Cliente</th><th>Servicio</th><th>Vehículo</th><th>Empleado</th><th>Estado</th></tr>
            </thead>
            <tbody>
              {proximosTurnos.map((t, i) => (
                <tr key={i}>
                  <td className="turno-hora">{t.hora}</td>
                  <td className="fw-600">{t.cliente}</td>
                  <td>{t.servicio}</td>
                  <td className="text-muted">{t.vehiculo}</td>
                  <td className="text-muted">{t.empleado}</td>
                  <td>
                    <span className={`estado-badge ${ESTADO_CLASS[t.estado] || ""}`}>
                      {ESTADO_LABEL[t.estado] || t.estado}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="acciones-card">
          <p className="mid-title" style={{ marginBottom: 14 }}>Acciones Rápidas</p>
          <div className="acciones-grid">
            {[
              {
                icon: "📅",
                label: "Nueva Cita",
                color: "#3b82f6",
                action: () => setActiveNav("Taller")
              },
              {
                icon: "⚙️",
                label: "Nuevo Servicio",
                color: "#16a34a",
                action: () => setActiveNav("Servicios")
              },
              {
                icon: "💳",
                label: "Registrar Pago",
                color: "#d97706",
                action: () => setActiveNav("Caja")
              },
              {
                icon: "🔍",
                label: "Buscar Cliente",
                color: "#7c3aed",
                action: () => setActiveNav("Clientes")
              },
            ].map((a, i) => (
              <button
                key={i}
                className="accion-btn"
                style={{ "--accion-color": a.color }}
                onClick={a.action}
              >
                <span className="accion-icon">{a.icon}</span>
                <span className="accion-label">{a.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────
// Componente principal
// ─────────────────────────────────────────
export default function DashboardAdmin() {
  const navigate    = useNavigate();
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [dataDB, setDataDB]       = useState({});
  const [periodo, setPeriodo] = useState("Semana");

  // ─────────────────────────────────────────
  // AUTO-LOGOUT POR INACTIVIDAD (6 HORAS)
  // ─────────────────────────────────────────
  
  const timerRef = useRef(null);
  const warningTimerRef = useRef(null);
  const TIEMPO_INACTIVIDAD = 6 * 60 * 60 * 1000; // 6 horas
  const TIEMPO_ADVERTENCIA = TIEMPO_INACTIVIDAD - (5 * 60 * 1000); // 5 min antes

  const resetTimer = () => {
    // Limpiar timers existentes
    if (timerRef.current) clearTimeout(timerRef.current);
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);

    // Timer de advertencia (5 minutos antes del cierre)
    warningTimerRef.current = setTimeout(() => {
      const confirmar = window.confirm(
        '⚠️ Tu sesión se cerrará en 5 minutos por inactividad.\n\n¿Deseas continuar trabajando?'
      );
      
      if (confirmar) {
        resetTimer(); // Si confirma, resetear el timer
      }
    }, TIEMPO_ADVERTENCIA);

    // Timer de cierre automático (6 horas)
    timerRef.current = setTimeout(() => {
      alert('🔒 Sesión cerrada automáticamente por inactividad (6 horas)');
      handleLogout();
    }, TIEMPO_INACTIVIDAD);
  };

  useEffect(() => {
    const eventos = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];

    // Iniciar el timer al cargar el componente
    resetTimer();

    // Agregar listeners para resetear el timer en actividad
    eventos.forEach(evento => {
      document.addEventListener(evento, resetTimer);
    });

    // Cleanup al desmontar
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
      
      eventos.forEach(evento => {
        document.removeEventListener(evento, resetTimer);
      });
    };
  }, []);

  // ─────────────────────────────────────────
  // FIN AUTO-LOGOUT
  // ─────────────────────────────────────────

  const cargarDashboard = async () => {
    try {
      const r = await authFetch(
        `${API}/dashboard/admin?periodo=${periodo.toLowerCase()}`
      );

      console.log("STATUS:", r.status);

      const data = await r.json().catch(() => null);

      console.log("RESPUESTA:", data);

      if (!r.ok) {
        throw new Error("Error en backend");
      }

      setDataDB(data);

    } catch (err) {
      console.error("Error dashboard:", err);
    }
  };

  useEffect(() => {
    cargarDashboard();

    const interval = setInterval(() => {
      cargarDashboard();
    }, 5000);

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
      default:           return <DashboardContent 
                                  dataDB={dataDB} 
                                  periodo={periodo} 
                                  setPeriodo={setPeriodo}
                                  setActiveNav={setActiveNav}
                                />
    }
  };

  return (
    <div className="dashboard">

      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <img src="/logo.png" alt="Logo Taller" className="logo-img" />
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ label, icon }) => (
            <button
              key={label}
              onClick={() => setActiveNav(label)}
              className={`nav-item ${activeNav === label ? "nav-item--active" : ""}`}
            >
              <span className="nav-icon">{icon}</span>
              {label}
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
      <main className="main">
        {renderContent()}
      </main>
    </div>
  );
}