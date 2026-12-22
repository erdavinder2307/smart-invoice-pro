/**
 * Keeps secret links out of Google Analytics.
 *
 * Password-reset and customer invoice links carry their secret in the path;
 * email links (verify, invite) carry it as ?token=. Google adds the full page
 * address to every event by itself, so we always pass a cleaned one instead.
 */

const SECRET_PATH = /^\/(reset-password|portal\/invoice)\/[^/]+/i;

// Campaign parameters are the only part of the query that is kept.
const CAMPAIGN_PARAM = /^(utm_\w+|gclid|gbraid|wbraid)$/i;

/** True when the address of this page contains a secret. */
export const hasSecretInUrl = ({ pathname = '', search = '' }) =>
  SECRET_PATH.test(pathname) || new URLSearchParams(search).has('token');

/** Address without secrets: no hash, only campaign parameters. '' when unreadable. */
export const safeUrl = (href) => {
  let url;
  try {
    url = new URL(href);
  } catch (e) {
    return '';
  }
  const path = url.pathname.replace(SECRET_PATH, '/$1/:token');
  const kept = new URLSearchParams([...url.searchParams].filter(([name]) => CAMPAIGN_PARAM.test(name)));
  const query = kept.toString();
  return `${url.origin}${path}${query ? `?${query}` : ''}`;
};

/** Page address and referrer to send with every event. */
export const safePageParams = () => ({
  page_location: safeUrl(window.location.href),
  page_referrer: safeUrl(document.referrer),
});
