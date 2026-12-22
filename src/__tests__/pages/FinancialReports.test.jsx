import React from 'react';
import axios from 'axios';
import { fireEvent } from '@testing-library/react';
import { renderWithProviders, screen, within } from '../../test-utils';
import ProfitAndLoss from '../../pages/ProfitAndLoss';
import ARAgingReport from '../../pages/ARAgingReport';
import APAgingReport from '../../pages/APAgingReport';
import BalanceSheet from '../../pages/BalanceSheet';
import CashFlow from '../../pages/CashFlow';
import SalesSummary from '../../pages/SalesSummary';
import PaymentsMade from '../../pages/PaymentsMade';
import PaymentsReceived from '../../pages/PaymentsReceived';
import GSTTaxSummary from '../../pages/GSTTaxSummary';

jest.mock('axios');

jest.mock('../../components/Layout/MainLayout', () => ({
  __esModule: true,
  default: ({ children }) => <div>{children}</div>,
}));

const profitLoss = (net, margin) => ({
  period: { start_date: '2026-05-01', end_date: '2026-05-31' },
  revenue: { total: 100000, by_category: { 'Sales Revenue': 100000 }, invoice_count: 2 },
  cost_of_goods_sold: { total: 150000, by_category: { Purchases: 150000 }, bill_count: 1 },
  gross_profit: -50000,
  gross_margin: -50,
  expenses: { total: 0, by_category: {}, expense_count: 0 },
  net_profit: net,
  net_margin: margin,
});

const aging = (documents, summary) => {
  const bucket = (total) => ({ total, count: total ? 1 : 0, [documents]: [] });
  return {
    as_of_date: '2026-06-30',
    aging_buckets: {
      current: bucket(1000), '1-30': bucket(200), '31-60': bucket(30), '61-90': bucket(4), '90+': bucket(0.5),
    },
    total_outstanding: 1234.5,
    total_invoices: 4,
    total_bills: 4,
    [summary]: [],
  };
};

const balanceSheet = {
  as_of_date: '2026-06-30',
  assets: { current_assets: { cash: 100, accounts_receivable: 200, inventory: 300, total: 600 }, total: 600 },
  liabilities: { current_liabilities: { accounts_payable: 700, total: 700 }, total: 700 },
  equity: { retained_earnings: -100, total: -100 },
};

// The API sends money that went out as a negative number.
const cashFlow = {
  period: { start_date: '2026-01-01', end_date: '2026-06-30' },
  operating_activities: {
    cash_received_from_customers: 1000,
    cash_paid_for_expenses: -300,
    cash_paid_to_suppliers: -900,
    net_cash_from_operating: -200,
  },
};

const card = (title) => screen.getAllByText(title)[0].closest('.MuiCardContent-root');
const row = (title) => screen.getAllByText(title).map((el) => el.closest('tr')).find(Boolean);

const open = async (page, data, heading) => {
  axios.get.mockResolvedValue({ data });
  const view = renderWithProviders(page);
  await screen.findAllByText(heading);
  return view;
};

beforeEach(() => {
  localStorage.setItem('user', JSON.stringify({ id: 'user-1' }));
});

afterEach(() => {
  jest.useRealTimers();
  localStorage.clear();
});

describe('overdue total in the aging reports', () => {
  it.each([
    ['receivable', <ARAgingReport />, aging('invoices', 'customer_summary')],
    ['payable', <APAgingReport />, aging('bills', 'vendor_summary')],
  ])('%s: counts everything past its due date, not what is still current', async (_name, page, data) => {
    await open(page, data, 'Overdue');
    expect(card('Overdue')).toHaveTextContent('₹234.50');
  });
});

