import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  AuthResult,
  AuthSession,
  authService,
  createQuickLocalWorkspaceSession,
  SignInCredentials,
  SignUpCredentials,
} from '../services/authService';

interface AuthContextValue {
  session: AuthSession | null;
  modeLabel: string;
  signIn: (credentials: SignInCredentials) => Promise<AuthResult>;
  signUp: (credentials: SignUpCredentials) => Promise<AuthResult>;
  resetLocalPassword: (email: string, newPassword: string) => Promise<{ message: string }>;
  updatePassword: (newPassword: string) => Promise<{ message: string }>;
  enterLocalWorkspace: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(() =>
    authService.getPersistedSession(),
  );

  const signIn = useCallback(async (credentials: SignInCredentials) => {
    const result = await authService.signIn(credentials);
    if (result.session) {
      setSession(result.session);
    }
    return result;
  }, []);

  const signUp = useCallback(async (credentials: SignUpCredentials) => {
    const result = await authService.signUp(credentials);
    if (result.session) {
      setSession(result.session);
    }
    return result;
  }, []);

  const resetLocalPassword = useCallback(async (email: string, newPassword: string) => {
    return authService.resetLocalPassword(email, newPassword);
  }, []);

  const updatePassword = useCallback(
    async (newPassword: string) => {
      if (!session?.user.email) {
        throw new Error('No active local account session.');
      }
      return authService.updatePassword(session.user.email, newPassword);
    },
    [session?.user.email],
  );

  const enterLocalWorkspace = useCallback(() => {
    const localSession = createQuickLocalWorkspaceSession();
    setSession(localSession);
  }, []);

  const signOut = useCallback(async () => {
    authService.signOut();
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        modeLabel:
          session?.provider === 'local_workspace'
            ? 'Local Browser Workspace'
            : authService.modeLabel,
        signIn,
        signUp,
        resetLocalPassword,
        updatePassword,
        enterLocalWorkspace,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
