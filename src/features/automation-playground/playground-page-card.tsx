import type { ReactNode } from 'react';
import { Box, Card, CardContent, Stack, Typography } from '@mui/material';

const headingAliases: Record<string, string> = {
  'organization-detail-card': 'organization-detail-heading',
  'project-detail-card': 'project-detail-heading',
  'approval-detail-card': 'approval-detail-heading',
};

export function PlaygroundPageCard({ title, testId, children }: { title: string; testId: string; children: ReactNode }) {
  const heading = (
    <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid={`${testId}-heading`}>
      {title}
    </Typography>
  );

  return (
    <Card data-testid={testId}>
      <CardContent>
        <Stack spacing={2}>
          {headingAliases[testId] ? <Box data-testid={headingAliases[testId]}>{heading}</Box> : heading}
          {children}
        </Stack>
      </CardContent>
    </Card>
  );
}