import React from 'react';
import axios from 'axios';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../../test-utils';
import AddEditSalesOrder from '../../components/AddEditSalesOrder';

jest.mock('axios');

jest.mock('../../components/Layout/MainLayout', () => ({ children }) => <div>{children}</div>);

jest.mock('../../components/common/CustomerSelect', () => ({ value, onChange, name, required }) => (
  <input
    aria-label="Customer"
    name={name}
    required={required}
    value={value}
    onChange={onChange}
  />
));

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => {
  const actual = jest.requireActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({}),
    useLocation: () => ({ state: null }),
  };
});

describe('AddEditSalesOrder layout', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    axios.get.mockImplementation((url) => {
      if (url.includes('/api/customers')) {
        return Promise.resolve({ data: [{ id: 'customer-1', name: 'Acme Corp' }] });
      }

      if (url.includes('/api/sales-orders/next-number')) {
        return Promise.resolve({ data: { next_number: 'SO-01001' } });
      }

      return Promise.resolve({ data: {} });
    });
  });

  it('renders the sales order metadata fields with the expected grid sizing hooks', async () => {
    renderWithProviders(<AddEditSalesOrder />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('SO-01001')).toBeInTheDocument();
    });

    expect(screen.getByText('Customer')).toBeInTheDocument();
    expect(screen.getByText('SO Number')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Order Date')).toBeInTheDocument();
    expect(screen.getByText('Delivery Date')).toBeInTheDocument();
    expect(screen.getByText('Payment Terms')).toBeInTheDocument();
    expect(screen.getByText('Salesperson')).toBeInTheDocument();
    expect(screen.getByText('Subject')).toBeInTheDocument();

    expect(screen.getByTestId('sales-order-field-customer')).toHaveAttribute('data-layout', 'full');
    expect(screen.getByTestId('sales-order-field-subject')).toHaveAttribute('data-layout', 'full');

    [
      'sales-order-field-number',
      'sales-order-field-status',
      'sales-order-field-order-date',
      'sales-order-field-delivery-date',
      'sales-order-field-payment-terms',
      'sales-order-field-salesperson',
    ].forEach((testId) => {
      expect(screen.getByTestId(testId)).toHaveAttribute('data-layout', 'half');
    });
  });

  const saveOrder = async ({ tax, typedGst }) => {
    axios.post.mockResolvedValue({ data: {} });
    const { container } = renderWithProviders(<AddEditSalesOrder />);
    await screen.findByDisplayValue('SO-01001');

    fireEvent.change(screen.getByLabelText('Customer'), { target: { value: 'customer-1' } });
    const [, rate, , taxField] = screen.getAllByRole('spinbutton');
    fireEvent.change(rate, { target: { value: '1000' } });
    fireEvent.change(taxField, { target: { value: String(tax) } });
    if (typedGst) {
      fireEvent.click(screen.getByRole('checkbox'));
      ['cgst_amount', 'sgst_amount'].forEach((name) => {
        fireEvent.change(container.querySelector(`[name="${name}"]`), { target: { value: String(typedGst) } });
      });
    }
    fireEvent.submit(container.querySelector('form'));
    await waitFor(() => expect(axios.post).toHaveBeenCalled());
    const { subtotal, total_tax: totalTax, total_amount: total } = axios.post.mock.calls[0][1];
    return { subtotal, totalTax, total };
  };

  it.each([
    ['tax on the line', { tax: 18 }],
    ['GST typed by hand', { tax: 0, typedGst: 90 }],
    ['both, counted once', { tax: 18, typedGst: 90 }],
  ])('saves the tax apart from the subtotal: %s', async (_, order) => {
    expect(await saveOrder(order)).toEqual({ subtotal: 1000, totalTax: 180, total: 1180 });
  });
});
