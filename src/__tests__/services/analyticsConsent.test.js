import {
  CONSENT_KEY,
  clearConsent,
  getConsent,
  hasAnalyticsConsent,
  onConsentChange,
  setConsent,
} from '../../services/analyticsConsent';

describe('analyticsConsent', () => {
  afterEach(() => localStorage.clear());

  it('has no choice by default', () => {
    expect(getConsent()).toBeNull();
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it('stores and reads the choice, and notifies listeners', () => {
    const listener = jest.fn();
    const unsubscribe = onConsentChange(listener);

    setConsent('granted');
    expect(localStorage.getItem(CONSENT_KEY)).toBe('granted');
    expect(hasAnalyticsConsent()).toBe(true);

    setConsent('denied');
    expect(getConsent()).toBe('denied');

    clearConsent();
    expect(getConsent()).toBeNull();

    expect(listener.mock.calls.map(([v]) => v)).toEqual(['granted', 'denied', null]);
    unsubscribe();
  });

  it('ignores unknown values', () => {
    setConsent('maybe');
    localStorage.setItem(CONSENT_KEY, 'junk');
    expect(getConsent()).toBeNull();
  });
});

describe('firebase analytics gate', () => {
  const OLD_ENV = process.env;
  let mocks;

  const loadFirebase = () => {
    let firebase;
    mocks = {
      getAnalytics: jest.fn(() => ({ id: 'analytics' })),
      isSupported: jest.fn(() => Promise.resolve(true)),
      setAnalyticsCollectionEnabled: jest.fn(),
    };
    jest.isolateModules(() => {
      jest.doMock('firebase/app', () => ({ initializeApp: jest.fn(() => ({ id: 'app' })) }));
      jest.doMock('firebase/messaging', () => ({ getMessaging: jest.fn(), onMessage: jest.fn() }));
      jest.doMock('firebase/analytics', () => ({ ...mocks, logEvent: jest.fn() }));
      firebase = require('../../config/firebase');
    });
    return firebase;
  };

  beforeEach(() => {
    process.env = { ...OLD_ENV, REACT_APP_FIREBASE_MEASUREMENT_ID: 'G-TEST' };
  });

  afterEach(() => {
    process.env = OLD_ENV;
    localStorage.clear();
  });

  it('does not initialise analytics at load or without consent', async () => {
    const firebase = loadFirebase();
    expect(mocks.getAnalytics).not.toHaveBeenCalled();
    await expect(firebase.getAnalyticsInstance()).resolves.toBeNull();
    expect(mocks.getAnalytics).not.toHaveBeenCalled();
  });

  it('does not initialise analytics without a measurement id, even with consent', async () => {
    delete process.env.REACT_APP_FIREBASE_MEASUREMENT_ID;
    localStorage.setItem('sb_analytics_consent', 'granted');
    const firebase = loadFirebase();
    await expect(firebase.getAnalyticsInstance()).resolves.toBeNull();
    expect(mocks.getAnalytics).not.toHaveBeenCalled();
  });

  it('initialises analytics after consent and stops collection when declined later', async () => {
    const firebase = loadFirebase();
    setConsent('granted');
    await expect(firebase.getAnalyticsInstance()).resolves.toEqual({ id: 'analytics' });
    expect(mocks.getAnalytics).toHaveBeenCalledTimes(1);

    setConsent('denied');
    expect(mocks.setAnalyticsCollectionEnabled).toHaveBeenCalledWith({ id: 'analytics' }, false);
  });
});
