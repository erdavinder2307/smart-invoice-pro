import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LEGAL_LAST_UPDATED } from '../../components/Layout/LegalPage';
import Terms from '../../pages/Terms';
import { LEGAL_ENTITY } from '../../config/legalEntity';
import { TRIAL_DAYS } from '../../config/plans';

jest.mock('../../components/Layout/Header', () => () => null);
jest.mock('../../components/Layout/Footer', () => () => null);
jest.mock('../../seo/SeoHead', () => () => null);

describe('Terms', () => {
  const renderPage = () =>
    render(
      <MemoryRouter>
        <Terms />
      </MemoryRouter>
    );

  it('is dated and names the Indian company as the seller', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Terms of Service' })).toBeInTheDocument();
    expect(screen.getByText(`Last updated: ${LEGAL_LAST_UPDATED}`)).toBeInTheDocument();
    expect(screen.queryByText(/draft|pending legal review/i)).not.toBeInTheDocument();
    expect(screen.getByText(new RegExp(`CIN ${LEGAL_ENTITY.cin}, GSTIN ${LEGAL_ENTITY.gstin}`))).toBeInTheDocument();
  });

  it('uses Indian law and Mohali courts, not the old US terms', () => {
    renderPage();
    expect(screen.getByText(/governed by the laws of India/)).toBeInTheDocument();
    expect(screen.getByText(/courts at Mohali \(SAS Nagar\), Punjab/)).toBeInTheDocument();
    expect(screen.queryByText(/California/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Solidev Books Inc/)).not.toBeInTheDocument();
  });

  it('covers trial, GST, refunds, privacy and pricing with links', () => {
    renderPage();
    expect(screen.getByText(new RegExp(`${TRIAL_DAYS}-day free trial`))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'pricing page' })).toHaveAttribute('href', '/pricing');
    expect(screen.getByRole('link', { name: 'refund and cancellation policy' })).toHaveAttribute('href', '/refund');
    expect(screen.getAllByRole('link', { name: 'privacy policy' })[0]).toHaveAttribute('href', '/privacy');
  });

  it('tells people what to export before they leave, and what we keep', () => {
    renderPage();
    expect(
      screen.getByText(
        'You can export your data at any time. If you delete your account in the app, deletion starts at once, so export what you need first. If your account is cancelled or closed in any other way, you have 30 days to export your data, and then we delete it from the live service. Backups are deleted when they expire. We keep an activity log for security, and records we must keep by law (for example the tax invoices we issued to you).'
      )
    ).toBeInTheDocument();
  });
});
