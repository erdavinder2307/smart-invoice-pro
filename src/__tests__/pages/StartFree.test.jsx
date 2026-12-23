import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Home from '../../pages/Home';
import About from '../../pages/About';
import Features from '../../pages/Features';

jest.mock('../../components/Layout/Header', () => () => null);
jest.mock('../../components/Layout/Footer', () => () => null);

const PAGES = [
  ['Home', Home, /^(Start Free|Get Started Today)$/],
  ['About', About, /^Start Free$/],
  ['Features', Features, /^(Start Operating in One System|Start Unified Workflow Setup)$/],
];

describe('public trial buttons', () => {
  beforeEach(() => {
    // CRA resets mocks between tests, so restore matchMedia (used by MUI useMediaQuery).
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
      })),
    });
  });

  it.each(PAGES)('%s: both open the sign-up page', (_name, Page, label) => {
    [0, 1].forEach((index) => {
      const { unmount } = render(
        <HelmetProvider>
          <MemoryRouter>
            <Routes>
              <Route path="/" element={<Page />} />
              <Route path="/signup" element={<p>sign-up page</p>} />
            </Routes>
          </MemoryRouter>
        </HelmetProvider>
      );
      const buttons = screen.getAllByRole('button', { name: label });
      expect(buttons).toHaveLength(2);
      fireEvent.click(buttons[index]);
      expect(screen.getByText('sign-up page')).toBeInTheDocument();
      unmount();
    });
  });

  it('Home promises the free trial, not "Cancel anytime"', () => {
    render(
      <HelmetProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </HelmetProvider>
    );
    expect(screen.getByText('30-day free trial')).toBeInTheDocument();
    expect(screen.getByText('No card needed')).toBeInTheDocument();
    expect(screen.queryByText('Cancel anytime')).not.toBeInTheDocument();
  });
});
