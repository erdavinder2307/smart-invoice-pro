import React from 'react';
import axios from 'axios';
import { act, renderWithProviders, screen } from '../../test-utils';
import ProfitAndLoss from '../../pages/ProfitAndLoss';
import ARAgingReport from '../../pages/ARAgingReport';
import APAgingReport from '../../pages/APAgingReport';
import CashFlow from '../../pages/CashFlow';
import SalesSummary from '../../pages/SalesSummary';
import PaymentsMade from '../../pages/PaymentsMade';
import PaymentsReceived from '../../pages/PaymentsReceived';

const mockAxes = [];
let mockAxisMounts = 0;

jest.mock('axios');
jest.mock('../../components/Layout/MainLayout', () => ({ __esModule: true, default: ({ children }) => <div>{children}</div> }));
jest.mock('recharts', () => {
  const { useEffect } = jest.requireActual('react');
  const Show = ({ children }) => <div>{children}</div>;
  const Nothing = () => null;
  return {
    ResponsiveContainer: Show, BarChart: Show, LineChart: Show, PieChart: Show,
    Bar: Nothing, Line: Nothing, Pie: Nothing, Cell: Nothing, XAxis: Nothing,
    CartesianGrid: Nothing, Tooltip: Nothing, Legend: Nothing,
    YAxis: (props) => {
      mockAxes.push(props);
      useEffect(() => { if (props.width === 'auto') mockAxisMounts += 1; }, [props.width]);
      return null;
    },
  };
});

const bucket = { total: 25000000, count: 1, invoices: [], bills: [] };
const aging = {
  as_of_date: '2026-06-30', total_outstanding: 25000000, total_invoices: 1, total_bills: 1,
  aging_buckets: { current: bucket, '1-30': bucket, '31-60': bucket, '61-90': bucket, '90+': bucket },
  customer_summary: [], vendor_summary: [],
};
const period = { start_date: '2026-01-01', end_date: '2026-06-30' };
const payments = {
  period, total_received: 1, total_paid: 1, payment_count: 1, payments: [],
  mode_breakdown: [{ mode: 'UPI', total: 25000000 }], daily_trend: [{ date: '2026-06-01', total: 25000000 }],
};

const reports = [
  ['A/R Aging', <ARAgingReport />, aging, 'Aging Distribution'],
  ['A/P Aging', <APAgingReport />, aging, 'Aging Distribution'],
  ['Profit & Loss', <ProfitAndLoss />, {
    period, revenue: { total: 25000000, by_category: {} }, cost_of_goods_sold: { total: 0, by_category: {} },
    expenses: { total: 0, by_category: {} }, gross_profit: 25000000, net_profit: 25000000, gross_margin: 100, net_margin: 100,
  }, 'Total Revenue'],
  ['Cash Flow', <CashFlow />, {
    period, operating_activities: {
      cash_received_from_customers: 25000000, cash_paid_for_expenses: 0, cash_paid_to_suppliers: 0, net_cash_from_operating: 25000000,
    },
  }, 'Net Cash Flow'],
  ['Sales Summary', <SalesSummary />, {
    period, total_sales: 25000000, invoice_count: 1, avg_invoice_value: 25000000,
    monthly_breakdown: [{ month: '2026-06', total: 25000000 }],
    customer_summary: [{ customer_id: 'c1', customer_name: 'Example', total_amount: 25000000, invoice_count: 1 }],
    item_summary: [], status_breakdown: {},
  }, 'Sales by Customer'],
  ['Payments Received', <PaymentsReceived />, payments, /Trend|Daily/],
  ['Payments Made', <PaymentsMade />, payments, /Trend|Daily/],
];

// The default width of the axis has room for six digits only.
it.each(reports)('%s: the amounts beside the chart get the room they need', async (_name, page, data, heading) => {
  localStorage.setItem('user', JSON.stringify({ id: 'user-1' }));
  mockAxes.length = 0;
  axios.get.mockResolvedValue({ data });
  renderWithProviders(page);
  await screen.findAllByText(heading);
  const amounts = mockAxes.filter((axis) => axis.type !== 'category');
  expect(amounts.length).toBeGreaterThan(0);
  amounts.forEach((axis) => expect(axis.width).toBe('auto'));
});

// The axis measures its numbers once, so a font that arrives later would cut them off.
it.each(reports)('%s: the amounts are measured again when the web font arrives late', async (_name, page, data, heading) => {
  localStorage.setItem('user', JSON.stringify({ id: 'user-1' }));
  Object.defineProperty(document, 'fonts', { value: new EventTarget(), configurable: true });
  try {
    axios.get.mockResolvedValue({ data });
    renderWithProviders(page);
    await screen.findAllByText(heading);
    mockAxisMounts = 0;
    act(() => { document.fonts.dispatchEvent(new Event('loadingdone')); });
    expect(mockAxisMounts).toBeGreaterThan(0);
  } finally {
    delete document.fonts;
  }
});

// The Grid of MUI 7 ignores `xs` and `md`: without `size` a chart is only as wide as its heading,
// and the amounts then leave no room for the line.
it.each([
  ['Payments Received', <PaymentsReceived />],
  ['Payments Made', <PaymentsMade />],
])('%s: the two charts share the width of a wide page, and stack below 1200 px', async (_name, page) => {
  localStorage.setItem('user', JSON.stringify({ id: 'user-1' }));
  axios.get.mockResolvedValue({ data: payments });
  renderWithProviders(page);
  const trend = await screen.findByText('Daily Trend');
  expect(trend.closest('.MuiGrid-root')).toHaveClass('MuiGrid-grid-xs-12', 'MuiGrid-grid-lg-8');
  expect(screen.getByText('By Payment Mode').closest('.MuiGrid-root')).toHaveClass('MuiGrid-grid-xs-12', 'MuiGrid-grid-lg-4');
});

it('Profit & Loss: the two charts share the width of a wide page, and stack below 1200 px', async () => {
  localStorage.setItem('user', JSON.stringify({ id: 'user-1' }));
  axios.get.mockResolvedValue({ data: reports.find(([name]) => name === 'Profit & Loss')[2] });
  renderWithProviders(<ProfitAndLoss />);
  const overview = await screen.findByText('Financial Overview');
  [overview, screen.getByText('Expenses by Category')].forEach((heading) => {
    expect(heading.closest('.MuiGrid-root')).toHaveClass('MuiGrid-grid-xs-12', 'MuiGrid-grid-lg-6');
  });
});