describe('a loss keeps its minus sign', () => {
  it('Profit & Loss card and table', async () => {
    await open(<ProfitAndLoss />, profitLoss(-50000, -50), 'Total Revenue');
    expect(card('Net Profit')).toHaveTextContent('-₹50,000.00');
    expect(row('Net Profit')).toHaveTextContent('-₹50,000.00');
    expect(row('Gross Profit')).toHaveTextContent('-₹50,000.00');
  });

  it('a profit has none', async () => {
    await open(<ProfitAndLoss />, profitLoss(50000, 50), 'Total Revenue');
    expect(card('Net Profit')).toHaveTextContent('₹50,000.00');
    expect(card('Net Profit')).not.toHaveTextContent('-');
  });

  it('Cash Flow card, with money paid out shown once as negative', async () => {
    await open(<CashFlow />, cashFlow, 'Net Cash Flow');
    expect(card('Net Cash Flow')).toHaveTextContent('-₹200.00');
    expect(card('Expenses Paid')).toHaveTextContent('Expenses Paid₹300.00');
    expect(row('Cash Paid to Suppliers')).toHaveTextContent('(₹900.00)');
    expect(row('Net Cash from Operating Activities')).toHaveTextContent('(₹200.00)');
    expect(screen.getByText('Total Cash Outflow').parentElement).toHaveTextContent('Outflow₹1,200.00');
  });
});

describe('amounts are in rupees', () => {
  it.each([
    ['Profit & Loss', <ProfitAndLoss />, profitLoss(-50000, -50), 'Total Revenue'],
    ['A/R Aging', <ARAgingReport />, aging('invoices', 'customer_summary'), 'Overdue'],
    ['A/P Aging', <APAgingReport />, aging('bills', 'vendor_summary'), 'Overdue'],
    ['Balance Sheet', <BalanceSheet />, balanceSheet, 'Accounting Equation'],
    ['Cash Flow', <CashFlow />, cashFlow, 'Net Cash Flow'],
  ])('%s has no dollar sign', async (_name, page, data, heading) => {
    const { container } = await open(page, data, heading);
    expect(container).toHaveTextContent('₹');
    expect(container).not.toHaveTextContent('$');
  });
});

// Half past midnight local time: in India the UTC date is still the day before.
// (West of Greenwich these pass with or without the fix; run with TZ=Asia/Kolkata to see it.)
describe('report dates are local dates', () => {
  const now = new Date(2026, 5, 15, 0, 30);
  const field = (container, index) => container.querySelectorAll('input[type="date"]')[index].value;

  beforeEach(() => {
    jest.useFakeTimers('modern').setSystemTime(now);
    axios.get.mockReturnValue(new Promise(() => {}));
  });

  it.each([
    ['Profit & Loss', <ProfitAndLoss />, '2026-01-01'],
    ['Cash Flow', <CashFlow />, '2026-01-01'],
    ['Sales Summary', <SalesSummary />, '2026-06-01'],
    ['Payments Received', <PaymentsReceived />, '2026-06-01'],
    ['Payments Made', <PaymentsMade />, '2026-06-01'],
    ['GST Tax Summary', <GSTTaxSummary />, '2026-06-01'],
  ])('%s starts on the first day of its period and ends today', (_name, page, start) => {
    const { container } = renderWithProviders(page);
    expect([field(container, 0), field(container, 1)]).toEqual([start, '2026-06-15']);
  });

  it.each([
    ['A/R Aging', <ARAgingReport />],
    ['A/P Aging', <APAgingReport />],
    ['Balance Sheet', <BalanceSheet />],
  ])('%s is as of today', (_name, page) => {
    const { container } = renderWithProviders(page);
    expect(field(container, 0)).toBe('2026-06-15');
  });

  it.each([
    ['Sales Summary', <SalesSummary />],
    ['Payments Received', <PaymentsReceived />],
    ['Payments Made', <PaymentsMade />],
  ])('%s: the year button starts on 1 January', (_name, page) => {
    const { container } = renderWithProviders(page);
    fireEvent.click(within(container).getByRole('button', { name: /year/i }));
    expect(field(container, 0)).toBe('2026-01-01');
  });
});
