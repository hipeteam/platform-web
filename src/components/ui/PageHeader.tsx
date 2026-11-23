import { Box, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';

export interface PageHeaderProps {
  title: string;
  description?: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: ReactNode;
}

export function PageHeader({
  title,
  description,
  subtitle,
  eyebrow,
  actions,
}: PageHeaderProps) {
  const resolvedDescription = description ?? subtitle;

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      justifyContent="space-between"
      alignItems={{ xs: 'flex-start', sm: 'center' }}
      spacing={1.5}
    >
      <Box sx={{ minWidth: 0 }}>
        {eyebrow && (
          <Typography
            variant="overline"
            color="primary.main"
            sx={{ display: 'block', fontWeight: 700, letterSpacing: '0.08em', lineHeight: 1.4 }}
          >
            {eyebrow}
          </Typography>
        )}
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        {resolvedDescription && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            {resolvedDescription}
          </Typography>
        )}
      </Box>
      {actions && (
        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          sx={{ flexShrink: 0, flexWrap: 'wrap' }}
        >
          {actions}
        </Stack>
      )}
    </Stack>
  );
}
