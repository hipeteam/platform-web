import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { CheckCircleOutline } from '@mui/icons-material';
import { useLanguage } from '@/lib/language-context';
import {
  SCENARIOS,
  type Scenario,
  computeNextGridCell,
  generateLimitFixtureRows,
  parseCheckedScenarioIds,
  toggleItemInList,
} from '../tableSchemaUtils';

function AccessibleGrid({ scenario }: { scenario: Scenario }) {
  const [focusedCell, setFocusedCell] = useState({ row: 0, column: 0 });

  const handleCellKeyDown = (event: React.KeyboardEvent<HTMLDivElement>, row: number, column: number) => {
    const next = computeNextGridCell(
      { row, column },
      event.key,
      event.ctrlKey,
      scenario.rows.length,
      scenario.headers.length,
    );
    if (!next) return;

    event.preventDefault();
    setFocusedCell(next);
    const target = event.currentTarget
      .closest('[role="grid"]')
      ?.querySelector<HTMLElement>(`[data-grid-cell="${next.row}-${next.column}"]`);
    target?.focus();
  };

  return (
    <Paper role="grid" aria-label="Accessible inventory grid" aria-readonly="true" variant="outlined" sx={{ overflowX: 'auto', borderRadius: 2 }}>
      <Box role="row" sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(120px, 1fr))', bgcolor: 'action.hover', fontWeight: 700 }}>
        {scenario.headers.map((header) => (
          <Box role="columnheader" key={header} sx={{ p: 1.5 }}>{header}</Box>
        ))}
      </Box>
      {scenario.rows.map((row, rowIndex) => (
        <Box role="row" key={row[0]} sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(120px, 1fr))', borderTop: 1, borderColor: 'divider' }}>
          {row.map((cell, columnIndex) => (
            <Box
              role="gridcell"
              key={`${row[0]}-${columnIndex}`}
              data-grid-cell={`${rowIndex}-${columnIndex}`}
              tabIndex={focusedCell.row === rowIndex && focusedCell.column === columnIndex ? 0 : -1}
              onKeyDown={(event) => handleCellKeyDown(event, rowIndex, columnIndex)}
              sx={{ p: 1.5, '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' } }}
            >
              {cell}
            </Box>
          ))}
        </Box>
      ))}
    </Paper>
  );
}

