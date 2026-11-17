import {
  api,
  clearAccessToken,
  getAuthLoginErrorMessage,
  setAccessToken,
  type AuthSessionResponse,
} from './api';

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

interface AuthenticatedLoveLabSession extends AuthSessionResponse {
  player: NonNullable<AuthSessionResponse['player']>;
}

export async function checkLoveLabSession(): Promise<boolean> {
  try {
    const { data } = await api.get<{ authenticated: boolean }>('/love-lab/session', { timeout: 5000 });
    return data.authenticated;
  } catch (error) {
    const status = (error as { response?: { status?: number } }).response?.status;
    if (status === 401 || status === 403) return false;
    throw error;
  }
}

export async function unlockLoveLab(
  password: string,
  username: string = 'admin'
): Promise<{ success: boolean; message: string }> {
  const isEn = typeof localStorage !== 'undefined'
    && typeof localStorage.getItem === 'function'
    && (localStorage.getItem('daylight-lang') || localStorage.getItem('app-lang')) === 'en';
  try {
    const { data } = await api.post<AuthenticatedLoveLabSession>('/auth/login', {
      username: username.trim() || 'admin',
      password: password.trim(),
    });
    if (data.player.role !== 'admin' && data.player.role !== 'owner') {
      await api.post('/auth/logout');
      clearAccessToken();
      return {
        success: false,
        message: isEn
          ? 'This account does not have administrator privileges.'
          : 'Tài khoản này không có quyền quản trị viên.',
      };
    }

    const token = data.access_token || data.token;
    if (!token) throw new Error('Authentication response did not include an access token');
    setAccessToken(token);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:session-refreshed', {
        detail: { token, player: data.player },
      }));
    }
    return {
      success: true,
      message: isEn ? 'Signed in with shared administrator session.' : 'Đã đăng nhập bằng phiên quản trị chung.',
    };
  } catch (error) {
    return {
      success: false,
      message: getAuthLoginErrorMessage(error, isEn ? 'en' : 'vi'),
    };
  }
}

export async function lockLoveLab(): Promise<void> {
  try {
    await api.post('/auth/logout');
  } finally {
    clearAccessToken();
  }
}

export async function fetchLoveExperiences(): Promise<LoveExperienceSummary[]> {
  const { data } = await api.get<LoveExperienceSummary[]>('/love-lab/experiences');
  return data;
}

export async function createLoveExperience(payload: {
  type: 'confession' | 'love_page' | 'mystery_gift';
  title: string;
  recipient_name: string;
  theme_config?: Record<string, unknown>;
  content_config?: Record<string, unknown>;
}): Promise<LoveExperienceSummary> {
  const { data } = await api.post<LoveExperienceSummary>('/love-lab/experiences', payload);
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
  const { data } = await api.put<LoveExperienceSummary>(`/love-lab/experiences/${experienceId}`, payload);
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
