# Capital Flow Radar frontend deployment

The production image builds the Vite application with `VITE_CAPITAL_FLOW_SOURCE=api` and serves it through Nginx. Nginx proxies `/api/` to the backend service and falls back to `index.html` for React routes.

Use the root Compose deployment for local production-like verification. Do not put credentials in Vite variables: frontend build variables are public.
