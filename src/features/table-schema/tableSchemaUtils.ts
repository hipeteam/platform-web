import type { VersionItem } from '@/types/version';
import { getDisplayDescription } from '@/features/releases/release-display';

export type TableSchemaTab = 'all' | 'extension' | 'studio' | 'store';

export interface Scenario {
  id: string;
  title: string;
  summary: string;
  expectation: string;
  headers: string[];
  rows: string[][];
}

export type CategoryKind = 'added' | 'changed' | 'refactored' | 'fixed' | 'other';

export interface CategoryMeta {
  kind: CategoryKind;
  color: string;
  bg: string;
  label: string;
}

export interface GridCellCoord {
  row: number;
  column: number;
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'everyday',
    title: 'Everyday table',
    summary: 'HTML table · leading-zero IDs',
    expectation: 'Capture 3 columns and preserve SKU values such as 000184 as text.',
    headers: ['SKU', 'Item', 'Stock'],
    rows: [
      ['000184', 'Desk lamp', '24'],
      ['000219', 'Notebook', '86'],
      ['000307', 'Pen set', '12'],
    ],
  },
  {
    id: 'grouped',
    title: 'Grouped headers',
    summary: 'HTML table · rowspan and colspan',
    expectation: 'Capture a rectangular table with combined multi-row headers and no duplicate rowspan labels.',
    headers: ['Order ID', 'Shipping City', 'Shipping Date', 'Total'],
    rows: [
      ['ORD-1042', 'Hanoi', '2026-09-20', '125.50'],
      ['ORD-1043', 'Da Nang', '2026-09-21', '88.00'],
    ],
  },
  {
    id: 'aliases',
    title: 'Renamed source fields',
    summary: 'Aliases · output mapping',
    expectation: 'Map Product Code, Unit Cost, and Available to the saved output schema aliases.',
    headers: ['Product Code', 'Unit Cost', 'Available'],
    rows: [
      ['000771', '15.00', '15'],
      ['000772', '28.50', '31'],
    ],
  },
  {
    id: 'quality',
    title: 'Data quality and CSV safety',
    summary: 'Invalid values · duplicate key · formula',
    expectation: 'Flag invalid integer and duplicate SKU values; safely neutralize spreadsheet formulas on CSV export.',
    headers: ['SKU', 'Quantity', 'Note'],
    rows: [
      ['000901', 'four', '=HYPERLINK("https://example.com")'],
      ['000901', '8', 'duplicate key'],
    ],
  },
  {
    id: 'aria',
    title: 'Accessible grid',
    summary: 'ARIA · role=grid',
    expectation: 'Capture the accessible grid including 2 rows, 3 columns, and gridcell values.',
    headers: ['SKU', 'Item', 'Stock'],
    rows: [
      ['000771', 'Travel mug', '15'],
      ['000772', 'Canvas tote', '31'],
    ],
  },
  {
    id: 'limit',
    title: 'Capture size limit',
    summary: '5,001 rows · expect rejection',
    expectation: 'The capture should be rejected clearly; the last saved capture should remain unchanged.',
    headers: ['ID', 'Value'],
    rows: [],
  },
];

export const STORE_LISTING = {
  extensionName: 'T2C - TableSnap: Web Table to CSV & Schema',
  shortSummary:
    'Inspect rendered web tables, validate columns against your schema, and export clean, formula-safe CSV reports 100% locally.',
  fullDescription: `Turn recurring web tables into reliable, schema-validated CSV reports with one click — 100% locally and privately.

Tired of copying messy tables from web dashboards, losing leading zeros (e.g., SKU "000184" turning into "184"), or dealing with broken nested headers? TableSnap gives you a lightweight, developer-grade inspector to extract, validate, and clean web tables on the fly.

✦ KEY FEATURES

1. One-Click Table Inspector:
• Hover over any rendered HTML table or ARIA data grid to inspect rows and columns instantly.
• Handles complex nested headers (rowspan & colspan) without duplicating labels.
• Supports modern dynamic SPAs (React, Vue, Angular, AG Grid, MUI DataGrid).

2. Reusable Schema Validation:
• Define expected columns and data types (Text, Number, Date, Boolean, Custom Regex).
• Instantly detect column drift: warns you if a column is missing, extra, or renamed.
• Preserves leading zeros for SKUs, phone numbers, and product codes.

3. Clean, Formula-Safe CSV Export:
• Generates UTF-8 RFC 4180 compliant CSV files ready for Excel, Google Sheets, or Pandas.
• Built-in CSV Injection Guard: automatically sanitizes formula triggers (=, +, -, @) to prevent spreadsheet security exploits.

4. 100% Local-First Privacy:
• Table capture and processing happen exclusively inside your browser memory.
• ZERO data uploaded to external servers. No cookies, session tokens, or query parameters are ever read or transmitted.

✦ HOW TO USE IN 3 EASY STEPS
1. Navigate to any webpage containing a table you need to capture.
2. Click the TableSnap extension icon and click "Select a table".
3. Click the target table to inspect, validate against your saved schema, and hit "Export CSV".

✦ PRIVACY & PERMISSIONS
• activeTab: Used solely to detect and inspect the visible table element when requested.
• storage: Used to save your schema definitions and preferences locally on your computer.
• downloads: Used to save the generated CSV file directly to your downloads folder.
• scripting: Used to calculate the bounding box for table selection.`,
  previewDescription: `Turn recurring web tables into reliable, schema-validated CSV reports with one click — 100% locally and privately.\n\n✦ KEY FEATURES\n1. One-Click Table Inspector (HTML & ARIA data grids)\n2. Reusable Schema Validation (Type enforcement & zero preservation)\n3. Clean, Formula-Safe CSV Export (RFC 4180 & macro injection protection)\n4. 100% Local-First Privacy (Zero telemetry, zero server uploads)`,
} as const;

