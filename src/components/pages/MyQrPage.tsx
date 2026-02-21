"use client";

import { motion } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import dynamic from "next/dynamic";
import { stellarHelper } from "@/lib/stellar";
import { useAppStore } from "@/lib/store";
import type { PageView, SendMoneyParams } from "@/components/DashboardShell";

const QRCodeSVG = dynamic(
  () => import("qrcode.react").then((mod) => mod.QRCodeSVG),
  { ssr: false }
);

export default function MyQrPage({
  navigate,
}: {
  navigate: (page: PageView, params?: SendMoneyParams) => void;
}) {
  const users = useAppStore((s) => s.users);
  const accountId = stellarHelper.getPublicKey() ?? "";

  const currentUser = users.find((u) => u.accountId === accountId);
  const email = currentUser?.email ?? "";

  // Encode recipient details as JSON for efficient scanning
  const qrData = JSON.stringify({
    address: accountId,
    email: email,
    type: "stelo-payment"
  });

  function handleShare() {
    if (navigator.share) {
      navigator.share({
        title: "My Stellar Address",
        text: `${email}\n${accountId}`,
      });
    } else {
      navigator.clipboard.writeText(accountId);
      toast.success("Address copied to clipboard");
    }
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-md flex items-center gap-3 px-4 py-3 border-b border-gray-100">
        <button
          onClick={() => navigate("home")}
          className="p-2 rounded-lg hover:bg-gray-200 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-lg font-semibold">My QR Code</h1>
      </div>

      <div className="flex flex-col items-center px-6 pt-6">
        {/* Avatar */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-28 h-28 rounded-full bg-pink-50 p-2 overflow-hidden"
        >
          <img
            src="/images/avatar-1.png"
            alt="avatar"
            className="w-full h-full object-cover rounded-full"
          />
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-gray-500 text-sm mt-4"
        >
          Hello I am
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="text-xl font-bold mt-1"
        >
          {email}
        </motion.p>

        {/* QR Code */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-8 p-4 bg-white rounded-2xl shadow-sm"
        >
          {typeof window !== "undefined" && (
            <QRCodeSVG value={qrData} size={260} level="M" />
          )}
        </motion.div>

        {/* Share button */}
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          onClick={handleShare}
          className="mt-8 px-16 py-3.5 border border-gray-300 rounded-full text-sm text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Share
        </motion.button>
      </div>
    </div>
  );
}
