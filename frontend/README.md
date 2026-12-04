# Swissotel 360 · Frontend

Vite + React + TypeScript, react-router, TanStack Query, motion. CSS plano en `src/styles.css`.

```
npm install
npm run dev     # http://localhost:5173, proxy /api -> http://localhost:8080 (gateway)
npm run build   # tsc + vite build
npm run lint    # tsc --noEmit
```

Env: `VITE_API_TARGET` (opcional) cambia el destino del proxy de desarrollo. La API se usa siempre same-origin (`/api/...`) para que la cookie HttpOnly `token` funcione.

Estructura: `src/api` (módulos tipados por contexto), `src/auth` (AuthProvider, permisos), `src/components` (UI compartida), `src/layouts`, `src/pages/{guest,staff}` (una pantalla por archivo), `src/router.tsx` (todas las rutas).

Autoservicio de huésped: `GET/POST /guests/me` (perfil propio; 404 si no existe, 409 si ya vinculado o documento repetido) y `GET /stays/mine` (estadías ACTIVE propias; `[]` sin perfil). Reservar sin perfil devuelve `GUEST_PROFILE_REQUIRED` y el front muestra el formulario "Completa tu perfil". Sin permisos nuevos: los endpoints solo exigen autenticación.
