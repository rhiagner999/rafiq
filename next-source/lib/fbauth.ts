// Firebase auth via modular SDK (replaces compat CDN loading).
'use client';
const FBCFG = { apiKey: 'AIzaSyBc86nkjNXZuACMlw3UcpZdCOFdJUdt6Oo', authDomain: 'qabank-6f97a.firebaseapp.com', projectId: 'qabank-6f97a' };
let appP: Promise<any> | null = null;
export async function getAuthInstance(): Promise<any> {
  if (typeof window === 'undefined') return null;
  if (!appP) {
    appP = (async () => {
      const { initializeApp, getApps } = await import('firebase/app');
      const { getAuth, setPersistence, browserLocalPersistence } = await import('firebase/auth');
      const app = getApps().length ? getApps()[0] : initializeApp(FBCFG);
      const auth = getAuth(app);
      try { await setPersistence(auth, browserLocalPersistence); } catch (e) {}
      try { (window as any).__fbauth = auth; } catch (e) {}
      return auth;
    })();
  }
  return appP;
}
export async function signInWithGoogle(): Promise<any> {
  const auth = await getAuthInstance();
  const { GoogleAuthProvider, signInWithPopup } = await import('firebase/auth');
  const prov = new GoogleAuthProvider();
  prov.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, prov);
  return cred;
}
export async function signOutGoogle() {
  const auth = await getAuthInstance();
  const { signOut } = await import('firebase/auth');
  await signOut(auth);
}
