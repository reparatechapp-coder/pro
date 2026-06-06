import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import {
  clearLocalSession,
  ensureDemoWorkspace,
  getLocalOrganization,
  getLocalProfile,
  getLocalSession,
  isDemoSession,
  seedLocalDemoIfEmpty,
  setAuthMode,
  setLocalSession,
} from '../lib/localDb';
import { getFbAuth, isFirebaseConfigured, isFirestoreActive } from '../lib/firebase';
import { ensureDefaultBranch } from '../services/branches';
import { resetOfflineSyncForSignOut } from '../services/offlineSync';
import { ensureCloudWorkspace } from '../services/workspaceBootstrap';
import { DEFAULT_PROFILE_ID, isValidProfileId, setActiveProfileId } from '../profiles';
import type { Organization, Profile } from '../types/database';
import {
  acceptTeamInvite,
  findPendingInviteByCode,
  findPendingInviteByEmail,
} from '../services/teamUsers';

/** El perfil activo (UI) siempre sigue al sector de la organización. */
function syncActiveProfile(org: Organization | null): void {
  const sector = isValidProfileId(org?.sector) ? (org!.sector as string) : DEFAULT_PROFILE_ID;
  setActiveProfileId(sector);
}

interface AuthState {
  loading: boolean;
  authUser: User | null;
  profile: Profile | null;
  organization: Organization | null;
  /** Fuente de verdad para consultas Firestore (perfil en nube). */
  organizationId: string;
  mode: 'firebase' | 'local';
  needsEmailVerification: boolean;
  repairWorkspace: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    name: string,
    orgName: string,
    sector: string,
    inviteCode?: string,
  ) => Promise<void>;
  signInDemo: (sector?: string) => Promise<void>;
  signOut: () => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshEmailVerification: () => Promise<boolean>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const mode: 'firebase' | 'local' = isFirestoreActive() ? 'firebase' : 'local';
  const organizationId = profile?.organization_id ?? organization?.id ?? '';
  const needsEmailVerification = Boolean(
    isFirebaseConfigured && authUser && !authUser.emailVerified,
  );

  const ensureOwnerWorkspace = useCallback(
    async (
      userId: string,
      email: string,
      opts?: { name?: string; orgName?: string; sector?: string },
    ): Promise<Profile> => {
      const { profile } = await ensureCloudWorkspace(userId, email, opts);
      return profile;
    },
    [],
  );

  const loadLocalProfileFromSession = useCallback(async () => {
    const session = getLocalSession();
    if (!session) throw new Error('Sesión local inválida');
    const p = getLocalProfile(session.userId);
    if (!p) throw new Error('Sesión local inválida');
    const org = getLocalOrganization(p.organization_id);
    if (!org) throw new Error('Organización no encontrada');
    seedLocalDemoIfEmpty(org.id);
    setProfile(p);
    setOrganization(org);
    syncActiveProfile(org);
  }, []);

  const loadProfile = useCallback(
    async (userId: string, email?: string | null) => {
    if (isFirebaseConfigured) {
      const auth = getFbAuth();
      if (auth?.currentUser) {
        await auth.currentUser.getIdToken(true);
      }

      if (!email) {
        throw new Error('Falta el correo de la cuenta para vincular el taller.');
      }
      const { profile: prof, organization: org } = await ensureCloudWorkspace(userId, email);
      setProfile(prof);
      setOrganization(org);
      syncActiveProfile(org);
      return;
    }
    const p = getLocalProfile(userId);
    if (!p) throw new Error('Sesión local inválida');
    const org = getLocalOrganization(p.organization_id);
    if (!org) throw new Error('Organización no encontrada');
    seedLocalDemoIfEmpty(org.id);
    setProfile(p);
    setOrganization(org);
    syncActiveProfile(org);
  },
    [ensureOwnerWorkspace],
  );

  const restoreDemoSession = useCallback(async () => {
    await loadLocalProfileFromSession();
    setAuthUser(null);
  }, [loadLocalProfileFromSession]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const auth = getFbAuth();
      if (auth) {
        onAuthStateChanged(auth, async (user) => {
          if (cancelled) return;

          if (isDemoSession()) {
            setAuthUser(null);
            try {
              await restoreDemoSession();
            } catch {
              clearLocalSession();
              setProfile(null);
              setOrganization(null);
            }
            setLoading(false);
            return;
          }

          setAuthUser(user);
          if (user) {
            if (!user.emailVerified) {
              setProfile(null);
              setOrganization(null);
            } else {
              try {
                setAuthMode('cloud');
                await loadProfile(user.uid, user.email);
              } catch {
                setProfile(null);
                setOrganization(null);
              }
            }
          } else {
            setProfile(null);
            setOrganization(null);
          }
          setLoading(false);
        });
      } else {
        const session = getLocalSession();
        if (session && !cancelled) {
          try {
            await loadProfile(session.userId);
          } catch {
            clearLocalSession();
          }
        }
        if (!cancelled) setLoading(false);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [loadProfile, restoreDemoSession]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const auth = getFbAuth();
      if (!auth) throw new Error('Firebase no configurado');
      const cred = await signInWithEmailAndPassword(auth, email, password);
      if (!cred.user.emailVerified) {
        throw new Error('EMAIL_NOT_VERIFIED');
      }
      clearLocalSession();
      setAuthMode('cloud');
      await loadProfile(cred.user.uid, cred.user.email);
    },
    [loadProfile],
  );

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      name: string,
      orgName: string,
      sector: string,
      inviteCode?: string,
    ) => {
      const auth = getFbAuth();
      if (!auth) throw new Error('Firebase no configurado');
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const uid = cred.user.uid;
      await sendEmailVerification(cred.user);

      const code = inviteCode?.trim().toUpperCase();
      if (code) {
        const invite = await findPendingInviteByCode(code);
        if (!invite) throw new Error('Código de invitación inválido o expirado');
        await acceptTeamInvite(uid, email, name, invite);
      } else {
        const pending = await findPendingInviteByEmail(email);
        if (pending) {
          throw new Error(
            'Tienes una invitación pendiente. Regístrate como «Unirme al taller» e ingresa el código.',
          );
        }
        const chosen = isValidProfileId(sector) ? sector : DEFAULT_PROFILE_ID;
        await ensureOwnerWorkspace(uid, email, { name, orgName, sector: chosen });
      }

      setAuthUser(cred.user);
      setProfile(null);
      setOrganization(null);
    },
    [ensureOwnerWorkspace],
  );

  const resendVerificationEmail = useCallback(async () => {
    const auth = getFbAuth();
    const user = auth?.currentUser;
    if (!user) throw new Error('No hay sesión activa para reenviar el correo');
    await sendEmailVerification(user);
  }, []);

  const refreshEmailVerification = useCallback(async () => {
    const auth = getFbAuth();
    const user = auth?.currentUser;
    if (!user) return false;
    await user.reload();
    const fresh = auth!.currentUser;
    if (!fresh?.emailVerified) return false;
    setAuthUser(fresh);
    await fresh.getIdToken(true);
    setAuthMode('cloud');
    await loadProfile(fresh.uid, fresh.email);
    return true;
  }, [loadProfile]);

  const signInDemo = useCallback(async (sector = DEFAULT_PROFILE_ID) => {
    const auth = getFbAuth();
    if (auth?.currentUser) {
      await fbSignOut(auth);
      resetOfflineSyncForSignOut();
    }
    const chosen = isValidProfileId(sector) ? sector : DEFAULT_PROFILE_ID;
    const { org, profile: p } = ensureDemoWorkspace(chosen);
    seedLocalDemoIfEmpty(org.id);
    void ensureDefaultBranch(org.id);
    setAuthMode('demo');
    setLocalSession(p.id, p.email);
    setAuthUser(null);
    setProfile(p);
    setOrganization(org);
    syncActiveProfile(org);
  }, []);

  const signOut = useCallback(async () => {
    const auth = getFbAuth();
    if (auth) await fbSignOut(auth);
    resetOfflineSyncForSignOut();
    clearLocalSession();
    setProfile(null);
    setOrganization(null);
  }, []);

  const repairWorkspace = useCallback(async () => {
    if (!isFirebaseConfigured || isDemoSession()) return;
    const auth = getFbAuth();
    const user = auth?.currentUser;
    if (!user?.emailVerified || !user.email) return;
    const { profile: prof, organization: org } = await ensureCloudWorkspace(user.uid, user.email);
    setProfile(prof);
    setOrganization(org);
    syncActiveProfile(org);
  }, []);

  const value = useMemo(
    () => ({
      loading,
      authUser,
      profile,
      organization,
      organizationId,
      mode,
      needsEmailVerification,
      repairWorkspace,
      signIn,
      signUp,
      signInDemo,
      signOut,
      resendVerificationEmail,
      refreshEmailVerification,
    }),
    [
      loading,
      authUser,
      profile,
      organization,
      organizationId,
      mode,
      needsEmailVerification,
      repairWorkspace,
      signIn,
      signUp,
      signInDemo,
      signOut,
      resendVerificationEmail,
      refreshEmailVerification,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
