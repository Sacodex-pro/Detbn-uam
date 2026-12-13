import type { Metadata, Viewport } from "next";
import { Inter, Amiri } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-amiri",
});

export const metadata: Metadata = {
  title: {
    default: "DETBN-UAM | Plateforme communautaire",
    template: "%s | DETBN-UAM",
  },

  description:
    "DETBN-UAM, la plateforme numérique du Daïra : communauté, communication, apprentissage, ressources spirituelles et organisation.",

  applicationName: "DETBN-UAM",

  manifest: "/manifest.webmanifest",

  appleWebApp: {
    capable: true,
    title: "DETBN-UAM",
    statusBarStyle: "black-translucent",
  },

  icons: {
    icon: [
      {
        url: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },

  keywords: [
    "DETBN-UAM",
    "Daïra",
    "communauté",
    "Xassida",
    "Zikr",
    "Coran",
    "apprentissage",
    "cotisations",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#064E3B",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${amiri.variable}`}
    >
      <body className="min-h-screen bg-[#F5F7F5] font-sans text-[#17211D] antialiased">
        {children}
      </body>
    </html>
  );
}