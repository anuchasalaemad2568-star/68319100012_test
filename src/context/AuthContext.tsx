import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { ensureStoreAndMembership } from '../services/inventoryService';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  storeReady: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [storeReady, setStoreReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const signInInFlightRef = useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);

      if (nextUser) {
        setStoreReady(false);
        try {
          await ensureStoreAndMembership(
            nextUser.uid,
            nextUser.displayName || nextUser.email?.split('@')[0] || 'พนักงาน',
            nextUser.email || `${nextUser.uid}@users.local`
          );
          setStoreReady(true);
        } catch (err) {
          console.error('Failed to initialize store membership:', err);
          setAuthError('ไม่สามารถเชื่อมต่อสิทธิ์คลังสินค้าได้ กรุณาลองเข้าสู่ระบบใหม่อีกครั้ง');
          setStoreReady(false);
        }
      } else {
        setStoreReady(false);
      }

      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    if (signInInFlightRef.current) {
      return;
    }

    signInInFlightRef.current = true;
    setSigningIn(true);
    setAuthError(null);

    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';

      if (code === 'auth/cancelled-popup-request') {
        // Duplicate popup request cancelled cleanly; no error banner needed
        return;
      }

      if (code === 'auth/popup-closed-by-user') {
        setAuthError('คุณได้ปิดหน้าต่างเข้าสู่ระบบก่อนดำเนินการเสร็จสิ้น กรุณาลองใหม่อีกครั้ง');
        return;
      }

      if (code === 'auth/popup-blocked') {
        setAuthError('เบราว์เซอร์บล็อกหน้าต่าง Popup กรุณาอนุญาต Popup สำหรับเว็บไซต์นี้แล้วลองใหม่อีกครั้ง');
        return;
      }

      console.error('Google Sign-In failed:', err);
      setAuthError('เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาอนุญาต Popup และลองใหม่อีกครั้ง');
    } finally {
      signInInFlightRef.current = false;
      setSigningIn(false);
    }
  };

  const signOut = async () => {
    setAuthError(null);
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        storeReady,
        signingIn,
        authError,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
