import React from 'react';
import { Link } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import LegalPage from '../components/Layout/LegalPage';
import { clearConsent } from '../services/analyticsConsent';
import { SUPPORT_EMAIL } from './Support';

export const COOKIES_LAST_UPDATED = '23 December 2026';

const Cookies = () => {
  const sections = [
    {
      title: '1. What this page covers',
      paragraphs: [
        'Cookies are small files a website saves in your browser. Solidev Books mostly uses your browser’s local storage, which works in a similar way. This page covers both.',
      ],
    },
    {
      title: '2. Needed for the app to work',
      paragraphs: ['These are always on, because the app cannot work without them:'],
      bullets: [
        'Sign-in: keeps you signed in until you sign out or your session ends.',
        'Your choices: for example language, menu layout, filters, table sorting and recent searches.',
        'Notifications: if you allow them, an ID for this browser so we can send them.',
        'Your cookie choice: remembers whether you accepted or declined analytics.',
      ],
    },
    {
      title: '3. Analytics, only if you accept',
      paragraphs: [
        'If you choose "Accept analytics" in the cookie notice, we use Google Analytics (through Google Firebase) to count visits and see which features are used. Google Analytics then sets its own cookies, whose names start with "_ga". If you decline, or have not chosen yet, we do not start Google Analytics.',
      ],
    },
    {
      title: '4. Payments',
      paragraphs: [
        'When you pay for a plan, the payment window comes from Razorpay, which may set its own cookies. It loads only when you start a payment.',
      ],
    },
    {
      title: '5. Change your choice',
      paragraphs: [
        <>Open <Link component="button" type="button" onClick={clearConsent} sx={{ verticalAlign: 'baseline', fontSize: 'inherit' }}>Cookie settings</Link> to see the cookie notice again. You can also block or delete cookies and site data in your browser settings; you will then be signed out.</>,
      ],
    },
    {
      title: '6. More information',
      paragraphs: [
        <>Our <Link component={RouterLink} to="/privacy">Privacy Policy</Link> explains what personal data we collect and your rights. Questions: <Link href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</Link>.</>,
      ],
    },
  ];

  return (
    <LegalPage
      title="Cookie Policy"
      seoTitle="Cookie Policy"
      seoDescription="Which cookies and browser storage Solidev Books uses, what each is for, and how to change your analytics choice."
      canonicalPath="/cookies"
      lastUpdated={COOKIES_LAST_UPDATED}
      sections={sections}
    />
  );
};

export default Cookies;
