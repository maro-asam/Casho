"use client"

import * as React from "react"
import { useSelectedLayoutSegments } from "next/navigation"
import { ThemeProvider as NextThemesProvider } from "next-themes"

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>
}

/**
 * Light / dark for Casho's own pages (site, dashboard, admin). Storefronts
 * (`app/store/…`) mount their own provider set by the merchant
 * (StoreAppearance in the store layout) — next-themes ignores a nested
 * provider, so this one has to step aside there.
 */
export function SiteThemeProvider({ children }: { children: React.ReactNode }) {
  const segments = useSelectedLayoutSegments()
  if (segments[0] === "store") return <>{children}</>
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      {children}
    </ThemeProvider>
  )
}
