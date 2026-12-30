import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { ApiConfigBanner } from "@/components/ApiConfigBanner";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Velvet — Creator Subscription Platform",
  description: "Exclusive creator memberships and crypto-powered PPV content",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} min-h-screen bg-zinc-950 text-white antialiased`}>
        <ApiConfigBanner />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
