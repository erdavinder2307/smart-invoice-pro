import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Signup from '../../pages/Signup';
import { LEGAL_LAST_UPDATED } from '../../components/Layout/LegalPage';
import { useAuth } from '../../context/AuthContext';
import analyticsService from '../../services/analyticsService';

jest.mock('../../components/Layout/Header', () => () => null);
jest.mock('../../components/Layout/Footer', () => () => null);
jest.mock('../../seo/SeoHead', () => () => null);
jest.mock('../../context/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../services/analyticsService', () => ({ __esModule: true, default: { trackSignUpStarted: jest.fn(), trackSignUpCompleted: jest.fn() } }));

describe('Signup', () => {
  const register = jest.fn();

  beforeEach(() => {
    localStorage.clear();
    register.mockReset().mockResolvedValue({});
    useAuth.mockReturnValue({ register });
  });

  const renderPage = (url = '/signup') =>
    render(
      <MemoryRouter initialEntries={[url]}>
        <Signup />
      </MemoryRouter>
    );

  it('shows the Terms and Privacy line above the button, with links that keep the form open', () => {
    renderPage();
    const line = screen.getByText(/By creating an account you agree to our/);
    expect(line).toHaveTextContent('By creating an account you agree to our Terms and Privacy Policy.');
    const button = screen.getByRole('button', { name: 'Create Account' });
    expect(line.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const terms = screen.getByRole('link', { name: 'Terms' });
    const privacy = screen.getByRole('link', { name: 'Privacy Policy' });
    expect(terms).toHaveAttribute('href', '/terms');
    expect(privacy).toHaveAttribute('href', '/privacy');
    expect(terms).toHaveAttribute('target', '_blank');
    expect(privacy).toHaveAttribute('target', '_blank');
  });

  const fillAndSubmit = () => {
    const fill = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
    fill('Username', 'owner1');
    fill('Email Address', 'owner1@example.com');
    fill('Password', 'Example@1234');
    fill('Confirm Password', 'Example@1234');
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));
  };

  it('sends the version of the pages the user agreed to', async () => {
    renderPage();
    fillAndSubmit();

    await waitFor(() => expect(register).toHaveBeenCalledTimes(1));
    expect(register).toHaveBeenCalledWith(expect.objectContaining({ policy_version: LEGAL_LAST_UPDATED }));
    expect(await screen.findByText('Account Created!')).toBeInTheDocument();
  });

  it.each([
    ['/signup?plan=growth', 'growth'],
    ['/signup', undefined],
  ])('%s counts plan %s in the sign-up events, and never sends it to the API', async (url, plan) => {
    renderPage(url);
    fillAndSubmit();

    await waitFor(() => expect(analyticsService.trackSignUpCompleted).toHaveBeenLastCalledWith('email', plan));
    expect(analyticsService.trackSignUpStarted).toHaveBeenLastCalledWith('email', plan);
    expect(register.mock.calls[0][0]).not.toHaveProperty('plan');
  });
});
