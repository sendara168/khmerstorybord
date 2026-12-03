export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  provider: 'gmail' | 'facebook';
  authMethod?: 'password' | 'social';
}

export interface AuthResult {
  success: boolean;
  user?: AuthUser;
  token?: string;
  error?: string;
  message?: string;
}

export interface ForgotResetResult {
  success: boolean;
  mode: 'server' | 'offline';
  message?: string;
  error?: string;
}

interface StoredOfflineUser extends AuthUser {
  passwordHash?: string;
  createdAt: string;
}

const STORAGE_KEY_SESSION = 'khmer_storyboard_auth_session_v2';
const STORAGE_KEY_OFFLINE_USERS = 'khmer_storyboard_offline_users_v2';
const STORAGE_KEY_RECENT_ACCOUNTS = 'khmer_storyboard_recent_accounts_v2';

function normalizeEmail(email: string): string {
  return (email || '').trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
}

async function hashBrowserPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(`ks_v2:${password}`);
  if (window.crypto?.subtle) {
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return btoa(unescape(encodeURIComponent(`ks_v2:${password}`)));
}

function loadOfflineUsers(): StoredOfflineUser[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_OFFLINE_USERS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function saveOfflineUsers(users: StoredOfflineUser[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_OFFLINE_USERS, JSON.stringify(users));
  } catch {
    // ignore storage errors
  }
}

export function getRecentAccounts(): AuthUser[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_RECENT_ACCOUNTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore
  }
  return [];
}

function recordRecentAccount(user: AuthUser): void {
  try {
    const existing = getRecentAccounts().filter(
      (u) => normalizeEmail(u.email) !== normalizeEmail(user.email)
    );
    const updated = [user, ...existing].slice(0, 4);
    window.localStorage.setItem(STORAGE_KEY_RECENT_ACCOUNTS, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

function persistSession(user: AuthUser, token: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify({ user, token }));
    recordRecentAccount(user);
  } catch {
    // ignore
  }
}

export function getAuthSession(): { user: AuthUser; token: string } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SESSION);
    if (raw) {
      const parsed = JSON.parse(raw) as { user?: AuthUser; token?: string };
      if (parsed?.user?.email && parsed?.token) {
        return { user: parsed.user, token: parsed.token };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function getCurrentAuthUser(): AuthUser | null {
  return getAuthSession()?.user || null;
}

async function postAuthJson<T>(
  path: string,
  body: Record<string, unknown>
): Promise<{ reachable: boolean; ok: boolean; data?: T }> {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { reachable: false, ok: false };
    }
    const data = (await res.json()) as T;
    return { reachable: true, ok: res.ok, data };
  } catch {
    return { reachable: false, ok: false };
  }
}

