import { api } from './api';

export interface LoveExperienceSummary {
  id: string;
  type: 'confession' | 'love_page' | 'mystery_gift';
  title: string;
  slug: string;
  recipient_name: string;
  status: 'draft' | 'published' | 'archived';
  view_count: number;
  accepted_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicExperience {
  id: string;
  type: string;
  title: string;
  slug: string;
  recipient_name: string;
  theme_config: {
    palette?: string;
    particles?: string;
    font_family?: string;
    music_url?: string;
  };
  content_config: {
    question?: string;
    message?: string;
    yes_text?: string;
    no_button_behavior?: 'dodge' | 'shrink' | 'runaway';
    celebration_message?: string;
    sections?: Array<{
      id: string;
      type: string;
      title: string;
      content: string;
      date?: string;
      image_url?: string;
    }>;
  };
  has_passcode: boolean;
  accepted_at?: string | null;
}

const LOVE_LAB_SESSION_KEY = 'devnexus_love_unlocked';

function getSessionStorage(): Storage | null {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    return window.sessionStorage;
  }
  if (typeof sessionStorage !== 'undefined') {
    return sessionStorage;
  }
  return null;
}

export function getExpectedLoveLabPassword(): string {
  const envPass = import.meta.env.VITE_LOVE_LAB_PASSWORD as string | undefined;
  return (envPass && envPass.trim()) || '1997';
}

export async function checkLoveLabSession(): Promise<boolean> {
  const storage = getSessionStorage();
  if (storage && storage.getItem(LOVE_LAB_SESSION_KEY) === 'true') {
    return true;
  }
  try {
    const { data } = await api.get<{ authenticated: boolean }>('/love-lab/session', { timeout: 1000 });
    if (data.authenticated) {
      storage?.setItem(LOVE_LAB_SESSION_KEY, 'true');
      return true;
    }
  } catch {
    // BE is offline or not authenticated
  }
  return false;
}

export async function unlockLoveLab(password: string): Promise<{ success: boolean; message: string }> {
  const expected = getExpectedLoveLabPassword();
  const trimmed = password.trim();
  const storage = getSessionStorage();

  // Validate on Frontend directly without requiring complex Backend verification
  if (trimmed === expected) {
    storage?.setItem(LOVE_LAB_SESSION_KEY, 'true');

    // Silently attempt backend unlock in background if backend is running, ignore failures
    api
      .post<{ authenticated: boolean; message: string; token?: string }>('/love-lab/unlock', {
        password: trimmed,
      })
      .then(({ data }) => {
        if (data?.token) {
          storage?.setItem('devnexus_love_token', data.token);
        }
      })
      .catch(() => {
        // Backend failure does not affect Frontend unlock
      });

    return { success: true, message: 'Love Lab unlocked successfully.' };
  }

  // Fallback: If user configured a custom password on backend that differs from FE ENV
  try {
    const { data } = await api.post<{ authenticated: boolean; message: string; token?: string }>('/love-lab/unlock', {
      password: trimmed,
    }, { timeout: 1000 });
    if (data.authenticated) {
      storage?.setItem(LOVE_LAB_SESSION_KEY, 'true');
      if (data.token) {
        storage?.setItem('devnexus_love_token', data.token);
      }
      return { success: true, message: data.message };
    }
  } catch {
    // Both FE and BE rejected
  }

  return { success: false, message: 'Incorrect password. Access denied.' };
}

export async function lockLoveLab(): Promise<void> {
  const storage = getSessionStorage();
  storage?.removeItem(LOVE_LAB_SESSION_KEY);
  storage?.removeItem('devnexus_love_token');
  try {
    await api.post('/love-lab/lock', {}, { timeout: 1000 });
  } catch {
    // Ignore backend lock failure
  }
}

export async function fetchLoveExperiences(): Promise<LoveExperienceSummary[]> {
  const storage = getSessionStorage();
  const token = storage?.getItem('devnexus_love_token');
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  try {
    const { data } = await api.get<LoveExperienceSummary[]>('/love-lab/experiences', { headers });
    return data;
  } catch {
    return [];
  }
}

export async function createLoveExperience(payload: {
  type: 'confession' | 'love_page' | 'mystery_gift';
  title: string;
  recipient_name: string;
  theme_config?: Record<string, unknown>;
  content_config?: Record<string, unknown>;
}): Promise<LoveExperienceSummary> {
  const storage = getSessionStorage();
  const token = storage?.getItem('devnexus_love_token');
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const { data } = await api.post<LoveExperienceSummary>('/love-lab/experiences', payload, { headers });
  return data;
}

export async function updateLoveExperience(
  experienceId: string,
  payload: Partial<LoveExperienceSummary> & { theme_config?: Record<string, unknown>; content_config?: Record<string, unknown> },
): Promise<LoveExperienceSummary> {
  const storage = getSessionStorage();
  const token = storage?.getItem('devnexus_love_token');
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const { data } = await api.put<LoveExperienceSummary>(`/love-lab/experiences/${experienceId}`, payload, { headers });
  return data;
}

export async function fetchPublicExperience(slug: string): Promise<PublicExperience> {
  const { data } = await api.get<PublicExperience>(`/love-lab/public/${slug}`);
  return data;
}

export async function recordPublicAcceptance(slug: string): Promise<void> {
  await api.post(`/love-lab/public/${slug}/accept`);
}
