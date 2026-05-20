import {
  Alert,
  Card,
  CardHeader,
  Typography,
  CardContent,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Button,
  Chip,
  Box,
} from '@mui/material';
import { Edit as EditIcon, Archive as ArchiveIcon } from '@mui/icons-material';

export const ExtensionList = () => {
  return (
    <Card variant="outlined">
      <CardHeader
        title={<Typography variant="h6">Chrome Extensions</Typography>}
      />
      <CardContent sx={{ p: 0 }}>
        <Alert severity="info" sx={{ m: 2 }}>
          Extension management API is not connected yet. The row below is a placeholder.
        </Alert>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: 'grey.100' }}>
              <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Current Version</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Last Updated</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow hover>
              <TableCell>Backlog2Redmine (placeholder)</TableCell>
              <TableCell>
                <Chip label="1.8.3" size="small" sx={{ fontFamily: 'monospace' }} />
              </TableCell>
              <TableCell>April 28, 2026</TableCell>
              <TableCell>
                <Chip label="Active" color="success" size="small" />
              </TableCell>
              <TableCell>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button size="small" startIcon={<EditIcon />} color="primary">
                    Edit
                  </Button>
                  <Button size="small" startIcon={<ArchiveIcon />} color="error">
                    Archive
                  </Button>
                </Box>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
