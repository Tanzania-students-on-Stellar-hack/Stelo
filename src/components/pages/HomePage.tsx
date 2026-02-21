"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  ArrowDownLeft,
  QrCode,
  Coins,
  Receipt,
  PiggyBank,
  Download,
  Upload,
  ExternalLink,
  Sparkles,
  Copy,
  Check,
} from "lucide-react";
import { stellarHelper, type PaymentRecord } from "@/lib/stellar";
import { useAppStore } from "@/lib/store";
import { getSupabase } from "@/lib/supabase";
import type { PageView, SendMoneyParams } from "@/components/DashboardShell";
import { format } from "timeago.js";

const SERVICES: {
  label: string;
  icon: React.ElementType;
  page: PageView;
  color: string;
}[] = [
  { label: "Transfer", icon: ArrowUpRight, page: "contacts", color: "bg-gray-900" },
  { label: "Scanner", icon: QrCode, page: "scanner", color: "bg-gray-900" },
  { label: "Pay Bill", icon: Receipt, page: "pay-bill", color: "bg-amber-600" },
  { label: "Savings", icon: PiggyBank, page: "savings", color: "bg-pink-600" },
  { label: "Deposit", icon: Download, page: "on-ramp", color: "bg-green-600" },
  { label: "Withdraw", icon: Upload, page: "off-ramp", color: "bg-orange-600" },
  { label: "Rewards", icon: Coins, page: "rewards", color: "bg-violet-600" },
];

