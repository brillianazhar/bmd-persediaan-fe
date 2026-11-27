"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Button, ListBox, Select } from "@heroui/react";
import { api, errMsg } from "@/lib/api";
import { UserProfile } from "@/type/layoutType";
import axios from "axios";

const MENU = [
  { href: "/dashboard", label: "Dashboard" },
  // { href: "/saldo-awal", label: "Saldo Awal" },
  { href: "/pengadaan", label: "Pengadaan" },
  { href: "/pembelian", label: "Pembelian" },
  { href: "/pengeluaran", label: "Pengeluaran" },
  { href: "/stock-opname", label: "Stock Opname" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [me, setMe] = useState<UserProfile | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api
      .get<UserProfile>("/me")
      .then((r) => setMe(r.data))
      .catch((e: unknown) => {
        if (axios.isAxiosError(e) && e.response?.status === 401) {
          signOut({ callbackUrl: "/login" });
        } else {
          setErr(errMsg(e));
        }
      });
  }, []);

  return (
    <div className="min-h-screen">
      <aside className="flex gap-6 border-r border-border bg-surface p-5">
        <div>
          <p className="text-lg font-semibold text-accent">SIM Persediaan</p>
          <p className="text-sm text-muted">{me?.bagian?.nama ?? "…"}</p>
        </div>
        {me?.role === "admin" && (
          <Select
            aria-label="Pilih bagian"
            fullWidth
            value={me.bagian.id}
            onChange={(v) => {
              localStorage.setItem("bagian", String(v));
              location.reload();
            }}
          >
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {me.daftar.map((b) => (
                  <ListBox.Item key={b.id} id={b.id} textValue={b.nama}>
                    {b.nama}
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
        )}
        <nav className="flex gap-1">
          {MENU.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className={`rounded-lg px-3 py-2 text-sm font-medium ${path.startsWith(m.href) ? "bg-accent text-accent-foreground" : "hover:bg-default"}`}
            >
              {m.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto text-xs text-muted">
          <p className="truncate">{me?.nama || me?.username}</p>
          <Button
            size="sm"
            variant="ghost"
            className="-ml-2 mt-1"
            onPress={() => signOut({ callbackUrl: "/login" })}
          >
            Keluar
          </Button>
        </div>
      </aside>
      <main className="min-w-0 p-6 lg:p-8">
        {err ? (
          <p
            role="alert"
            className="rounded-lg border border-danger p-4 text-danger"
          >
            {err}
          </p>
        ) : (
          children
        )}
      </main>
    </div>
  );
}
