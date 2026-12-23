import { initializeApp } from 'firebase/app';
import {
  initializeAnalytics,
  isSupported as isAnalyticsSupported,
  logEvent,
  setAnalyticsCollectionEnabled,
  setDefaultEventParameters,
} from 'firebase/analytics';
import { getMessaging, onMessage } from 'firebase/messaging';
import { hasAnalyticsConsent, isAnalyticsConfigured, onConsentChange } from '../services/analyticsConsent';
import { hasSecretInUrl, safePageParams } from '../services/analyticsUrl';

/**
 * Firebase Configuration
 * Get these values from Firebase Console: Project Settings > General
 *
 * Steps to configure:
 * 1. Go to https://console.firebase.google.com
 * 2. Select project "solidevbooks"
 * 3. Go to Project Settings (gear icon)
 * 4. Copy the config object
 * 5. Fill in the environment variables in .env file
 */

const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID,
};

// Initialize Firebase
let app;
// Analytics is NOT started at load: it sets Google Analytics cookies, so it is
// created lazily by getAnalyticsInstance() only after the visitor accepts it
// in the cookie notice (see services/analyticsConsent.js).
let analytics;
let analyticsPromise;
let messaging;

try {
  app = initializeApp(firebaseConfig);

  // Initialize Cloud Messaging for push notifications
  if ('serviceWorker' in navigator) {
    try {
      messaging = getMessaging(app);

      // Handle foreground messages
      onMessage(messaging, (payload) => {
        console.log('Foreground message received: ', payload);
        // Handle notification in foreground if needed
      });
    } catch (error) {
      console.warn('Messaging initialization skipped:', error.message);
    }
  }
} catch (error) {
  console.error('Firebase initialization error:', error);
}

/**
 * Call after every page change. Google also records some events by itself
 * (scrolls, time on page), so collection is off on pages with a secret link
 * and those events get the cleaned address everywhere else.
 */
const updateAnalyticsForPage = () => {
  if (!analytics) return;
  try {
    setAnalyticsCollectionEnabled(analytics, hasAnalyticsConsent() && !hasSecretInUrl(window.location));
    setDefaultEventParameters(safePageParams());
  } catch (error) {
    console.warn('Analytics update failed:', error?.message);
  }
};

/**
 * Returns a Promise of the Analytics instance, or null when analytics is not
 * configured, not consented to, or not supported by the browser.
 */
const getAnalyticsInstance = () => {
  if (!app || !isAnalyticsConfigured() || !hasAnalyticsConsent()) {
    return Promise.resolve(null);
  }
  if (analytics) return Promise.resolve(analytics);
  if (!analyticsPromise) {
    analyticsPromise = isAnalyticsSupported()
      .then((supported) => {
        if (!supported) return null;
        // usePageTracking sends page_view itself, so the automatic one is off.
        setDefaultEventParameters(safePageParams());
        analytics = initializeAnalytics(app, { config: { send_page_view: false } });
        updateAnalyticsForPage();
        return analytics;
      })
      .catch((error) => {
        console.warn('Analytics initialization skipped:', error?.message);
        analyticsPromise = undefined;
        return null;
      });
  }
  return analyticsPromise;
};

// If the visitor changes their choice later, turn collection off (or back on)
// for an instance that already exists.
onConsentChange(() => updateAnalyticsForPage());

export { app, analytics, messaging, getAnalyticsInstance, updateAnalyticsForPage };
export { logEvent };
