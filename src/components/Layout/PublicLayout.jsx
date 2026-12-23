import React from 'react';
import { Outlet } from 'react-router-dom';
import CookieConsent from '../CookieConsent';

/** Signed-out pages: the cookie notice sits above the page. */
const PublicLayout = () => (
  <>
    <CookieConsent />
    <Outlet />
  </>
);

export default PublicLayout;
