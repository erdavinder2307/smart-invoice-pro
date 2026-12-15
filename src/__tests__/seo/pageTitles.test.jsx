import React from 'react';
import fs from 'fs';
import path from 'path';
import { render, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { SITE_CONFIG } from '../../seo/siteConfig';

// Records the props each page passes, then renders the real SeoHead (Helmet),
// so the layout-path tests below see the <title> the browser would get.
const mockSeoProps = [];
jest.mock('../../seo/SeoHead', () => {
  const mockReact = require('react');
  const RealSeoHead = jest.requireActual('../../seo/SeoHead').default;
  return (props) => {
    mockSeoProps.push(props);
    return mockReact.createElement(RealSeoHead, props);
  };
});
jest.mock('../../components/Layout/Header', () => () => null);
jest.mock('../../components/Layout/Footer', () => () => null);
jest.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ login: jest.fn(), register: jest.fn() }),
}));

// SeoHead appends " | Solidev Books" itself, so a page must pass the bare title.
const SRC = path.join(__dirname, '..', '..');
const listSources = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : listSources(full);
    return /\.(jsx?|tsx?)$/.test(entry.name) ? [full] : [];
  });

describe('page titles', () => {
  it('the Privacy page reads "Privacy Policy | Solidev Books"', () => {
    const Privacy = require('../../pages/Privacy').default;
    mockSeoProps.length = 0;
    render(
      <MemoryRouter>
        <Privacy />
      </MemoryRouter>
    );
    expect(mockSeoProps[0].title).toBe('Privacy Policy');
    expect(`${mockSeoProps[0].title} | ${SITE_CONFIG.siteName}`).toBe('Privacy Policy | Solidev Books');
  });

  it('no page passes the brand name to SeoHead itself', () => {
    const offenders = listSources(SRC).flatMap((file) => {
      const text = fs.readFileSync(file, 'utf8');
      return (text.match(/<SeoHead[\s\S]*?\/>/g) || [])
        .map((tag) => (tag.match(/title=\{?[^\n]*/) || [''])[0])
        .filter((line) => line.includes(SITE_CONFIG.siteName))
        .map((line) => `${path.relative(SRC, file)}: ${line.trim()}`);
    });
    expect(offenders).toEqual([]);
  });
});

// The live routes: <RouteSeoManager /> sits next to <Routes> in routes.js and
// /login and /signup render through DemoAwareLogin / DemoAwareSignup.
describe('page titles through the real layout path', () => {
  const RouteSeoManager = require('../../seo/RouteSeoManager').default;
  const { DemoAwareLogin, DemoAwareSignup } = require('../../components/DemoAwareRoutes');
  const ForgotPassword = require('../../pages/ForgotPassword').default;
  const CustomerLogin = require('../../components/CustomerLogin').default;

  it.each([
    ['/login', 'Sign In to Invoice Management | Solidev Books'],
    ['/signup', 'Create Account | Sign Up for Invoice Management | Solidev Books'],
    ['/forgot-password', 'Forgot Password | Reset Your Account | Solidev Books'],
    ['/customer/login', 'Customer Portal | View Your Invoices | Solidev Books'],
  ])('%s has one <title>, with the brand once: "%s"', async (pathname, expected) => {
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={[pathname]}>
          <RouteSeoManager />
          <Routes>
            <Route path="/login" element={<DemoAwareLogin />} />
            <Route path="/signup" element={<DemoAwareSignup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/customer/login" element={<CustomerLogin />} />
          </Routes>
        </MemoryRouter>
      </HelmetProvider>
    );

    await waitFor(() => expect(document.title).toBe(expected));
    // <title> lives in <head>, which Testing Library queries do not reach.
    // eslint-disable-next-line testing-library/no-node-access
    const titles = Array.from(document.querySelectorAll('title')).map((node) => node.textContent);
    expect(titles).toEqual([expected]);
    expect(document.title.split(SITE_CONFIG.siteName)).toHaveLength(2);
  });
});
