import React, { useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import SeoHead from './SeoHead';
import { hasPageSeo, subscribePageSeo } from './pageSeoStore';

/** General tags for routes whose page does not render its own SeoHead. */
const RouteSeoManager = () => {
  const location = useLocation();

  if (useSyncExternalStore(subscribePageSeo, hasPageSeo)) {
    return null;
  }

  // The demo site's home page has no tags of its own.
  if (location.pathname === '/') {
    return <SeoHead isFallback />;
  }

  return (
    <SeoHead
      isFallback
      title="Application Portal"
      description="Authenticated application routes for Solidev Books users."
      canonicalPath={location.pathname}
      robots="noindex,nofollow"
    />
  );
};

export default RouteSeoManager;
