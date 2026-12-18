import * as SecureStore from 'expo-secure-store';
import {
  TokenResponse,
  AppConfigResponse,
  Category,
  Subcategory,
  CategoryEntry,
  HomePopupConfig,
  SocialContactConfig,
  CompleteProfileRequest,
  UpdateProfileRequest,
  CreateIssueReportRequest,
} from '@mobimatch/api-contracts';

const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://mobimatch-backend-gw7a.onrender.com';

class UserApiClient {
  private baseUrl: string = DEFAULT_API_URL;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  setBaseUrl(url: string) {
    this.baseUrl = url.replace(/\/$/, '');
  }

  setTokens(accessToken: string | null, refreshToken: string | null) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    if (accessToken && refreshToken) {
      SecureStore.setItemAsync('mobimatch_user_access_token', accessToken).catch(() => {});
      SecureStore.setItemAsync('mobimatch_user_refresh_token', refreshToken).catch(() => {});
    } else {
      SecureStore.deleteItemAsync('mobimatch_user_access_token').catch(() => {});
      SecureStore.deleteItemAsync('mobimatch_user_refresh_token').catch(() => {});
    }
  }

  async restoreSession(): Promise<any | null> {
    try {
      const [access, refresh] = await Promise.all([
        SecureStore.getItemAsync('mobimatch_user_access_token'),
        SecureStore.getItemAsync('mobimatch_user_refresh_token'),
      ]);
      if (!access && !refresh) return null;
      this.accessToken = access;
      this.refreshToken = refresh;
      const user = await this.request<any>('/v1/users/me');
      return user;
    } catch {
      this.setTokens(null, null);
      return null;
    }
  }

  getTokens() {
    return { accessToken: this.accessToken, refreshToken: this.refreshToken };
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    if (options.body) {
      headers['Content-Type'] = 'application/json';
    }

    if (this.accessToken) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }

    let response: Response;
    try {
      response = await fetch(url, { ...options, headers });
    } catch {
      throw new Error('Network connection error. Please check your internet connection.');
    }

    if (response.status === 401 && this.refreshToken && !endpoint.includes('/auth/refresh')) {
      const refreshed = await this.refreshSession();
      if (refreshed) {
        headers['Authorization'] = `Bearer ${this.accessToken}`;
        response = await fetch(url, { ...options, headers });
      }
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const message =
        data?.error?.message || `Request failed with status ${response.status}`;
      const code = data?.error?.code || 'API_ERROR';
      const error: any = new Error(message);
      error.code = code;
      error.status = response.status;
      throw error;
    }

    return data as T;
  }

  async getAppConfig(): Promise<AppConfigResponse> {
    return this.request<AppConfigResponse>('/v1/app-config');
  }

  async googleAuth(idToken: string): Promise<TokenResponse> {
    const res = await this.request<TokenResponse>('/v1/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken, clientApp: 'user' }),
    });
    this.setTokens(res.accessToken, res.refreshToken);
    return res;
  }

  async demoLogin(email: string): Promise<TokenResponse> {
    const res = await this.request<TokenResponse>('/v1/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ email, clientApp: 'user' }),
    });
    this.setTokens(res.accessToken, res.refreshToken);
    return res;
  }

  async refreshSession(): Promise<boolean> {
    if (!this.refreshToken) return false;
    try {
      const res = await this.request<{ accessToken: string; refreshToken: string }>(
        '/v1/auth/refresh',
        {
          method: 'POST',
          body: JSON.stringify({ refreshToken: this.refreshToken }),
        }
      );
      this.setTokens(res.accessToken, res.refreshToken);
      return true;
    } catch {
      this.setTokens(null, null);
      return false;
    }
  }

  async logout(): Promise<void> {
    if (this.refreshToken) {
      await this.request('/v1/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: this.refreshToken }),
      }).catch(() => {});
    }
    this.setTokens(null, null);
  }

  async logoutAll(): Promise<void> {
    await this.request('/v1/auth/logout-all', { method: 'POST' });
    this.setTokens(null, null);
  }

  async completeProfile(data: CompleteProfileRequest): Promise<any> {
    return this.request('/v1/users/complete-profile', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateProfile(data: UpdateProfileRequest): Promise<any> {
    return this.request('/v1/users/me', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deleteAccount(): Promise<any> {
    const res = await this.request('/v1/users/me', { method: 'DELETE' });
    this.setTokens(null, null);
    return res;
  }

  // Category & Subcategory Public Endpoints
  async getCategories(query?: string): Promise<Category[]> {
    const q = query && query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
    return this.request<Category[]>(`/v1/categories${q}`);
  }

  async getCategorySubcategories(categoryId: string, query?: string): Promise<Subcategory[]> {
    const q = query && query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
    return this.request<Subcategory[]>(`/v1/categories/${categoryId}/subcategories${q}`);
  }

  async getCategoryEntries(
    categoryId: string,
    query?: string,
    subcategoryId?: string
  ): Promise<CategoryEntry[]> {
    const params: string[] = [];
    if (query && query.trim()) params.push(`q=${encodeURIComponent(query.trim())}`);
    if (subcategoryId) params.push(`subcategoryId=${encodeURIComponent(subcategoryId)}`);
    const qs = params.length > 0 ? `?${params.join('&')}` : '';
    return this.request<CategoryEntry[]>(`/v1/categories/${categoryId}/entries${qs}`);
  }

  async submitReport(data: CreateIssueReportRequest): Promise<any> {
    return this.request('/v1/reports', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Advertisement & Monetization
  async getAdConfig(): Promise<any> {
    return this.request('/v1/ads/config');
  }

  async recordBannerClick(bannerId: string): Promise<any> {
    return this.request(`/v1/ads/banners/${bannerId}/click`, {
      method: 'POST',
    });
  }

  async recordBannerImpression(bannerId: string): Promise<any> {
    return this.request(`/v1/ads/banners/${bannerId}/impression`, {
      method: 'POST',
    });
  }

  // Home Popup & Social Contact Config
  async getPopupConfig(): Promise<HomePopupConfig> {
    return this.request<HomePopupConfig>('/v1/popup/config');
  }

  async getSocialConfig(): Promise<SocialContactConfig> {
    return this.request<SocialContactConfig>('/v1/social/config');
  }
}

export const userApi = new UserApiClient();
