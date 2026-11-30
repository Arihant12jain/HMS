# Hack-Overflow — Frontend

A classic, calm doctor-appointment booking UI for the Hack-Overflow Spring Boot API.
Two roles: **patients** (find doctors, book visits) and **doctors** (set up a clinic, manage bookings).

**Stack:** React 18 · Vite 5 · TypeScript · React Router 6 · TanStack Query 5 · Axios · Tailwind CSS 3 ·
Framer Motion · Leaflet / react-leaflet (OpenStreetMap, no API key) · lucide-react.

## Setup

Requires Node 18+ and the backend running on port 8184.

```bash
npm install
cp .env.example .env     # on Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

Open <http://localhost:5173>. The port is fixed (`strictPort`) because the backend's CORS policy only
allows that origin. If something else is using 5173, free it rather than changing the port.

`.env.example` contains a single variable:

```
VITE_API_BASE_URL=http://localhost:8184
```

### Deploying

Set `VITE_API_BASE_URL` to your deployed backend URL (for example `https://api.example.com`, no trailing
slash) as an environment variable on the host that **builds** the frontend (Vercel, Netlify, Azure Static
Web Apps, a CI job, and so on). Vite inlines it into the bundle at build time, so changing it means
rebuilding. A production build fails at startup if the variable is missing. Also add the deployed frontend
origin to the backend's CORS allowed origins.

Other scripts: `npm run build` (typecheck + production build), `npm run preview`, `npm run typecheck`.

## Project layout

```
src/
  api/          axios client (+ interceptors) and one typed module per resource
                (auth, users, clinics, appointments)
  auth/         AuthContext (jwt/role/userId, persisted) and route guards
  hooks/        TanStack Query hooks + small utilities (debounce, geolocation)
  lib/          datetime, duration, jwt, speciality helpers
  components/   shared UI; components/motion holds the reusable animation wrappers
  pages/        public pages, pages/patient, pages/doctor
  types.ts      wire types
```

## Behaviour worth knowing

These come from reading the backend source; the frontend adapts to them rather than changing the API.

| Backend behaviour | What the frontend does |
|---|---|
| No `GET /api/clinic/search` route exists. | Tries it once; on failure it remembers that and searches client-side over `/api/clinic/findall` using a symptom→speciality map (fever → General, skin → Dermatology, …). It starts using the endpoint automatically if one is added. |
| `/appointments/pending` and `/completed` return **every** user's appointments. | The UI uses `/appointments/patient/{id}` and `/appointments/doctor/{id}` and splits upcoming/past by `status`. The two global functions are still exported from `src/api/appointments.ts`. |
| `slotLength` is a Java `Duration`. | Sent as `"PT30M"` and parsed back to minutes. A bare number would be read as seconds. |
| No double-booking check on create. | Before booking: conflict query for `[start, end−1s]`, then a fresh slot fetch that must still contain the chosen slot. |
| `POST /appointments/complete/{id}` toggles status. | Only offered on pending rows, only one request in flight at a time, refetch afterwards. |
| Several clinic endpoints return 500 on an empty list. | Treated as "no results", not an error. |
| Expired tokens may produce a 500, not a 401. | The JWT `exp` is read client-side; the session ends and you are sent to `/login` when it passes. 401s also log out. |
| Nested users include the password hash. | Stripped in the API layer before data reaches the cache or UI. |
| `LocalDateTime` carries no zone. | Built and parsed by hand (never `toISOString()`), shown with `Intl` in the user's locale. |

## Roles and routes

- Patient: `/patient/find`, `/patient/search`, `/patient/clinic/:doctorId`, `/patient/appointments`
- Doctor: `/doctor` (dashboard), `/doctor/bookings`, `/doctor/past`. A doctor without a clinic sees the setup form first.
- A signed-in user opening a page for the other role, or any 403 from the API, lands on `/forbidden`.

## Design and accessibility

Navy / ivory / gold palette with peaceful filled backgrounds (ivory, sage, mist, sand), Playfair Display
headings, Source Sans 3 body. Animations are 150–400 ms ease-out, and `prefers-reduced-motion` is honoured
through Framer Motion's `MotionConfig` plus a CSS media query. All interactive elements have visible focus
rings; dialogs trap focus and close on Esc; icon-only buttons carry `aria-label`s.

No secrets are stored in the frontend. The only configuration is `VITE_API_BASE_URL`.
