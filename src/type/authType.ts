import { BAGIAN } from "@/lib/registry";
import type { DefaultSession, DefaultUser } from "next-auth";

export interface Pengguna {
  username: string;
  nama: string;
  hash: string;
  role: "admin" | "pengurus";
  bagian: string;
  aktif: boolean;
}

export interface AuthUser extends DefaultUser {
  username: string;
  role: "admin" | "pengurus";
  bagian: string;
}

export interface AuthSession extends DefaultSession {
  user: {
    username: string;
    role: "admin" | "pengurus";
    bagian: string;
  } & DefaultSession["user"];
}

export interface AuthToken {
  role?: "admin" | "pengurus";
  bagian?: string;
  username?: string;
}

export interface ResolvedBagian {
  b: (typeof BAGIAN)[number];
  role: "admin" | "pengurus";
  username: string;
  nama: string;
}
