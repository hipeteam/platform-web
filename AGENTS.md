# Frontend - Agent Overview

## Quick Start
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # Production build
```

## Tech Stack
- React 18 + Vite + TypeScript
- TanStack Query v5 (React Query)
- React Router DOM v6
- Axios

## Structure
```
src/
├── components/     # Shared components (Layout)
├── pages/          # Page components
│   ├── DownloadPage.tsx
│   └── VersionsPage.tsx
├── services/       # API client
│   └── api.ts
├── types/          # TypeScript interfaces
│   └── version.ts
├── App.tsx         # Main app + React Query config
└── main.tsx        # Entry point
```

## Key Files
- `src/components/Layout.tsx` - Sidebar, header, footer layout
- `src/services/api.ts` - Axios client + API functions
- `src/App.tsx` - React Query configuration (retry, staleTime)

## API Calls
- `fetchLatest()` - GET `/api/versions/latest`
- `getVersions()` - GET `/api/versions`
- `compareVersion()` - POST `/api/versions/compare`

## React Query Config (in App.tsx)
```typescript
{
  retry: 1,              // Retry 1 time on failure
  staleTime: 5 * 60 * 1000,  // Cache for 5 minutes
  refetchOnWindowFocus: false  // No refetch on window focus
}
```

## Environment
Create `.env`:
```
VITE_API_URL=http://localhost:8000/api
```

## Common Tasks
- Add new page: Create in `src/pages/`, add route in `App.tsx`
- Add API call: Add function in `src/services/api.ts`
- Add type: Add interface in `src/types/version.ts`
- Change layout: Edit `src/components/Layout.tsx`

## Notes
- Vite env typing: `vite-env.d.ts`
- Strict TypeScript enabled
- No linting configured yet
- Build output: `dist/`
