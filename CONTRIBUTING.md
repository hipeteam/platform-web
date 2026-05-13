# Contributing to Dev Tool Platform Frontend

## Development Setup

1. Cài dependencies
```bash
npm install
```

2. Copy env file
```bash
cp .env.example .env
```

3. Chạy app
```bash
npm run dev
```

## Code Style

- Dùng TypeScript
- Functional components
- React hooks
- API calls tập trung trong `src/services/`
- Shared types trong `src/types/`

## Folder Guidelines

- `pages/` chứa page-level components
- `services/` chứa API functions
- `types/` chứa TypeScript types

## Before Commit

```bash
npm run build
```

Nếu có lint/format scripts thì chạy thêm.
