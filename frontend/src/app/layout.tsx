import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Barbearia e Salão — Gestão",
  description: "Gestão de barbearia e salão de beleza: atendimentos, despesas e fecho do mês.",
  appleWebApp: { capable: true, title: "Gestão", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  // "cover" para respeitar as zonas seguras (notch e barra inferior) no telefone
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f3f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0f11" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-AO" className={`${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
