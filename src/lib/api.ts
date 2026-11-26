import axios, { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/type/apiType";

export const api = axios.create({ baseURL: "/api" });

// Admin: bagian terpilih disimpan di localStorage
// dan ikut di setiap request
api.interceptors.request.use((c) => {
  const b =
    typeof window !== "undefined" ? localStorage.getItem("bagian") : null;

  if (b) {
    c.params = { ...c.params, bagian: b };
  }

  return c;
});

export const errMsg = (e: unknown): string => {
  if (axios.isAxiosError<ApiErrorResponse>(e)) {
    return e.response?.data?.error || e.message || "Terjadi kesalahan";
  }

  if (e instanceof Error) {
    return e.message;
  }

  return "Terjadi kesalahan";
};

export const rp = (n: number): string =>
  new Intl.NumberFormat("id-ID").format(Math.round(n || 0));
