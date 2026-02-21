"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Lock, Unlock, PiggyBank } from "lucide-react";
import { toast } from "sonner";
import { stellarHelper } from "@/lib/stellar";
import { useAppStore } from "@/lib/store";
import type { PageView, SendMoneyParams } from "@/components/DashboardShell";

interface SavingsItem {
  id: string;
  amount: string;
  amountTsh: string;
  claimableAt: string;
}

const LOCK_OPTIONS = [
  { label: "1 minute (demo)", seconds: 60 },
  { label: "5 minutes", seconds: 300 },
  { label: "1 hour", seconds: 3600 },
  { label: "1 day", seconds: 86400 },
];

export default function SavingsPage({
  navigate,
}: {
  navigate: (page: PageView, params?: SendMoneyParams) => void;
}) {
  const { setBalance, setUsdtestBalance, setXlmBalance, usdtestBalance } = useAppStore();
  const [savings, setSavings] = useState<SavingsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState("");
  const [lockDuration, setLockDuration] = useState(60);
  const [saving, setSaving] = useState(false);
  const [claiming, setClaiming] = useState<string | null>(null);

  async function loadSavings() {
    try {
      const items = await stellarHelper.getSavingsBalances();
      setSavings(items);
    } catch {
      // no savings yet
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSavings();
  }, []);

  async function handleLock() {
    if (!amount.trim()) {
      toast.error("Enter an amount to save");
      return;
    }
    const cleaned = amount.replace(/[^0-9.]/g, "");
    if (parseFloat(cleaned) > parseFloat(usdtestBalance)) {
      toast.error("Insufficient USDTEST balance");
      return;
    }
    setSaving(true);
    try {
      // Lock USDTEST directly (no conversion needed)
      await stellarHelper.createSavingsLock(cleaned, lockDuration);

      await stellarHelper.getAccountData();
      const bal = await stellarHelper.getAccountBalance();
      setBalance(bal);
      setUsdtestBalance(stellarHelper.getUSDTESTBalance());
      setXlmBalance(stellarHelper.getXLMBalance());

      toast.success(`🔒 Locked $${cleaned} USDTEST for ${LOCK_OPTIONS.find((o) => o.seconds === lockDuration)?.label}`);
      setAmount("");
      await loadSavings();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to lock savings");
    } finally {
      setSaving(false);
    }
  }

  async function handleClaim(id: string) {
    setClaiming(id);
    try {
      await stellarHelper.claimSavings(id);

      await stellarHelper.getAccountData();
      const bal = await stellarHelper.getAccountBalance();
      setBalance(bal);
      setUsdtestBalance(stellarHelper.getUSDTESTBalance());
      setXlmBalance(stellarHelper.getXLMBalance());

      toast.success("🔓 Savings unlocked and returned to wallet!");
      await loadSavings();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Cannot claim yet — still locked");
    } finally {
      setClaiming(null);
    }
  }

  function isClaimable(claimableAt: string) {
    if (claimableAt === "Now") return true;
    return new Date(claimableAt).getTime() <= Date.now();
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
        <h1 className="text-lg font-semibold">Savings</h1>
      </div>

      <div className="px-5 space-y-6">
        {/* Lock new savings */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2 mb-1">
            <PiggyBank size={20} className="text-pink-500" />
            <h2 className="font-bold text-sm">Lock Savings</h2>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1.5 block">💰 Amount (USDTEST)</label>
            <input
              type="text"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-3 bg-gray-100 rounded-xl text-sm text-center text-xl font-bold focus:outline-none focus:ring-2 focus:ring-black"
            />
            {amount && parseFloat(amount.replace(/[^0-9.]/g, "")) > 0 && (
              <p className="text-center text-xs text-gray-400 mt-2">
                ≈ TSh {(parseFloat(amount.replace(/[^0-9.]/g, "")) * 2580).toLocaleString()}
              </p>
            )}
            <p className="text-center text-xs text-gray-500 mt-1">
              Available: <span className="font-semibold">{usdtestBalance} USDTEST</span>
            </p>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1.5 block">⏱️ Lock Duration</label>
            <div className="grid grid-cols-2 gap-2">
              {LOCK_OPTIONS.map((opt) => (
                <button
                  key={opt.seconds}
                  onClick={() => setLockDuration(opt.seconds)}
                  className={`py-2.5 rounded-xl text-xs font-medium transition-colors ${
                    lockDuration === opt.seconds
                      ? "bg-black text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleLock}
            disabled={saving}
            className="w-full py-3.5 bg-black text-white rounded-xl font-semibold text-sm hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? "Locking…" : "🔒 Lock Savings"}
          </button>
        </motion.div>

        {/* Existing savings */}
        <div>
          <p className="text-sm font-medium text-gray-700 mb-3">📋 Your Locked Savings</p>

          {loading && (
            <p className="text-sm text-gray-400 text-center py-8">⏳ Loading…</p>
          )}

          {!loading && savings.length === 0 && (
            <div className="text-center py-8">
              <p className="text-3xl mb-2">🏦</p>
              <p className="text-sm text-gray-400">No locked savings yet. Start saving above!</p>
            </div>
          )}

          <div className="space-y-3">
            {savings.map((s, i) => {
              const canClaim = isClaimable(s.claimableAt);
              return (
                <motion.div
                  key={s.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-white rounded-2xl px-4 py-3 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      {canClaim ? (
                        <Unlock size={16} className="text-green-500" />
                      ) : (
                        <Lock size={16} className="text-orange-500" />
                      )}
                      <span className="text-sm font-bold">${s.amount} USDTEST</span>
                    </div>
                    <span className="text-xs text-gray-400">≈ TSh {s.amountTsh}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-400">
                      {canClaim
                        ? "✅ Ready to claim"
                        : `🔒 Unlocks: ${new Date(s.claimableAt).toLocaleString()}`}
                    </span>
                    <button
                      onClick={() => handleClaim(s.id)}
                      disabled={!canClaim || claiming === s.id}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                        canClaim
                          ? "bg-green-100 text-green-700 hover:bg-green-200"
                          : "bg-gray-100 text-gray-400 cursor-not-allowed"
                      }`}
                    >
                      {claiming === s.id ? "Claiming…" : "Claim"}
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
