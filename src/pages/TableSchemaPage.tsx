import { useMemo, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, Container, Grid, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { CheckCircleOutline, PrivacyTipOutlined } from '@mui/icons-material';

type Scenario = {
  id: string;
  title: string;
  summary: string;
  expectation: string;
  headers: string[];
  rows: string[][];
};

const scenarios: Scenario[] = [
  { id: 'everyday', title: 'Everyday table', summary: 'HTML table · leading-zero IDs', expectation: 'Capture 3 columns and preserve SKU values such as 000184 as text.', headers: ['SKU', 'Item', 'Stock'], rows: [['000184', 'Desk lamp', '24'], ['000219', 'Notebook', '86'], ['000307', 'Pen set', '12']] },
  { id: 'grouped', title: 'Grouped headers', summary: 'HTML table · rowspan and colspan', expectation: 'Capture a rectangular table with combined multi-row headers and no duplicate rowspan labels.', headers: ['Order ID', 'Shipping City', 'Shipping Date', 'Total'], rows: [['ORD-1042', 'Hanoi', '2026-09-20', '125.50'], ['ORD-1043', 'Da Nang', '2026-09-21', '88.00']] },
  { id: 'aliases', title: 'Renamed source fields', summary: 'Aliases · output mapping', expectation: 'Map Product Code, Unit Cost, and Available to the saved output schema aliases.', headers: ['Product Code', 'Unit Cost', 'Available'], rows: [['000771', '15.00', '15'], ['000772', '28.50', '31']] },
  { id: 'quality', title: 'Data quality and CSV safety', summary: 'Invalid values · duplicate key · formula', expectation: 'Flag invalid integer and duplicate SKU values; safely neutralize spreadsheet formulas on CSV export.', headers: ['SKU', 'Quantity', 'Note'], rows: [['000901', 'four', '=HYPERLINK("https://example.com")'], ['000901', '8', 'duplicate key']] },
  { id: 'aria', title: 'Accessible grid', summary: 'ARIA · role=grid', expectation: 'Capture the accessible grid including 2 rows, 3 columns, and gridcell values.', headers: ['SKU', 'Item', 'Stock'], rows: [['000771', 'Travel mug', '15'], ['000772', 'Canvas tote', '31']] },
  { id: 'limit', title: 'Capture size limit', summary: '5,001 rows · expect rejection', expectation: 'The capture should be rejected clearly; the last saved capture should remain unchanged.', headers: ['ID', 'Value'], rows: [] },
];

function AccessibleGrid({ scenario }: { scenario: Scenario }) {
  const [focusedCell, setFocusedCell] = useState({ row: 0, column: 0 });

  const handleCellKeyDown = (event: React.KeyboardEvent<HTMLDivElement>, row: number, column: number) => {
    let nextRow = row;
    let nextColumn = column;
    const lastRow = scenario.rows.length - 1;
    const lastColumn = scenario.headers.length - 1;

    switch (event.key) {
      case 'ArrowRight': nextColumn = Math.min(column + 1, lastColumn); break;
      case 'ArrowLeft': nextColumn = Math.max(column - 1, 0); break;
      case 'ArrowDown': nextRow = Math.min(row + 1, lastRow); break;
      case 'ArrowUp': nextRow = Math.max(row - 1, 0); break;
      case 'Home': nextColumn = 0; if (event.ctrlKey) nextRow = 0; break;
      case 'End': nextColumn = lastColumn; if (event.ctrlKey) nextRow = lastRow; break;
      default: return;
    }

    event.preventDefault();
    setFocusedCell({ row: nextRow, column: nextColumn });
    const target = event.currentTarget.closest('[role="grid"]')?.querySelector<HTMLElement>(`[data-grid-cell="${nextRow}-${nextColumn}"]`);
    target?.focus();
  };

  return (
    <Paper role="grid" aria-label="Accessible inventory grid" aria-readonly="true" variant="outlined" sx={{ overflowX: 'auto', borderRadius: 2 }}>
      <Box role="row" sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(120px, 1fr))', bgcolor: 'action.hover', fontWeight: 700 }}>
        {scenario.headers.map((header) => <Box role="columnheader" key={header} sx={{ p: 1.5 }}>{header}</Box>)}
      </Box>
      {scenario.rows.map((row, rowIndex) => <Box role="row" key={row[0]} sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(120px, 1fr))', borderTop: 1, borderColor: 'divider' }}>{row.map((cell, columnIndex) => <Box
        role="gridcell"
        key={`${row[0]}-${columnIndex}`}
        data-grid-cell={`${rowIndex}-${columnIndex}`}
        tabIndex={focusedCell.row === rowIndex && focusedCell.column === columnIndex ? 0 : -1}
        onKeyDown={(event) => handleCellKeyDown(event, rowIndex, columnIndex)}
        sx={{ p: 1.5, '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' } }}
      >{cell}</Box>)}</Box>)}
    </Paper>
  );
}

