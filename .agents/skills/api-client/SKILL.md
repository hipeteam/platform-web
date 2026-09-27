---
name: api-client
description: Maintain frontend API calls, backend contracts and API error presentation.
---

# API Client

## Name
api-client

## Description
Work on frontend API calls, data contracts, and backend integration.

## When To Use
- Changing `src/services/api.ts` or `src/types/`.
- Adding calls to backend `/api` endpoints.
- Updating UI data flows that depend on TanStack Query or Axios.

## Concise Rules
- Keep the Axios base URL as `import.meta.env.VITE_API_URL || '/api'`.
- Keep endpoint paths aligned with backend routes such as `/versions`, `/versions/latest`, and `/health`.
- Update `src/types/` when backend response shapes change.
- Prefer typed API functions that return parsed `data`.
- Keep fallback behavior intentional, as in `fetchLatest()`.
- Do not hardcode production API URLs or credentials.
- Use TanStack Query from `src/lib/query-client.ts` for cached server state when adding query-driven UI.
- Keep admin release-management UI aligned with available backend endpoints.

## Validation Checklist
- API function names describe the backend action.
- Request payload field names match backend Pydantic schemas.
- Response types match backend `response_model` contracts.
- Error handling does not hide important user-facing failures unintentionally.
- Vite dev proxy still works for local `/api` calls.
- Components do not use mock release data when an API-backed flow exists.

## Review invariants

- FastAPI `detail` can be a validation array or object. Return only nonempty strings to React error displays; otherwise use the caller fallback.
- Latest-release fallback must prefer `is_latest`, not assume the first array item is authoritative.
- Changelog categories are server data; group them with a Map or an object without a prototype.
