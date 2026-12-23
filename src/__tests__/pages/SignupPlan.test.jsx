import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Signup from '../../pages/Signup';

jest.mock('../../components/Layout/Header', () => () => null);
jest.mock('../../components/Layout/Footer', () => () => null);
jest.mock('../../seo/SeoHead', () => () => null);
jest.mock('../../context/AuthContext', () => ({ useAuth: () => ({ register: () => {} }) }));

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
});
