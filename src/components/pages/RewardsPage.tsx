"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Gift, TrendingUp, Users, Copy, Check, Lock, Unlock } from "lucide-react";
import { toast } from "sonner";
import { stellarHelper } from "@/lib/stellar";
import { useAppStore } from "@/lib/store";
import type { PageView, SendMoneyParams } from "@/components/DashboardShell";

const STAKING_TIERS = [
  { amount: "100", duration: 30, apy: "0.5%", label: "1 Month" },
  { amount: "500", duration: 90, apy: "2%", label: "3 Months" },
  { amount: "1000", duration: 180, apy: "5%", label: "6 Months" },
  { amount: "5000", duration: 365, apy: "12%", label: "1 Year" },
];

export default function RewardsPage({
  navigate,
}: {
  navigate: (page: PageView, params?: SendMoneyParams) => void;
}) {
  const { usdtestBalance, setUsdtestBalance, setXlmBalance, walletPublicKey } = useAppStore();
  const [activeTab, setActiveTab] = useState<"staking" | "referrals">("staking");
  const [stakingAmount, setStakingAmount] = useState("");
  const [selectedTier, setSelectedTier] = useState(0);
  const [staking, setStaking] = useState(false);
  const [copied, setCopied] = useState(false);

  const referralCode = walletPublicKey?.substring(0, 8).toUpperCase() || "STELO123";
  const referralLink = `https://stelo.app/ref/${referralCode}`;

  async function handleStake() {
    if (!stakingAmount.trim()) {
      toast.error("Enter an amount to stake");
      return;
    }
    const cleaned = stakingAmount.replace(/[^0-9.]/g, "");
    if (parseFloat(cleaned) > parseFloat(usdtestBalance)) {
      toast.error("Insufficient USDTEST balance");
      return;
    }
    
    const tier = STAKING_TIERS[selectedTier];
    setStaking(true);
    try {
      // Use claimable balance for staking (same as savings)
      const durationSeconds = tier.duration * 24 * 60 * 60;
      await stellarHelper.createSavingsLock(cleaned, durationSeconds);
      
      await stellarHelper.getAccountData();
      setUsdtestBalance(stellarHelper.getUSDTESTBalance());
      setXlmBalance(stellarHelper.getXLMBalance());
      
      toast.success(`🎉 Staked $${cleaned} USDTEST for ${tier.label} at ${tier.apy} APY`);
      setStakingAmount("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to stake");
    } finally {
      setStaking(false);
    }
  }

  function handleCopyReferral() {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    toast.success("Referral link copied!");
    setTimeout(() => setCopied(false), 2000);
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
        <h1 className="text-lg font-semibold">🎁 Rewards</h1>
      </div>

      {/* Tabs */}
      <div className="px-5 pt-5">
        <div className="flex gap-2 bg-gray-100 rounded-2xl p-1">
          <button
            onClick={() => setActiveTab("staking")}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeTab === "staking"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <TrendingUp size={16} />
              Staking
            </div>
          </button>
          <button
            onClick={() => setActiveTab("referrals")}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeTab === "referrals"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Users size={16} />
              Referrals
            </div>
          </button>
        </div>
      </div>

      {/* Staking Tab */}
      {activeTab === "staking" && (
        <div className="px-5 pt-5 space-y-5">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-violet-50 to-purple-50 rounded-2xl p-5 border border-violet-100"
          >
            <div className="flex items-center gap-2 mb-2">
              <Lock size={18} className="text-violet-600" />
              <h3 className="font-bold text-gray-900">Earn Rewards by Staking</h3>
            </div>
            <p className="text-sm text-gray-600">
              Lock your USDTEST tokens for a fixed period and earn attractive APY rewards. The longer you stake, the higher your returns!
            </p>
          </motion.div>

          {/* Staking Tiers */}
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-3 block">Select Staking Period</label>
            <div className="grid grid-cols-2 gap-3">
              {STAKING_TIERS.map((tier, i) => (
                <motion.button
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => setSelectedTier(i)}
                  className={`p-4 rounded-2xl border-2 transition-all ${
                    selectedTier === i
                      ? "border-violet-500 bg-violet-50"
                      : "border-gray-200 bg-white hover:border-gray-300"
                  }`}
                >
                  <div className="text-left">
                    <p className="text-xs text-gray-500 mb-1">{tier.label}</p>
                    <p className="text-2xl font-bold text-violet-600">{tier.apy}</p>
                    <p className="text-xs text-gray-400 mt-1">APY</p>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Amount Input */}
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1.5 block">💰 Amount to Stake (USDTEST)</label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              value={stakingAmount}
              onChange={(e) => setStakingAmount(e.target.value)}
              className="w-full px-4 py-3 bg-gray-100 rounded-xl text-sm text-center text-xl font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            {stakingAmount && parseFloat(stakingAmount.replace(/[^0-9.]/g, "")) > 0 && (
              <div className="mt-2 space-y-1">
                <p className="text-xs text-gray-500 text-center">
                  ≈ TSh {(parseFloat(stakingAmount.replace(/[^0-9.]/g, "")) * 2580).toLocaleString()}
                </p>
                <p className="text-xs text-center">
                  <span className="text-gray-500">Available: </span>
                  <span className="font-semibold text-gray-700">${usdtestBalance} USDTEST</span>
                </p>
              </div>
            )}
          </div>

          {/* Stake Button */}
          <button
            onClick={handleStake}
            disabled={staking || !stakingAmount}
            className="w-full py-4 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-2xl font-semibold text-base hover:from-violet-700 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
          >
            {staking ? "Staking..." : `Stake for ${STAKING_TIERS[selectedTier].label}`}
          </button>

          {/* Info */}
          <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
            <p className="text-xs text-blue-800">
              <strong>Note:</strong> Staked tokens are locked for the selected period. You can claim them along with rewards after the lock period expires.
            </p>
          </div>
        </div>
      )}

      {/* Referrals Tab */}
      {activeTab === "referrals" && (
        <div className="px-5 pt-5 space-y-5">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-5 border border-blue-100"
          >
            <div className="flex items-center gap-2 mb-2">
              <Gift size={18} className="text-blue-600" />
              <h3 className="font-bold text-gray-900">Invite Friends & Earn</h3>
            </div>
            <p className="text-sm text-gray-600">
              Share your referral link and earn rewards when your friends join Stelo and make their first transaction!
            </p>
          </motion.div>

          {/* Referral Stats */}
          <div className="grid grid-cols-3 gap-3">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-2xl p-4 border border-gray-100 text-center"
            >
              <p className="text-2xl font-bold text-gray-900">0</p>
              <p className="text-xs text-gray-500 mt-1">Referrals</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="bg-white rounded-2xl p-4 border border-gray-100 text-center"
            >
              <p className="text-2xl font-bold text-green-600">$0</p>
              <p className="text-xs text-gray-500 mt-1">Earned</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-2xl p-4 border border-gray-100 text-center"
            >
              <p className="text-2xl font-bold text-blue-600">$5</p>
              <p className="text-xs text-gray-500 mt-1">Per Referral</p>
            </motion.div>
          </div>

          {/* Referral Code */}
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-2 block">Your Referral Code</label>
            <div className="bg-gray-100 rounded-2xl p-4 text-center">
              <p className="text-3xl font-bold text-gray-900 tracking-wider mb-2">{referralCode}</p>
              <p className="text-xs text-gray-500">Share this code with friends</p>
            </div>
          </div>

          {/* Referral Link */}
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-2 block">Your Referral Link</label>
            <div className="flex items-center gap-2 bg-white rounded-2xl p-4 border border-gray-200">
              <p className="flex-1 text-sm text-gray-600 font-mono truncate">{referralLink}</p>
              <button
                onClick={handleCopyReferral}
                className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                {copied ? <Check size={18} className="text-green-600" /> : <Copy size={18} className="text-gray-600" />}
              </button>
            </div>
          </div>

          {/* Share Button */}
          <button
            onClick={() => {
              if (navigator.share) {
                navigator.share({
                  title: "Join Stelo",
                  text: `Use my referral code ${referralCode} to join Stelo and earn $5!`,
                  url: referralLink,
                });
              } else {
                handleCopyReferral();
              }
            }}
            className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl font-semibold text-base hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg"
          >
            Share Referral Link
          </button>

          {/* How it Works */}
          <div className="bg-white rounded-2xl p-5 border border-gray-200">
            <h4 className="font-bold text-gray-900 mb-3">How It Works</h4>
            <div className="space-y-3">
              <div className="flex gap-3">
                <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold flex-shrink-0">1</div>
                <p className="text-sm text-gray-600">Share your referral link with friends</p>
              </div>
              <div className="flex gap-3">
                <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold flex-shrink-0">2</div>
                <p className="text-sm text-gray-600">They sign up using your link or code</p>
              </div>
              <div className="flex gap-3">
                <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold flex-shrink-0">3</div>
                <p className="text-sm text-gray-600">Both of you earn $5 USDTEST when they make their first transaction</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
