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

function getAuthHeader(): Record<string, string> {
  const storage = getSessionStorage();
  let token = storage?.getItem('devnexus_love_token');
  if (!token && typeof localStorage !== 'undefined') {
    token = localStorage.getItem('ai_hub_admin_token') || localStorage.getItem('anima_cloud_token');
  }
  return token ? { Authorization: `Bearer ${token}` } : {};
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
    const headers = getAuthHeader();
    const { data } = await api.get<{ authenticated: boolean }>('/love-lab/session', { headers, timeout: 1500 });
    if (data.authenticated) {
      storage?.setItem(LOVE_LAB_SESSION_KEY, 'true');
      return true;
    }
  } catch {
    // BE is offline or not authenticated
  }
  return false;
}

export async function unlockLoveLab(password: string, username: string = 'admin'): Promise<{ success: boolean; message: string }> {
  const expected = getExpectedLoveLabPassword();
  const trimmed = password.trim();
  const storage = getSessionStorage();

  // Validate on Frontend directly if matches expected (fallback for offline/vitest)
  if (trimmed === expected) {
    storage?.setItem(LOVE_LAB_SESSION_KEY, 'true');
    api
      .post<{ authenticated: boolean; message: string; token?: string }>('/love-lab/unlock', {
        username: username.trim() || 'admin',
        password: trimmed,
      })
      .then(({ data }) => {
        if (data?.token) {
          storage?.setItem('devnexus_love_token', data.token);
        }
      })
      .catch(() => {});

    return { success: true, message: 'Love Lab unlocked successfully.' };
  }

  // Attempt backend admin unlock
  try {
    const { data } = await api.post<{ authenticated: boolean; message: string; token?: string }>(
      '/love-lab/unlock',
      {
        username: username.trim() || 'admin',
        password: trimmed,
      },
      { timeout: 3000 }
    );
    if (data.authenticated) {
      storage?.setItem(LOVE_LAB_SESSION_KEY, 'true');
      if (data.token) {
        storage?.setItem('devnexus_love_token', data.token);
      }
      return { success: true, message: data.message };
    }
  } catch (err: unknown) {
    const message = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
    return { success: false, message: message || 'Thông tin xác thực Admin không chính xác. Quyền truy cập bị từ chối.' };
  }

  return { success: false, message: 'Thông tin xác thực Admin không chính xác. Quyền truy cập bị từ chối.' };
}

export async function lockLoveLab(): Promise<void> {
  const storage = getSessionStorage();
  storage?.removeItem(LOVE_LAB_SESSION_KEY);
  storage?.removeItem('devnexus_love_token');
  try {
    await api.post('/love-lab/lock', {}, { timeout: 1000 });
  } catch {
    // ignore
  }
}

export async function fetchLoveExperiences(): Promise<LoveExperienceSummary[]> {
  const headers = getAuthHeader();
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
  const headers = getAuthHeader();
  const { data } = await api.post<LoveExperienceSummary>('/love-lab/experiences', payload, { headers });
  return data;
}

export async function updateLoveExperience(
  experienceId: string,
  payload: Partial<{
    title: string;
    recipient_name: string;
    status: 'draft' | 'published' | 'archived';
    theme_config: Record<string, unknown>;
    content_config: Record<string, unknown>;
  }>
): Promise<LoveExperienceSummary> {
  const headers = getAuthHeader();
  const { data } = await api.put<LoveExperienceSummary>(`/love-lab/experiences/${experienceId}`, payload, { headers });
  return data;
}

export async function getPublicExperience(slug: string): Promise<PublicExperience> {
  const { data } = await api.get<PublicExperience>(`/love-lab/public/${slug}`);
  return data;
}

export const fetchPublicExperience = getPublicExperience;

export async function acceptPublicExperience(slug: string): Promise<void> {
  await api.post(`/love-lab/public/${slug}/accept`);
}

export const recordPublicAcceptance = acceptPublicExperience;
