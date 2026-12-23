import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Signup from '../../pages/Signup';
import analyticsService from '../../services/analyticsService';

const mockRegister = jest.fn(() => Promise.resolve({}));

jest.mock('../../components/Layout/Header', () => () => null);
jest.mock('../../components/Layout/Footer', () => () => null);
jest.mock('../../seo/SeoHead', () => () => null);
jest.mock('../../context/AuthContext', () => ({ useAuth: () => ({ register: mockRegister }) }));
jest.mock('../../services/analyticsService', () => ({ __esModule: true, default: { trackSignUpStarted: jest.fn(), trackSignUpCompleted: jest.fn() } }));

const openAt = (url) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Signup />
    </MemoryRouter>
  );

describe('Signup: plan picked on the pricing page', () => {
  it.each([
    ['/signup?plan=starter', 'Free trial: Starter'],
    ['/signup?plan=Growth', 'Free trial: Growth'],
  ])('%s shows "%s"', (url, label) => {
    openAt(url);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it.each(['/signup', '/signup?plan=', '/signup?plan=enterprise', '/signup?plan=constructor'])(
    '%s shows no plan',
    (url) => {
      openAt(url);
      expect(screen.queryByText(/Free trial:/)).not.toBeInTheDocument();
    }
  );

  it.each([
    ['/signup?plan=growth', 'growth'],
    ['/signup', undefined],
  ])('%s counts plan %s in the sign-up events, and never sends it to the API', async (url, plan) => {
    openAt(url);
    const fill = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
    fill('Username', 'owner1');
    fill('Email Address', 'owner1@example.com');
    fill('Password', 'Example@1234');
    fill('Confirm Password', 'Example@1234');
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));

    await waitFor(() => expect(analyticsService.trackSignUpCompleted).toHaveBeenLastCalledWith('email', plan));
    expect(analyticsService.trackSignUpStarted).toHaveBeenLastCalledWith('email', plan);
    expect(mockRegister.mock.calls[0][0]).not.toHaveProperty('plan');
  });
});
