import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Signup from '../../pages/Signup';
import analyticsService from '../../services/analyticsService';

const mockRegister = jest.fn();

jest.mock('../../components/Layout/Header', () => () => null);
jest.mock('../../components/Layout/Footer', () => () => null);
jest.mock('../../seo/SeoHead', () => () => null);
jest.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ register: mockRegister }),
}));
jest.mock('../../services/analyticsService', () => ({
  __esModule: true,
  default: {
    trackSignUpStarted: jest.fn(),
    trackSignUpCompleted: jest.fn(),
    trackSignup: jest.fn(),
  },
}));

const renderAt = (url) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Signup />
    </MemoryRouter>
  );

const fillAndSubmit = () => {
  fireEvent.change(screen.getByLabelText(/^Username/), { target: { name: 'username', value: 'newuser' } });
  fireEvent.change(screen.getByLabelText(/^Email/), { target: { name: 'email', value: 'new@example.com' } });
  fireEvent.change(screen.getByLabelText(/^Password/), { target: { name: 'password', value: 'Str0ng!Pass' } });
  fireEvent.change(screen.getByLabelText(/^Confirm Password/), {
    target: { name: 'confirmPassword', value: 'Str0ng!Pass' },
  });
  fireEvent.click(screen.getByRole('button', { name: /create account/i }));
};

describe('Signup: plan chosen on the pricing page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    mockRegister.mockResolvedValue({});
  });

  it.each([
    ['starter', 'Free trial: Starter'],
    ['growth', 'Free trial: Growth'],
    ['Growth', 'Free trial: Growth'],
  ])('?plan=%s shows "%s"', (plan, label) => {
    renderAt(`/signup?plan=${plan}`);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it.each(['/signup', '/signup?plan=enterprise', '/signup?plan=', '/signup?plan=constructor'])(
    '%s shows no plan label',
    (url) => {
      renderAt(url);
      expect(screen.queryByText(/Free trial:/)).not.toBeInTheDocument();
    }
  );

  it('sends the plan with the sign-up analytics events, not to the API', async () => {
    renderAt('/signup?plan=growth');
    fillAndSubmit();

    await waitFor(() => expect(analyticsService.trackSignUpCompleted).toHaveBeenCalledWith('email', 'growth'));
    expect(analyticsService.trackSignUpStarted).toHaveBeenCalledWith('email', 'growth');
    // The register API has no plan field, so the request body stays as before.
    expect(mockRegister).toHaveBeenCalledWith({ username: 'newuser', password: 'Str0ng!Pass' });
  });

  it('sends no plan when none was chosen', async () => {
    renderAt('/signup');
    fillAndSubmit();

    await waitFor(() => expect(analyticsService.trackSignUpCompleted).toHaveBeenCalledWith('email', null));
    expect(analyticsService.trackSignUpStarted).toHaveBeenCalledWith('email', null);
  });
});
