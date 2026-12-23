import { logEvent, getAnalyticsInstance } from '../config/firebase';
import { hasAnalyticsConsent } from './analyticsConsent';
import { hasSecretInUrl, safePageParams } from './analyticsUrl';

/**
 * Send one event. A no-op until the visitor accepts analytics in the cookie
 * notice; the Analytics instance is created lazily on the first event after consent.
 * Nothing is sent from a page whose address contains a secret link.
 */
const send = (eventName, params) => {
  if (!hasAnalyticsConsent() || hasSecretInUrl(window.location)) return Promise.resolve();
  const pageParams = safePageParams();
  return Promise.resolve(getAnalyticsInstance())
    .then((instance) => {
      if (!instance) return;
      try {
        logEvent(instance, eventName, { ...params, ...pageParams });
      } catch (error) {
        console.error(`Analytics error (${eventName}):`, error);
      }
    })
    .catch((error) => console.error(`Analytics error (${eventName}):`, error));
};

/**
 * Analytics Service
 * Tracks user interactions, business events, and errors
 * Designed for B2B SaaS invoicing application
 */

const analyticsService = {
  /**
   * Track page view (called on route changes)
   * @param {string} pageName - e.g., '/dashboard', '/invoices', '/login'
   * @param {string} pageTitle - Human-readable page title
   */
  trackPageView: (pageName, pageTitle) => {
    send('page_view', {
      page_path: pageName,
      page_title: pageTitle,
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Sign-up form submitted (funnel start). No name or email is sent.
   * plan: the trial plan picked on the pricing page ('starter' | 'growth'), if any.
   */
  trackSignUpStarted: (method = 'email', plan = null) => {
    send('sign_up_started', {
      method,
      ...(plan ? { plan } : {}),
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Account created successfully. No name or email is sent.
   * plan: the trial plan picked on the pricing page ('starter' | 'growth'), if any.
   */
  trackSignUpCompleted: (method = 'email', plan = null) => {
    send('sign_up_completed', {
      method,
      ...(plan ? { plan } : {}),
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Legacy name kept for existing call sites: logs 'sign_up_completed'.
   * The username argument is accepted but deliberately not sent.
   */
  trackSignup: () => analyticsService.trackSignUpCompleted('email'),

  /**
   * Demo (Interactive Workspace) opened: a sample role was chosen. No PII.
   */
  trackDemoOpened: (role) => {
    send('demo_opened', {
      role: role || 'unknown',
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track user login. The username argument is accepted but not sent
   * (usernames are email addresses; the Privacy page promises none are sent).
   */
  trackLogin: (username, method = 'email') => {
    send('login', {
      method,
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track user logout. The username argument is accepted but not sent.
   */
  trackLogout: () => {
    send('logout', {
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track invoice creation
   */
  trackInvoiceCreated: (invoiceId, amount, currency = 'USD') => {
    send('invoice_created', {
      invoice_id: invoiceId,
      amount: parseFloat(amount),
      currency,
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track invoice update
   */
  trackInvoiceUpdated: (invoiceId, status) => {
    send('invoice_updated', {
      invoice_id: invoiceId,
      status,
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track invoice sent to customer. The recipient's email is not sent.
   */
  trackInvoiceSent: (invoiceId) => {
    send('invoice_sent', {
      invoice_id: invoiceId,
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track payment recorded
   */
  trackPaymentRecorded: (invoiceId, amount, paymentMethod = 'bank_transfer') => {
    send('payment_recorded', {
      invoice_id: invoiceId,
      amount: parseFloat(amount),
      payment_method: paymentMethod,
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track customer created
   */
  trackCustomerCreated: (customerId) => {
    send('customer_created', {
      customer_id: customerId,
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track product created
   */
  trackProductCreated: (productId, price) => {
    send('product_created', {
      product_id: productId,
      price: parseFloat(price),
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track quote generated
   */
  trackQuoteGenerated: (quoteId, amount) => {
    send('quote_generated', {
      quote_id: quoteId,
      amount: parseFloat(amount),
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track report generated
   */
  trackReportGenerated: (reportType) => {
    send('report_generated', {
      report_type: reportType, // e.g., 'profit_loss', 'balance_sheet', 'aging'
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track export action
   */
  trackExport: (fileType, resourceType) => {
    send('export', {
      file_type: fileType, // e.g., 'pdf', 'xlsx', 'csv'
      resource_type: resourceType, // e.g., 'invoice', 'payment', 'report'
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track feature usage
   */
  trackFeatureUsed: (featureName, metadata = {}) => {
    send('feature_used', {
      feature_name: featureName,
      ...metadata,
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track error/exception
   */
  trackError: (errorName, errorMessage, severity = 'error') => {
    send('exception', {
      description: `${errorName}: ${errorMessage}`,
      severity,
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track API error
   */
  trackApiError: (endpoint, statusCode, errorMessage) => {
    send('api_error', {
      endpoint,
      status_code: statusCode,
      error_message: errorMessage,
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track settings changed
   */
  trackSettingsChanged: (settingName, newValue) => {
    send('settings_changed', {
      setting_name: settingName,
      // Don't log sensitive values, just the fact it changed
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Interactive Workspace — role selected (no PII)
   */
  trackInteractiveWorkspaceStart: (role, method = 'demo_login') => {
    send('interactive_workspace_start', {
      role: role || 'unknown',
      method,
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Interactive Workspace — module/page visit for lead qualification
   */
  trackInteractiveWorkspaceVisit: (module, path) => {
    send('interactive_workspace_visit', {
      module: module || 'unknown',
      page_path: path || '',
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Track custom event
   */
  trackEvent: (eventName, eventData = {}) => {
    send(eventName, {
      ...eventData,
      timestamp: new Date().toISOString(),
    });
  },
};

export default analyticsService;
