// Counts the pages on screen that set their own SEO tags, so that
// RouteSeoManager adds its general ones only when no page does. React does not
// merge head tags: two sets would both end up in the page.
let count = 0;
const listeners = new Set();
const change = (by) => {
  count += by;
  listeners.forEach((listener) => listener());
};

export const registerPageSeo = () => {
  change(1);
  return () => change(-1);
};

export const subscribePageSeo = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const hasPageSeo = () => count > 0;
