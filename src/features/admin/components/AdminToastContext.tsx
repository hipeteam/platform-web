import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { Alert, Snackbar } from '@mui/material'

type ToastSeverity = 'success' | 'error' | 'info' | 'warning'

interface ToastState {
  open: boolean
  message: string
  severity: ToastSeverity
}

interface AdminToastContextValue {
  showToast: (message: string, severity?: ToastSeverity) => void
  showSuccess: (message: string) => void
  showError: (message: string) => void
}

const AdminToastContext = createContext<AdminToastContextValue | undefined>(undefined)

export function AdminToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState>({ open: false, message: '', severity: 'info' })

  const showToast = useCallback((message: string, severity: ToastSeverity = 'info') => {
    setToast({ open: true, message, severity })
  }, [])

  const showSuccess = useCallback((message: string) => showToast(message, 'success'), [showToast])
  const showError = useCallback((message: string) => showToast(message, 'error'), [showToast])

  return (
    <AdminToastContext.Provider value={{ showToast, showSuccess, showError }}>
      {children}
      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          severity={toast.severity}
          variant="filled"
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
          sx={{ width: '100%' }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </AdminToastContext.Provider>
  )
}

export function useAdminToast(): AdminToastContextValue {
  const ctx = useContext(AdminToastContext)
  if (!ctx) {
    return {
      showToast: () => {},
      showSuccess: () => {},
      showError: () => {},
    }
  }
  return ctx
}
