"use client";
import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { Button, ListBox, Select, Separator, Spinner } from "@heroui/react";
import { api, errMsg } from "@/lib/api";
import { UserProfile } from "@/type/layoutType";
import axios from "axios";
import {
  Boxes,
  Building2,
  ChevronLeft,
  ChevronRight,
  CircleUser,
  ClipboardPlus,
  Layers,
  LayoutGrid,
  LogOut,
  Moon,
  PackageMinus,
  PackagePlus,
  RefreshCw,
  Summary,
  Sun,
} from "lucide-react";
import { ubahTema } from "@/lib/theme";
import SideNav, { ITEM, fade } from "./SideNav";

const MENU = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: <LayoutGrid className="size-4" />,
  },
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
    href: "/sinkronisasi-lra",
    label: "Sinkronisasi LRA",
    icon: <RefreshCw className="size-4" />,
  },
  {
    href: "/rekap",
    label: "Rekap Data",
    icon: <Summary className="size-4" />,
    roles: ["admin"],
  },
];

let cacheMe: UserProfile | null = null;

export default function AppShell({
  children,
  sidebarMin = false,
}: {
  children: React.ReactNode;
  sidebarMin?: boolean;
}) {
  const [me, setMe] = useState<UserProfile | null>(cacheMe);
  const [err, setErr] = useState("");
  const [minimize, setMinimize] = useState<boolean>(sidebarMin);

  useEffect(() => {
    api
      .get<UserProfile>("/me")
      .then((r) => {
        cacheMe = r.data;
        setMe(r.data);
      })
      .catch((e: unknown) => {
        if (axios.isAxiosError(e) && e.response?.status === 401) {
          signOut({ callbackUrl: "/login" });
        } else {
          setErr(errMsg(e));
        }
      });
  }, []);

  const toggleSidebar = () => {
    const next = !minimize;
    setMinimize(next);
    document.cookie = `sidebar=${next ? "min" : "open"}; path=/; max-age=31536000; samesite=lax`;
  };

  const nama = me?.nama || me?.username;

  return (
    <div className="flex h-screen max-h-screen w-full overflow-hidden">
      <div className="ml-3 h-full flex items-center py-3">
        {/* Hanya lebar yang dianimasikan; padding dan radius tetap */}
        <aside
          className={`max-h-full flex flex-col gap-y-4 overflow-hidden rounded-2xl bg-surface px-4 py-5 shrink-0 drop-shadow-sm transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${minimize ? "w-18" : "w-56"}`}
        >
          <p className="flex shrink-0 items-center justify-center gap-3 px-3 text-lg font-semibold text-accent">
            <span className={fade(minimize)}>{minimize ? "F" : "Formada"}</span>
          </p>
          <div className="w-full flex justify-center">
            <Button
              variant="ghost"
              aria-label={minimize ? "Perbesar sidebar" : "Perkecil sidebar"}
              aria-expanded={!minimize}
              onPress={toggleSidebar}
              isIconOnly
            >
              {minimize ? (
                <ChevronRight className={`size-4`} />
              ) : (
                <ChevronLeft className={`size-4`} />
              )}
            </Button>
          </div>

          {me?.role === "admin" && (
            <Select
              aria-label="Pilih bagian"
              className="w-full shrink-0"
              variant="secondary"
              value={me.bagian.id}
              onChange={(v) => {
                localStorage.setItem("bagian", String(v));
                location.reload();
              }}
            >
              <Select.Trigger className="flex h-9 w-full items-center gap-3 overflow-hidden px-3">
                <Building2 className="size-4 shrink-0" />
                <Select.Value
                  className={`min-w-0 flex-1 truncate pr-4 text-left ${fade(minimize)}`}
                />
                {!minimize && <Select.Indicator className={fade(minimize)} />}
              </Select.Trigger>
              <Select.Popover className="min-w-56 rounded-xl">
                <ListBox>
                  {me.daftar.map((b) => (
                    <ListBox.Item
                      className="rounded-xl"
                      key={b.id}
                      id={b.id}
                      textValue={b.nama}
                    >
                      {b.nama}
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>
          )}

          <Separator className="shrink-0" />
          <div
            className="flex h-6 shrink-0 items-center gap-3 px-3"
            title={minimize ? nama : undefined}
          >
            {me ? (
              <CircleUser className="size-4 shrink-0" />
            ) : (
              <Spinner size="sm" className="size-4 shrink-0" />
            )}
            <span className={`min-w-0 truncate text-sm ${fade(minimize)}`}>
              {nama}
            </span>
          </div>
          <Separator className="shrink-0" />

          <SideNav
            minimize={minimize}
            items={MENU.filter(
              (m) => !m.roles || m.roles.includes(me?.role ?? ""),
            )}
          />

          <Separator className="shrink-0" />
          <div className="flex shrink-0 flex-col gap-y-2 text-muted">
            <Button
              variant="ghost"
              aria-label="Ganti tema"
              // className={ITEM}
              className="w-full flex justify-center"
              onPress={ubahTema}
              isIconOnly
            >
              <Moon className="hidden size-4 dark:block" />
              <Sun className="size-4 dark:hidden" />
            </Button>
            <Button
              variant="ghost"
              aria-label="Keluar"
              // className={ITEM}
              className="w-full flex justify-center"
              onPress={() => signOut({ callbackUrl: "/login" })}
            >
              <LogOut className="size-4" />
              <span className={fade(minimize)}>Keluar</span>
            </Button>
          </div>
        </aside>
      </div>

      <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden">
        {err ? (
          <p
            role="alert"
            className="rounded-lg border border-danger p-4 text-danger"
          >
            {err}
          </p>
        ) : (
          <main className="flex-1 min-w-0 min-h-0 overflow-auto">
            {children}
          </main>
        )}
      </div>
    </div>
  );
}
