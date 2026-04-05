import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tribal Nation CEDS Economic Dashboard",
  description: "Interactive CEDS strategy dashboard for Cherokee Nation, OK and White Earth Nation, MN."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
