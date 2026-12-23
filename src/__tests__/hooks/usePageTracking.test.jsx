import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Link, MemoryRouter } from 'react-router-dom';
import { usePageTracking } from '../../hooks/usePageTracking';
import { updateAnalyticsForPage } from '../../config/firebase';
import analyticsService from '../../services/analyticsService';

jest.mock('../../config/firebase', () => ({ updateAnalyticsForPage: jest.fn() }));
jest.mock('../../services/analyticsService', () => ({
  __esModule: true,
  default: { trackPageView: jest.fn(), trackInteractiveWorkspaceVisit: jest.fn() },
}));

const Tracker = () => {
  usePageTracking();
  return <Link to="/reset-password/x">reset</Link>;
};

// This call is what stops Google's own events on pages with a secret link.
it('updates analytics for the new page before it is tracked', () => {
  render(
    <MemoryRouter initialEntries={['/login']}>
      <Tracker />
    </MemoryRouter>
  );
  updateAnalyticsForPage.mockClear();
  analyticsService.trackPageView.mockClear();

  fireEvent.click(screen.getByText('reset'));

  expect(updateAnalyticsForPage).toHaveBeenCalledTimes(1);
  expect(analyticsService.trackPageView).toHaveBeenCalledWith('/reset-password/x', 'Reset Password');
  expect(updateAnalyticsForPage.mock.invocationCallOrder[0]).toBeLessThan(
    analyticsService.trackPageView.mock.invocationCallOrder[0]
  );
});
