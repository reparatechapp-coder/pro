import { Capacitor } from '@capacitor/core';
import { SystemBars, SystemBarsStyle } from '@capacitor/core';

/** Marca el shell nativo y alinea iconos de status bar con el header oscuro. */
export function initNativeShell(): void {
  if (!Capacitor.isNativePlatform()) return;

  document.documentElement.classList.add('rt-native');

  void SystemBars.setStyle({ style: SystemBarsStyle.Light }).catch(() => {
    /* plugin opcional en web preview */
  });
}
