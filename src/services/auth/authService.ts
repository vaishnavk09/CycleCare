import { api } from '../../utils/api';
import { User, UserRole, APIResponse } from '../../types';

export interface AuthenticationResult {
  success: boolean;
  user?: User;
  token?: string;
  refreshToken?: string;
  expiresIn?: number;
  error?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  organizationId?: string;
  twoFactorCode?: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
  organizationId?: string;
  inviteCode?: string;
}

export class AuthenticationService {
  private apiUrl = '/api/auth';

  constructor() {
    // Config not strictly needed with proxy, but kept for compatibility
  }

  async login(credentials: LoginCredentials): Promise<AuthenticationResult> {
    try {
      const response = await api.post(`${this.apiUrl}/login`, credentials);
      const { token, user } = response.data;

      // Store token
      localStorage.setItem('token', token);

      return {
        success: true,
        user: user,
        token: token,
        expiresIn: 3600 // Default 1h from backend
      };
    } catch (error) {
      console.error('Login error:', error);
      const err = error as { response?: { data?: { msg?: string; errors?: { msg: string }[] } } };
      return {
        success: false,
        error: err.response?.data?.msg || err.response?.data?.errors?.[0]?.msg || 'Login failed'
      };
    }
  }

  async register(data: RegisterData): Promise<AuthenticationResult> {
    try {
      const response = await api.post(`${this.apiUrl}/register`, data);
      const { token } = response.data;

      // Store token
      localStorage.setItem('token', token);

      // Fetch user data after registration to get full profile
      // Or just return success and let frontend handle redirect
      return {
        success: true,
        token: token,
        expiresIn: 3600
      };
    } catch (error) {
      console.error('Registration error:', error);
      const err = error as { response?: { data?: { msg?: string; errors?: { msg: string }[] } } };
      return {
        success: false,
        error: err.response?.data?.msg || err.response?.data?.errors?.[0]?.msg || 'Registration failed'
      };
    }
  }

  async logout(): Promise<boolean> {
    try {
      localStorage.removeItem('token');
      return true;
    } catch (error) {
      console.error('Logout error:', error);
      return false;
    }
  }

  async verifyToken(token: string): Promise<{ isValid: boolean; user?: User; error?: string }> {
    try {
      // If we have a token, try to fetch current user
      if (!token) return { isValid: false, error: 'No token' };
      
      const response = await api.get(`${this.apiUrl}/me`, {
        headers: {
          'x-auth-token': token
        }
      });

      return {
        isValid: true,
        user: response.data
      };
    } catch (error) {
       console.error('Token verification error:', error);
       return { isValid: false, error: 'Invalid token' };
    }
  }

  // Placeholder methods to maintain interface compatibility
  // These should be implemented in backend if needed
  async refreshToken(_refreshToken: string): Promise<AuthenticationResult> {
      void _refreshToken;
      return { success: false, error: 'Not implemented' };
  }

  async changePassword(_userId: string, _current: string, _newPass: string): Promise<APIResponse<boolean>> {
      void _userId; void _current; void _newPass;
      return { success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not implemented' } };
  }

  async resetPassword(_email: string): Promise<APIResponse<boolean>> {
      void _email;
      return { success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not implemented' } };
  }
   
  async verifyPasswordResetToken(_token: string): Promise<APIResponse<{ userId: string }>> {
       void _token;
       return { success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not implemented' } };
  }

  async resetPasswordWithToken(_token: string, _newPass: string): Promise<APIResponse<boolean>> {
       void _token; void _newPass;
       return { success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not implemented' } };
  }
}

export default AuthenticationService;
