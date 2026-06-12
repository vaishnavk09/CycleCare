
interface APIRequestConfig extends RequestInit {
  headers?: Record<string, string>;
}

interface APIError extends Error {
  response?: {
    data: unknown;
    status: number;
    statusText: string;
  };
}

// Helper to handle response
const handleResponse = async (response: Response) => {
  const contentType = response.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const error = (data && (data as Record<string, string>).message) || response.statusText;
    // Mimic axios error structure slightly for compatibility
    const customError: APIError = new Error(error);
    customError.response = {
      data: data,
      status: response.status,
      statusText: response.statusText,
    };
    throw customError;
  }

  return { data };
};

// Base fetch wrapper
const request = async (url: string, config: APIRequestConfig = {}) => {
  // Get token from localStorage
  const token = localStorage.getItem('token');
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token && { 'x-auth-token': token }),
    ...config.headers,
  };

  const baseUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
  const fullUrl = url.startsWith('http') ? url : `${baseUrl}${url}`;

  const response = await fetch(fullUrl, {
    ...config,
    headers,
  });

  return handleResponse(response);
};

export const api = {
  get: (url: string, config: APIRequestConfig = {}) => request(url, { ...config, method: 'GET' }),
  post: (url: string, data: unknown, config: APIRequestConfig = {}) => request(url, { ...config, method: 'POST', body: JSON.stringify(data) }),
  put: (url: string, data: unknown, config: APIRequestConfig = {}) => request(url, { ...config, method: 'PUT', body: JSON.stringify(data) }),
  delete: (url: string, config: APIRequestConfig = {}) => request(url, { ...config, method: 'DELETE' }),
};

export default api;
