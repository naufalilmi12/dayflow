import { createUuid } from '../utils/productivityStore';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
}

export interface AuthSession {
  user: AuthUser;
  provider: 'local_account' | 'local_workspace';
}

export interface AuthResult {
  session?: AuthSession;
  message?: string;
}

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface SignUpCredentials {
  fullName: string;
  email: string;
  password: string;
}

interface StoredLocalAccount {
  id: string;
  email: string;
  fullName: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

const ACCOUNTS_STORAGE_KEY = 'dayflow_local_accounts_v1';
const SESSION_STORAGE_KEY = 'dayflow_local_session_v1';

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return out;
}

function generateSaltHex(): string {
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return toHex(bytes);
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function derivePasswordHash(password: string, saltHex: string): Promise<string> {
  if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) {
    throw new Error(
      'Web Crypto API is unavailable in this browser context. Please open DAYFLOW in a modern browser over HTTPS or localhost.',
    );
  }
  const encoder = new TextEncoder();
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  );
  const saltBytes = fromHex(saltHex);
  const derivedBits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return toHex(new Uint8Array(derivedBits));
}

function readLocalAccounts(): StoredLocalAccount[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredLocalAccount =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.email === 'string' &&
            typeof item.fullName === 'string' &&
            typeof item.passwordSalt === 'string' &&
            typeof item.passwordHash === 'string',
        ),
    );
  } catch {
    return [];
  }
}

function writeLocalAccounts(accounts: StoredLocalAccount[]): void {
  try {
    window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    throw new Error(
      'Unable to save local account to browser storage. Check storage permissions or free up space.',
    );
  }
}

function persistSession(session: AuthSession): void {
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    throw new Error(
      'Unable to persist active session in browser local storage.',
    );
  }
}

export function createQuickLocalWorkspaceSession(): AuthSession {
  const session: AuthSession = {
    provider: 'local_workspace',
    user: {
      id: 'local_workspace_default',
      email: 'local@dayflow.app',
      fullName: 'DAYFLOW Workspace',
      createdAt: new Date().toISOString(),
    },
  };
  persistSession(session);
  return session;
}

export const authService = {
  get modeLabel(): string {
    return 'Local Browser Storage';
  },

  getPersistedSession(): AuthSession | null {
    try {
      const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<AuthSession>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !parsed.user ||
        typeof parsed.user.id !== 'string' ||
        typeof parsed.user.email !== 'string' ||
        typeof parsed.user.fullName !== 'string'
      ) {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
        return null;
      }
      return {
        provider: parsed.provider === 'local_workspace' ? 'local_workspace' : 'local_account',
        user: {
          id: parsed.user.id,
          email: parsed.user.email,
          fullName: parsed.user.fullName,
          createdAt: parsed.user.createdAt || new Date().toISOString(),
        },
      };
    } catch {
      try {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      return null;
    }
  },

  async signIn({ email, password }: SignInCredentials): Promise<AuthResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const accounts = readLocalAccounts();
    const account = accounts.find((acc) => acc.email.toLowerCase() === normalizedEmail);

    if (!account) {
      throw new Error(
        'No local account found for this email in this browser. Create an account first or continue directly to the Local Workspace.',
      );
    }

    const candidateHash = await derivePasswordHash(password, account.passwordSalt);
    if (!constantTimeEqual(candidateHash, account.passwordHash)) {
      throw new Error('Incorrect email or password.');
    }

    const session: AuthSession = {
      provider: 'local_account',
      user: {
        id: account.id,
        email: account.email,
        fullName: account.fullName,
        createdAt: account.createdAt,
      },
    };
    persistSession(session);
    return { session };
  },

  async signUp({ fullName, email, password }: SignUpCredentials): Promise<AuthResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();
    if (cleanName.length < 2) {
      throw new Error('Full name must be at least 2 characters long.');
    }
    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    const accounts = readLocalAccounts();
    if (accounts.some((acc) => acc.email.toLowerCase() === normalizedEmail)) {
      throw new Error(
        'A local profile with this email already exists in this browser. Sign in or reset its local password instead.',
      );
    }

    const salt = generateSaltHex();
    const passwordHash = await derivePasswordHash(password, salt);
    const nowIso = new Date().toISOString();

    const newAccount: StoredLocalAccount = {
      id: createUuid(),
      email: normalizedEmail,
      fullName: cleanName,
      passwordSalt: salt,
      passwordHash,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    writeLocalAccounts([...accounts, newAccount]);

    const session: AuthSession = {
      provider: 'local_account',
      user: {
        id: newAccount.id,
        email: newAccount.email,
        fullName: newAccount.fullName,
        createdAt: newAccount.createdAt,
      },
    };
    persistSession(session);
    return { session };
  },

  async resetLocalPassword(email: string, newPassword: string): Promise<{ message: string }> {
    const normalizedEmail = email.trim().toLowerCase();
    if (newPassword.length < 8) {
      throw new Error('New password must be at least 8 characters long.');
    }

    const accounts = readLocalAccounts();
    const idx = accounts.findIndex((acc) => acc.email.toLowerCase() === normalizedEmail);
    if (idx === -1) {
      throw new Error(
        'No local profile was found with that email in this browser.',
      );
    }

    const nextSalt = generateSaltHex();
    const nextHash = await derivePasswordHash(newPassword, nextSalt);
    const updated = [...accounts];
    updated[idx] = {
      ...updated[idx],
      passwordSalt: nextSalt,
      passwordHash: nextHash,
      updatedAt: new Date().toISOString(),
    };
    writeLocalAccounts(updated);

    return {
      message: `Local password updated for ${normalizedEmail}. You can now sign in with your new password.`,
    };
  },

  async updatePassword(email: string, newPassword: string): Promise<{ message: string }> {
    if (newPassword.length < 8) {
      throw new Error('New password must be at least 8 characters long.');
    }
    const normalizedEmail = email.trim().toLowerCase();
    const accounts = readLocalAccounts();
    const idx = accounts.findIndex((acc) => acc.email.toLowerCase() === normalizedEmail);
    if (idx === -1) {
      throw new Error(
        'Password updates apply to registered local profiles. Create a local account from the sign-in screen to set a password.',
      );
    }

    const nextSalt = generateSaltHex();
    const nextHash = await derivePasswordHash(newPassword, nextSalt);
    const updated = [...accounts];
    updated[idx] = {
      ...updated[idx],
      passwordSalt: nextSalt,
      passwordHash: nextHash,
      updatedAt: new Date().toISOString(),
    };
    writeLocalAccounts(updated);

    return { message: 'Your local account password has been updated securely.' };
  },

  signOut(): void {
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  },
};
