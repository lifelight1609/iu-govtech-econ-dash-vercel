import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CEDS Economic Dashboard",
  description: "Interactive CEDS dashboard for tribal nation and Indiana agribioscience analysis."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
