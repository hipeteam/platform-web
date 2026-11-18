import { Box, Typography, Collapse, IconButton, Table, TableBody, TableCell, TableContainer, TableRow, Paper, Chip } from '@mui/material'
import { ExpandMore, ExpandLess, ContentCopy } from '@mui/icons-material'
import { useState } from 'react'
import type { AgentFlowRunStep } from '../types'

interface StepLogPanelProps {
  step: AgentFlowRunStep
  index: number
}

export function StepLogPanel({ step, index }: StepLogPanelProps) {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const parseArtifact = (ref: string | null) => {
    if (!ref) return null
    try {
      return JSON.parse(ref)
    } catch {
      return ref
    }
  }

  const inputArtifact = parseArtifact(step.input_artifact_ref)
  const outputArtifact = parseArtifact(step.output_artifact_ref)

  const getStatusChip = () => {
    const statusColors: Record<string, 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'> = {
      pending: 'default',
      queued: 'default',
      running: 'primary',
      waiting_approval: 'info',
      waiting_retry: 'warning',
      completed: 'success',
      succeeded: 'success',
      failed: 'error',
      skipped: 'secondary',
      cancelled: 'default',
    }
    return <Chip size="small" label={step.status} color={statusColors[step.status] || 'default'} />
  }

  return (
    <Paper elevation={1} sx={{ mb: 2, overflow: 'hidden' }}>
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ minWidth: 30 }}>
            #{index + 1}
          </Typography>
          <Typography variant="subtitle2" fontWeight={600}>
            {step.step_id}
          </Typography>
        </Box>
        <Box sx={{ flex: 1 }} />
        {getStatusChip()}
        {step.retry_count > 0 && (
          <Chip size="small" label={`Retry: ${step.retry_count}`} color="warning" variant="outlined" />
        )}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="body2" color="text.secondary">
            {step.started_at ? new Date(step.started_at).toLocaleTimeString() : 'Chưa chạy'}
          </Typography>
          <IconButton size="small" onClick={() => setExpanded(!expanded)} aria-label={expanded ? 'Collapse' : 'Expand'}>
            {expanded ? <ExpandLess /> : <ExpandMore />}
          </IconButton>
        </Box>
      </Box>

      <Collapse in={expanded} timeout="auto" unmountOnExit>
        <Box sx={{ p: 2, pt: 0, borderTop: 1, borderColor: 'divider' }}>
          {step.agent_id && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Agent ID: {step.agent_id}
              </Typography>
            </Box>
          )}

          {(inputArtifact || step.error_summary) && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2" gutterBottom>
                Input / Error
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableBody>
                    {inputArtifact && (
                      <TableRow>
                        <TableCell width="150" align="right">
                          <strong>Input Artifact:</strong>
                        </TableCell>
                        <TableCell>
                          <Box component="pre" sx={{ m: 0, fontFamily: 'monospace', fontSize: '0.8rem', whiteSpace: 'pre-wrap' }}>
                            {typeof inputArtifact === 'string' ? inputArtifact : JSON.stringify(inputArtifact, null, 2)}
                          </Box>
                          <IconButton size="small" sx={{ ml: 1 }} onClick={() => copyToClipboard(typeof inputArtifact === 'string' ? inputArtifact : JSON.stringify(inputArtifact, null, 2))} title="Copy">
                            {copied ? <ContentCopy color="primary" /> : <ContentCopy />}
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    )}
                    {step.error_summary && (
                      <TableRow>
                        <TableCell width="150" align="right">
                          <strong>Error:</strong>
                        </TableCell>
                        <TableCell>
                          <Typography color="error" variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                            {step.error_summary}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}

          {outputArtifact && (
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Output Artifact
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableBody>
                    <TableRow>
                      <TableCell>
                        <Box component="pre" sx={{ m: 0, fontFamily: 'monospace', fontSize: '0.8rem', whiteSpace: 'pre-wrap' }}>
                          {typeof outputArtifact === 'string' ? outputArtifact : JSON.stringify(outputArtifact, null, 2)}
                        </Box>
                        <IconButton size="small" sx={{ mt: 1 }} onClick={() => copyToClipboard(typeof outputArtifact === 'string' ? outputArtifact : JSON.stringify(outputArtifact, null, 2))} title="Copy">
                          {copied ? <ContentCopy color="primary" /> : <ContentCopy />}
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </Box>
      </Collapse>
    </Paper>
  )
}