"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Button, ListBox, Select, Separator } from "@heroui/react";
import { api, errMsg } from "@/lib/api";
import { UserProfile } from "@/type/layoutType";
import axios from "axios";
import {
  Boxes,
  ChevronLeft,
  ChevronRight,
  ClipboardPlus,
  LayoutGrid,
  LogOut,
  Moon,
  PackageMinus,
  PackagePlus,
  RefreshCw,
  Sun,
} from "lucide-react";
import { ubahTema } from "@/lib/theme";

const MENU = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: <LayoutGrid className="size-4" />,
  },
  // { href: "/saldo-awal", label: "Saldo Awal" },
  {
    href: "/pengadaan",
    label: "Pengadaan",
    icon: <ClipboardPlus className="size-4" />,
  },
  {
    href: "/pembelian",
    label: "Pembelian",
    icon: <PackagePlus className="size-4" />,
  },
  {
    href: "/pengeluaran",
    label: "Pengeluaran",
    icon: <PackageMinus className="size-4" />,
  },
  {
    href: "/stock-opname",
    label: "Stock Opname",
    icon: <Boxes className="size-4" />,
  },
  {
    href: "/sinkronisasi",
    label: "Sinkronisasi LRA",
    icon: <RefreshCw className="size-4" />,
  },
];

export default function AppShell({
  children,
  sidebarMin = false,
}: {
  children: React.ReactNode;
  sidebarMin?: boolean;
}) {
  const path = usePathname();
  const [me, setMe] = useState<UserProfile | null>(null);
  const [err, setErr] = useState("");
  const [minimize, setMinimize] = useState<boolean>(sidebarMin);
  const router = useRouter();
  // const [theme, setTheme] = useState<"light" | "dark">("light");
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

  useEffect(() => {
    console.log("AppShell mounted");

    api
      .get<UserProfile>("/me")
      .then((r) => setMe(r.data))
      .catch((e: unknown) => {
        // ...
      });

    return () => {
      console.log("AppShell unmounted");
    };
  }, []);

  const toggleSidebar = () => {
    const next = !minimize;
    setMinimize(next);
    document.cookie = `sidebar=${next ? "min" : "open"}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden">
      <div className="ml-3 h-full flex items-center py-15">
        <div
          className={`h-full flex flex-col gap-y-5 bg-surface ${minimize ? "w-18 rounded-2xl py-5 px-4" : "w-50 rounded-xl p-5"} drop-shadow-sm transition-all duration-300`}
        >
          <div className="flex flex-col justify-between items-center gap-y-2">
            <p className="text-lg font-semibold text-accent">
              {minimize ? "F" : "Formada"}
            </p>
            <Button
              className="flex justify-center items-center"
              variant="ghost"
              isIconOnly
              onPress={toggleSidebar}
            >
              {minimize ? (
                <ChevronRight className="size-4" />
              ) : (
                <ChevronLeft className="size-4" />
              )}
            </Button>
            {/* <p className="text-sm text-muted">{me?.bagian?.nama ?? "…"}</p> */}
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
          <div className="flex flex-col gap-y-3">
            <div>
              <Separator />
            </div>
            <div className="w-full flex items-center justify-center">
              <p className="truncate text-sm">{me?.nama || me?.username}</p>
            </div>
            <div>
              <Separator />
            </div>
          </div>
          <nav className="w-full flex flex-col gap-3">
            {MENU.map((m) => (
              <Button
                key={m.href}
                variant="ghost"
                isIconOnly={minimize}
                className={`transition-all duration-300 ${!minimize && "flex justify-start w-full px-3 py-2 rounded-xl"} text-sm font-medium ${path.startsWith(m.href) ? "bg-accent text-accent-foreground" : "hover:bg-default"}`}
                onPress={() => router.push(m.href)}
              >
                {m.icon}
                <p
                  className={`transition-all duration-300 ${minimize ? "hidden" : "block"}`}
                >
                  {m.label}
                </p>
              </Button>
            ))}
          </nav>
          <div>
            <Separator />
          </div>
          <div className="mt-auto text-xs text-muted flex flex-col gap-y-2">
            <Button
              variant="ghost"
              aria-label="Ganti tema"
              className={`transition-all duration-300 ${!minimize && "w-full px-3 py-2 rounded-xl"} text-sm font-medium`}
              isIconOnly
              onPress={ubahTema}
            >
              <Moon className="hidden size-4 dark:block" />
              <Sun className="size-4 dark:hidden" />
            </Button>
            <Button
              variant="ghost"
              className={`transition-all duration-300 ${!minimize && "w-full px-3 py-2 rounded-xl"} text-sm font-medium`}
              onPress={() => signOut({ callbackUrl: "/login" })}
              isIconOnly={minimize}
            >
              <LogOut className="size-4" />
              {!minimize && <p>Keluar</p>}
            </Button>
          </div>
        </div>
      </div>
      <div className="flex flex-col w-full h-screen">
        {err ? (
          <p
            role="alert"
            className="rounded-lg border border-danger p-4 text-danger"
          >
            {err}
          </p>
        ) : (
          <div className="overflow-auto">{children}</div>
        )}
      </div>
    </div>
  );
}
