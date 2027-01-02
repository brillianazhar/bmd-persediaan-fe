"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@heroui/react";

type Item = { href: string; label: string; icon: React.ReactNode };

// Dipakai semua tombol sidebar: geometrinya sama di kedua mode, jadi ikon tidak bergeser
export const ITEM =
  "w-full min-w-0 justify-start gap-3 overflow-hidden rounded-xl px-3 text-sm font-medium [&_svg]:mx-0 [&_svg]:shrink-0";

export const fade = (hidden: boolean) =>
  `overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 motion-reduce:transition-none ${hidden ? "max-w-0 opacity-0" : "max-w-40 opacity-100"}`;

export default function SideNav({
  items,
  minimize,
}: {
  items: Item[];
  minimize: boolean;
}) {
  const path = usePathname();
  const router = useRouter();
  const navRef = useRef<HTMLElement>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [clicked, setClicked] = useState<{ from: string; to: string }>();
  const [pill, setPill] = useState<{ y: number; h: number } | null>(null);

  const current = clicked?.from === path ? clicked.to : path;
  const activeHref = items.find((m) => current.startsWith(m.href))?.href;
  const target = hovered ?? activeHref;

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    const update = () => {
      const el = nav.querySelector<HTMLElement>(`[data-href="${target}"]`);
      setPill(el ? { y: el.offsetTop, h: el.offsetHeight } : null);
    };

    const observer = new ResizeObserver(update);
    observer.observe(nav);
    nav.querySelectorAll("[data-href]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [target, items.length]);

  const DURASI = 400; // milidetik, makin besar makin lambat

  return (
    <nav
      ref={navRef}
      style={{ position: "relative", isolation: "isolate" }}
      onMouseLeave={() => setHovered(null)}
      className="w-full min-h-0 flex flex-col gap-1 overflow-x-hidden overflow-y-auto [scrollbar-width:none]"
    >
      {pill && (
        <span
          aria-hidden
          className="pointer-events-none rounded-xl motion-reduce:transition-none!"
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: "100%",
            height: pill.h,
            transform: `translateY(${pill.y}px)`,
            backgroundColor: "#000000",
            transition: `transform ${DURASI}ms cubic-bezier(0.22, 1, 0.36, 1), height ${DURASI}ms cubic-bezier(0.22, 1, 0.36, 1)`,
          }}
        />
      )}

      {items.map((m) => (
        <div
          key={m.href}
          data-href={m.href}
          title={minimize ? m.label : undefined}
          className="flex shrink-0"
          onMouseEnter={() => setHovered(m.href)}
        >
          <Button
            variant="ghost"
            aria-label={m.label}
            aria-current={m.href === activeHref ? "page" : undefined}
            className={`${ITEM} relative z-10 bg-transparent hover:bg-transparent data-[hovered=true]:bg-transparent data-[pressed=true]:bg-transparent transition-colors duration-300 ${m.href === target ? "text-white" : ""}`}
            onPress={() => {
              setClicked({ from: path, to: m.href });
              router.push(m.href);
            }}
          >
            {m.icon}
            <span className={fade(minimize)}>{m.label}</span>
          </Button>
        </div>
      ))}
    </nav>
  );
}
