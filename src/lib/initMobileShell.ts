const SHELL_MQ = '(max-width: 1023px)';

/** Marca el shell móvil en <html> antes del primer paint de React. */
export function initMobileShell(): void {
  if (typeof window === 'undefined') return;

  const mq = window.matchMedia(SHELL_MQ);
  const isMobile = () =>
    mq.matches || document.documentElement.classList.contains('rt-native');

  const apply = () => {
    const mobile = isMobile();
    document.documentElement.classList.toggle('rt-mobile-shell', mobile);
    document.documentElement.dataset.shell = mobile ? 'mobile' : 'desktop';
  };

  apply();
  mq.addEventListener('change', apply);
}
