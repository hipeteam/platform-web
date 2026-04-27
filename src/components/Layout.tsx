import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode
}

export function Layout({ children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const location = useLocation()

  const menuItems = [
    { path: '/', label: 'Download', icon: '📥' },
    { path: '/versions', label: 'Versions', icon: '📋' },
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
      width: sidebarOpen ? 280 : 80,
      background: 'rgba(15, 23, 42, 0.95)',
      backdropFilter: 'blur(20px)',
      transition: 'width 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
      display: 'flex',
      flexDirection: 'column',
      boxShadow: '4px 0 32px rgba(0,0,0,0.4), -2px 0 8px rgba(0,0,0,0.2)',
      borderRight: '1px solid rgba(148, 163, 184, 0.1)',
      position: 'relative' as const,
      overflow: 'hidden',
    } as React.CSSProperties,
    logoSection: {
      padding: '28px 24px',
      borderBottom: '1px solid rgba(148, 163, 184, 0.1)',
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      minHeight: 88,
    } as React.CSSProperties,
    logoIcon: {
      width: 48,
      height: 48,
      background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%)',
      borderRadius: 14,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 24,
      boxShadow: '0 8px 24px rgba(99, 102, 241, 0.4), inset 0 2px 4px rgba(255,255,255,0.2)',
      transition: 'transform 0.3s ease',
    } as React.CSSProperties,
    nav: {
      flex: 1,
      padding: '24px 16px',
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
    } as React.CSSProperties,
    navLink: (active: boolean) => ({
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      padding: '16px 18px',
      borderRadius: 14,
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
      width: 'calc(100% - 32px)',
      margin: '0 16px 16px',
      padding: '14px 20px',
      background: 'linear-gradient(135deg, rgba(51, 65, 85, 0.8) 0%, rgba(71, 85, 105, 0.6) 100%)',
      border: '1px solid rgba(148, 163, 184, 0.2)',
      borderRadius: 12,
      color: '#cbd5e1',
      cursor: 'pointer',
      fontSize: 14,
      fontWeight: 500,
      transition: 'all 0.25s ease',
      backdropFilter: 'blur(10px)',
    } as React.CSSProperties,
    mainContent: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column' as const,
      overflow: 'auto',
      background: 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)',
    } as React.CSSProperties,
    header: {
      background: 'rgba(255, 255, 255, 0.85)',
      backdropFilter: 'blur(20px)',
      padding: '24px 40px',
      boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      position: 'sticky' as const,
      top: 0,
      zIndex: 100,
      borderBottom: '1px solid rgba(226, 232, 240, 0.6)',
    } as React.CSSProperties,
    userSection: {
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      padding: '12px 18px',
      background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
      borderRadius: 14,
      border: '1px solid rgba(226, 232, 240, 0.8)',
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
      transition: 'all 0.2s ease',
    } as React.CSSProperties,
    main: {
      flex: 1,
      padding: '40px',
      overflow: 'auto',
    } as React.CSSProperties,
    contentWrapper: {
      maxWidth: 1400,
      margin: '0 auto',
    } as React.CSSProperties,
    footer: {
      background: 'rgba(255, 255, 255, 0.8)',
      backdropFilter: 'blur(10px)',
      padding: '20px 40px',
      textAlign: 'center' as const,
      fontSize: 13,
      color: '#64748b',
      borderTop: '1px solid rgba(226, 232, 240, 0.6)',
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
            <div style={{ animation: 'fadeIn 0.3s ease' }}>
              <h1 style={{ margin: 0, fontSize: 20, color: '#fff', fontWeight: 700, letterSpacing: '-0.5px' }}>DevTool</h1>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Platform</p>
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
                fontSize: 22, 
                filter: isActive(item.path) ? 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))' : 'none',
                transition: 'transform 0.2s ease',
              }}>{item.icon}</span>
              {sidebarOpen && (
                <span style={{ 
                  fontSize: 15,
                  letterSpacing: '-0.2px',
                }}>{item.label}</span>
              )}
              {isActive(item.path) && sidebarOpen && (
                <span style={{
                  marginLeft: 'auto',
                  width: 8,
                  height: 8,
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
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
              fontSize: 26, 
              color: '#1e293b', 
              fontWeight: 800,
              letterSpacing: '-0.5px',
            }}>
              {menuItems.find((item) => item.path === location.pathname)?.label || 'Dashboard'}
            </h2>
            <p style={{ 
              margin: '6px 0 0', 
              fontSize: 14, 
              color: '#64748b',
              fontWeight: 400,
            }}>
              Manage your development tools efficiently
            </p>
          </div>
          <div
            style={styles.userSection}
            onMouseEnter={(e) => {
              Object.assign(e.currentTarget.style, {
                transform: 'translateY(-2px)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              })
            }}
            onMouseLeave={(e) => {
              Object.assign(e.currentTarget.style, {
                transform: 'translateY(0)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              })
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontWeight: 700,
                fontSize: 15,
                boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3), inset 0 2px 4px rgba(255,255,255,0.2)',
              }}
            >
              👤
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#1e293b', letterSpacing: '-0.2px' }}>Admin</p>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b', fontWeight: 500 }}>admin@devtool.com</p>
            </div>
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
          © 2026 DevTool Platform. Built with React & FastAPI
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
