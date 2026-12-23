import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import AdminRoutes from '../../admin/routes/AdminRoutes';

jest.mock('../../admin/pages/Login', () => () => <p>Admin login</p>);
jest.mock('../../admin/routes/AdminProtectedRoute', () => () => null);

const Address = () => <p data-testid="address">{useLocation().pathname}</p>;

it.each(['/admin', '/admin/unknown', '/admin/unknown/deeper'])('%s opens the admin login', (path) => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Address />
      <Routes>
        <Route path="/admin/*" element={<AdminRoutes />} />
      </Routes>
    </MemoryRouter>
  );
  expect(screen.getByText('Admin login')).toBeInTheDocument();
  expect(screen.getByTestId('address')).toHaveTextContent(/^\/admin\/login$/);
});
