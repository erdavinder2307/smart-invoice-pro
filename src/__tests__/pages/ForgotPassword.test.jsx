import React from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ForgotPassword from '../../pages/ForgotPassword';

jest.mock('../../components/Layout/Header', () => () => null);
jest.mock('../../components/Layout/Footer', () => () => null);
jest.mock('../../seo/SeoHead', () => ({ title }) => <span data-testid="seo-title">{title}</span>);
jest.mock('../../config/api', () => ({ createApiUrl: (path) => `https://api.test${path}` }));

const CODE = 'made-up-Reset_code-123';
const PASSWORD = 'New-pass1!';
const SENT = 'If that email is registered, a password reset code has been sent to it.';

const answer = (status, body) => ({ ok: status < 400, status, json: async () => body });
// The limits of the API answer with an HTML page, not JSON.
const tooMany = { ok: false, status: 429, json: async () => { throw new SyntaxError('Unexpected token <'); } };

const Address = () => {
  const { pathname, search, hash } = useLocation();
  return <span data-testid="address">{pathname + search + hash}</span>;
};

const open = () => render(
  <MemoryRouter initialEntries={['/forgot-password']}>
    <Address />
    <Routes>
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/login" element={<p>Login page</p>} />
    </Routes>
  </MemoryRouter>
);

const field = (label) => screen.getByLabelText(label);
const type = (label, value) => fireEvent.change(field(label), { target: { value } });
const press = (name) => fireEvent.click(screen.getByRole('button', { name }));
const calls = () => global.fetch.mock.calls.map(([url, options]) => [url, JSON.parse(options.body)]);

const askForCode = async (email = 'someone@example.test') => {
  type('Email address', email);
  press('Send reset code');
  await screen.findByLabelText('Reset code');
};

const setPassword = ({ code = CODE, password = PASSWORD, confirm = password } = {}) => {
  type('Reset code', code);
  type('New password', password);
  type('Confirm new password', confirm);
  press('Reset password');
};

