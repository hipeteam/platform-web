import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { DownloadPage } from './pages/DownloadPage'
import { VersionsPage } from './pages/VersionsPage'

const queryClient = new QueryClient()

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div style={{ maxWidth: 960, margin: '0 auto', padding: 24 }}>
          <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <h1 style={{ margin: 0 }}>Dev Tool Platform</h1>
            <nav style={{ display: 'flex', gap: 12 }}>
              <Link to="/">Download</Link>
              <Link to="/versions">Versions</Link>
            </nav>
          </header>
          <Routes>
            <Route path="/" element={<DownloadPage />} />
            <Route path="/versions" element={<VersionsPage />} />
          </Routes>
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
