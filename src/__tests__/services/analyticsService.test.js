const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const loadAnalyticsService = ({ analyticsValue = { app: 'mock-analytics' }, logEventImpl } = {}) => {
  const mockLogEvent = jest.fn(logEventImpl);
  let service;

  jest.isolateModules(() => {
    jest.doMock('../../config/firebase', () => ({
      getAnalyticsInstance: jest.fn(() => Promise.resolve(analyticsValue)),
      logEvent: mockLogEvent,
    }));

    service = require('../../services/analyticsService').default;
  });

  return { service, mockLogEvent };
};

describe('analyticsService', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    localStorage.setItem('sb_analytics_consent', 'granted');
  });

  afterEach(() => {
    localStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  it.each(['/reset-password/s3cret', '/portal/invoice/s3cret', '/verify-email?token=s3cret'])(
    'sends nothing from %s',
    async (address) => {
      window.history.replaceState(null, '', address);
      const { service, mockLogEvent } = loadAnalyticsService();
      service.trackPageView(window.location.pathname, 'Page');
      service.trackError('Oops', 'failed');
      await flush();
      expect(mockLogEvent).not.toHaveBeenCalled();
    }
  );

  it('sends the page address with campaign parameters only', async () => {
    window.history.replaceState(null, '', '/signup?plan=starter&email=a%40b.co&utm_source=ads&gclid=x1#top');
    const { service, mockLogEvent } = loadAnalyticsService();
    service.trackSignUpStarted();
    await flush();
    expect(mockLogEvent.mock.calls[0][2].page_location).toBe('http://localhost/signup?utm_source=ads&gclid=x1');
  });

  it('tracks all supported events with expected payload shapes', async () => {
    const { service, mockLogEvent } = loadAnalyticsService();

    service.trackPageView('/dashboard', 'Dashboard');
    service.trackSignup('alice');
    service.trackLogin('alice', 'sso');
    service.trackLogout('alice');
    service.trackInvoiceCreated('inv-1', '123.45', 'INR');
    service.trackInvoiceUpdated('inv-1', 'sent');
    service.trackInvoiceSent('inv-1', 'customer@example.com');
    service.trackPaymentRecorded('inv-1', '50.25', 'upi');
    service.trackCustomerCreated('cust-1');
    service.trackProductCreated('prod-1', '19.99');
    service.trackQuoteGenerated('q-1', '1000.00');
    service.trackReportGenerated('profit_loss');
    service.trackExport('pdf', 'invoice');
    service.trackFeatureUsed('bulk_edit', { module: 'products' });
    service.trackError('ValidationError', 'price too high', 'warning');
    service.trackApiError('/api/products', 400, 'bad request');
    service.trackSettingsChanged('theme', 'dark');
    service.trackEvent('custom_event', { source: 'test' });
    await flush();

    expect(mockLogEvent).toHaveBeenCalledTimes(18);

    expect(mockLogEvent).toHaveBeenCalledWith(
      expect.any(Object),
      'page_view',
      expect.objectContaining({
        page_path: '/dashboard',
        page_title: 'Dashboard',
        timestamp: expect.any(String),
      })
    );

    expect(mockLogEvent).toHaveBeenCalledWith(
      expect.any(Object),
      'invoice_created',
      expect.objectContaining({
        invoice_id: 'inv-1',
        amount: 123.45,
        currency: 'INR',
      })
    );

    expect(mockLogEvent).toHaveBeenCalledWith(
      expect.any(Object),
      'payment_recorded',
      expect.objectContaining({
        invoice_id: 'inv-1',
        amount: 50.25,
        payment_method: 'upi',
      })
    );

    expect(mockLogEvent).toHaveBeenCalledWith(
      expect.any(Object),
      'feature_used',
      expect.objectContaining({
        feature_name: 'bulk_edit',
        module: 'products',
      })
    );

    expect(mockLogEvent).toHaveBeenCalledWith(
      expect.any(Object),
      'exception',
      expect.objectContaining({
        description: 'ValidationError: price too high',
        severity: 'warning',
      })
    );

    expect(mockLogEvent).toHaveBeenCalledWith(
      expect.any(Object),
      'settings_changed',
      expect.objectContaining({
        setting_name: 'theme',
      })
    );

    const settingsCall = mockLogEvent.mock.calls.find(([, eventName]) => eventName === 'settings_changed');
    expect(settingsCall[2].newValue).toBeUndefined();

    expect(mockLogEvent).toHaveBeenCalledWith(
      expect.any(Object),
      'custom_event',
      expect.objectContaining({
        source: 'test',
      })
    );
  });

  it('does nothing when analytics is unavailable', async () => {
    const { service, mockLogEvent } = loadAnalyticsService({ analyticsValue: null });

    service.trackLogin('alice');
    service.trackEvent('custom_event', { source: 'test' });
    await flush();

    expect(mockLogEvent).not.toHaveBeenCalled();
  });

  it('is a no-op without cookie consent', async () => {
    localStorage.removeItem('sb_analytics_consent');
    const { service, mockLogEvent } = loadAnalyticsService();

    service.trackPageView('/', 'Home');
    service.trackSignUpStarted();
    service.trackDemoOpened('Sales');
    localStorage.setItem('sb_analytics_consent', 'denied');
    service.trackSignUpCompleted();
    await flush();

    expect(mockLogEvent).not.toHaveBeenCalled();
  });

  it('logs the sign-up and demo events without name or email', async () => {
    const { service, mockLogEvent } = loadAnalyticsService();

    service.trackSignUpStarted();
    service.trackSignup('alice@example.com');
    service.trackDemoOpened('Sales');
    await flush();

    const names = mockLogEvent.mock.calls.map(([, name]) => name);
    expect(names).toEqual(['sign_up_started', 'sign_up_completed', 'demo_opened']);
    expect(mockLogEvent.mock.calls[0][2]).toEqual(expect.objectContaining({ method: 'email' }));
    expect(mockLogEvent.mock.calls[1][2]).toEqual(expect.objectContaining({ method: 'email' }));
    expect(mockLogEvent.mock.calls[2][2]).toEqual(expect.objectContaining({ role: 'Sales' }));
    mockLogEvent.mock.calls.forEach(([, , params]) => {
      expect(params.username).toBeUndefined();
      expect(JSON.stringify(params)).not.toMatch(/alice/);
    });
  });

  it('adds the trial plan to the sign-up events only when one was chosen', async () => {
    const { service, mockLogEvent } = loadAnalyticsService();

    service.trackSignUpStarted('email', 'growth');
    service.trackSignUpCompleted('email', 'growth');
    service.trackSignUpStarted('email', null);
    service.trackSignUpCompleted();
    await flush();

    const params = mockLogEvent.mock.calls.map(([, , p]) => p);
    expect(params[0]).toEqual(expect.objectContaining({ method: 'email', plan: 'growth' }));
    expect(params[1]).toEqual(expect.objectContaining({ method: 'email', plan: 'growth' }));
    expect(params[2]).not.toHaveProperty('plan');
    expect(params[3]).not.toHaveProperty('plan');
  });

  it('does not send email addresses with login, logout or invoice_sent', async () => {
    const { service, mockLogEvent } = loadAnalyticsService();

    service.trackLogin('alice@example.com', 'email');
    service.trackLogout('alice@example.com');
    service.trackInvoiceSent('INV-1', 'bob@example.com');
    await flush();

    const names = mockLogEvent.mock.calls.map(([, name]) => name);
    expect(names).toEqual(['login', 'logout', 'invoice_sent']);
    mockLogEvent.mock.calls.forEach(([, , params]) => {
      expect(JSON.stringify(params)).not.toMatch(/@example\.com/);
    });
  });

  it('swallows logging failures and writes to console.error', async () => {
    const error = new Error('firebase down');
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { service } = loadAnalyticsService({ logEventImpl: () => { throw error; } });

    service.trackApiError('/api/items', 500, 'boom');
    await flush();

    expect(consoleSpy).toHaveBeenCalledWith('Analytics error (api_error):', error);

    consoleSpy.mockRestore();
  });
});
