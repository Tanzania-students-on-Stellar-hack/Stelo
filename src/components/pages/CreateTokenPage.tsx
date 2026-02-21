"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Coins, CircleDot } from "lucide-react";
import { toast } from "sonner";
import { stellarHelper } from "@/lib/stellar";
import type { PageView, SendMoneyParams } from "@/components/DashboardShell";

export default function CreateTokenPage({
  navigate,
}: {
  navigate: (page: PageView, params?: SendMoneyParams) => void;
}) {
  const [coinName, setCoinName] = useState("");
  const [supply, setSupply] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!coinName.trim() || !supply.trim()) {
      toast.error("Please fill in both fields");
      return;
    }

    setLoading(true);
    try {
      await stellarHelper.createToken(coinName, parseInt(supply, 10));
      toast.success(`${coinName} asset created successfully`);
      navigate("home");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Token creation failed";
      toast.error(msg);
    } finally {
      setLoading(false);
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
        <h1 className="text-lg font-semibold">Business Coin</h1>
      </div>

      <div className="flex flex-col items-center px-6 pt-6">
        {/* Coin image */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-28 h-28 rounded-full bg-pink-50 p-2 overflow-hidden"
        >
          <img
            src="/images/coin.jpg"
            alt="coin"
            className="w-full h-full object-cover rounded-full"
          />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-xl font-bold mt-6"
        >
          Create Token
        </motion.p>

        {/* Form */}
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          onSubmit={handleCreate}
          className="mt-10 w-full max-w-sm space-y-6"
        >
          {/* Coin Name */}
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <Coins size={18} />
            </span>
            <input
              type="text"
              placeholder="Bitcoin"
              value={coinName}
              onChange={(e) => setCoinName(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-black text-sm"
            />
          </div>

          {/* Supply */}
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <CircleDot size={18} />
            </span>
            <input
              type="number"
              placeholder="3000"
              value={supply}
              onChange={(e) => setSupply(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-black text-sm"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-black text-white rounded-lg font-semibold text-sm uppercase tracking-wider hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Creating…" : "Create Token"}
          </button>
        </motion.form>
      </div>
    </div>
  );
}
