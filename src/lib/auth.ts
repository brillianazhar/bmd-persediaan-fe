import CredentialsProvider from "next-auth/providers/credentials";
import { getServerSession, type NextAuthOptions } from "next-auth";
import bcrypt from "bcryptjs";
import { BAGIAN } from "./registry";
import { pengguna } from "./users";
import type { AuthUser, AuthToken, Pengguna } from "@/type/authType";
import { ResolvedBagian } from "@/type/authType";

const DUMMY = bcrypt.hashSync("dummy-password", 10);
const gagal = new Map<string, { n: number; until: number }>();

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Username",
      credentials: {
        username: {},
        password: {},
      },
      async authorize(c) {
        const u = String(c?.username || "")
          .trim()
          .toLowerCase();

        const p = String(c?.password || "");

        if (!u || !p) return null;

        const g = gagal.get(u);

        if (g && g.until > Date.now()) {
          throw new Error("TERKUNCI");
        }

        let daftar: Pengguna[];

        try {
          daftar = await pengguna();
        } catch (e: unknown) {
          console.error(
            "[login] gagal membaca sheet Pengguna:",
            e instanceof Error ? e.message : e,
          );
          throw new Error("SERVER");
        }

        const row = daftar.find((x) => x.username === u);
        const ok = await bcrypt.compare(p, row?.hash || DUMMY);

        if (!row || !ok || !row.aktif) {
          let n = (g?.n || 0) + 1;
          let until = 0;

          if (n >= 5) {
            n = 0;
            until = Date.now() + 15 * 60_000;
          }

          gagal.set(u, { n, until });
          return null;
        }

        gagal.delete(u);

        const user: AuthUser = {
          id: row.username,
          name: row.nama,
          username: row.username,
          role: row.role,
          bagian: row.bagian,
        };

        return user;
      },
    }),
  ],

  callbacks: {
    jwt: ({ token, user }) => {
      if (user) {
        token.username = user.username;
        token.role = user.role;
        token.bagian = user.bagian;
      }

      return token;
    },

    session: ({ session, token }) => {
      session.user.username = token.username ?? "";
      session.user.role = token.role ?? "pengurus";
      session.user.bagian = token.bagian ?? "";

      return session;
    },
  },
};

// Pengurus terkunci ke bagiannya; admin boleh memilih bagian lewat ?bagian=
export async function resolveBagian(
  param?: string | null,
): Promise<ResolvedBagian | null> {
  const s = await getServerSession(authOptions);
  const u = s?.user as AuthUser | undefined;

  if (!u?.username) return null;

  const id = u.role === "admin" ? param || u.bagian || BAGIAN[0]?.id : u.bagian;

  const b = BAGIAN.find((x) => x.id === id);

  return b
    ? {
        b,
        role: u.role,
        username: u.username,
        nama: u.name || u.username,
      }
    : null;
}
