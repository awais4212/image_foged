
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "ImageForge – Free WebP & AVIF Image Converter",
  description:
    "Convert JPG, JPEG, PNG, GIF, BMP, TIFF and other images to WebP and AVIF. Free, private, fast, and processed locally in your browser.",
  applicationName: "ImageForge",

  verification: {
    google: "_kgoEjEBEVtBQxy8f7V2C7P7UB8Ycz3fbog-xvtCs-U",
  },

  authors: [
    {
      name: "Awais",
      url: "https://github.com/awais4212",
    },
  ],

  keywords: [
    "Image converter",
    "WebP converter",
    "AVIF converter",
    "JPG to WebP",
    "PNG to AVIF",
    "Free image optimizer",
  ],

  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
