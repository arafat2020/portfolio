import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Arafat Mannan | Full-stack developer",
  description:
    "Explore my databases, developer tools, and interactive applications.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
