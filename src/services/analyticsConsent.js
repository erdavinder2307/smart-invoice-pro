/**
 * Analytics consent (cookie notice choice).
 *
 * Google Analytics (Firebase Analytics) is only started after the visitor
 * accepts it in the cookie notice. The choice is kept in localStorage.
 */

export const CONSENT_KEY = 'sb_analytics_consent';
export const CONSENT_GRANTED = 'granted';
export const CONSENT_DENIED = 'denied';
export const CONSENT_CHANGE_EVENT = 'sb:analytics-consent-change';

/** Analytics is only possible when a measurement id was set at build time. */
export const isAnalyticsConfigured = () => Boolean(process.env.REACT_APP_FIREBASE_MEASUREMENT_ID);

/** Returns 'granted', 'denied' or null when the visitor has not chosen yet. */
export const getConsent = () => {
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === CONSENT_GRANTED || value === CONSENT_DENIED ? value : null;
  } catch (e) {
    return null;
  }
};

export const hasAnalyticsConsent = () => getConsent() === CONSENT_GRANTED;

const notify = (value) => {
  try {
    window.dispatchEvent(new CustomEvent(CONSENT_CHANGE_EVENT, { detail: value }));
  } catch (e) {
    // ignore (very old browsers)
  }
};

export const setConsent = (value) => {
  if (value !== CONSENT_GRANTED && value !== CONSENT_DENIED) return;
  try {
    window.localStorage.setItem(CONSENT_KEY, value);
  } catch (e) {
    // storage blocked: the choice lasts only for this page
  }
  notify(value);
};

/** Forget the choice so the cookie notice shows again ("Cookie settings"). */
export const clearConsent = () => {
  try {
    window.localStorage.removeItem(CONSENT_KEY);
  } catch (e) {
    // ignore
  }
  notify(null);
};

/** Subscribe to consent changes. Returns an unsubscribe function. */
export const onConsentChange = (callback) => {
  const handler = (event) => callback(event.detail ?? null);
  window.addEventListener(CONSENT_CHANGE_EVENT, handler);
  return () => window.removeEventListener(CONSENT_CHANGE_EVENT, handler);
};
