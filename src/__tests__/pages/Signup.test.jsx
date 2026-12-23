import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Signup from '../../pages/Signup';
import { LEGAL_LAST_UPDATED } from '../../components/Layout/LegalPage';
import { useAuth } from '../../context/AuthContext';

jest.mock('../../components/Layout/Header', () => () => null);
jest.mock('../../components/Layout/Footer', () => () => null);
jest.mock('../../seo/SeoHead', () => () => null);
jest.mock('../../context/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../services/analyticsService', () => ({ __esModule: true, default: { trackSignUpStarted: jest.fn(), trackSignup: jest.fn() } }));

describe('Signup', () => {
  const register = jest.fn();

  beforeEach(() => {
    localStorage.clear();
    register.mockReset().mockResolvedValue({});
    useAuth.mockReturnValue({ register });
  });

  const renderPage = () =>
    render(
      <MemoryRouter>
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

  const fill = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

  it('sends the business name, the email and the version of the pages the user agreed to', async () => {
    renderPage();
    fill('Business name', ' Example Traders ');
    fill('Username', 'owner1');
    fill('Work email', ' owner1@example.com ');
    fill('Password', 'Example@1234');
    fill('Confirm Password', 'Example@1234');
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));

    await waitFor(() => expect(register).toHaveBeenCalledTimes(1));
    expect(register).toHaveBeenCalledWith({
      username: 'owner1',
      email: 'owner1@example.com',
      password: 'Example@1234',
      policy_version: LEGAL_LAST_UPDATED,
      organization_name: 'Example Traders'
    });
    expect(await screen.findByText('Account Created!')).toBeInTheDocument();
  });

  it('lists the password rules before anything is typed and ticks them while typing', () => {
    renderPage();
    expect(screen.getByText('At least 8 characters')).toBeInTheDocument();
    expect(screen.getAllByTitle('Not yet')).toHaveLength(5);
    fill('Password', 'Example@1');
    expect(screen.getAllByTitle('Done')).toHaveLength(5);
  });

  it('shows a field error only after the visitor leaves that field', () => {
    renderPage();
    fill('Work email', 'owner');
    expect(screen.queryByText('Enter a valid email address')).not.toBeInTheDocument();
    fireEvent.blur(screen.getByLabelText('Work email'));
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.queryByText('Enter your business name')).not.toBeInTheDocument();
  });

  it('shows every missing field and sends nothing when an empty form is submitted', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));
    expect(screen.getByText('Enter your business name')).toBeInTheDocument();
    expect(screen.getByText('Enter a username')).toBeInTheDocument();
    expect(screen.getByText('Enter your work email')).toBeInTheDocument();
    expect(screen.getByText('Password does not meet the rules below')).toBeInTheDocument();
    expect(screen.getByText('Enter the password again')).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });
});