export function TableSchemaPage() {
  const [activeId, setActiveId] = useState(scenarios[0].id);
  const [checked, setChecked] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(sessionStorage.getItem('table-schema-checked') || '[]');
      return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string' && scenarios.some((scenario) => scenario.id === id)) : [];
    } catch { return []; }
  });
  const [largeTableReady, setLargeTableReady] = useState(false);
  const activeScenario = useMemo(() => scenarios.find((scenario) => scenario.id === activeId) ?? scenarios[0], [activeId]);
  const markChecked = () => setChecked((previous) => {
    const next = previous.includes(activeId) ? previous.filter((id) => id !== activeId) : [...previous, activeId];
    try { sessionStorage.setItem('table-schema-checked', JSON.stringify(next)); } catch { /* The checklist remains usable without session storage. */ }
    return next;
  });

  const dataRows = activeScenario.id === 'limit' && largeTableReady
    ? Array.from({ length: 5001 }, (_, index) => [String(index + 1).padStart(6, '0'), `Fixture row ${index + 1}`])
    : activeScenario.rows;

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, md: 5 } }}>
      <Stack spacing={4}>
        <Box>
          <Chip label="TABLE SCHEMA" color="primary" size="small" sx={{ mb: 2 }} />
          <Typography variant="h1" sx={{ maxWidth: 900, mb: 2, fontSize: { xs: '1.75rem', sm: '2.25rem' }, lineHeight: 1.15 }}>Reliable reports from changing web tables.</Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 760, fontSize: { xs: '1rem', md: '1.15rem' } }}>
            Select a rendered table, validate it against a reusable schema, and export a clean CSV. Capture starts only when you ask, and table data stays in your browser.
          </Typography>
          <Stack direction="row" spacing={1.5} useFlexGap flexWrap="wrap" sx={{ mt: 3 }}>
            <Button variant="contained" href="#test-cases">Try the test cases</Button>
          </Stack>
        </Box>

        <Grid container spacing={2}>
          {['Select only when you ask', 'Validate before export', 'Keep table content local'].map((item, index) => <Grid item xs={12} md={4} key={item}><Card sx={{ height: '100%' }}><CardContent><Chip label={`0${index + 1}`} size="small" color="primary" /><Typography variant="h6" sx={{ mt: 1.5 }}>{item}</Typography></CardContent></Card></Grid>)}
        </Grid>

        <Box id="test-cases" sx={{ scrollMarginTop: 20 }}>
          <Typography variant="overline" color="primary">LOCAL TEST PLAYGROUND</Typography>
          <Typography variant="h2" sx={{ mb: 1 }}>Test real table shapes.</Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>Install the extension in Chrome, choose a scenario, then use its picker on the table below.</Typography>
          <Grid container spacing={2.5}>
            <Grid item xs={12} md={4}>
              <Stack spacing={1} aria-label="Test scenarios">
                {scenarios.map((scenario, index) => <Button key={scenario.id} variant={activeId === scenario.id ? 'contained' : 'outlined'} color={activeId === scenario.id ? 'primary' : 'inherit'} onClick={() => setActiveId(scenario.id)} sx={{ justifyContent: 'flex-start', textAlign: 'left', py: 1.25, px: 1.5 }} aria-pressed={activeId === scenario.id}>
                  <Box><Typography variant="body2" fontWeight={700}>{String(index + 1).padStart(2, '0')} · {scenario.title}</Typography><Typography variant="caption" sx={{ display: 'block', opacity: 0.8 }}>{scenario.summary}</Typography></Box>
                </Button>)}
              </Stack>
            </Grid>
            <Grid item xs={12} md={8}>
              <Card variant="outlined">
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2} sx={{ mb: 1.5 }}>
                    <Box><Typography variant="h5">{activeScenario.title}</Typography><Typography variant="body2" color="text.secondary">{activeScenario.summary}</Typography></Box>
                    <Button size="small" onClick={markChecked} startIcon={<CheckCircleOutline />}>{checked.includes(activeId) ? 'Checked' : 'Mark checked'}</Button>
                  </Stack>
                  <Alert severity="info" sx={{ mb: 2 }}><strong>Expected:</strong> {activeScenario.expectation}</Alert>
                  {activeScenario.id === 'aria' ? <AccessibleGrid scenario={activeScenario} /> : activeScenario.id === 'grouped' ? <TableContainer component={Paper} variant="outlined" sx={{ maxWidth: '100%', overflowX: 'auto' }}><Table size="small" aria-label="Grouped order table"><TableHead><TableRow><TableCell rowSpan={2}>Order ID</TableCell><TableCell colSpan={2}>Shipping</TableCell><TableCell rowSpan={2}>Total</TableCell></TableRow><TableRow><TableCell>City</TableCell><TableCell>Date</TableCell></TableRow></TableHead><TableBody>{activeScenario.rows.map((row) => <TableRow key={row[0]}>{row.map((cell, index) => <TableCell key={`${row[0]}-${index}`}>{cell}</TableCell>)}</TableRow>)}</TableBody></Table></TableContainer> : activeScenario.id === 'limit' ? <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
                    {!largeTableReady ? <><Typography fontWeight={700}>Large table is not in the page yet</Typography><Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>Generate 5,001 rows only when you want to check the capture boundary.</Typography><Button variant="outlined" onClick={() => setLargeTableReady(true)}>Generate 5,001 rows</Button></> : <TableContainer sx={{ maxHeight: 360 }}><Table size="small" aria-label="5,001-row capture limit fixture"><TableHead><TableRow>{activeScenario.headers.map((header) => <TableCell key={header}>{header}</TableCell>)}</TableRow></TableHead><TableBody>{dataRows.map((row, index) => <TableRow key={index}>{row.map((cell, cellIndex) => <TableCell key={`${index}-${cellIndex}`}>{cell}</TableCell>)}</TableRow>)}</TableBody></Table></TableContainer>}
                  </Paper> : <TableContainer component={Paper} variant="outlined" sx={{ maxWidth: '100%', overflowX: 'auto' }}><Table size="small" aria-label={`${activeScenario.title} fixture`}><TableHead><TableRow>{activeScenario.headers.map((header) => <TableCell key={header}>{header}</TableCell>)}</TableRow></TableHead><TableBody>{activeScenario.rows.map((row) => <TableRow key={row[0]}>{row.map((cell, index) => <TableCell key={`${row[0]}-${index}`}>{cell}</TableCell>)}</TableRow>)}</TableBody></Table></TableContainer>}
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>{checked.length} / {scenarios.length} scenarios marked checked</Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Box>

        <Alert icon={<PrivacyTipOutlined />} severity="success">This page does not connect to the extension or upload table contents. Use the extension picker to test; checklist state stays in this browser tab.</Alert>
        <Alert severity="info"><strong>Run the extension locally:</strong> build the extension, load its <code>dist/</code> directory as an unpacked extension at <code>chrome://extensions</code>, open this page in Chrome, then start the extension picker and select the active scenario’s table.</Alert>
      </Stack>
    </Container>
  );
}
