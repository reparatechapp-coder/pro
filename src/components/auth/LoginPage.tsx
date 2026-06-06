import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { isFirebaseConfigured } from '../../lib/firebase';
import { DEFAULT_PROFILE_ID, getLoginSectorIconSrc, PROFILES } from '../../profiles';
import { formatLoginError } from '../../lib/authErrors';
import { ReparaTechBrand } from '../brand/ReparaTechBrand';
import { PRIVACY_POLICY_URL } from '../../lib/legalUrls';

type LoginView = 'ingresar' | 'registrar' | 'demo';
type RegisterMode = 'taller' | 'invitacion';

function LoginCtaChevron() {
  return (
    <span className="login-cta__chev" aria-hidden="true">
      <svg viewBox="0 0 16 16" fill="none">
        <path
          d="M6 4.5 9.5 8 6 11.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

const VIEW_ITEMS: { id: LoginView; label: string; short: string }[] = [
  { id: 'ingresar', label: 'Ingresar', short: 'Entrar' },
  { id: 'registrar', label: 'Registrar', short: 'Crear' },
  { id: 'demo', label: 'Demo', short: 'Demo' },
];

const WELCOME_COPY: Record<
  LoginView,
  { kicker: string; title: string; accent?: string; sub: string; perks: string[] }
> = {
  ingresar: {
    kicker: 'Acceso al taller',
    title: 'Bienvenido',
    accent: 'de vuelta',
    sub: 'Ingresa para gestionar recepciones, diagnósticos y entregas en un solo flujo.',
    perks: [
      'Recepción con fotos, video y firma',
      'Diagnóstico y presupuesto al cliente',
      'Portal para aprobar y hacer seguimiento',
      'Inventario, cobros y tablero del taller',
    ],
  },
  registrar: {
    kicker: 'Empieza hoy',
    title: 'Crea',
    accent: 'tu taller',
    sub: 'Registra tu negocio y empieza a recibir equipos en minutos, con tu sector configurado.',
    perks: [
      'Cuenta para dueño, admin y equipo',
      'Clientes, equipos y órdenes unificados',
      'Sector adaptado a tu tipo de negocio',
      'Listo para recibir el primer equipo hoy',
    ],
  },
  demo: {
    kicker: 'Sin registro',
    title: 'Explora',
    accent: 'en demo',
    sub: 'Prueba el flujo completo sin cuenta. Los datos quedan solo en este dispositivo.',
    perks: [
      'Recepción, diagnóstico y entrega completos',
      'Electrónica, vehículos o garantías',
      'Sin registro: datos en este dispositivo',
      'Cambia de sector cuando quieras',
    ],
  },
};

export function LoginPage() {
  const { signIn, signUp, signInDemo } = useAuth();
  const [view, setView] = useState<LoginView>('ingresar');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [orgName, setOrgName] = useState('Mi taller');
  const [sector, setSector] = useState<string>(DEFAULT_PROFILE_ID);
  const [registerMode, setRegisterMode] = useState<RegisterMode>('taller');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const selectedProfile = PROFILES.find((p) => p.id === sector) ?? PROFILES[0];
  const welcome = WELCOME_COPY[view];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (view === 'ingresar') await signIn(email, password);
      else if (view === 'registrar') {
        await signUp(
          email,
          password,
          name,
          registerMode === 'taller' ? orgName : '',
          sector,
          registerMode === 'invitacion' ? inviteCode : undefined,
        );
      }
    } catch (err) {
      setError(formatLoginError(err));
    } finally {
      setBusy(false);
    }
  }

  async function enterDemo() {
    setError('');
    setBusy(true);
    try {
      await signInDemo(sector);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  const sectorPicker = (variant: 'compact' | 'demo') => (
    <div className={variant === 'demo' ? 'login-demo-profiles' : 'login-sector-block'}>
      {variant === 'compact' && <p className="login-sector-label">Sector del taller</p>}
      {variant === 'demo' && (
        <div className="login-demo-profiles__head">
          <p className="login-demo-profiles__title">Elige la versión demo</p>
          <p className="login-demo-profiles__sub">
            Cada perfil adapta campos, estados y diagnóstico a un tipo de negocio.
          </p>
        </div>
      )}
      <div className={variant === 'demo' ? 'login-demo-profiles__grid' : 'login-sector-grid'}>
        {PROFILES.map((p) => {
          const on = p.id === sector;
          const iconSrc = getLoginSectorIconSrc(p.id);
          const cls =
            variant === 'demo'
              ? `login-demo-profile${on ? ' login-demo-profile--on' : ''}`
              : `login-sector-tile${on ? ' login-sector-tile--on' : ''}`;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSector(p.id)}
              className={cls}
              aria-pressed={on}
            >
              <span
                className={
                  variant === 'demo'
                    ? `login-demo-profile__ico${iconSrc ? ' login-demo-profile__ico--img' : ''}`
                    : `login-sector-tile__ico${iconSrc ? ' login-sector-tile__ico--img' : ''}`
                }
                aria-hidden="true"
              >
                {iconSrc ? (
                  <img className="login-sector-icon-img" src={iconSrc} alt="" width={44} height={44} decoding="async" />
                ) : (
                  p.icon
                )}
              </span>
              <span className={variant === 'demo' ? 'login-demo-profile__body' : undefined}>
                <span className={variant === 'demo' ? 'login-demo-profile__name' : undefined}>{p.name}</span>
                {variant === 'demo' && <span className="login-demo-profile__tag">{p.tagline}</span>}
              </span>
              {variant === 'demo' && on && (
                <span className="login-demo-profile__check" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>
      {variant === 'compact' && (
        <p className="login-sector-hint">
          Define campos, estados y diagnóstico. Cada cuenta opera en un solo sector.
        </p>
      )}
    </div>
  );

  return (
    <div className="login-screen">
      <div className="login-screen__bg" aria-hidden="true">
        <div className="login-screen__aurora" />
        <div className="login-screen__orb login-screen__orb--1" />
        <div className="login-screen__orb login-screen__orb--2" />
        <div className="login-screen__grid" />
      </div>

      <div className="login-screen__inner">
        <aside className="login-hero hidden lg:flex">
          <div>
            <ReparaTechBrand size="hero" variant="dark" className="login-hero__brand" />
          </div>

          <div>
            <span className="login-hero__badge">
              <span className="login-hero__badge-dot" aria-hidden="true" />
              Plataforma de órdenes de servicio
            </span>
            <h2 className="login-hero__title">
              Recibe, diagnostica y{' '}
              <span className="login-hero__accent">haz que el cliente apruebe</span> desde su celular.
            </h2>
            <p className="login-hero__sub">
              Evidencia blindada, presupuesto y portal de seguimiento. El mismo flujo para cualquier negocio que
              recibe, repara y entrega.
            </p>
            <div className="login-hero__chips">
              {PROFILES.map((p) => {
                const iconSrc = getLoginSectorIconSrc(p.id);
                return (
                  <span key={p.id} className="login-hero__chip">
                    {iconSrc ? (
                      <img className="login-hero__chip-img" src={iconSrc} alt="" width={22} height={22} decoding="async" />
                    ) : (
                      <span>{p.icon}</span>
                    )}
                    {p.name}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="login-hero__foot">
            <span>Recepción &lt; 90 s</span>
            <span>Portal del cliente</span>
            <span>3 demos por sector</span>
          </div>
        </aside>

        <main className="login-main">
          <div className={`login-card${view === 'demo' ? ' login-card--demo' : ''}`}>
            <div className="login-card__brand-mobile">
              <ReparaTechBrand size="lg" variant="dark" />
            </div>

            <div className="login-welcome" key={view}>
              <div className="login-welcome__glow" aria-hidden="true" />
              <div className="login-welcome__mesh" aria-hidden="true" />
              <div className="login-welcome__body">
                <p className="login-welcome__kicker">
                  <span className="login-welcome__kicker-dot" aria-hidden="true" />
                  {welcome.kicker}
                </p>
                <h1 className="login-welcome__title" id="login-welcome-title">
                  {welcome.title}
                  {welcome.accent ? (
                    <>
                      {' '}
                      <span className="login-welcome__title-accent">{welcome.accent}</span>
                    </>
                  ) : null}
                </h1>
                <p className="login-welcome__sub">{welcome.sub}</p>
                <ul className="login-welcome__perks" aria-label="Funciones de la app">
                  {welcome.perks.map((perk) => (
                    <li key={perk} className="login-welcome__perk">
                      <span className="login-welcome__perk-ico" aria-hidden="true">
                        ✓
                      </span>
                      {perk}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="login-view-switch" role="tablist" aria-label="Modo de acceso">
              {VIEW_ITEMS.map((item) => {
                const hideRegister = !isFirebaseConfigured && item.id === 'registrar';
                if (hideRegister) return null;
                const on = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => {
                      setView(item.id);
                      setError('');
                    }}
                    className={`login-view-switch__btn${on ? ' login-view-switch__btn--on' : ''}${item.id === 'demo' ? ' login-view-switch__btn--demo' : ''}`}
                  >
                    <span className="login-view-switch__full">{item.label}</span>
                    <span className="login-view-switch__short">{item.short}</span>
                  </button>
                );
              })}
            </div>

            {view === 'demo' ? (
              <div className="login-form-stack">
                {sectorPicker('demo')}
                {error && (
                  <p className="login-error" role="alert">
                    {error}
                  </p>
                )}
                <button type="button" onClick={enterDemo} className="login-demo-cta" disabled={busy}>
                  {busy ? 'Cargando demo…' : `Entrar al demo · ${selectedProfile.name}`}
                  {!busy ? <LoginCtaChevron /> : null}
                </button>
                {isFirebaseConfigured && (
                  <p className="login-demo-footnote">
                    ¿Tienes cuenta?{' '}
                    <button type="button" className="login-demo-link" onClick={() => setView('ingresar')}>
                      Ingresar con correo
                    </button>
                  </p>
                )}
              </div>
            ) : isFirebaseConfigured ? (
              <form onSubmit={submit} className="login-form-stack">
                {view === 'registrar' && (
                  <>
                    <div className="login-register-mode" role="group" aria-label="Tipo de registro">
                      <button
                        type="button"
                        className={`login-register-mode__btn${registerMode === 'taller' ? ' login-register-mode__btn--on' : ''}`}
                        onClick={() => setRegisterMode('taller')}
                      >
                        Crear mi taller
                      </button>
                      <button
                        type="button"
                        className={`login-register-mode__btn${registerMode === 'invitacion' ? ' login-register-mode__btn--on' : ''}`}
                        onClick={() => setRegisterMode('invitacion')}
                      >
                        Unirme al taller
                      </button>
                    </div>
                    <label className="login-field">
                      <span className="login-field__lbl">Tu nombre</span>
                      <input
                        className="rt-input login-field__input"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        autoComplete="name"
                        placeholder="Ej. Carlos Mendoza"
                      />
                    </label>
                    {registerMode === 'taller' ? (
                      <>
                        <label className="login-field">
                          <span className="login-field__lbl">Nombre del taller</span>
                          <input
                            className="rt-input login-field__input"
                            value={orgName}
                            onChange={(e) => setOrgName(e.target.value)}
                            required
                            autoComplete="organization"
                            placeholder="Ej. CeluPRO"
                          />
                        </label>
                        {sectorPicker('compact')}
                      </>
                    ) : (
                      <label className="login-field">
                        <span className="login-field__lbl">Código de invitación (del dueño)</span>
                        <input
                          className="rt-input login-field__input"
                          value={inviteCode}
                          onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                          required
                          autoComplete="off"
                          placeholder="Ej. AB12CD34"
                          maxLength={8}
                        />
                      </label>
                    )}
                  </>
                )}

                <label className="login-field">
                  <span className="login-field__lbl">Correo</span>
                  <input
                    className="rt-input login-field__input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="taller@correo.com"
                  />
                </label>
                <label className="login-field">
                  <span className="login-field__lbl">Contraseña</span>
                  <input
                    className="rt-input login-field__input"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete={view === 'ingresar' ? 'current-password' : 'new-password'}
                    placeholder="Mínimo 6 caracteres"
                  />
                </label>

                {error && (
                  <p className="login-error" role="alert">
                    {error}
                  </p>
                )}

                <button type="submit" className="login-submit-btn" disabled={busy}>
                  {busy ? 'Espere…' : view === 'ingresar' ? 'Entrar al taller' : 'Crear cuenta'}
                  {!busy ? <LoginCtaChevron /> : null}
                </button>

                <p className="login-demo-footnote">
                  ¿Solo quieres probar?{' '}
                  <button type="button" className="login-demo-link" onClick={() => setView('demo')}>
                    Abrir versión demo
                  </button>
                </p>
                <p className="login-legal-footnote">
                  Al continuar aceptas la{' '}
                  <a href={PRIVACY_POLICY_URL} target="_blank" rel="noreferrer">
                    política de privacidad
                  </a>
                  .
                </p>
              </form>
            ) : (
              <div className="login-form-stack">
                <p className="login-demo-note">
                  Sin Firebase configurado solo está disponible el <strong>modo demo</strong>. Añade <code>.env</code>{' '}
                  para cuentas reales.
                </p>
                <button type="button" onClick={() => setView('demo')} className="login-demo-cta">
                  Elegir demo por sector
                  <LoginCtaChevron />
                </button>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
