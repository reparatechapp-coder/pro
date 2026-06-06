import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { formatFirestoreError } from '../../lib/authErrors';
import { ReparaTechBrand } from '../brand/ReparaTechBrand';

export function VerifyEmailPage() {
  const { authUser, resendVerificationEmail, refreshEmailVerification, signOut } = useAuth();
  const email = authUser?.email ?? '';
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function resend() {
    setErr('');
    setMsg('');
    setBusy(true);
    try {
      await resendVerificationEmail();
      setMsg('Correo reenviado. Revisa bandeja de entrada y spam.');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'No se pudo reenviar');
    } finally {
      setBusy(false);
    }
  }

  async function checkVerified() {
    setErr('');
    setMsg('');
    setBusy(true);
    try {
      const ok = await refreshEmailVerification();
      if (ok) setMsg('¡Correo verificado! Entrando…');
      else setErr('Aún no aparece como verificado. Abre el enlace del correo y vuelve a pulsar «Ya verifiqué».');
    } catch (e) {
      setErr(formatFirestoreError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-screen__bg" aria-hidden="true">
        <div className="login-screen__aurora" />
        <div className="login-screen__grid" />
      </div>

      <div className="login-screen__inner login-screen__inner--center">
        <main className="login-main login-main--narrow">
          <div className="login-card">
            <div className="login-card__brand-mobile">
              <ReparaTechBrand size="lg" variant="dark" />
            </div>

            <div className="login-card__head">
              <h1 className="login-card__title">Verifica tu correo</h1>
              <p className="login-card__sub">
                Enviamos un enlace de confirmación a{' '}
                <strong className="login-verify-email">{email}</strong>. Así confirmamos que el correo es real antes
                de activar tu taller.
              </p>
            </div>

            <div className="login-verify-steps">
              <p>1. Abre el correo de ReparaTech / Firebase.</p>
              <p>2. Pulsa el enlace «Verificar correo electrónico».</p>
              <p>3. Vuelve aquí y toca «Ya verifiqué».</p>
            </div>

            {msg && <p className="login-verify-ok" role="status">{msg}</p>}
            {err && <p className="login-error" role="alert">{err}</p>}

            <div className="login-form-stack">
              <button type="button" className="rt-btn-primary w-full" disabled={busy} onClick={checkVerified}>
                {busy ? 'Comprobando…' : 'Ya verifiqué mi correo'}
              </button>
              <button type="button" className="rt-btn-ghost w-full" disabled={busy} onClick={resend}>
                Reenviar correo de verificación
              </button>
              <button type="button" className="login-verify-signout" disabled={busy} onClick={() => void signOut()}>
                Usar otra cuenta
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
