import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stelo",
  description:
    "Stellar blockchain wallet – payments, tokens, and rewards on Stellar testnet.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-100 min-h-screen">
        <Toaster richColors position="top-right" />
        {children}
      </body>
    </html>
  );
}