export function TableSchemaPlaygroundSection() {
  const { t, lang } = useLanguage();
  const isVi = lang === 'vi';

  const [activeId, setActiveId] = useState(SCENARIOS[0].id);
  const [checked, setChecked] = useState<string[]>(() => {
    try {
      return parseCheckedScenarioIds(
        sessionStorage.getItem('tablesnap-checked') || sessionStorage.getItem('table-schema-checked'),
      );
    } catch {
      return [];
    }
  });
  const [largeTableReady, setLargeTableReady] = useState(false);

  const activeScenario = useMemo(
    () => SCENARIOS.find((scenario) => scenario.id === activeId) ?? SCENARIOS[0],
    [activeId],
  );

  const markChecked = () =>
    setChecked((previous) => {
      const next = toggleItemInList(previous, activeId);
      try {
        sessionStorage.setItem('tablesnap-checked', JSON.stringify(next));
        sessionStorage.setItem('table-schema-checked', JSON.stringify(next));
      } catch {
        /* The checklist remains usable without session storage. */
      }
      return next;
    });

  const dataRows = useMemo(
    () => (activeScenario.id === 'limit' && largeTableReady ? generateLimitFixtureRows(5001) : activeScenario.rows),
    [activeScenario, largeTableReady],
  );

  return (
    <Box id="test-cases" sx={{ scrollMarginTop: 20 }}>
      <Typography variant="overline" color="primary">{t('PHÒNG THỬ NGHIỆM KỊCH BẢN NỘI BỘ', 'LOCAL TEST PLAYGROUND')}</Typography>
      <Typography variant="h2" sx={{ mb: 1 }}>{t('Kiểm thử các dạng bảng dữ liệu thực tế.', 'Test real table shapes.')}</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        {t(
          'Cài tiện ích trên Chrome, chọn một kịch bản dưới đây, sau đó dùng công cụ chọn bảng để quét kiểm tra.',
          'Install the extension in Chrome, choose a scenario, then use its picker on the table below.',
        )}
      </Typography>
      <Grid container spacing={2.5}>
        <Grid item xs={12} md={4}>
          <Stack spacing={1} aria-label="Test scenarios">
            {SCENARIOS.map((scenario, index) => (
              <Button
                key={scenario.id}
                variant={activeId === scenario.id ? 'contained' : 'outlined'}
                color={activeId === scenario.id ? 'primary' : 'inherit'}
                onClick={() => setActiveId(scenario.id)}
                sx={{ justifyContent: 'flex-start', textAlign: 'left', py: 1.25, px: 1.5 }}
                aria-pressed={activeId === scenario.id}
              >
                <Box>
                  <Typography variant="body2" fontWeight={700}>
                    {String(index + 1).padStart(2, '0')} · {scenario.title}
                  </Typography>
                  <Typography variant="caption" sx={{ display: 'block', opacity: 0.8 }}>
                    {scenario.summary}
                  </Typography>
                </Box>
              </Button>
            ))}
          </Stack>
        </Grid>
        <Grid item xs={12} md={8}>
          <Card variant="outlined">
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" useFlexGap spacing={1.5} sx={{ mb: 1.5 }}>
                <Box>
                  <Typography variant="h5">{activeScenario.title}</Typography>
                  <Typography variant="body2" color="text.secondary">{activeScenario.summary}</Typography>
                </Box>
                <Button size="small" onClick={markChecked} startIcon={<CheckCircleOutline />}>
                  {checked.includes(activeId) ? t('Đã kiểm tra', 'Checked') : t('Đánh dấu đã kiểm tra', 'Mark checked')}
                </Button>
              </Stack>
              <Alert severity="info" sx={{ mb: 2 }}>
                <strong>{t('Kỳ vọng:', 'Expected:')}</strong> {activeScenario.expectation}
              </Alert>

              {activeScenario.id === 'aria' ? (
                <AccessibleGrid scenario={activeScenario} />
              ) : activeScenario.id === 'grouped' ? (
                <TableContainer component={Paper} variant="outlined" sx={{ maxWidth: '100%', overflowX: 'auto' }}>
                  <Table size="small" aria-label="Grouped order table">
                    <TableHead>
                      <TableRow>
                        <TableCell rowSpan={2}>Order ID</TableCell>
                        <TableCell colSpan={2}>Shipping</TableCell>
                        <TableCell rowSpan={2}>Total</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>City</TableCell>
                        <TableCell>Date</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {activeScenario.rows.map((row) => (
                        <TableRow key={row[0]}>
                          {row.map((cell, index) => (
                            <TableCell key={`${row[0]}-${index}`}>{cell}</TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : activeScenario.id === 'limit' ? (
                <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
                  {!largeTableReady ? (
                    <>
                      <Typography fontWeight={700}>{t('Bảng lớn chưa được tạo trong trang', 'Large table is not in the page yet')}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>
                        {t('Tạo 5.001 dòng dữ liệu chỉ khi bạn muốn kiểm tra giới hạn trích xuất tối đa.', 'Generate 5,001 rows only when you want to check the capture boundary.')}
                      </Typography>
                      <Button variant="outlined" onClick={() => setLargeTableReady(true)}>
                        {t('Tạo 5.001 dòng dữ liệu', 'Generate 5,001 rows')}
                      </Button>
                    </>
                  ) : (
                    <TableContainer sx={{ maxHeight: 360 }}>
                      <Table size="small" aria-label="5,001-row capture limit fixture">
                        <TableHead>
                          <TableRow>
                            {activeScenario.headers.map((header) => (
                              <TableCell key={header}>{header}</TableCell>
                            ))}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {dataRows.map((row, index) => (
                            <TableRow key={index}>
                              {row.map((cell, cellIndex) => (
                                <TableCell key={`${index}-${cellIndex}`}>{cell}</TableCell>
                              ))}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </Paper>
              ) : (
                <TableContainer component={Paper} variant="outlined" sx={{ maxWidth: '100%', overflowX: 'auto' }}>
                  <Table size="small" aria-label={`${activeScenario.title} fixture`}>
                    <TableHead>
                      <TableRow>
                        {activeScenario.headers.map((header) => (
                          <TableCell key={header}>{header}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {activeScenario.rows.map((row) => (
                        <TableRow key={row[0]}>
                          {row.map((cell, index) => (
                            <TableCell key={`${row[0]}-${index}`}>{cell}</TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}

              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
                {isVi
                  ? `Đã kiểm tra ${checked.length} / ${SCENARIOS.length} kịch bản`
                  : `${checked.length} / ${SCENARIOS.length} scenarios marked checked`}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
