/** Traduce errores Firestore a mensajes accionables. */
export function formatFirestoreError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code: string }).code)
      : '';

  if (code === 'permission-denied') {
    return (
      'Firestore bloqueó la lectura (permisos). Si las reglas ya están publicadas, suele ser una consulta ' +
      'sin organization_id o un perfil sin taller vinculado. Cierra sesión, vuelve a entrar y ejecuta ' +
      'npm run deploy:hosting (código actualizado). Si persiste, revisa en Firestore que profiles/{tu-uid} ' +
      'tenga organization_id igual al de tus clientes.'
    );
  }

  if (err instanceof Error && err.message.includes('Missing or insufficient permissions')) {
    return formatFirestoreError({ code: 'permission-denied' });
  }

  if (err instanceof Error) return err.message;
  return 'Error al leer datos del taller.';
}

/** Errores de login/registro (Auth + Firestore). */
export function formatLoginError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code: string }).code)
      : '';

  if (code === 'permission-denied') return formatFirestoreError(err);

  if (err instanceof Error) {
    if (err.message.includes('Missing or insufficient permissions')) {
      return formatFirestoreError(err);
    }
    if (err.message.includes('falta el taller en la base de datos')) {
      return err.message;
    }
  }

  return formatAuthError(err);
}

/** Traduce códigos Firebase Auth a mensajes accionables en español. */
export function formatAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code: string }).code)
      : '';

  const map: Record<string, string> = {
    'auth/configuration-not-found':
      'Correo/contraseña no está activado en Firebase. Abre console.firebase.google.com → proyecto reparatech-806ff → Authentication → Sign-in method → Correo/Contraseña → Activar → Guardar. Luego recarga esta página (F5).',
    'auth/email-already-in-use': 'Ese correo ya tiene cuenta. Prueba «Ingresar» o usa otro correo.',
    'auth/invalid-email': 'El correo no es válido.',
    'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
    'auth/user-not-found': 'No hay cuenta con ese correo. Regístrate primero.',
    'auth/wrong-password': 'Contraseña incorrecta.',
    'auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
    'auth/network-request-failed': 'Sin conexión. Revisa tu internet.',
  };

  if (code && map[code]) return map[code];

  if (err instanceof Error && err.message) {
    if (err.message === 'EMAIL_NOT_VERIFIED') {
      return 'Debes verificar tu correo antes de entrar. Revisa tu bandeja (y spam).';
    }
    return err.message.replace(/^Firebase:\s*/i, '').replace(/\s*\(auth\/[^)]+\)\.?\s*$/i, '').trim();
  }

  return 'Error de autenticación. Inténtalo de nuevo.';
}
