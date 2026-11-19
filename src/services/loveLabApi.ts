import type { AxiosRequestConfig } from 'axios';
import {
  api,
  clearLoveLabToken,
  getApiErrorMessage,
  getAuthLoginErrorMessage,
  getLoveLabToken,
  setLoveLabToken,
} from './api';

export { clearLoveLabToken, getLoveLabToken, setLoveLabToken };

export interface LoveExperienceSummary {
  id: string;
  type: 'confession' | 'love_page' | 'mystery_gift';
  title: string;
  slug: string;
  recipient_name: string;
  status: 'draft' | 'published' | 'archived';
  view_count: number;
  has_passcode?: boolean;
  accepted_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoveExperienceSection {
  id: string;
  type: string;
  title: string;
  content: string;
  date?: string;
  image_url?: string;
}

export interface LoveExperienceThemeConfig {
  palette?: string;
  particles?: string;
  font_family?: string;
  music_url?: string;
  [key: string]: unknown;
}

export interface LoveExperienceContentConfig {
  question?: string;
  message?: string;
  yes_text?: string;
  no_button_behavior?: 'dodge' | 'shrink' | 'runaway';
  celebration_message?: string;
  anniversary_date?: string;
  envelope_message?: string;
  revealed_gift?: string;
  sections?: LoveExperienceSection[];
  [key: string]: unknown;
}

export interface LoveExperienceDetail extends LoveExperienceSummary {
  owner_id?: string | null;
  theme_config: LoveExperienceThemeConfig;
  content_config: LoveExperienceContentConfig;
}

export interface PublicExperience {
  id: string;
  type: string;
  title: string;
  slug: string;
  recipient_name: string;
  theme_config: LoveExperienceThemeConfig;
  content_config: LoveExperienceContentConfig;
  has_passcode: boolean;
  accepted_at?: string | null;
}

interface LoveLabUnlockResponse {
  authenticated?: boolean;
  message?: string;
  token?: string | null;
  access_token?: string | null;
  expires_in?: number | null;
}

interface VerifyPasscodeResponse {
  verified?: boolean;
  valid?: boolean;
  experience?: PublicExperience;
}

export interface CreateLoveExperiencePayload {
  type: 'confession' | 'love_page' | 'mystery_gift';
  title: string;
  recipient_name: string;
  status?: 'draft' | 'published' | 'archived';
  recipient_passcode?: string;
  theme_config?: LoveExperienceThemeConfig;
  content_config?: LoveExperienceContentConfig;
}

export interface UpdateLoveExperiencePayload {
  title?: string;
  recipient_name?: string;
  status?: 'draft' | 'published' | 'archived';
  recipient_passcode?: string | null;
  theme_config?: LoveExperienceThemeConfig;
  content_config?: LoveExperienceContentConfig;
}

// Love Lab studio token lives in the single AuthTokenStore (services/api.ts) so
// unlock/lock never mutates the main platform access token (isolated slot).

function getPreferredLang(): 'vi' | 'en' {
  const isEn =
    typeof localStorage !== 'undefined'
    && typeof localStorage.getItem === 'function'
    && (localStorage.getItem('daylight-lang') || localStorage.getItem('app-lang')) === 'en';
  return isEn ? 'en' : 'vi';
}

function buildStudioRequestConfig(extra?: AxiosRequestConfig): AxiosRequestConfig {
  return {
    ...extra,
    withCredentials: true,
    _skipGlobalAuthLogout: true,
    headers: {
      ...(getLoveLabToken() ? { Authorization: `Bearer ${getLoveLabToken()}` } : {}),
      ...(extra?.headers as Record<string, string> | undefined),
    },
  };
}

function buildPublicRequestConfig(extra?: AxiosRequestConfig): AxiosRequestConfig {
  return {
    ...extra,
    withCredentials: true,
    _skipGlobalAuthLogout: true,
  };
}

export async function checkLoveLabSession(): Promise<boolean> {
  try {
    const { data } = await api.get<{ authenticated: boolean }>(
      '/love-lab/session',
      buildStudioRequestConfig()
    );
    return Boolean(data?.authenticated);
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
  const lang = getPreferredLang();
  const isEn = lang === 'en';

  try {
    const { data } = await api.post<LoveLabUnlockResponse>(
      '/love-lab/unlock',
      {
        username: username.trim() || 'admin',
        password: password.trim(),
      },
      buildPublicRequestConfig()
    );

    if (!data?.authenticated) {
      clearLoveLabToken();
      return {
        success: false,
        message:
          data?.message
          || (isEn
            ? 'Invalid administrator credentials. Access denied.'
            : 'Thông tin xác thực Quản trị viên không chính xác. Quyền truy cập bị từ chối.'),
      };
    }

    const token = data.access_token || data.token || null;
    setLoveLabToken(token);

    return {
      success: true,
      message:
        data.message
        || (isEn
          ? 'Unlocked Love Lab Studio successfully.'
          : 'Mở khóa Xưởng Tình Yêu thành công.'),
    };
  } catch (error) {
    clearLoveLabToken();
    return {
      success: false,
      message: getAuthLoginErrorMessage(error, lang),
    };
  }
}

export async function lockLoveLab(): Promise<void> {
  try {
    await api.post('/love-lab/lock', {}, buildStudioRequestConfig());
  } finally {
    clearLoveLabToken();
  }
}

export async function fetchLoveExperiences(): Promise<LoveExperienceSummary[]> {
  const { data } = await api.get<LoveExperienceSummary[]>(
    '/love-lab/experiences',
    buildStudioRequestConfig()
  );
  return data;
}

export async function getLoveExperience(experienceId: string): Promise<LoveExperienceDetail> {
  const { data } = await api.get<LoveExperienceDetail>(
    `/love-lab/experiences/${experienceId}`,
    buildStudioRequestConfig()
  );
  return data;
}

export async function createLoveExperience(
  payload: CreateLoveExperiencePayload
): Promise<LoveExperienceSummary> {
  const { data } = await api.post<LoveExperienceSummary>(
    '/love-lab/experiences',
    payload,
    buildStudioRequestConfig()
  );
  return data;
}

export async function updateLoveExperience(
  experienceId: string,
  payload: UpdateLoveExperiencePayload
): Promise<LoveExperienceSummary> {
  const { data } = await api.put<LoveExperienceSummary>(
    `/love-lab/experiences/${experienceId}`,
    payload,
    buildStudioRequestConfig()
  );
  return data;
}

export async function deleteLoveExperience(experienceId: string): Promise<void> {
  await api.delete(`/love-lab/experiences/${experienceId}`, buildStudioRequestConfig());
}

export async function getPublicExperience(
  slug: string,
  passcode?: string
): Promise<PublicExperience> {
  const { data } = await api.get<PublicExperience>(
    `/love-lab/public/${slug}`,
    buildPublicRequestConfig(passcode ? { params: { passcode } } : undefined)
  );
  return data;
}

export const fetchPublicExperience = getPublicExperience;

function isPublicExperienceShape(value: unknown): value is PublicExperience {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.id === 'string' && typeof candidate.slug === 'string';
}

export async function verifyExperiencePasscode(
  slug: string,
  passcode: string
): Promise<PublicExperience> {
  const lang = getPreferredLang();
  const { data } = await api.post<PublicExperience | VerifyPasscodeResponse>(
    `/love-lab/public/${slug}/verify`,
    { passcode },
    buildPublicRequestConfig()
  );

  if (isPublicExperienceShape(data)) {
    return data;
  }

  const verifiedFlag = data?.verified ?? data?.valid;
  if (verifiedFlag === false) {
    throw new Error(
      lang === 'en' ? 'Incorrect passcode. Please try again.' : 'Mã bảo vệ chưa đúng. Vui lòng thử lại.'
    );
  }

  if (data?.experience && isPublicExperienceShape(data.experience)) {
    return data.experience;
  }

  return getPublicExperience(slug, passcode);
}

export async function acceptPublicExperience(slug: string): Promise<void> {
  try {
    await api.post(`/love-lab/public/${slug}/accept`, {}, buildPublicRequestConfig());
  } catch (error) {
    throw new Error(
      getApiErrorMessage(
        error,
        getPreferredLang() === 'en' ? 'Could not record acceptance.' : 'Không thể ghi nhận phản hồi.'
      )
    );
  }
}

export const recordPublicAcceptance = acceptPublicExperience;
