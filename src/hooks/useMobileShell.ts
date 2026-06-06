import { useEffect, useState } from 'react';

const SHELL_MAX_WIDTH = 1023;

function isNativeShell(): boolean {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('rt-native');
}

/** true en celular/tablet estrecho o en APK/Capacitor (siempre chrome móvil). */
export function useMobileShell(): boolean {
  const query = `(max-width: ${SHELL_MAX_WIDTH}px)`;
  const [viewportMobile, setViewportMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false,
  );
  const [native, setNative] = useState(isNativeShell);

  useEffect(() => {
    const mq = window.matchMedia(query);
    const sync = () => {
      setViewportMobile(mq.matches);
      setNative(isNativeShell());
      const mobile = mq.matches || isNativeShell();
      document.documentElement.classList.toggle('rt-mobile-shell', mobile);
      document.documentElement.dataset.shell = mobile ? 'mobile' : 'desktop';
    };
    sync();
    mq.addEventListener('change', sync);

    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => {
      mq.removeEventListener('change', sync);
      obs.disconnect();
    };
  }, [query]);

  return viewportMobile || native;
}
