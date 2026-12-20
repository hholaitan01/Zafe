import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

const url = (process.env.NEXT_PUBLIC_APP_URL || "https://getzafe.vercel.app").replace(/\/$/, "");
const description = "Escrow for Nigerian importers buying from Chinese suppliers. Pay in stages, release money as production starts and goods ship, and get it back if the supplier fails to deliver.";

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: "Zafe: escrow for importing from China", template: "%s · Zafe" },
  description,
  openGraph: { type: "website", siteName: "Zafe", title: "Zafe: escrow for importing from China", description, images: ["/og.png"], locale: "en_NG" },
  twitter: { card: "summary_large_image", title: "Zafe: escrow for importing from China", description, images: ["/og.png"] },
  icons: { icon: "/favicon.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#F8FAFC", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
