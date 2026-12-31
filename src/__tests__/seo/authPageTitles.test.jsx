import React from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import RouteSeoManager from '../../seo/RouteSeoManager';
import { DemoAwareLogin, DemoAwareSignup } from '../../components/DemoAwareRoutes';
import ForgotPassword from '../../pages/ForgotPassword';
import CustomerLogin from '../../components/CustomerLogin';

jest.mock('../../components/Layout/Header', () => () => null);
jest.mock('../../components/Layout/Footer', () => () => null);
jest.mock('../../context/AuthContext', () => ({ useAuth: () => ({ login: () => {}, register: () => {} }) }));

describe('sign-in page titles', () => {
  it.each(['/login', '/signup', '/forgot-password', '/customer/login'])('%s has one title, with the site name once', (path) => {
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={[path]}>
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
    const titles = [...document.head.querySelectorAll('title')].map((tag) => tag.textContent);
    expect(titles).toHaveLength(1);
    expect(titles[0]).not.toContain('Application Portal');
    expect(titles[0].split('Solidev Books')).toHaveLength(2);
  });
});
