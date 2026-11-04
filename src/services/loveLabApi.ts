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

export async function checkLoveLabSession(): Promise<boolean> {
  try {
    const { data } = await api.get<{ authenticated: boolean }>('/love-lab/session');
    return data.authenticated;
  } catch {
    return false;
  }
}

export async function unlockLoveLab(password: string): Promise<{ success: boolean; message: string }> {
  try {
    const { data } = await api.post<{ authenticated: boolean; message: string; token?: string }>('/love-lab/unlock', {
      password,
    });
    if (data.token) {
      sessionStorage.setItem('devnexus_love_token', data.token);
    }
    return { success: true, message: data.message };
  } catch (err: unknown) {
    const errorResponse = err as { response?: { data?: { detail?: string } } };
    const msg = errorResponse.response?.data?.detail || 'Incorrect password. Access denied.';
    return { success: false, message: msg };
  }
}

export async function lockLoveLab(): Promise<void> {
  sessionStorage.removeItem('devnexus_love_token');
  await api.post('/love-lab/lock');
}

export async function fetchLoveExperiences(): Promise<LoveExperienceSummary[]> {
  const token = sessionStorage.getItem('devnexus_love_token');
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const { data } = await api.get<LoveExperienceSummary[]>('/love-lab/experiences', { headers });
  return data;
}

export async function createLoveExperience(payload: {
  type: 'confession' | 'love_page' | 'mystery_gift';
  title: string;
  recipient_name: string;
  theme_config?: Record<string, unknown>;
  content_config?: Record<string, unknown>;
}): Promise<LoveExperienceSummary> {
  const token = sessionStorage.getItem('devnexus_love_token');
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const { data } = await api.post<LoveExperienceSummary>('/love-lab/experiences', payload, { headers });
  return data;
}

export async function updateLoveExperience(
  experienceId: string,
  payload: Partial<LoveExperienceSummary> & { theme_config?: Record<string, unknown>; content_config?: Record<string, unknown> },
): Promise<LoveExperienceSummary> {
  const token = sessionStorage.getItem('devnexus_love_token');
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