export async function registerAccount(
  fullName: string,
  email: string,
  password: string,
  provider: 'gmail' | 'facebook' = 'gmail'
): Promise<AuthResult> {
  const cleanName = fullName.trim();
  const cleanEmail = normalizeEmail(email);
  const cleanPass = password.trim();

  if (cleanName.length < 2) {
    return { success: false, error: 'សូមបញ្ចូលឈ្មោះពេញ (យ៉ាងតិច ២ តួអក្សរ)!' };
  }
  if (!isValidEmail(cleanEmail)) {
    return { success: false, error: 'សូមបញ្ចូលអ៊ីមែល Gmail ឱ្យបានត្រឹមត្រូវ!' };
  }
  if (cleanPass.length < 6) {
    return { success: false, error: 'ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ!' };
  }

  const serverRes = await postAuthJson<AuthResult>('/api/auth/register', {
    fullName: cleanName,
    email: cleanEmail,
    password: cleanPass,
    provider,
  });

  if (serverRes.reachable && serverRes.data) {
    if (serverRes.ok && serverRes.data.success && serverRes.data.user && serverRes.data.token) {
      persistSession(serverRes.data.user, serverRes.data.token);
    }
    return serverRes.data;
  }

  // Offline / Static GitHub Pages fallback
  const users = loadOfflineUsers();
  if (users.some((u) => normalizeEmail(u.email) === cleanEmail)) {
    return {
      success: false,
      error: 'អ៊ីមែលនេះបានចុះឈ្មោះរួចហើយ! សូមប្រើ Login ឬ ភ្លេចពាក្យសម្ងាត់។',
    };
  }

  const passwordHash = await hashBrowserPassword(cleanPass);
  const newUser: StoredOfflineUser = {
    id: `local_${Date.now()}`,
    fullName: cleanName,
    email: cleanEmail,
    provider,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  users.push(newUser);
  saveOfflineUsers(users);

  const publicUser: AuthUser = {
    id: newUser.id,
    fullName: newUser.fullName,
    email: newUser.email,
    provider: newUser.provider,
    authMethod: 'password',
  };
  const token = `local_${btoa(`${cleanEmail}:${Date.now()}`)}`;
  persistSession(publicUser, token);
  return {
    success: true,
    user: publicUser,
    token,
    message: 'ចុះឈ្មោះគណនីថ្មីបានជោគជ័យ!',
  };
}

export async function loginWithEmail(email: string, password: string): Promise<AuthResult> {
  const cleanEmail = normalizeEmail(email);
  const cleanPass = password.trim();

  if (!isValidEmail(cleanEmail) || !cleanPass) {
    return { success: false, error: 'សូមបញ្ចូលអ៊ីមែល និងពាក្យសម្ងាត់ឱ្យបានត្រឹមត្រូវ!' };
  }

  const serverRes = await postAuthJson<AuthResult>('/api/auth/login', {
    email: cleanEmail,
    password: cleanPass,
  });

  if (serverRes.reachable && serverRes.data) {
    if (serverRes.ok && serverRes.data.success && serverRes.data.user && serverRes.data.token) {
      persistSession(serverRes.data.user, serverRes.data.token);
    }
    return serverRes.data;
  }

  // Offline / Static GitHub Pages fallback
  const users = loadOfflineUsers();
  const found = users.find((u) => normalizeEmail(u.email) === cleanEmail);
  if (!found) {
    return {
      success: false,
      error: 'រកមិនឃើញគណនីប្រើអ៊ីមែលនេះទេ! សូមចុច «ចុះឈ្មោះថ្មី» ជាមុនសិន។',
    };
  }
  if (!found.passwordHash) {
    return {
      success: false,
      error:
        'គណនីនេះភ្ជាប់តាម Gmail/Facebook — សូមចុចប៊ូតុង Continue with Gmail / Facebook ឬប្រើ «ភ្លេចពាក្យសម្ងាត់»!',
    };
  }
  const enteredHash = await hashBrowserPassword(cleanPass);
  if (enteredHash !== found.passwordHash) {
    return { success: false, error: 'ពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ!' };
  }

  const publicUser: AuthUser = {
    id: found.id,
    fullName: found.fullName,
    email: found.email,
    provider: found.provider,
    authMethod: 'password',
  };
  const token = `local_${btoa(`${cleanEmail}:${Date.now()}`)}`;
  persistSession(publicUser, token);
  return { success: true, user: publicUser, token, message: 'ចូលប្រើប្រាស់បានជោគជ័យ!' };
}

export async function continueWithSocial(
  fullName: string,
  email: string,
  provider: 'gmail' | 'facebook'
): Promise<AuthResult> {
  const cleanName = fullName.trim();
  const cleanEmail = normalizeEmail(email);

  if (cleanName.length < 2) {
    return { success: false, error: 'សូមបញ្ចូលឈ្មោះគណនី (យ៉ាងតិច ២ តួអក្សរ)!' };
  }
  if (!isValidEmail(cleanEmail)) {
    return { success: false, error: 'សូមបញ្ចូលអ៊ីមែលឱ្យបានត្រឹមត្រូវ!' };
  }

  const serverRes = await postAuthJson<AuthResult>('/api/auth/social', {
    fullName: cleanName,
    email: cleanEmail,
    provider,
  });

  if (serverRes.reachable && serverRes.data) {
    if (serverRes.ok && serverRes.data.success && serverRes.data.user && serverRes.data.token) {
      persistSession(serverRes.data.user, serverRes.data.token);
    }
    return serverRes.data;
  }

  // Offline / Static GitHub Pages fallback
  const users = loadOfflineUsers();
  let found = users.find((u) => normalizeEmail(u.email) === cleanEmail);
  if (found && found.passwordHash) {
    return {
      success: false,
      error: 'អ៊ីមែលនេះបានចុះឈ្មោះដោយប្រើពាក្យសម្ងាត់! សូម Login ដោយបញ្ចូលពាក្យសម្ងាត់។',
    };
  }
  if (!found) {
    found = {
      id: `social_${Date.now()}`,
      fullName: cleanName,
      email: cleanEmail,
      provider,
      createdAt: new Date().toISOString(),
    };
    users.push(found);
  } else {
    found.fullName = cleanName;
    found.provider = provider;
  }
  saveOfflineUsers(users);

  const publicUser: AuthUser = {
    id: found.id,
    fullName: found.fullName,
    email: found.email,
    provider: found.provider,
    authMethod: 'social',
  };
  const token = `local_${btoa(`${cleanEmail}:${Date.now()}`)}`;
  persistSession(publicUser, token);
  return {
    success: true,
    user: publicUser,
    token,
    message: `ចូលប្រើប្រាស់តាម ${provider === 'facebook' ? 'Facebook' : 'Gmail'} បានជោគជ័យ!`,
  };
}

export async function requestPasswordReset(email: string): Promise<ForgotResetResult> {
  const cleanEmail = normalizeEmail(email);
  if (!isValidEmail(cleanEmail)) {
    return { success: false, mode: 'server', error: 'សូមបញ្ចូលអ៊ីមែលឱ្យបានត្រឹមត្រូវ!' };
  }

  const serverRes = await postAuthJson<{ success: boolean; message?: string; error?: string }>(
    '/api/auth/forgot-password',
    { email: cleanEmail }
  );
  if (serverRes.reachable && serverRes.data) {
    return {
      success: Boolean(serverRes.ok && serverRes.data.success),
      mode: 'server',
      message: serverRes.data.message,
      error: serverRes.data.error,
    };
  }

  const users = loadOfflineUsers();
  const found = users.find((u) => normalizeEmail(u.email) === cleanEmail);
  if (!found) {
    return {
      success: false,
      mode: 'offline',
      error: 'មិនទាន់មានគណនីចុះឈ្មោះដោយអ៊ីមែលនេះក្នុង Browser ទេ!',
    };
  }

  return {
    success: true,
    mode: 'offline',
    message: 'កំពុងប្រើ Browser Mode — អ្នកអាចកំណត់ពាក្យសម្ងាត់ថ្មីសម្រាប់គណនីនេះដោយផ្ទាល់។',
  };
}

export async function resetAccountPassword(
  email: string,
  resetCode: string,
  newPassword: string,
  mode: 'server' | 'offline'
): Promise<AuthResult> {
  const cleanEmail = normalizeEmail(email);
  const cleanPass = newPassword.trim();

  if (cleanPass.length < 6) {
    return { success: false, error: 'ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ!' };
  }

  if (mode === 'server') {
    const serverRes = await postAuthJson<AuthResult>('/api/auth/reset-password', {
      email: cleanEmail,
      resetCode: resetCode.trim(),
      newPassword: cleanPass,
    });
    if (serverRes.reachable && serverRes.data) {
      if (serverRes.ok && serverRes.data.success && serverRes.data.user && serverRes.data.token) {
        persistSession(serverRes.data.user, serverRes.data.token);
      }
      return serverRes.data;
    }
    return {
      success: false,
      error: 'មិនអាចភ្ជាប់ទៅ Server បានទេ! សូមពិនិត្យថា Server កំពុងដំណើរការ។',
    };
  }

  const users = loadOfflineUsers();
  const found = users.find((u) => normalizeEmail(u.email) === cleanEmail);
  if (!found) {
    return { success: false, error: 'រកមិនឃើញគណនីទេ!' };
  }
  found.passwordHash = await hashBrowserPassword(cleanPass);
  saveOfflineUsers(users);

  const publicUser: AuthUser = {
    id: found.id,
    fullName: found.fullName,
    email: found.email,
    provider: found.provider,
    authMethod: 'password',
  };
  const token = `local_${btoa(`${cleanEmail}:${Date.now()}`)}`;
  persistSession(publicUser, token);
  return {
    success: true,
    user: publicUser,
    token,
    message: 'បានកំណត់ពាក្យសម្ងាត់ថ្មីដោយជោគជ័យ!',
  };
}

export function logoutAccount(): void {
  try {
    const session = getAuthSession();
    if (session?.token) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.token}` },
      }).catch(() => {});
    }
  } catch {
    // ignore
  }
  try {
    window.localStorage.removeItem(STORAGE_KEY_SESSION);
  } catch {
    // ignore
  }
}
