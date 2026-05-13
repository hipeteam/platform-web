import {
  Card,
  CardHeader,
  Typography,
  CardContent,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Chip,
} from '@mui/material';

export const VersionHistory = () => {
  return (
    <Card variant="outlined">
      <CardHeader
        title={<Typography variant="h6">Version History</Typography>}
      />
      <CardContent sx={{ p: 0 }}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: 'grey.100' }}>
              <TableCell sx={{ fontWeight: 700 }}>Version</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Release Date</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Changelog</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Download Count</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow hover>
              <TableCell>
                <Chip label="1.8.3" size="small" sx={{ fontFamily: 'monospace' }} />
              </TableCell>
              <TableCell>April 28, 2026</TableCell>
              <TableCell sx={{ maxWidth: 300 }}>
                <Typography variant="body2" noWrap>
                  Feature A, Bug Fix B
                </Typography>
              </TableCell>
              <TableCell>1,234</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
