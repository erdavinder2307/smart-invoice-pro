import React, { useEffect, useRef, useState } from 'react';
import { Box, Button, Link, Paper, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import {
  CONSENT_DENIED,
  CONSENT_GRANTED,
  getConsent,
  isAnalyticsConfigured,
  onConsentChange,
  setConsent,
} from '../services/analyticsConsent';

/**
 * Small, non-blocking cookie notice. Shown only when Google Analytics is
 * configured for this build and the visitor has not chosen yet. Analytics
 * starts only after "Accept analytics".
 *
 * It sits in the page flow (PublicLayout, AppLayout), not on top of the page, so
 * it can never cover a button on a small window or phone.
 */
const CookieConsent = () => {
  const [consent, setConsentState] = useState(getConsent);
  const [reopenCount, setReopenCount] = useState(0);
  const noticeRef = useRef(null);

  useEffect(
    () =>
      onConsentChange((value) => {
        setConsentState(value);
        if (!value) setReopenCount((count) => count + 1);
      }),
    []
  );

  // "Cookie settings" is far down the Privacy page: bring the notice into view.
  useEffect(() => {
    if (reopenCount) noticeRef.current?.focus();
  }, [reopenCount]);

  if (!isAnalyticsConfigured() || consent) return null;

  return (
    <Paper
      ref={noticeRef}
      component="section"
      role="region"
      aria-label="Cookie notice"
      tabIndex={-1}
      square
      elevation={0}
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'flex-start', sm: 'center' },
        justifyContent: 'center',
        gap: { xs: 1, sm: 2 },
        px: 2,
        py: 1,
        borderBottom: 1,
        borderColor: 'divider',
        outline: 'none',
      }}
    >
      <Typography variant="body2">
        We use cookies for sign-in and, if you allow it, Google Analytics to count visits. Read our{' '}
        <Link component={RouterLink} to="/privacy">
          Privacy Policy
        </Link>
        .
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>
        <Button variant="outlined" size="small" onClick={() => setConsent(CONSENT_GRANTED)}>
          Accept analytics
        </Button>
        <Button variant="outlined" size="small" onClick={() => setConsent(CONSENT_DENIED)}>
          Decline
        </Button>
      </Box>
    </Paper>
  );
};

export default CookieConsent;
