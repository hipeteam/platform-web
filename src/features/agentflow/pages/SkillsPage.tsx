import { Stack, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip } from '@mui/material'
import { useSkills } from '../api'
import { AiFlowLoadingState, AiFlowEmptyState, AiFlowErrorState } from '../components/AiFlowState'

export function SkillsPage() {
  const query = useSkills()

  if (query.isLoading) return <AiFlowLoadingState />
  if (query.isError) return <AiFlowErrorState message="Không thể tải skills" />

  const skills = query.data || []

  return (
    <Stack spacing={3}>
      <Typography variant="h4">Skills</Typography>

      {skills.length === 0 ? (
        <AiFlowEmptyState message="Chưa có skill nào." />
      ) : (
        <TableContainer component={Paper}>
          <Table aria-label="Skills table">
            <TableHead>
              <TableRow>
                <TableCell>Tên</TableCell>
                <TableCell>Phiên bản</TableCell>
                <TableCell>Trạng thái</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {skills.map((skill) => (
                <TableRow key={skill.id}>
                  <TableCell>{skill.name}</TableCell>
                  <TableCell>{skill.version ?? 'N/A'}</TableCell>
                  <TableCell>
                    <Chip size="small" label={skill.enabled ? 'Enabled' : 'Disabled'} color={skill.enabled ? 'success' : 'default'} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Stack>
  )
}