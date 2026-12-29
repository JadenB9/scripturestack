"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useKeyboard } from "@/lib/screen";
import { CommandPalette } from "./CommandPalette";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { ThemeProvider } from "./ThemeProvider";

type Shell = { openCommand: () => void; closeCommand: () => void; isCommandOpen: boolean };

const ShellContext = createContext<Shell | null>(null);

export function useShell() {
  const shell = useContext(ShellContext);
  if (!shell) throw new Error("useShell must be used within AppShell");
  return shell;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [isCommandOpen, setOpen] = useState(false);
  const openCommand = useCallback(() => setOpen(true), []);
  const closeCommand = useCallback(() => setOpen(false), []);
  useKeyboard();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <ThemeProvider>
      <ShellContext.Provider value={{ openCommand, closeCommand, isCommandOpen }}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-[var(--paper)] focus:p-3"
        >
          Skip to the page
        </a>
        <Header />
        <main id="main" className="min-h-[70svh]">
          {children}
        </main>
        <Footer />
        <CommandPalette />
      </ShellContext.Provider>
    </ThemeProvider>
  );
}
