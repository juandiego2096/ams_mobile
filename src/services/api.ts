import axios, {
  AxiosError,
  AxiosHeaders,
  AxiosRequestHeaders,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';

let accessToken: string | null = null;
let refreshToken: string | null = null;

// Permite que AuthContext registre cómo “cerrar sesión” si todo falla
let onUnauthorizedLogout: (() => Promise<void> | void) | null = null;
export const setOnUnauthorizedLogout = (cb: typeof onUnauthorizedLogout) => {
  onUnauthorizedLogout = cb;
};

export const setAuthTokens = (tokens: { access: string | null; refresh?: string | null }) => {
  accessToken = tokens.access;
  if (tokens.refresh !== undefined) refreshToken = tokens.refresh;
};

export const clearAuthTokens = () => {
  accessToken = null;
  refreshToken = null;
};

export const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 20000,
});

// ---------- REQUEST: agrega Authorization si hay token ----------
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (!config.skipAuth && accessToken) {
    if (config.headers instanceof AxiosHeaders) {
      config.headers.set('Authorization', `${accessToken}`);
    } else {
      // No hagas spread sobre posibles tipos no-objeto; asigna directo
      if (!config.headers) {
        config.headers = {} as AxiosRequestHeaders;
      }
      (config.headers as Record<string, any>).Authorization = `${accessToken}`;
    }
  }
  return config;
});

// ---------- REFRESH: evita condición de carrera ----------
let refreshingPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  if (!refreshToken) throw new Error('No refresh token');
  if (!refreshingPromise) {
    // IMPORTANT: saltarse auth aquí para no entrar en bucle
    refreshingPromise = api
      .post<{ token: string; refreshToken?: string }>(
        '/auth/refresh',
        { refreshToken },
        { skipAuth: true }
      )
      .then((res) => {
        const newAccess = res.data.token;
        const newRefresh = res.data.refreshToken ?? refreshToken;
        accessToken = newAccess;
        refreshToken = newRefresh;
        // También actualiza el default para futuras requests creadas sin interceptor
        api.defaults.headers.common.Authorization = `${newAccess}`;
        return newAccess;
      })
      .finally(() => {
        refreshingPromise = null;
      });
  }
  return refreshingPromise;
}

// ---------- RESPONSE: reintento tras 401 con refresh ----------
api.interceptors.response.use(
  (res: AxiosResponse) => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig | undefined;

    const status = error.response?.status;
    const is401 = status === 401;

    if (is401 && original && !original._retry && refreshToken) {
      try {
        original._retry = true;
        const newAccess = await refreshAccessToken();
        // Reintenta la petición original con el token nuevo
        if (original.headers instanceof AxiosHeaders) {
          original.headers.set('Authorization', `${newAccess}`);
        } else {
          if (!original.headers) {
            original.headers = new AxiosHeaders();
          }
          if (original.headers instanceof AxiosHeaders) {
            original.headers.set('Authorization', `${newAccess}`);
          } else {
            (original.headers as Record<string, any>).Authorization = `${newAccess}`;
          }
        }
        return api.request(original);
      } catch (e) {
        // refresh falló
        await onUnauthorizedLogout?.();
      }
    }

    // Otros errores o no hay refresh → propaga
    return Promise.reject(error);
  }
);