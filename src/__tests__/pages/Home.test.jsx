import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Home from '../../pages/Home';

jest.mock('../../components/Layout/Header', () => () => <div />);
jest.mock('../../components/Layout/Footer', () => () => <div />);

const renderPage = () =>
  render(
    <HelmetProvider>
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    </HelmetProvider>
  );

describe('Home landing page', () => {
  beforeEach(() => {
    // CRA resets mocks between tests, so restore matchMedia (used by MUI useMediaQuery).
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

  it('renders the four section titles as h2 headings', () => {
    renderPage();
    const h2s = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(h2s).toEqual([
      'Built for Modern Financial Workflows',
      'Built for Modern Businesses',
      'How Solidev Books Works',
      'Ready to Transform Your Business?',
    ]);
  });

  it('has exactly one primary hero action, labelled "Start Free"', () => {
    renderPage();
    // Contained (primary) buttons on the page: the hero "Start Free" and the closing CTA, nothing else.
    const primaries = screen
      .getAllByRole('button')
      .filter((button) => button.classList.contains('MuiButton-contained'));
    expect(primaries.map((button) => button.textContent)).toEqual(['Start Free', 'Start Free']);

    expect(screen.getByRole('button', { name: 'Take Guided Tour' })).toHaveClass('MuiButton-outlined');

    const workspace = screen.getByRole('button', { name: /Explore Interactive Workspace/ });
    expect(workspace).not.toHaveClass('MuiButton-root');
    expect(workspace).toHaveClass('MuiLink-root');
  });

  it('uses the "Start Free" label for the closing call to action', () => {
    renderPage();
    const startFree = screen.getAllByRole('button', { name: /Start Free/ });
    const closingHeading = screen.getByRole('heading', { level: 2, name: 'Ready to Transform Your Business?' });
    // The last "Start Free" button comes after the closing heading in the document.
    expect(
      closingHeading.compareDocumentPosition(startFree[startFree.length - 1]) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(screen.queryByText('Get Started Today')).not.toBeInTheDocument();
  });
});
