"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, Landmark, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { stellarHelper } from "@/lib/stellar";
import { useAppStore } from "@/lib/store";
import type { PageView, SendMoneyParams } from "@/components/DashboardShell";

export default function OffRampPage({
  navigate,
}: {
  navigate: (page: PageView, params?: SendMoneyParams) => void;
}) {
  const { usdtestBalance, setUsdtestBalance, setXlmBalance } = useAppStore();
  const [amount, setAmount] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [processing, setProcessing] = useState(false);
  const [done, setDone] = useState(false);
  const [withdrawnTsh, setWithdrawnTsh] = useState("");

  async function handleWithdraw() {
    if (!amount.trim()) {
      toast.error("Enter an amount to withdraw");
      return;
    }
    if (!bankName.trim() || !accountNumber.trim()) {
      toast.error("Enter bank details");
      return;
    }

    const cleaned = amount.replace(/[^0-9.]/g, "");
    const usdVal = parseFloat(cleaned);
    if (usdVal > parseFloat(usdtestBalance)) {
      toast.error("Insufficient USDTEST balance");
      return;
    }

    setProcessing(true);
    try {
      // Burn USDTEST by sending it back to the issuer (removes from circulation)
      await stellarHelper.burnUSDTEST(cleaned);

      await stellarHelper.getAccountData();
      setUsdtestBalance(stellarHelper.getUSDTESTBalance());
      setXlmBalance(stellarHelper.getXLMBalance());

      setWithdrawnTsh(cleaned);
      setDone(true);
      toast.success("💰 Deposit successful! TSh sent to your bank account");
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Withdrawal failed";
      
      // Better error handling
      if (errorMsg.includes("op_underfunded")) {
        toast.error("Insufficient balance to complete this withdrawal.");
      } else {
        toast.error(errorMsg);
      }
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
          <h2 className="text-xl font-bold mb-2">💰 Deposit Successful!</h2>
          <p className="text-gray-500 text-sm mb-1">{withdrawnTsh} USDTEST → TSh {(parseFloat(withdrawnTsh) * 2580).toLocaleString()}</p>
          <p className="text-xs text-gray-400 mb-2">
            To: {bankName} — ****{accountNumber.slice(-4)}
          </p>
          <p className="text-xs text-gray-400 mb-8">
            (Testnet: USDTEST tokens burned and fiat deposit simulated)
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
        <h1 className="text-lg font-semibold">🏦 Withdraw (Off-Ramp)</h1>
      </div>

      <div className="px-5 pt-4 space-y-6">
        {/* Info card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-5"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-orange-200 rounded-xl flex items-center justify-center">
              <Landmark size={24} className="text-orange-700" />
            </div>
            <div>
              <p className="font-bold text-sm">Crypto to Fiat</p>
              <p className="text-xs text-gray-500">USDTEST → TSh to your bank account</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className="bg-white px-2 py-1 rounded-lg font-medium">USDTEST</span>
            <ArrowRight size={14} />
            <span className="bg-white px-2 py-1 rounded-lg font-medium">TSh</span>
            <span className="ml-auto">Balance: {usdtestBalance} USDTEST</span>
          </div>
        </motion.div>

        {/* Amount */}
        <div>
          <label className="text-xs font-semibold text-gray-500 mb-1.5 block">💰 Amount (USDTEST)</label>
          <input
            type="text"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-4 py-4 bg-gray-100 rounded-xl text-center text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-black"
          />
          {amount && (
            <p className="text-xs text-gray-400 text-center mt-1">
              ≈ TSh {(parseFloat(amount.replace(/[^0-9.]/g, "") || "0") * 2580).toLocaleString()}
            </p>
          )}
        </div>

        {/* Bank details */}
        <div>
          <label className="text-xs font-semibold text-gray-500 mb-1.5 block">🏦 Bank Name</label>
          <input
            type="text"
            placeholder="e.g. CRDB, NMB, Equity"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            className="w-full px-4 py-3 bg-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-gray-500 mb-1.5 block">💳 Account Number</label>
          <input
            type="text"
            placeholder="Account number"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            className="w-full px-4 py-3 bg-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
          />
        </div>

        <button
          onClick={handleWithdraw}
          disabled={processing}
          className="w-full py-3.5 bg-black text-white rounded-xl font-semibold text-sm hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {processing ? "Processing…" : "🏦 Withdraw to Bank"}
        </button>

        <p className="text-xs text-gray-400 text-center">
          Testnet demo: USDTEST is sent to an off-ramp address to simulate fiat withdrawal
        </p>
      </div>
    </div>
  );
}
