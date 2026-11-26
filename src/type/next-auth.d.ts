import type { DefaultSession, DefaultUser } from "next-auth";

type Role = "admin" | "pengurus";

declare module "next-auth" {
  interface User extends DefaultUser {
    username: string;
    role: Role;
    bagian: string;
  }

  interface Session {
    user: {
      username: string;
      role: Role;
      bagian: string;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    username?: string;
    role?: Role;
    bagian?: string;
  }

  interface Session {
    user: DefaultSession["user"] & {
      username?: string;
      bagian?: string;
    };
  }
}
