import type { Metadata } from "next";

import { AppHeader } from "@/components/layout/app-header";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "System Design Lab",
    template: "%s · System Design Lab",
  },
  description:
    "Learn system design, draw a real architecture, and get deterministic feedback that names the decision you missed.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-small focus:bg-surface focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <AppHeader />
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-gutter py-section">
          {children}
        </main>
        <footer className="border-t border-border py-4">
          <div className="mx-auto w-full max-w-5xl px-gutter text-caption text-muted-foreground">
            System Design Lab — practice is the product.
          </div>
        </footer>
      </body>
    </html>
  );
}