export default function HomePage({
  navigate,
}: {
  navigate: (page: PageView, params?: SendMoneyParams) => void;
}) {
  const { balance, setBalance, xlmBalance, setXlmBalance, usdtestBalance, setUsdtestBalance, users, setUsers, walletPublicKey } = useAppStore();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleCopyAddress() {
    const addr = walletPublicKey ?? stellarHelper.getPublicKey();
    if (!addr) return;
    await navigator.clipboard.writeText(addr);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const resolveCounterparty = useCallback(
    (accountId: string) => {
      const user = users.find((u) => u.accountId === accountId);
      return user?.email ?? accountId.substring(0, 8) + "…" + accountId.slice(-4);
    },
    [users]
  );

  const loadPayments = useCallback(async () => {
    try {
      await stellarHelper.getAccountData();
      const history = await stellarHelper.getPaymentHistory();
      setPayments(history);
      setXlmBalance(stellarHelper.getXLMBalance());
      setUsdtestBalance(stellarHelper.getUSDTESTBalance());
    } catch {
      // account may not have transactions yet
    }
  }, [setXlmBalance, setUsdtestBalance]);

  const loadAllUsers = useCallback(async () => {
    const { data } = await getSupabase().from("users").select("*");
    if (data) {
      setUsers(
        data.map((u) => ({
          email: u.email,
          phone: u.phone,
          accountId: u.account_id,
        }))
      );
    }
  }, [setUsers]);

  useEffect(() => {
    loadAllUsers();
    loadPayments();
    const interval = setInterval(loadPayments, 10000);
    return () => clearInterval(interval);
  }, [loadAllUsers, loadPayments]);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await stellarHelper.getAccountData();
      const bal = await stellarHelper.getAccountBalance();
      setBalance(bal);
      setXlmBalance(stellarHelper.getXLMBalance());
      setUsdtestBalance(stellarHelper.getUSDTESTBalance());
      await loadPayments();
    } catch {
      // ignore
    }
    setRefreshing(false);
  }

  async function handleAddFunds() {
    try {
      await stellarHelper.fundAccount();
      await stellarHelper.getAccountData();
      const bal = await stellarHelper.getAccountBalance();
      setBalance(bal);
      setXlmBalance(stellarHelper.getXLMBalance());
      setUsdtestBalance(stellarHelper.getUSDTESTBalance());
      await loadPayments();
    } catch {
      // ignore
    }
  }

  async function handleGetTestTokens() {
    try {
      await stellarHelper.setupIssuer();
      if (!stellarHelper.hasUSDTESTTrustline()) {
        await stellarHelper.addTrustline();
        await stellarHelper.getAccountData();
      }
      await stellarHelper.mintUSDTEST("1000.00");
      await stellarHelper.getAccountData();
      setUsdtestBalance(stellarHelper.getUSDTESTBalance());
      setXlmBalance(stellarHelper.getXLMBalance());
    } catch (err) {
      // surface error via toast
      const { toast } = await import("sonner");
      toast.error(err instanceof Error ? err.message : "Failed to get tokens");
    }
  }

  function txIcon(type: PaymentRecord["type"]) {
    switch (type) {
      case "sent":
        return <ArrowUpRight size={16} className="text-red-500" />;
      case "received":
        return <ArrowDownLeft size={16} className="text-green-500" />;
      case "create_account":
        return <Sparkles size={16} className="text-amber-500" />;
    }
  }

  function txColor(type: PaymentRecord["type"]) {
    return type === "sent" ? "text-red-600" : "text-green-600";
  }

  return (
    <div className="space-y-6 pb-6">
      {/* Balance Card */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mx-5 mt-6 relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-gray-900 via-black to-gray-800 p-8 text-white shadow-2xl"
      >
        <div className="relative z-10 flex flex-col items-center">
          {/* Primary balance: USDTEST */}
          <span className="text-gray-400 text-xs font-medium uppercase tracking-widest mb-2">USDTEST Balance</span>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-gray-300 text-xl font-semibold">$</span>
            <span className="text-5xl font-bold tracking-tight">{usdtestBalance}</span>
          </div>
          <span className="text-gray-500 text-xs mb-5">≈ TSh {(parseFloat(usdtestBalance) * 2580).toLocaleString()}</span>

          {/* Address pill */}
          <button
            onClick={handleCopyAddress}
            className="flex items-center gap-2 px-4 py-1.5 mb-4 bg-white/10 hover:bg-white/20 border border-white/10 rounded-full text-xs font-mono transition-all active:scale-95"
          >
            <span className="text-gray-300">
              {walletPublicKey
                ? walletPublicKey.substring(0, 6) + "…" + walletPublicKey.slice(-6)
                : "—"}
            </span>
            {copied
              ? <Check size={12} className="text-green-400" />
              : <Copy size={12} className="text-gray-400" />}
          </button>

          {/* XLM fee reserve row */}
          {/* <div className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-full">
            <span className="text-gray-400 text-[11px]">XLM (fees)</span>
            <span className="text-white text-xs font-semibold">{xlmBalance} XLM</span>
            <button
              onClick={handleAddFunds}
              className="ml-2 text-[10px] text-indigo-300 hover:text-indigo-200 font-medium transition-colors"
            >
              + Top up
            </button>
          </div> */}
        </div>
        
        {/* Decorative background elements */}
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-indigo-500/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-40 h-40 bg-blue-500/20 rounded-full blur-3xl" />
      </motion.div>

      {/* Services Grid */}
      <div className="px-5">
        <p className="text-xs font-semibold text-gray-400 mb-4 px-1 uppercase tracking-wider">Services</p>
        <div className="grid grid-cols-4 gap-y-6 gap-x-2">
          {SERVICES.map((svc, i) => (
            <motion.button
              key={svc.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => navigate(svc.page)}
              className="flex flex-col items-center gap-2 group"
            >
              <div className={`w-14 h-14 ${svc.color} rounded-2xl flex items-center justify-center shadow-lg shadow-gray-200 group-hover:scale-105 transition-transform duration-200`}>
                <svc.icon className="text-white" size={24} />
              </div>
              <span className="text-[11px] font-medium text-gray-600 group-hover:text-gray-900 transition-colors text-center leading-tight">
                {svc.label}
              </span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="px-5 pb-8">
        <div className="flex items-center justify-between mb-4 px-1">
          <motion.h3
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-lg font-bold text-gray-900"
          >
            Transactions
          </motion.h3>
          <div className="flex items-center gap-3">
             <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors disabled:opacity-50"
              title="Refresh"
            >
              <div className={refreshing ? "animate-spin" : ""}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                  <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                  <path d="M16 21h5v-5" />
                </svg>
              </div>
            </button>
            <button
              onClick={() => navigate("tx-history")}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-3 py-1.5 rounded-full transition-colors"
            >
              View All
            </button>
          </div>
        </div>

        {payments.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-100">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
              <span className="text-2xl">📭</span>
            </div>
            <p className="text-sm font-medium text-gray-500">No transactions yet</p>
          </div>
        )}

        <div className="space-y-3">
          {payments.slice(0, 5).map((tx, i) => (
            <motion.div
              key={tx.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="group flex items-center justify-between bg-white rounded-2xl p-4 shadow-sm border border-gray-100 hover:border-gray-200 hover:shadow-md transition-all duration-200"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center group-hover:bg-gray-100 transition-colors">
                  {txIcon(tx.type)}
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900 truncate max-w-[140px]">
                    {resolveCounterparty(tx.counterparty)}
                  </p>
                  <p className="text-xs text-gray-400 font-medium mt-0.5">{format(tx.createdAt)}</p>
                </div>
              </div>
              <div className="text-right">
                <span className={`block text-sm font-bold ${txColor(tx.type)}`}>
                  {tx.type === "sent" ? "-" : "+"}TSh {tx.amountTsh}
                </span>
                <a
                  href={tx.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[10px] font-medium text-gray-400 hover:text-indigo-600 mt-1 transition-colors"
                >
                  {tx.hash.substring(0, 8)}… <ExternalLink size={10} />
                </a>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
