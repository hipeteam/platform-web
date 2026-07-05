import {
  Alert,
  Button,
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
import { useQuery } from '@tanstack/react-query';
import { getApiErrorMessage, getVersions } from '@/services/api';
import type { VersionItem } from '@/types/version';

function formatReleaseDate(value?: string | null): string {
  if (!value) return 'Not set';
  return new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export const VersionHistory = () => {
  const { data: versions = [], error, isFetching, isLoading, isError, refetch } = useQuery<VersionItem[]>({
    queryKey: ['admin-versions'],
    queryFn: getVersions,
  });

  return (
    <Card variant="outlined">
      <CardHeader
        title={<Typography variant="h6">Version History</Typography>}
      />
      <CardContent sx={{ p: 0 }}>
        {isError && (
          <Alert
            severity="error"
            sx={{ m: 2 }}
            action={(
              <Button
                color="inherit"
                size="small"
                disabled={isFetching}
                onClick={() => void refetch()}
              >
                Retry
              </Button>
            )}
          >
            {getApiErrorMessage(error, 'Failed to load version history.')}
          </Alert>
        )}
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: 'grey.100' }}>
              <TableCell sx={{ fontWeight: 700 }}>Version</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Release Date</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Description</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={4}>Loading versions...</TableCell>
              </TableRow>
            )}
            {!isLoading && versions.length === 0 && (
              <TableRow>
                <TableCell colSpan={4}>No versions found.</TableCell>
              </TableRow>
            )}
            {versions.map((version) => (
              <TableRow key={version.id} hover>
                <TableCell>
                  <Chip label={version.version_number} size="small" sx={{ fontFamily: 'monospace' }} />
                </TableCell>
                <TableCell>{formatReleaseDate(version.release_date)}</TableCell>
                <TableCell sx={{ maxWidth: 360 }}>
                  <Typography variant="body2" noWrap>
                    {version.description || version.name}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip label={version.is_latest ? 'Latest' : 'Archived'} color={version.is_latest ? 'success' : 'default'} size="small" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
