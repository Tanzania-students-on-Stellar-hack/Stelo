"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Banknote, ArrowRight, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { stellarHelper } from "@/lib/stellar";
import { useAppStore } from "@/lib/store";
import type { PageView, SendMoneyParams } from "@/components/DashboardShell";

const QUICK_AMOUNTS = ["5,000", "10,000", "50,000", "100,000"];

export default function OnRampPage({
  navigate,
}: {
  navigate: (page: PageView, params?: SendMoneyParams) => void;
}) {
  const { setUsdtestBalance, setXlmBalance } = useAppStore();
  const [amount, setAmount] = useState("");
  const [processing, setProcessing] = useState(false);
  const [done, setDone] = useState(false);
  const [usdtestReceived, setUsdtestReceived] = useState("");

  async function handleDeposit() {
    if (!amount.trim()) {
      toast.error("Enter an amount to deposit");
      return;
    }
    setProcessing(true);
    try {
      const cleaned = amount.replace(/[^0-9.]/g, "");
      // Convert TSh → USDTEST (1 USDTEST = 2580 TSh)
      const usdtest = (parseFloat(cleaned) / 2580).toFixed(2);

      // Ensure issuer is funded and user has a trustline before minting
      await stellarHelper.setupIssuer();
      await stellarHelper.getAccountData(); // refresh before checking trustline
      if (!stellarHelper.hasUSDTESTTrustline()) {
        toast.info("Setting up USDTEST trustline…");
        await stellarHelper.addTrustline();
        await stellarHelper.getAccountData();
      }

      // Mint USDTEST to user's account
      await stellarHelper.mintUSDTEST(usdtest);
      await stellarHelper.getAccountData();
      setUsdtestBalance(stellarHelper.getUSDTESTBalance());
      setXlmBalance(stellarHelper.getXLMBalance());
      setUsdtestReceived(usdtest);
      setDone(true);
      toast.success("💰 Deposit successful!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Deposit failed");
    } finally {
      setProcessing(false);
    }
  }

  if (done) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", damping: 15 }}
          className="text-center"
        >
          <CheckCircle size={64} className="text-green-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Deposit Complete!</h2>
          <p className="text-gray-500 text-sm mb-1">
            TSh {amount.replace(/[^0-9.,]/g, "")} → {usdtestReceived} USDTEST
          </p>
          <p className="text-xs text-gray-400 mb-8">
            (Testnet: USDTEST minted to your wallet)
          </p>
          <button
            onClick={() => navigate("home")}
            className="px-8 py-3 bg-black text-white rounded-xl font-semibold text-sm hover:bg-gray-800 transition-colors"
          >
            Back to Dashboard
          </button>
        </motion.div>
      </div>
    );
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
        <h1 className="text-lg font-semibold">💵 Deposit (On-Ramp)</h1>
      </div>

      <div className="px-5 pt-4 space-y-6">
        {/* Info card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-5"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-green-200 rounded-xl flex items-center justify-center">
              <Banknote size={24} className="text-green-700" />
            </div>
            <div>
              <p className="font-bold text-sm">Fiat to Crypto</p>
              <p className="text-xs text-gray-500">TSh → USDTEST on Stellar Testnet</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className="bg-white px-2 py-1 rounded-lg font-medium">TSh</span>
            <ArrowRight size={14} />
            <span className="bg-white px-2 py-1 rounded-lg font-medium">USDTEST</span>
            <span className="ml-auto">Rate: 1 USDTEST = 2,580 TSh</span>
          </div>
        </motion.div>

        {/* Amount */}
        <div>
          <label className="text-xs font-semibold text-gray-500 mb-1.5 block">💰 Amount (TSh)</label>
          <input
            type="text"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-4 py-4 bg-gray-100 rounded-xl text-center text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-black"
          />
        </div>

        {/* Quick amounts */}
        <div className="flex gap-2">
          {QUICK_AMOUNTS.map((qa) => (
            <button
              key={qa}
              onClick={() => setAmount(qa)}
              className="flex-1 py-2.5 bg-gray-100 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-200 transition-colors"
            >
              {qa}
            </button>
          ))}
        </div>

        {/* Preview */}
        {amount && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-gray-50 rounded-xl p-4 text-center"
          >
            <p className="text-xs text-gray-400">You will receive approximately</p>
            <p className="text-lg font-bold text-gray-800">
              {(parseFloat(amount.replace(/[^0-9.]/g, "") || "0") / 2580).toFixed(2)} USDTEST
            </p>
          </motion.div>
        )}

        <button
          onClick={handleDeposit}
          disabled={processing}
          className="w-full py-3.5 bg-black text-white rounded-xl font-semibold text-sm hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {processing ? "Processing…" : "💵 Deposit"}
        </button>

        <p className="text-xs text-gray-400 text-center">
          Testnet demo: USDTEST is minted to your wallet on deposit
        </p>
      </div>
    </div>
  );
}
