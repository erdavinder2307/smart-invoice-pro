import React from 'react';
import axios from 'axios';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { renderWithProviders, screen, within } from '../../test-utils';
import BalanceSheet from '../../pages/BalanceSheet';
import { exportBalanceSheetExcel, exportBalanceSheetPDF } from '../../utils/reportExport';

const mockPdfText = jest.fn();

jest.mock('axios');
jest.mock('../../components/Layout/MainLayout', () => ({ __esModule: true, default: ({ children }) => <div>{children}</div> }));
jest.mock('recharts', () => {
  const Nothing = () => null;
  const Show = ({ children }) => <div>{children}</div>;
  return { ResponsiveContainer: Show, PieChart: Show, Pie: ({ data }) => <p>{data.map((d) => `${d.name} ${d.value}`).join(', ')}</p>, Cell: Nothing, Tooltip: Nothing, Legend: Nothing };
});
jest.mock('jspdf', () => ({
  __esModule: true,
  default: function JsPdf() {
    return new Proxy({ lastAutoTable: { finalY: 0 }, text: mockPdfText, splitTextToSize: (text) => [text] }, {
      get: (target, key) => (key in target ? target[key] : () => {}),
    });
  },
}));
jest.mock('jspdf-autotable', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('xlsx', () => ({
  utils: { book_new: jest.fn(), aoa_to_sheet: jest.fn(), book_append_sheet: jest.fn() }, writeFile: jest.fn(),
}));

// 539 + 736 = 254 + 171 + 850
const sheet = {
  as_of_date: '2026-12-31',
  assets: { current_assets: { cash: 539, accounts_receivable: 736, gst_to_claim: 0, inventory: 0, total: 1275 }, total: 1275 },
  liabilities: { current_liabilities: { accounts_payable: 254, gst_owed: 171, total: 425 }, total: 425 },
  equity: { retained_earnings: 850, total: 850 },
  balance_check: { balanced: true, difference: 0 },
};
const toClaim = {
  ...sheet,
  assets: { current_assets: { cash: 118, accounts_receivable: 0, gst_to_claim: 162, inventory: 0, total: 280 }, total: 280 },
  liabilities: { current_liabilities: { accounts_payable: 1180, gst_owed: 0, total: 1180 }, total: 1180 },
  equity: { retained_earnings: -900, total: -900 },
};
// What the API answered before it knew the GST lines: cash from the bank accounts.
const before = {
  as_of_date: '2026-12-31',
  assets: { current_assets: { cash: 0, accounts_receivable: 736, inventory: 0, total: 736 }, total: 736 },
  liabilities: { current_liabilities: { accounts_payable: 254, total: 254 }, total: 254 },
  equity: { retained_earnings: 850, total: 850 },
  balance_check: { balanced: false, difference: -368 },
};

const show = async (data) => {
  localStorage.setItem('user', JSON.stringify({ id: 'user-1' }));
  axios.get.mockResolvedValue({ data });
  renderWithProviders(<BalanceSheet />);
  await screen.findByText('ASSETS');
};
const row = (name) => within(screen.getByRole('row', { name: new RegExp(`^${name}`) })).getAllByRole('cell')[1];
const NOTE = /Not included: your bank balance/;

beforeEach(() => { autoTable.mockReset(); mockPdfText.mockReset(); XLSX.utils.aoa_to_sheet.mockReset(); });

it('shows the cash from recorded payments and the GST owed, and says what is left out', async () => {
  await show(sheet);
  expect(row('Cash \\(from recorded payments\\)')).toHaveTextContent('539.00');
  expect(row('GST Owed')).toHaveTextContent('171.00');
  expect(row('Total Liabilities')).toHaveTextContent('425.00');
  expect(screen.getByText(/Balance Sheet is Balanced/)).toBeInTheDocument();
  expect(screen.getByText(NOTE)).toBeInTheDocument();
  expect(screen.queryByText('Inventory')).not.toBeInTheDocument();
  expect(screen.queryByText('GST to Claim Back')).not.toBeInTheDocument();
});

it('shows GST to claim back under the assets', async () => {
  await show(toClaim);
  expect(row('GST to Claim Back')).toHaveTextContent('162.00');
  expect(row('GST Owed')).toHaveTextContent('0.00');
});

it('the chart has the assets above zero, under short names', async () => {
  await show(toClaim);
  expect(screen.getByText('Cash 118, GST to Claim Back 162')).toBeInTheDocument();
});

it('looks as before until the API sends the GST lines', async () => {
  await show(before);
  expect(row('Cash')).toHaveTextContent('0.00');
  expect(row('Inventory')).toHaveTextContent('0.00');
  expect(screen.getByText(/Out of Balance/)).toBeInTheDocument();
  expect(screen.queryByText(/from recorded payments|GST/)).not.toBeInTheDocument();
  expect(screen.queryByText(NOTE)).not.toBeInTheDocument();
});

it('believes the API on whether it balances, not a sum of rounded amounts', async () => {
  await show({ ...sheet, assets: { ...sheet.assets, total: 1275.02 } });
  expect(screen.getByText(/Balance Sheet is Balanced/)).toBeInTheDocument();
});

describe('exports', () => {
  const pdfRows = () => autoTable.mock.calls.flatMap(([, table]) => table.body.map(([name, value]) => [name, value]));

  it('the PDF has the same lines and the note', () => {
    exportBalanceSheetPDF(toClaim, '2026-12-31');
    expect(pdfRows()).toEqual([
      ['Cash (from recorded payments)', 'INR 118.00'], ['Accounts Receivable', 'INR 0.00'],
      ['GST to Claim Back', 'INR 162.00'], ['Total Assets', 'INR 280.00'],
      ['Accounts Payable', 'INR 1,180.00'], ['GST Owed', 'INR 0.00'], ['Total Liabilities', 'INR 1,180.00'],
      ['Retained Earnings', '-INR 900.00'], ['Total Equity', '-INR 900.00'],
    ]);
    expect(JSON.stringify(mockPdfText.mock.calls)).toMatch(NOTE);
  });

  it('the total row of the PDF is the bold one, however many lines there are', () => {
    exportBalanceSheetPDF(sheet, '2026-12-31');
    const [, assets] = autoTable.mock.calls[0];
    const styleOf = (index) => {
      const cell = { styles: {} };
      assets.didParseCell({ section: 'body', row: { index }, cell });
      return cell.styles.fontStyle;
    };
    expect(assets.body.map((_, index) => styleOf(index))).toEqual([undefined, undefined, 'bold']);
  });

  it('the Excel file has the same lines and the note', () => {
    exportBalanceSheetExcel(sheet, '2026-12-31');
    const [rows] = XLSX.utils.aoa_to_sheet.mock.calls[0];
    expect(rows).toEqual(expect.arrayContaining([
      ['Cash (from recorded payments)', 539], ['GST Owed', 171], ['Total Liabilities', 425]]));
    expect(rows.flat().join('\n')).toMatch(NOTE);
  });

  it('the exports look as before until the API sends the GST lines', () => {
    exportBalanceSheetPDF(before, '2026-12-31');
    exportBalanceSheetExcel(before, '2026-12-31');
    const [rows] = XLSX.utils.aoa_to_sheet.mock.calls[0];
    expect(pdfRows()).toContainEqual(['Inventory', 'INR 0.00']);
    expect(rows).toContainEqual(['Cash', 0]);
    expect(rows.flat().join('\n')).not.toMatch(/GST|Not included/);
    expect(JSON.stringify(mockPdfText.mock.calls)).not.toMatch(NOTE);
  });
});