export const STORE_ICONS = [
  { size: 16, file: 'icon16.png' },
  { size: 32, file: 'icon32.png' },
  { size: 48, file: 'icon48.png' },
  { size: 128, file: 'icon128.png' },
] as const;

export const STORE_SCREENSHOTS = [
  { vi: '1. Chọn & Kiểm tra Bảng', en: '1. Select & Inspect Table', file: 'screenshot-1-select-table.png' },
  { vi: '2. Xác thực Schema Trực tiếp', en: '2. Live Schema Validation', file: 'screenshot-2-validate-schema.png' },
  { vi: '3. Xuất CSV Sạch Sẽ', en: '3. Clean CSV Export', file: 'screenshot-3-clean-csv-export.png' },
  { vi: '4. Quyền Riêng Tư Cục Bộ', en: '4. Local-First Privacy', file: 'screenshot-4-local-first-privacy.png' },
] as const;

export function resolveInitialTabFromHash(hash: string): TableSchemaTab {
  if (hash.includes('store-kit')) return 'store';
  if (hash.includes('test-cases')) return 'studio';
  if (hash.includes('releases')) return 'extension';
  return 'all';
}

export function formatReleaseDate(value?: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function getCategoryMeta(type: string): CategoryMeta {
  const key = type.toLowerCase();
  if (key.includes('add')) {
    return { kind: 'added', color: '#10b981', bg: 'rgba(16,185,129,0.08)', label: 'Added' };
  }
  if (key.includes('change') || key.includes('update')) {
    return { kind: 'changed', color: '#3b82f6', bg: 'rgba(59,130,246,0.08)', label: 'Changed' };
  }
  if (key.includes('refactor')) {
    return { kind: 'refactored', color: '#8b5cf6', bg: 'rgba(139,92,246,0.08)', label: 'Refactored' };
  }
  if (key.includes('fix')) {
    return { kind: 'fixed', color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', label: 'Fixed' };
  }
  return { kind: 'other', color: '#64748b', bg: 'rgba(100,116,139,0.08)', label: type };
}

export function parseCheckedScenarioIds(raw: string | null, scenariosList: Scenario[] = SCENARIOS): string[] {
  if (!raw) return [];
  try {
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) return [];
    const validIds = new Set(scenariosList.map((scenario) => scenario.id));
    return saved.filter((id): id is string => typeof id === 'string' && validIds.has(id));
  } catch {
    return [];
  }
}

export function toggleItemInList<T>(items: readonly T[], target: T): T[] {
  return items.includes(target) ? items.filter((item) => item !== target) : [...items, target];
}

export function generateLimitFixtureRows(count = 5001): string[][] {
  return Array.from({ length: count }, (_, index) => [
    String(index + 1).padStart(6, '0'),
    `Fixture row ${index + 1}`,
  ]);
}

export function filterHistoryVersions(versions: readonly VersionItem[], search: string): VersionItem[] {
  const needle = search.trim().toLowerCase();
  if (!needle) return [...versions];
  return versions.filter((v) => {
    const target = `${v.version_number} ${getDisplayDescription(v, 'TableSnap Release')}`.toLowerCase();
    return target.includes(needle);
  });
}

export function computeNextGridCell(
  current: GridCellCoord,
  key: string,
  ctrlKey: boolean,
  rowCount: number,
  colCount: number,
): GridCellCoord | null {
  if (rowCount <= 0 || colCount <= 0) return null;
  const lastRow = rowCount - 1;
  const lastColumn = colCount - 1;
  let nextRow = current.row;
  let nextColumn = current.column;

  switch (key) {
    case 'ArrowRight':
      nextColumn = Math.min(current.column + 1, lastColumn);
      break;
    case 'ArrowLeft':
      nextColumn = Math.max(current.column - 1, 0);
      break;
    case 'ArrowDown':
      nextRow = Math.min(current.row + 1, lastRow);
      break;
    case 'ArrowUp':
      nextRow = Math.max(current.row - 1, 0);
      break;
    case 'Home':
      nextColumn = 0;
      if (ctrlKey) nextRow = 0;
      break;
    case 'End':
      nextColumn = lastColumn;
      if (ctrlKey) nextRow = lastRow;
      break;
    default:
      return null;
  }

  return { row: nextRow, column: nextColumn };
}
