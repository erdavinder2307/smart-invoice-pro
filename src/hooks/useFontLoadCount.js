import { useEffect, useState } from 'react';

/**
 * Counts how often web fonts finished loading while the page is open.
 *
 * A chart axis with `width="auto"` measures its numbers once. A font that arrives later makes them
 * wider and cuts them off. Used as the `key` of the axis, this makes it measure again.
 */
export default function useFontLoadCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const { fonts } = document;
    if (!fonts?.addEventListener) return undefined;
    const onLoaded = () => setCount((current) => current + 1);
    fonts.addEventListener('loadingdone', onLoaded);
    return () => fonts.removeEventListener('loadingdone', onLoaded);
  }, []);

  return count;
}
