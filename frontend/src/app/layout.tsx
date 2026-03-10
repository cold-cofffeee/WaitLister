import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { Navbar } from "@/components/navbar";

const inter = Inter({ subsets: ["latin"] });

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

async function fetchPublicSettings() {
  try {
    const res = await fetch(`${API_URL}/public/settings`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    return res.json() as Promise<{
      site_title: string;
      site_description: string;
      meta_keywords: string;
      meta_description: string;
      favicon_url: string;
      primary_color: string;
    }>;
  } catch {
    return null;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const s = await fetchPublicSettings();
  return {
    title:       s?.site_title       || "LaunchList — Viral Waitlist Builder",
    description: s?.meta_description || s?.site_description || "Create viral waitlist pages for your startup. Collect emails, rank users by referrals, and build hype before launch.",
    keywords:    s?.meta_keywords    || undefined,
    icons: {
      icon:     s?.favicon_url || "/favicon.ico",
      shortcut: s?.favicon_url || "/favicon.ico",
      apple:    "/apple-touch-icon.png",
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await fetchPublicSettings();
  const themeColor = s?.primary_color || "#4f46e5";

  return (
    <html lang="en">
      <head>
        <meta name="theme-color" content={themeColor} />
      </head>
      <body className={inter.className}>
        <AuthProvider>
          <Navbar />
          <main className="min-h-screen">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
