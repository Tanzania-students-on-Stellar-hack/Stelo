"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, User, AtSign } from "lucide-react";
import { toast } from "sonner";
import { stellarHelper } from "@/lib/stellar";
import { useAppStore } from "@/lib/store";
import type { PageView, SendMoneyParams } from "@/components/DashboardShell";

const FEEDBACKS = ["Awesome 🙌", "Nice 🔥", "Cool 🤩", "Amazing work 👍🏼"];

export default function SendMoneyPage({
  params,
  navigate,
}: {
  params: SendMoneyParams;
  navigate: (page: PageView, params?: SendMoneyParams) => void;
}) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [noteFocused, setNoteFocused] = useState(false);
  const [sending, setSending] = useState(false);
  const [manualAddress, setManualAddress] = useState("");
  const { setUsdtestBalance, setXlmBalance, usdtestBalance, xlmBalance, users } = useAppStore();

  // If params.qrData is set we came from a contact/QR scan
  const hasContact = Boolean(params.qrData);
  const user = users.find((u) => u.accountId === params.qrData);
  // params.name contains the email from scanned QR or contact name
  const displayName = params.name && params.name !== "Scanned Address" ? params.name : (user?.email ?? "Unknown Recipient");
  const isScanned = params.name && params.name !== "" && params.name !== "Scanned Address";

  // Effective destination
  const destination = hasContact ? params.qrData : manualAddress.trim();

  async function handleSend() {
    const cleaned = amount.replace(/[^0-9.]/g, "");
    if (!cleaned || parseFloat(cleaned) <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    if (!destination) {
      toast.error("Enter a destination address");
      return;
    }
    const myAccountId = stellarHelper.getAccountId();
    if (myAccountId && destination === myAccountId) {
      toast.error("You can't send to your own address");
      return;
    }
    if (parseFloat(cleaned) > parseFloat(usdtestBalance)) {
      toast.error("Insufficient USDTEST balance");
      return;
    }

    setSending(true);
    try {
      await stellarHelper.sendUSDTEST(cleaned, destination);
      await stellarHelper.getAccountData();
      setUsdtestBalance(stellarHelper.getUSDTESTBalance());
      setXlmBalance(stellarHelper.getXLMBalance());

      const label = hasContact ? displayName : destination.substring(0, 8) + "…";
      toast.success(`Sent ${cleaned} USDTEST to ${label}`);
      navigate("home");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Transaction failed";
      
      // Check for common Stellar errors
      if (msg.includes("op_no_trust") || msg.includes("no_trust")) {
        toast.error("Recipient doesn't have a USDTEST trustline. They need to add it first.");
      } else if (msg.includes("op_underfunded")) {
        toast.error("Insufficient balance to complete this transaction.");
      } else if (msg.includes("op_no_destination")) {
        toast.error("Invalid recipient address. Please check and try again.");
      } else {
        toast.error(msg);
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-md flex items-center gap-3 px-4 py-3 border-b border-gray-100">
        <button
          onClick={() => navigate("home")}
          className="p-2 rounded-lg hover:bg-gray-200 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-lg font-semibold">Send USDTEST</h1>
      </div>

      <div className="px-5 pt-5 pb-10 space-y-5 max-w-md mx-auto">

        {/* Recipient */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl p-4 shadow-sm"
        >
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Recipient</p>
            {isScanned && (
              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                ✓ Scanned
              </span>
            )}
          </div>
          {hasContact ? (
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                  {params.avatar
                    ? <img src={params.avatar} alt={displayName} className="w-full h-full object-cover" />
                    : <User size={18} className="text-indigo-500" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{displayName}</p>
                  <p className="text-xs text-gray-400 font-mono truncate">
                    {params.qrData.substring(0, 12)}...{params.qrData.slice(-8)}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2">
              <AtSign size={16} className="text-gray-400 flex-shrink-0" />
              <input
                type="text"
                placeholder="Stellar address (G…)"
                value={manualAddress}
                onChange={(e) => setManualAddress(e.target.value)}
                className="flex-1 bg-transparent text-sm font-mono focus:outline-none placeholder:text-gray-300"
              />
            </div>
          )}
        </motion.div>

        {/* Amount */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl p-4 shadow-sm"
        >
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Amount</p>
          <div className="flex items-baseline gap-2 justify-center">
            <span className="text-2xl font-bold text-gray-400">$</span>
            <input
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="text-4xl font-bold text-center w-40 focus:outline-none bg-transparent"
            />
            <span className="text-sm font-semibold text-gray-400">USDTEST</span>
          </div>
          {amount && parseFloat(amount) > 0 && (
            <p className="text-center text-xs text-gray-400 mt-2">
              ≈ TSh {(parseFloat(amount.replace(/[^0-9.]/g, "") || "0") * 2580).toLocaleString()}
            </p>
          )}
          {/* Balance pill */}
          <div className="flex justify-center gap-4 mt-4">
            <span className="text-xs bg-gray-100 rounded-full px-3 py-1 text-gray-500">
              USDTEST: <span className="font-semibold text-gray-700">{usdtestBalance}</span>
            </span>
            <span className="text-xs bg-gray-100 rounded-full px-3 py-1 text-gray-500">
              XLM: <span className="font-semibold text-gray-700">{xlmBalance}</span>
            </span>
          </div>
        </motion.div>

        {/* Note */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className={`bg-white rounded-2xl shadow-sm border-2 transition-colors ${noteFocused ? "border-indigo-400" : "border-transparent"}`}
        >
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onFocus={() => setNoteFocused(true)}
            onBlur={() => setNoteFocused(false)}
            placeholder="Add a note (optional)…"
            className="w-full p-4 text-sm focus:outline-none resize-none rounded-2xl bg-transparent"
          />
        </motion.div>

        {/* Quick feedback chips */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex gap-2 overflow-x-auto pb-1"
        >
          {FEEDBACKS.map((fb) => (
            <button
              key={fb}
              onClick={() => setNote(fb)}
              className="px-3 py-1.5 border border-gray-200 rounded-full text-xs text-gray-600 bg-white hover:bg-gray-50 whitespace-nowrap transition-colors"
            >
              {fb}
            </button>
          ))}
        </motion.div>

        {/* Send button */}
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          onClick={handleSend}
          disabled={sending}
          className="w-full py-4 bg-black text-white rounded-2xl font-semibold text-base shadow-lg hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {sending ? "Sending…" : `Send USDTEST`}
        </motion.button>
      </div>
    </div>
  );
}
