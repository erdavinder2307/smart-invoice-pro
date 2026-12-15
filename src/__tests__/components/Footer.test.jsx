import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Footer from '../../components/Layout/Footer';

describe('Footer', () => {
  beforeEach(() => {
    // CRA resets mocks between tests, so re-stub matchMedia (the Footer uses useMediaQuery).
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });
  });

  const renderFooter = () =>
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );

  it('has no Documentation link while docs.solidevbooks.com does not exist', () => {
    renderFooter();
    expect(screen.queryByRole('link', { name: /documentation/i })).not.toBeInTheDocument();
    screen.getAllByRole('link').forEach((link) => {
      expect(link.getAttribute('href') || '').not.toMatch(/docs\.solidevbooks\.com/);
    });
  });

  it('keeps the other Product links', () => {
    renderFooter();
    expect(screen.getByRole('link', { name: 'Customer Portal' })).toHaveAttribute('href', '/customer/login');
    expect(screen.getByRole('link', { name: 'Contact Support' })).toHaveAttribute('href', '/contact');
  });
});
