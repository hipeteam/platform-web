# Dev Tool Platform - Frontend

React + TypeScript + Vite frontend cho Dev Tool Platform.

## 🎯 Tính năng

- Dashboard quản lý version
- Xem version mới nhất và changelog
- So sánh version người dùng với version mới nhất
- Responsive design
- Real-time data với TanStack Query

## 🚀 Cài đặt

### 1. Cài dependencies
```bash
npm install
```

### 2. Cấu hình environment
```bash
cp .env.example .env
```

Sửa `.env`:
```env
VITE_API_URL=http://localhost:8000/api
```

### 3. Chạy development server
```bash
npm run dev
```

Mở `http://localhost:3000`

## 📁 Scripts

```bash
# Development server
npm run dev

# Build production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint

# Format code
npm run format
```

Capital Flow Radar routes, states, and verification are documented in `../docs/capital-flow-radar-implementation-report.md`. Use `VITE_CAPITAL_FLOW_SOURCE=api` for persisted backend data; fixture mode is deterministic development/test data only.

## 🏗️ Cấu trúc

```
frontend/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── .env.example
└── src/
    ├── main.tsx              # Entry point
    ├── App.tsx               # Main component
    ├── index.css             # Global styles
    ├── pages/
    │   ├── DownloadPage.tsx  # Download & check version
    │   └── VersionsPage.tsx  # Version management
    ├── services/
    │   └── api.ts            # API calls
    └── types/
        └── version.ts        # TypeScript types
```

## 🎨 Pages

### `/` - Download Page
- Hiển thị version mới nhất
- Nút download
- Changelog
- Form kiểm tra version

### `/versions` - Version Management
- Danh sách tất cả versions
- CRUD operations (nếu có quyền)

## 🔧 Tech Stack

- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **TanStack Query** - Data fetching
- **Axios** - HTTP client

## 🌐 Deployment

### Vercel

1. Import repo vào Vercel
2. Config:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Set environment variables:
   - `VITE_API_URL`: URL backend production

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_API_URL` | ✅ | `/api` | Full backend API base URL, including `/api`. In development, requests use the Vite `/api` proxy; in production, the browser calls this URL directly. |

For production, set `VITE_API_URL` to the backend HTTPS URL and set the backend's `CORS_ORIGINS` to the exact frontend origin (for example `https://hipppo.vercel.app`, without a path). PvP WebSockets use the configured API host and must be served over `wss://` on HTTPS pages.

## 🎯 API Integration

### Services

```typescript
// src/services/api.ts
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

export async function fetchLatest(): Promise<VersionItem>
export async function getVersions(): Promise<VersionItem[]>
export async function compareVersion(version: string): Promise<VersionCompareResult>
```

### Types

```typescript
// src/types/version.ts
export type VersionItem = {
  id: number
  name: string
  version_number: string
  description?: string
  is_latest: boolean
  changelog?: string[]
  release_date?: string
}
```

## 🧪 Testing

```bash
# Cài test dependencies
npm install -D vitest @testing-library/react

# Chạy tests
npm run test
```

## 📝 Code Style

- ESLint + Prettier
- TypeScript strict mode
- Functional components với hooks

## 🔒 Security

- Không commit `.env` file
- Validate API responses
- Handle errors gracefully
- HTTPS trong production

## 🤝 Contributing

Xem [CONTRIBUTING.md](../CONTRIBUTING.md)

## 📄 License

MIT License

## Automation Playground

The dev-only `/automation-playground` route provides stable Sheet2Playwright AI Kit demo screens, selectors, and sample CSV files.

- Guide: [`../docs/AUTOMATION_PLAYGROUND.md`](../docs/AUTOMATION_PLAYGROUND.md)
- CSV files: `public/automation-playground-testcases/`
- Smoke tests: `npm run test:e2e`
