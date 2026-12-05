import React, { useEffect, useState } from 'react';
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
 */
const CookieConsent = () => {
  const [consent, setConsentState] = useState(getConsent);

  useEffect(() => onConsentChange(setConsentState), []);

  if (!isAnalyticsConfigured() || consent) return null;

  return (
    <Paper
      component="section"
      role="region"
      aria-label="Cookie notice"
      elevation={6}
      sx={{
        position: 'fixed',
        left: { xs: 8, sm: 16 },
        right: { xs: 8, sm: 'auto' },
        bottom: { xs: 8, sm: 16 },
        maxWidth: { sm: 480 },
        zIndex: (theme) => theme.zIndex.snackbar,
        p: { xs: 1.5, sm: 2 },
        borderRadius: 2,
      }}
    >
      <Typography variant="body2" sx={{ mb: 1.5 }}>
        We use cookies for sign-in and, if you allow it, Google Analytics to count visits. Read our{' '}
        <Link component={RouterLink} to="/privacy">
          Privacy Policy
        </Link>
        .
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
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
