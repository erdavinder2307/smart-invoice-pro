import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LEGAL_LAST_UPDATED } from '../../components/Layout/LegalPage';
import Privacy, { GRIEVANCE_OFFICER, PROCESSORS } from '../../pages/Privacy';

jest.mock('../../components/Layout/Header', () => () => null);
jest.mock('../../components/Layout/Footer', () => () => null);
jest.mock('../../seo/SeoHead', () => () => null);

describe('Privacy', () => {
  const renderPage = () =>
    render(
      <MemoryRouter>
        <Privacy />
      </MemoryRouter>
    );

  it('is a dated DPDP Act policy, not the old GDPR/CCPA text', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeInTheDocument();
    expect(screen.getByText(`Last updated: ${LEGAL_LAST_UPDATED}`)).toBeInTheDocument();
    expect(screen.queryByText(/draft|pending legal review/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Digital Personal Data Protection Act, 2023/)).toBeInTheDocument();
    expect(screen.queryByText(/GDPR|CCPA|California/)).not.toBeInTheDocument();
  });

  it('names the grievance officer with response times', () => {
    renderPage();
    expect(screen.getByText(new RegExp(`${GRIEVANCE_OFFICER.name}, Grievance Officer`))).toBeInTheDocument();
    expect(screen.getByText(/within 24 hours and resolve it within 15 days/)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: GRIEVANCE_OFFICER.email })[0]).toHaveAttribute('href', `mailto:${GRIEVANCE_OFFICER.email}`);
  });

  it('lists every processor and the India data region', () => {
    renderPage();
    PROCESSORS.forEach((p) => expect(screen.getByText(new RegExp(`^${p.name}:`))).toBeInTheDocument());
    expect(screen.getByText(/Microsoft Azure in the Central India region/)).toBeInTheDocument();
  });

  it('explains that analytics is used only with cookie consent, with a way to change it', () => {
    localStorage.setItem('sb_analytics_consent', 'granted');
    renderPage();
    expect(screen.getByText(/We use Google Analytics \(through Google Firebase\) only if you accept it in the cookie notice/)).toBeInTheDocument();
    expect(screen.getByText(/We do not send your name or email in these events/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cookie settings' }));
    expect(localStorage.getItem('sb_analytics_consent')).toBeNull();
  });

  it('says what is deleted with an account and what is kept', () => {
    renderPage();
    expect(screen.getByText(/logins of the other people in it are deleted too/)).toBeInTheDocument();
    expect(screen.getByText(/Your own login is always deleted/)).toBeInTheDocument();
    expect(screen.getByText(/keep an activity log for security, also after an account is deleted/)).toBeInTheDocument();
    expect(screen.getByText(/closed in any other way, you have 30 days/)).toBeInTheDocument();
  });
});
