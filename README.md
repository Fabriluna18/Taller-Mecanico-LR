# Taller LR — Frontend

Sistema de gestión para el taller mecánico **Taller LR**. Esta es la SPA hecha con React + Vite; consume la API REST del backend ([mi-backend-tallerLR](https://github.com/Fabriluna18/mi-backend-tallerLR)).

![Login](docs/capturas/login.png)

## Funcionalidades

- **Login por rol** (`dueno`, `admin`, `personal`) con JWT y recuperación de contraseña por email.
- **Panel del dueño**: resumen de ingresos, gastos, ganancia neta, servicios realizados y horas trabajadas, con gráficos por día / semana / mes.
- **Clientes**: alta, edición, perfil con vehículos e historial, desactivar / reactivar.
- **Taller**: órdenes de servicio con estados (pendiente, en proceso, finalizado) y anulación.
- **Servicios**: catálogo con precio base y tiempo estimado.
- **Inventario**: stock con alertas de stock bajo e historial de movimientos.
- **Empleados**: gestión del personal y registro de asistencia con código numérico.
- **Caja**: apertura / cierre, movimientos por método de pago y exportación a CSV.
- **Panel del personal**: vista simplificada para mecánicos, para avanzar el estado de las órdenes y registrar asistencia.
- Cierre de sesión automático por inactividad.

## Capturas

### Panel del dueño
![Panel del dueño](docs/capturas/dueno-resumen.png)

### Clientes
![Clientes](docs/capturas/clientes.png)

### Taller (órdenes de servicio)
![Taller](docs/capturas/taller.png)

### Servicios
![Servicios](docs/capturas/servicios.png)

### Inventario
![Inventario](docs/capturas/inventario.png)

### Caja
![Caja](docs/capturas/caja.png)

### Panel del personal
![Panel del personal](docs/capturas/personal.png)

## Tecnologías

- React 19
- Vite 8
- React Router 7
- Recharts (gráficos)
- React Icons

## Puesta en marcha

Requisitos: Node.js y el [backend](https://github.com/Fabriluna18/mi-backend-tallerLR) corriendo (por defecto en `http://localhost:3001`).

```bash
npm install
npm run dev
```

La app queda en http://localhost:5173.

### Configuración

La URL de la API se toma de la variable `VITE_API_URL` (ver `src/config/api.js`). Para apuntar a otro backend, crear un archivo `.env`:

```
VITE_API_URL=http://localhost:3001/api
```

### Scripts

| Comando           | Descripción                        |
| ----------------- | ---------------------------------- |
| `npm run dev`     | Servidor de desarrollo             |
| `npm run build`   | Build de producción en `dist/`     |
| `npm run preview` | Sirve el build localmente          |
| `npm run lint`    | ESLint                             |

## Estructura

```
src/
├── App.jsx                  # Rutas (una por rol)
├── components/
│   └── ProtectedRoute.jsx   # Protege las rutas según el rol guardado
├── config/
│   └── api.js               # URL base de la API
└── pages/
    ├── login/               # Login, olvidé mi contraseña, reset
    ├── dashboardDueno/
    ├── dashboardAdmin/
    ├── dashboardPersonal/
    ├── clientes/
    ├── taller/
    ├── servicios/
    ├── inventario/
    ├── empleados/
    └── caja/
```
