import type { Metadata } from "next";
// Self-hosted fonts (bundled from npm, no Google Fonts request at runtime)
import "@fontsource/roboto/700.css"; // Brand identity · Bold
import "@fontsource-variable/bricolage-grotesque"; // Headings · SemiBold / Bold
import "@fontsource-variable/public-sans"; // Body · Regular / Medium
import "./globals.css";
import { RouteProgress } from "@/components/ui/Spinner";
import { Web3Providers } from "@/components/wallet/Web3Providers";

export const metadata: Metadata = {
  title: "MineNet",
  description: "Decentralized mineral supply chain and AI-powered marketplace",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Web3Providers>{children}</Web3Providers>
        <RouteProgress />
      </body>
    </html>
  );
}
