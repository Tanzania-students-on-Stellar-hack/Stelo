"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, ExternalLink, ArrowUpRight, ArrowDownLeft, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { stellarHelper, type PaymentRecord } from "@/lib/stellar";
import { useAppStore } from "@/lib/store";
import { format } from "timeago.js";
import type { PageView, SendMoneyParams } from "@/components/DashboardShell";

export default function TransactionHistoryPage({
  navigate,
}: {
  navigate: (page: PageView, params?: SendMoneyParams) => void;
}) {
  const users = useAppStore((s) => s.users);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        await stellarHelper.getAccountData();
        const history = await stellarHelper.getPaymentHistory();
        setPayments(history);
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to load history");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  function resolveCounterparty(accountId: string) {
    const user = users.find((u) => u.accountId === accountId);
    return user?.email ?? accountId.substring(0, 8) + "…" + accountId.slice(-4);
  }

  function typeIcon(type: PaymentRecord["type"]) {
    switch (type) {
      case "sent":
        return <ArrowUpRight size={18} className="text-red-500" />;
      case "received":
        return <ArrowDownLeft size={18} className="text-green-500" />;
      case "create_account":
        return <Sparkles size={18} className="text-amber-500" />;
    }
  }

  function typeLabel(type: PaymentRecord["type"]) {
    switch (type) {
      case "sent":
        return "Sent";
      case "received":
        return "Received";
      case "create_account":
        return "Account Created";
    }
  }

  function typeColor(type: PaymentRecord["type"]) {
    switch (type) {
      case "sent":
        return "text-red-600";
      case "received":
        return "text-green-600";
      case "create_account":
        return "text-amber-600";
    }
  }

  return (
    <div className="min-h-screen pb-10">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-md flex items-center gap-3 px-4 py-3 border-b border-gray-100">
        <button
          onClick={() => navigate("home")}
          className="p-2 rounded-lg hover:bg-gray-200 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-lg font-semibold">📜 Transaction History</h1>
      </div>

      <div className="px-5">
        {loading && (
          <p className="text-sm text-gray-400 text-center py-12">⏳ Loading transactions…</p>
        )}

        {!loading && payments.length === 0 && (
          <div className="text-center py-12">
            <p className="text-4xl mb-3">📭</p>
            <p className="text-sm text-gray-400">No transactions yet. Fund your wallet to get started.</p>
          </div>
        )}

        <div className="space-y-3">
          {payments.map((tx, i) => (
            <motion.div
              key={tx.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="bg-white rounded-2xl px-4 py-3 shadow-sm"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {typeIcon(tx.type)}
                  <span className={`text-sm font-semibold ${typeColor(tx.type)}`}>
                    {typeLabel(tx.type)}
                  </span>
                </div>
                <span className={`text-sm font-bold ${typeColor(tx.type)}`}>
                  {tx.type === "sent" ? "-" : "+"}TSh {tx.amountTsh}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>{resolveCounterparty(tx.counterparty)}</span>
                <span>{format(tx.createdAt)}</span>
              </div>

              <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                <span className="text-xs text-gray-300 font-mono truncate max-w-[200px]">
                  {tx.hash.substring(0, 12)}…{tx.hash.slice(-6)}
                </span>
                <a
                  href={tx.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs text-indigo-500 font-medium hover:text-indigo-700 transition-colors"
                >
                  Explorer <ExternalLink size={12} />
                </a>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
