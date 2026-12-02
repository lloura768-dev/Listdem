import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { SocketProvider } from "@/context/SocketContext";
import { Navbar } from "@/components/Navbar";
import { LiveDispatchToast } from "@/components/LiveDispatchToast";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Listdem — Live Reverse E-Commerce Marketplace",
  description:
    "Post what you want to buy and watch local sellers pitch live in real time — Uber-style reverse commerce.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        <AuthProvider>
          <SocketProvider>
            <div className="min-h-screen flex flex-col">
              <Navbar />
              <main className="flex-1">{children}</main>
              <LiveDispatchToast />
            </div>
          </SocketProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
