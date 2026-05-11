import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Baia de Trabalho Compartilhado — OABSP/CAASP',
  description: 'Sistema de monitoramento de baias de coworking OABSP/CAASP',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  )
}
