import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AppWrapper } from "@/context/context";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Cascata Grill",
  description: "Sistema de gestão NIC Tecnologias",
};

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

// Definir as classes de fonte fora do componente para evitar re-renders
const fontClasses = `${geistSans.variable} ${geistMono.variable} antialiased`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={fontClasses} suppressHydrationWarning>
        <AppWrapper>
          {children}
          <Toaster />
          <SonnerToaster />
        </AppWrapper>
      </body>
    </html>
  );
}
