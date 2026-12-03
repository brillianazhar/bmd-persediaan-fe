import "./globals.css";
import { IBM_Plex_Sans } from "next/font/google";
// import Providers from "./providers";
import { TEMA_SCRIPT } from "@/lib/theme";

const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex",
});

export const metadata = { title: "SIM Persediaan – Setda Kota Semarang" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning className={sans.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA_SCRIPT }} />
      </head>
      <body className="bg-background text-foreground antialiased">
        {children}
        {/* <Providers>{children}</Providers> */}
      </body>
    </html>
  );
}
