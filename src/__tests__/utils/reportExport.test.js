import autoTable from 'jspdf-autotable';
import {
  exportAPAgingPDF, exportARAgingPDF, exportBalanceSheetPDF, exportCashFlowPDF, exportProfitLossPDF,
} from '../../utils/reportExport';

jest.mock('jspdf', () => ({
  __esModule: true,
  default: function JsPdf() {
    return new Proxy({ lastAutoTable: { finalY: 0 } }, {
      get: (target, key) => (key in target ? target[key] : () => {}),
    });
  },
}));
jest.mock('jspdf-autotable', () => ({ __esModule: true, default: jest.fn() }));

const printed = () => autoTable.mock.calls.flatMap(([, table]) => [...table.body, ...(table.foot || [])]);
const amount = (label) => printed().find(([name]) => name === label).slice(-1)[0];

beforeEach(() => autoTable.mockReset());
// No dollar sign, and no rupee sign either: the PDF's built-in font cannot draw it.
afterEach(() => expect(JSON.stringify(printed())).not.toMatch(/[$₹]/));

const buckets = { current: { total: 1000, count: 1 }, '1-30': { total: 234.5, count: 1 } };

it('Profit & Loss: a loss is negative', () => {
  exportProfitLossPDF({
    revenue: { total: 100000, by_category: { Sales: 100000 } },
    cost_of_goods_sold: { total: 150000 },
    gross_profit: -50000,
    expenses: { total: 10, by_category: { Travel: 10 } },
    net_profit: -50010,
    net_margin: -50,
  }, '2026-05-01', '2026-05-31');
  expect(amount('Total Revenue')).toBe('INR 1,00,000.00');
  expect(amount('Net Profit')).toBe('-INR 50,010.00');
});

it('aging reports', () => {
  exportARAgingPDF({ aging_buckets: buckets, total_outstanding: 1234.5, total_invoices: 2, customer_summary: [{ customer_name: 'A', total_outstanding: 1234.5 }] }, '2026-06-30');
  expect(amount('A')).toBe('INR 1,234.50');
  exportAPAgingPDF({ aging_buckets: buckets, total_outstanding: 1234.5, total_bills: 2, vendor_summary: [{ vendor_name: 'B', total_outstanding: 1234.5 }] }, '2026-06-30');
  expect(amount('B')).toBe('INR 1,234.50');
});

it('Balance Sheet: reads the amounts where the API puts them', () => {
  exportBalanceSheetPDF({
    assets: { current_assets: { cash: 100, accounts_receivable: 200, inventory: 300 }, total: 600 },
    liabilities: { current_liabilities: { accounts_payable: 700 }, total: 700 },
    equity: { retained_earnings: -100, total: -100 },
  }, '2026-06-30');
  expect(amount('Cash')).toBe('INR 100.00');
  expect(amount('Accounts Payable')).toBe('INR 700.00');
  expect(amount('Total Equity')).toBe('-INR 100.00');
});

it('Cash Flow: money paid out is shown once as negative', () => {
  exportCashFlowPDF({
    operating_activities: {
      cash_received_from_customers: 1000, cash_paid_for_expenses: -300, cash_paid_to_suppliers: -900, net_cash_from_operating: -200,
    },
  }, '2026-01-01', '2026-06-30');
  expect(amount('Cash Paid for Expenses')).toBe('(INR 300.00)');
  expect(amount('Net Cash from Operating Activities')).toBe('-INR 200.00');
});
