import type { AxiosRequestConfig } from "axios";

export interface ApiErrorResponse {
  error?: string;
}

export interface ApiRequestConfig extends AxiosRequestConfig {
  params?: Record<string, unknown>;
}
