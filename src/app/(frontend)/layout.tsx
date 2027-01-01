import React from "react"
import type { Metadata } from "next"
import "./styles.css"

const title = "مَدار · منصة إدارة الابتكار"
const description =
  "An Arabic-first innovation management platform that helps organizations collect, evaluate, and implement employee ideas while tracking business impact, rewards, and ROI."

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title,
  description,
  robots: { follow: false, index: false },
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title,
    description,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ar">
      <body className="min-h-screen bg-white text-zinc-950 antialiased">
        <div id="root" tabIndex={-1}>
          {children}
        </div>
      </body>
    </html>
  )
}
