import { Box, Button, Card, CardContent, Chip, Container, Grid, Typography, useTheme } from '@mui/material';
import { OpenInNew as OpenInNewIcon, ArrowForward as ArrowForwardIcon } from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import { extensionCatalog } from '@/data/extension-catalog';

export function ExtensionHubPage() {
  const theme = useTheme();

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }}>
      <Box sx={{ mb: { xs: 4, md: 6 } }}>
        <Chip label="DEVELOPER EXTENSION HUB" color="primary" size="small" sx={{ mb: 2 }} />
        <Typography variant="h1" component="h1" sx={{ fontWeight: 800, maxWidth: 760, mb: 1.5, fontSize: { xs: '2rem', sm: '2.5rem' } }}>
          Focused tools for repeatable work.
        </Typography>
        <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 700, fontWeight: 400 }}>
          Manage releases, inspect changelogs, test capture workflows, and keep your browser extensions up to date.
        </Typography>
      </Box>

      <Grid container spacing={3.5}>
        {/* TableSnap Product Card */}
        {extensionCatalog.map((product) => (
          <Grid item xs={12} md={6} key={product.slug}>
            <Card
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                borderRadius: '16px',
                border: `1px solid ${theme.palette.divider}`,
                transition: 'all 0.2s ease',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
                },
              }}
            >
              <CardContent sx={{ p: { xs: 3, sm: 3.5 }, display: 'flex', flexDirection: 'column', flex: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                  <Chip label="v1.0.1 • Live" size="small" color="secondary" sx={{ fontWeight: 700 }} />
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>Chrome Extension &amp; Studio</Typography>
                </Box>

                <Typography variant="h4" component="h2" sx={{ fontWeight: 800, mb: 1 }}>
                  {product.name}
                </Typography>
                <Typography variant="subtitle1" color="secondary.main" sx={{ fontWeight: 600, mb: 1.5 }}>
                  {product.tagline}
                </Typography>
                <Typography color="text.secondary" sx={{ mb: 3, flex: 1, lineHeight: 1.6 }}>
                  {product.description}
                </Typography>

                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', pt: 1 }}>
                  <Button
                    component={RouterLink}
                    to="/tablesnap"
                    variant="contained"
                    color="secondary"
                    endIcon={<ArrowForwardIcon />}
                    sx={{ borderRadius: '8px', fontWeight: 700 }}
                  >
                    Open TableSnap Extension
                  </Button>
                  <Button
                    component={RouterLink}
                    to="/tablesnap#store-kit"
                    variant="outlined"
                    color="secondary"
                    sx={{ borderRadius: '8px', fontWeight: 600 }}
                  >
                    Store Kit &amp; Assets
                  </Button>
                  <Button
                    component={RouterLink}
                    to="/table-schema#test-cases"
                    variant="outlined"
                    sx={{ borderRadius: '8px' }}
                  >
                    Test Scenarios
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}

        {/* Backlog2Redmine Product Card */}
        <Grid item xs={12} md={6}>
          <Card
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: '16px',
              border: `1px solid ${theme.palette.divider}`,
              transition: 'all 0.2s ease',
              '&:hover': {
                transform: 'translateY(-2px)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
              },
            }}
          >
            <CardContent sx={{ p: { xs: 3, sm: 3.5 }, display: 'flex', flexDirection: 'column', flex: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Chip label="v1.8.24 • Stable" size="small" color="primary" sx={{ fontWeight: 700 }} />
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>Chrome Extension</Typography>
              </Box>

              <Typography variant="h4" component="h2" sx={{ fontWeight: 800, mb: 1 }}>
                Backlog2Redmine
              </Typography>
              <Typography variant="subtitle1" color="primary.main" sx={{ fontWeight: 600, mb: 1.5 }}>
                Bi-directional sync and AI translation bridge between Backlog and Redmine.
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 3, flex: 1, lineHeight: 1.6 }}>
                Translate comments, migrate issues, sync spent time, and manage attachments with encrypted API keys and multi-tier AI fallback.
              </Typography>

              <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', pt: 1 }}>
                <Button
                  component={RouterLink}
                  to="/backlog2redmine"
                  variant="contained"
                  color="primary"
                  endIcon={<ArrowForwardIcon />}
                  sx={{ borderRadius: '8px', fontWeight: 700 }}
                >
                  Manage Releases
                </Button>
                <Button
                  href="https://chromewebstore.google.com/detail/b2r/bgcejcknjhodacodpmcgaahfhhcfkbem"
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="outlined"
                  endIcon={<OpenInNewIcon />}
                  sx={{ borderRadius: '8px' }}
                >
                  Chrome Store
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
}
