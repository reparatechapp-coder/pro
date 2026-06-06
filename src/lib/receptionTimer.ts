const TIMER_KEY = 'reparatech-reception-timer';

export interface ReceptionTimerState {
  orderId: string;
  startedAt: string;
  finishedAt?: string;
}

export function startReceptionTimer(orderId: string): void {
  const state: ReceptionTimerState = {
    orderId,
    startedAt: new Date().toISOString(),
  };
  localStorage.setItem(TIMER_KEY, JSON.stringify(state));
}

export function finishReceptionTimer(orderId: string): number | null {
  try {
    const raw = localStorage.getItem(TIMER_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw) as ReceptionTimerState;
    if (state.orderId !== orderId) return null;
    const end = new Date();
    const start = new Date(state.startedAt);
    const seconds = Math.max(1, Math.round((end.getTime() - start.getTime()) / 1000));
    state.finishedAt = end.toISOString();
    localStorage.setItem(TIMER_KEY, JSON.stringify(state));
    return seconds;
  } catch {
    return null;
  }
}

export function getActiveReceptionTimer(orderId: string): ReceptionTimerState | null {
  try {
    const raw = localStorage.getItem(TIMER_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw) as ReceptionTimerState;
    if (state.orderId !== orderId || state.finishedAt) return null;
    return state;
  } catch {
    return null;
  }
}

export function elapsedSecondsSince(startedAt: string): number {
  return Math.max(0, Math.round((Date.now() - new Date(startedAt).getTime()) / 1000));
}

/** Formato reloj MM:SS para el cronómetro visible (⏱ 00:42). */
export function formatClock(seconds: number): string {
  const safe = Math.max(0, seconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Umbral de color del cronómetro: normal (<90s), amarillo (90–120s), rojo (>120s). */
export function receptionTimerTone(seconds: number): 'normal' | 'warn' | 'bad' {
  if (seconds > 120) return 'bad';
  if (seconds > 90) return 'warn';
  return 'normal';
}

export function formatReceptionDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} segundos`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m} min ${s} s` : `${m} min`;
}

export function receptionKpiLabel(seconds: number): { label: string; tone: 'great' | 'good' | 'bad' } {
  if (seconds < 90) return { label: 'Excelente', tone: 'great' };
  if (seconds < 120) return { label: 'Muy bueno', tone: 'good' };
  if (seconds <= 180) return { label: 'Aceptable', tone: 'good' };
  return { label: 'Lento — revisar fricción', tone: 'bad' };
}
