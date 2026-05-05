import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode
}

export function Layout({ children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const location = useLocation()

  const menuItems = [
    { path: '/', label: 'Backlog2Redmine', icon: '🔄' },
    { path: '/demo-effects', label: 'Demo Effects', icon: '🎨' },
  ]

  const isActive = (path: string) => location.pathname === path

  const styles = {
    container: {
      display: 'flex',
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%)',
      fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    } as React.CSSProperties,
    sidebar: {
      width: sidebarOpen ? 260 : 64,
      background: 'rgba(15, 23, 42, 0.95)',
      backdropFilter: 'blur(20px)',
      transition: 'width 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
      display: 'flex',
      flexDirection: 'column',
      boxShadow: '4px 0 32px rgba(0,0,0,0.4), -2px 0 8px rgba(0,0,0,0.2)',
      borderRight: '1px solid rgba(148, 163, 184, 0.1)',
      position: 'sticky' as const,
      top: 0,
      alignSelf: 'flex-start',
      height: '100vh',
      overflow: 'hidden',
    } as React.CSSProperties,
    logoSection: {
      padding: '20px 16px',
      borderBottom: '1px solid rgba(148, 163, 184, 0.1)',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      minHeight: 64,
    } as React.CSSProperties,
    logoIcon: {
      width: 40,
      height: 40,
      background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%)',
      borderRadius: 12,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 20,
      boxShadow: '0 8px 24px rgba(99, 102, 241, 0.4), inset 0 2px 4px rgba(255,255,255,0.2)',
      transition: 'transform 0.3s ease',
      flexShrink: 0,
    } as React.CSSProperties,
    nav: {
      flex: 1,
      padding: '16px 12px',
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
    } as React.CSSProperties,
    navLink: (active: boolean) => ({
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: '12px 14px',
      borderRadius: 10,
      textDecoration: 'none',
      background: active 
        ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.2) 0%, rgba(139, 92, 246, 0.2) 100%)' 
        : 'transparent',
      color: active ? '#fff' : '#94a3b8',
      fontWeight: active ? 600 : 500,
      transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
      boxShadow: active ? '0 4px 16px rgba(99, 102, 241, 0.3), inset 0 1px 0 rgba(255,255,255,0.1)' : 'none',
      border: active ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid transparent',
      position: 'relative' as const,
      overflow: 'hidden',
    } as React.CSSProperties),
    toggleBtn: {
      width: 'calc(100% - 24px)',
      margin: '0 12px 12px',
      padding: '12px 16px',
      background: 'linear-gradient(135deg, rgba(51, 65, 85, 0.8) 0%, rgba(71, 85, 105, 0.6) 100%)',
      border: '1px solid rgba(148, 163, 184, 0.2)',
      borderRadius: 10,
      color: '#cbd5e1',
      cursor: 'pointer',
      fontSize: 13,
      fontWeight: 500,
      transition: 'all 0.25s ease',
      backdropFilter: 'blur(10px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    } as React.CSSProperties,
    mainContent: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column' as const,
      overflow: 'auto',
      background: 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)',
    } as React.CSSProperties,
    header: {
      background: 'rgba(255, 255, 255, 0.9)',
      backdropFilter: 'blur(20px)',
      padding: '14px 32px',
      boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      position: 'sticky' as const,
      top: 0,
      zIndex: 100,
      borderBottom: '1px solid rgba(226, 232, 240, 0.5)',
    } as React.CSSProperties,
    main: {
      flex: 1,
      padding: '32px',
      overflow: 'auto',
    } as React.CSSProperties,
    contentWrapper: {
      maxWidth: 1200,
      margin: '0 auto',
    } as React.CSSProperties,
    footer: {
      background: 'rgba(255, 255, 255, 0.85)',
      backdropFilter: 'blur(10px)',
      padding: '16px 32px',
      textAlign: 'center' as const,
      fontSize: 12,
      color: '#64748b',
      borderTop: '1px solid rgba(226, 232, 240, 0.5)',
    } as React.CSSProperties,
  }

  return (
    <div style={styles.container}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        {/* Logo */}
        <div style={styles.logoSection}>
          <div 
            style={styles.logoIcon}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05) rotate(5deg)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1) rotate(0deg)'}
          >
            🚀
          </div>
          {sidebarOpen && (
            <div style={{ animation: 'fadeIn 0.3s ease', overflow: 'hidden' }}>
              <h1 style={{ margin: 0, fontSize: 16, color: '#fff', fontWeight: 700, letterSpacing: '-0.5px', whiteSpace: 'nowrap' }}>DevTool</h1>
              <p style={{ margin: '1px 0 0', fontSize: 11, color: '#64748b', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Platform</p>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav style={styles.nav}>
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              style={styles.navLink(isActive(item.path))}
              onMouseEnter={(e) => {
                if (!isActive(item.path)) {
                  Object.assign(e.currentTarget.style, {
                    background: 'rgba(51, 65, 85, 0.5)',
                    transform: 'translateX(4px)',
                    borderColor: 'rgba(148, 163, 184, 0.3)',
                  })
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive(item.path)) {
                  Object.assign(e.currentTarget.style, {
                    background: 'transparent',
                    transform: 'translateX(0)',
                    borderColor: 'transparent',
                  })
                }
              }}
            >
              <span style={{ 
                fontSize: 20, 
                filter: isActive(item.path) ? 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))' : 'none',
                transition: 'transform 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: 24,
              }}>{item.icon}</span>
              {sidebarOpen && (
                <span style={{ 
                  fontSize: 14,
                  letterSpacing: '-0.2px',
                  whiteSpace: 'nowrap',
                }}>{item.label}</span>
              )}
              {isActive(item.path) && sidebarOpen && (
                <span style={{
                  marginLeft: 'auto',
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                  boxShadow: '0 0 12px rgba(99, 102, 241, 0.6)',
                }} />
              )}
            </Link>
          ))}
        </nav>

        {/* Toggle Button */}
        <div style={{ marginTop: 'auto' }}>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={styles.toggleBtn}
            onMouseEnter={(e) => {
              Object.assign(e.currentTarget.style, {
                background: 'linear-gradient(135deg, rgba(71, 85, 105, 0.9) 0%, rgba(100, 116, 139, 0.7) 100%)',
                transform: 'translateY(-2px)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
              })
            }}
            onMouseLeave={(e) => {
              Object.assign(e.currentTarget.style, {
                background: 'linear-gradient(135deg, rgba(51, 65, 85, 0.8) 0%, rgba(71, 85, 105, 0.6) 100%)',
                transform: 'translateY(0)',
                boxShadow: 'none',
              })
            }}
          >
            {sidebarOpen ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>◀</span>
                <span>Collapse</span>
              </span>
            ) : (
              <span>▶</span>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div style={styles.mainContent}>
        {/* Header */}
        <header style={styles.header}>
          <div>
            <h2 style={{ 
              margin: 0, 
              fontSize: 20, 
              color: '#1e293b', 
              fontWeight: 700,
              letterSpacing: '-0.5px',
            }}>
              {menuItems.find((item) => item.path === location.pathname)?.label || 'Dashboard'}
            </h2>
          </div>
        </header>

        {/* Page Content */}
        <main style={styles.main}>
          <div style={styles.contentWrapper}>
            {children}
          </div>
        </main>

        {/* Footer */}
        <footer style={styles.footer}>
          © 2026 DevTool Platform
        </footer>
      </div>

      {/* Global Styles */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateX(-8px); }
          to { opacity: 1; transform: translateX(0); }
        }
        
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
          scrollbar-width: thin;
          scrollbar-color: rgba(148, 163, 184, 0.3) transparent;
        }
        
        *::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        
        *::-webkit-scrollbar-track {
          background: transparent;
        }
        
        *::-webkit-scrollbar-thumb {
          background: rgba(148, 163, 184, 0.3);
          border-radius: 4px;
        }
        
        *::-webkit-scrollbar-thumb:hover {
          background: rgba(148, 163, 184, 0.5);
        }
        
        .content-wrapper {
          animation: slideUp 0.4s ease-out;
        }
        
        @media (max-width: 1024px) {
          .content-wrapper {
            max-width: 100%;
            padding: 0 20px;
          }
          
          header {
            padding: 20px 24px !important;
          }
          
          main {
            padding: 24px !important;
          }
        }
        
        @media (max-width: 768px) {
          header {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 16px !important;
            padding: 16px 20px !important;
          }
          
          .user-section {
            width: 100% !important;
            justify-content: space-between !important;
          }
          
          main {
            padding: 20px !important;
          }
          
          .content-wrapper {
            padding: 0 10px !important;
          }
          
          footer {
            padding: 16px 20px !important;
            font-size: 12px !important;
          }
        }
        
        @media (max-width: 480px) {
          header h2 {
            font-size: 20px !important;
          }
          
          header p {
            font-size: 13px !important;
          }
          
          .user-section {
            padding: 10px 14px !important;
          }
        }
      `}</style>
    </div>
  )
}
