import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "G12++ Question Writer",
  description: "Coordinate freelance question writers for the G12++ exam.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
