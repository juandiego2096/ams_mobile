import 'axios';

declare module 'axios' {
  export interface AxiosRequestConfig<D = any> {
    skipAuth?: boolean;
    _retry?: boolean;
  }
  
  export interface InternalAxiosRequestConfig<D = any> {
    skipAuth?: boolean;
    _retry?: boolean;
  }
}