describe('Password reset', () => {
  const realFetch = global.fetch;

  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue(answer(200, { message: SENT }));
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    global.fetch = realFetch;
  });

  it('asks for a code, then sets the new password with it', async () => {
    open();
    await askForCode('  someone@example.test ');
    setPassword({ code: ` ${CODE}\n` });

    expect(await screen.findByText(/Your password has been reset/)).toBeInTheDocument();
    expect(calls()).toEqual([
      ['https://api.test/api/auth/password-reset/request', { email: 'someone@example.test' }],
      ['https://api.test/api/auth/password-reset/confirm', { token: CODE, new_password: PASSWORD }],
    ]);

    press('Sign in');
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('does not say whether the email has an account', async () => {
    open();
    await askForCode('nobody@example.test');
    expect(screen.getByText(/^If that email is registered, a password reset code has been sent to it\./)).toBeInTheDocument();
    expect(screen.queryByText(/nobody@example\.test/)).not.toBeInTheDocument();
  });

  it.each(['', 'not-an-email'])('does not send the email "%s"', (email) => {
    open();
    type('Email address', email);
    press('Send reset code');
    expect(field('Email address')).toBeInvalid();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  // The API gives one answer for a wrong, an expired and a used code.
  it('says so when a code is wrong, expired or used, and lets the user try another', async () => {
    open();
    await askForCode();
    global.fetch.mockResolvedValueOnce(answer(400, { error: 'This reset code is invalid or has expired.' }));
    setPassword({ code: 'old-code' });
    expect(await screen.findByText('This reset code is invalid or has expired.')).toBeInTheDocument();
    expect(field('New password')).toHaveValue(PASSWORD);

    type('Reset code', CODE);
    press('Reset password');
    expect(await screen.findByText(/Your password has been reset/)).toBeInTheDocument();
    expect(screen.queryByText('This reset code is invalid or has expired.')).not.toBeInTheDocument();
  });

  it.each([
    ['Ab1!', 'At least 8 characters'],
    ['new-pass1!', 'One uppercase letter'],
    ['NEW-PASS1!', 'One lowercase letter'],
    ['New-pass!!', 'One number'],
    ['Newpass11', 'One special character'],
    [' New-pass1!', 'No space at the start or end'],
  ])('does not send the weak password "%s"', async (password, missing) => {
    open();
    await askForCode();
    setPassword({ password });
    expect(field('New password')).toBeInvalid();
    expect(screen.getByText(`Still needed: ${missing.toLowerCase()}`)).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('shows the reason when the API refuses the password', async () => {
    open();
    await askForCode();
    global.fetch.mockResolvedValueOnce(answer(400, { error: 'New password must be at least 8 characters' }));
    setPassword();
    expect(await screen.findByText('New password must be at least 8 characters')).toBeInTheDocument();
  });

  it('does not send without a code, or when the passwords differ', async () => {
    open();
    await askForCode();
    setPassword({ code: ' ', confirm: 'Other-pass1!' });
    expect(field('Reset code')).toBeInvalid();
    expect(field('Confirm new password')).toBeInvalid();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('sends a new code to the same email and drops the old one', async () => {
    open();
    await askForCode();
    type('Reset code', 'old-code');
    press('Send a new code');
    expect(await screen.findByText(/a new code has been sent to it\. Only the newest code works\./)).toBeInTheDocument();
    expect(field('Reset code')).toHaveValue('');
    expect(calls()[1]).toEqual(calls()[0]);
  });

  it.each([
    ['asking for a code', async () => {}, () => { type('Email address', 'someone@example.test'); press('Send reset code'); }],
    ['asking again', askForCode, () => press('Send a new code')],
    ['entering a code', askForCode, () => setPassword()],
  ])('says to wait after too many tries: %s', async (_name, before, tryIt) => {
    open();
    await before();
    global.fetch.mockResolvedValueOnce(tooMany);
    tryIt();
    expect(await screen.findByText('Too many tries. Wait 15 minutes, then try again.')).toBeInTheDocument();
  });

  it('says so when the connection fails, and can send again', async () => {
    open();
    global.fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    type('Email address', 'someone@example.test');
    press('Send reset code');
    expect(await screen.findByText(/Check your connection/)).toBeInTheDocument();
    press('Send reset code');
    expect(await screen.findByLabelText('Reset code')).toBeInTheDocument();
  });

  it('does not send twice while a request is running', async () => {
    open();
    await askForCode();
    let finish;
    global.fetch.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    setPassword();
    fireEvent.submit(screen.getByRole('form', { name: 'Set a new password' }));
    expect(global.fetch).toHaveBeenCalledTimes(2);
    ['Send a new code', 'Use a different email'].forEach((name) =>
      expect(screen.getByRole('button', { name })).toBeDisabled());
    finish(answer(200, {}));
    expect(await screen.findByText(/Your password has been reset/)).toBeInTheDocument();
  });

  it('goes back to the email, and forgets the code and the password', async () => {
    open();
    await askForCode();
    type('Reset code', CODE);
    type('New password', PASSWORD);
    press('Use a different email');
    expect(field('Email address')).toHaveValue('someone@example.test');

    await askForCode('other@example.test');
    expect(field('Reset code')).toHaveValue('');
    expect(field('New password')).toHaveValue('');
    expect(calls()[1][1]).toEqual({ email: 'other@example.test' });
  });

  it('goes back to the login page', () => {
    open();
    press('Back to sign in');
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('keeps the code and the password out of the address, the browser storage and the console', async () => {
    const written = [];
    const spies = ['log', 'info', 'warn', 'error', 'debug'].map((level) =>
      jest.spyOn(console, level).mockImplementation((...args) => written.push(args.map(String).join(' '))));
    const stored = jest.spyOn(Storage.prototype, 'setItem');
    open();
    await askForCode();
    global.fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    setPassword();
    await screen.findByText(/Check your connection/);
    press('Reset password');
    await screen.findByText(/Your password has been reset/);

    const seen = [...written, ...stored.mock.calls.map(String), screen.getByTestId('address').textContent,
      window.location.href, ...calls().map(([url]) => url)].join('\n');
    [...spies, stored].forEach((spy) => spy.mockRestore());
    expect(seen).not.toContain(CODE);
    expect(seen).not.toContain(PASSWORD);
  });

  it('tells the browser what the fields are, so that it does not save the code', async () => {
    open();
    expect(screen.getByTestId('seo-title')).toHaveTextContent(/^Reset your password$/);
    await askForCode();
    await waitFor(() => expect(field('Reset code')).toHaveFocus());
    expect(field('Reset code')).toHaveAttribute('autocomplete', 'one-time-code');
    expect(field('New password')).toHaveAttribute('autocomplete', 'new-password');
    expect(field('New password')).toHaveAttribute('type', 'password');
  });
});
