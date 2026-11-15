import { Box, CircularProgress, Typography } from '@mui/material'

export function AiFlowLoadingState() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', p: 4 }}>
      <CircularProgress size={40} />
      <Typography sx={{ mt: 2 }} variant="body2" color="text.secondary">
        Đang tải...
      </Typography>
    </Box>
  )
}

export function AiFlowEmptyState({ message }: { message: string }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', p: 4 }}>
      <Typography variant="body2" color="text.secondary">
        {message}
      </Typography>
    </Box>
  )
}

export function AiFlowErrorState({ message }: { message: string }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', p: 4 }}>
      <Typography variant="body2" color="error.main">
        {message}
      </Typography>
    </Box>
  )
}

export function AiFlowUnauthorizedState() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', p: 4 }}>
      <Typography variant="body2" color="text.secondary">
        Bạn không có quyền truy cập trang này.
      </Typography>
    </Box>
  )
}