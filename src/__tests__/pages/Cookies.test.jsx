import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Cookies, { COOKIES_LAST_UPDATED } from '../../pages/Cookies';
import { CONSENT_DENIED, getConsent, setConsent } from '../../services/analyticsConsent';

jest.mock('../../components/Layout/Header', () => () => null);
jest.mock('../../components/Layout/Footer', () => () => null);
jest.mock('../../seo/SeoHead', () => () => null);

describe('Cookie Policy', () => {
  const renderPage = () =>
    render(
      <MemoryRouter>
        <Cookies />
      </MemoryRouter>
    );

  it('is a real page with its own date', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Cookie Policy' })).toBeInTheDocument();
    expect(screen.getByText(`Last updated: ${COOKIES_LAST_UPDATED}`)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy');
  });

  it('forgets the analytics choice from "Cookie settings"', () => {
    setConsent(CONSENT_DENIED);
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Cookie settings' }));
    expect(getConsent()).toBeNull();
  });
});
