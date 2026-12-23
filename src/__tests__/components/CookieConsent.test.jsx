import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CookieConsent from '../../components/CookieConsent';
import { clearConsent, CONSENT_KEY } from '../../services/analyticsConsent';

describe('CookieConsent', () => {
  const OLD_ENV = process.env;

  const renderNotice = () =>
    render(
      <MemoryRouter>
        <CookieConsent />
      </MemoryRouter>
    );

  beforeEach(() => {
    process.env = { ...OLD_ENV, REACT_APP_FIREBASE_MEASUREMENT_ID: 'G-TEST' };
  });

  afterEach(() => {
    process.env = OLD_ENV;
    localStorage.clear();
  });

  it('shows when analytics is configured and no choice is stored', () => {
    renderNotice();
    const notice = screen.getByRole('region', { name: 'Cookie notice' });
    expect(notice).toHaveTextContent(/Google Analytics to count visits/);
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy');
  });

  it.each([
    ['Accept analytics', 'granted'],
    ['Decline', 'denied'],
  ])('hides after "%s" and stores %s', (button, stored) => {
    renderNotice();
    fireEvent.click(screen.getByRole('button', { name: button }));
    expect(localStorage.getItem(CONSENT_KEY)).toBe(stored);
    expect(screen.queryByRole('region', { name: 'Cookie notice' })).not.toBeInTheDocument();
  });

  it('shows again when the choice is cleared (Cookie settings)', () => {
    localStorage.setItem(CONSENT_KEY, 'denied');
    renderNotice();
    expect(screen.queryByRole('region', { name: 'Cookie notice' })).not.toBeInTheDocument();
    act(() => clearConsent());
    expect(screen.getByRole('region', { name: 'Cookie notice' })).toBeInTheDocument();
  });

  it('moves to the notice each time Cookie settings is used', () => {
    localStorage.setItem(CONSENT_KEY, 'denied');
    renderNotice();
    act(() => clearConsent());
    const notice = screen.getByRole('region', { name: 'Cookie notice' });
    expect(notice).toHaveFocus();
    notice.blur();
    act(() => clearConsent());
    expect(notice).toHaveFocus();
  });

  it('stays in the page flow and does not take focus on a first visit', () => {
    renderNotice();
    const notice = screen.getByRole('region', { name: 'Cookie notice' });
    expect(getComputedStyle(notice).position).not.toBe('fixed');
    expect(notice).not.toHaveFocus();
  });

  it('shows nothing when no measurement id is configured', () => {
    delete process.env.REACT_APP_FIREBASE_MEASUREMENT_ID;
    renderNotice();
    expect(screen.queryByRole('region', { name: 'Cookie notice' })).not.toBeInTheDocument();
  });
});
