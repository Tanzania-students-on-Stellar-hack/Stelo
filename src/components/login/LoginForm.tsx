"use client";

import { useState } from "react";
import { toast } from "sonner";
import { stellarHelper } from "@/lib/stellar";
import { getSupabase } from "@/lib/supabase";
import { useAppStore } from "@/lib/store";
import { User, Phone } from "lucide-react";

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const { setIsLoggedIn, setBalance, setXlmBalance, setUsdtestBalance, setWalletPublicKey, setUsers } =
    useAppStore();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !phone.trim()) {
      toast.error("Please fill in both fields");
      return;
    }

    setLoading(true);
    try {
      // 1. Check if this email already has an account in Supabase
      const { data: existing } = await getSupabase()
        .from("users")
        .select("*")
        .eq("email", email.trim().toLowerCase())
        .maybeSingle();

      let kp: import("@stellar/stellar-sdk").Keypair;

      if (existing) {
        // --- RETURNING USER: restore keypair from Supabase secret_key ---
        const secret = existing.secret_key as string | null;
        if (!secret) {
          // Legacy row without secret stored — fall back to localStorage
          const restored = await stellarHelper.getOrRestoreKeypair();
          if (!restored || restored.publicKey() !== existing.account_id) {
            toast.error(
              "Wallet secret not found. Please use the original device or contact support."
            );
            return;
          }
          kp = restored;
        } else {
          // Restore from DB secret and cache locally
          stellarHelper.setMnemonic(secret);
          const restored = await stellarHelper.getOrRestoreKeypair();
          if (!restored) throw new Error("Failed to restore keypair from stored secret");
          kp = restored;
        }
        toast.success(`Welcome back, ${existing.email}!`);
      } else {
        // --- NEW USER: create fresh wallet ---
        kp = await stellarHelper.createWallet();

        // Fund via friendbot (XLM for fees)
        await stellarHelper.fundAccount();

        // Setup USDTEST issuer (funds it if needed), add trustline, mint initial balance
        await stellarHelper.setupIssuer();
        await stellarHelper.addTrustline();
        await stellarHelper.mintUSDTEST("1000.00"); // 1000 USDTEST starting balance

        // Store user in Supabase (including secret_key for cross-device recovery)
        const { error: insertError } = await getSupabase().from("users").insert({
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          account_id: kp.publicKey(),
          secret_key: kp.secret(),
        });
        if (insertError) throw new Error(insertError.message);

        toast.success("Wallet created successfully!");
      }

      // Load account data + balances
      await stellarHelper.getAccountData();
      const bal = await stellarHelper.getAccountBalance();
      const usdtestBal = stellarHelper.getUSDTESTBalance();

      // Reload all users
      const { data: allUsers } = await getSupabase().from("users").select("*");
      if (allUsers) {
        setUsers(
          allUsers.map((u) => ({
            email: u.email,
            phone: u.phone,
            accountId: u.account_id,
          }))
        );
      }

      // Update app state
      setBalance(bal);
      setXlmBalance(stellarHelper.getXLMBalance());
      setUsdtestBalance(usdtestBal);
      setWalletPublicKey(kp.publicKey());
      setIsLoggedIn(true);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Login failed";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Email */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
          <User size={18} />
        </span>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-black text-sm"
        />
      </div>

      {/* Phone */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
          <Phone size={18} />
        </span>
        <input
          type="tel"
          placeholder="Phone Number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-black text-sm"
        />
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 bg-black text-white rounded-lg font-semibold text-sm uppercase tracking-wider hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? "Loading…" : "Login / Create Wallet"}
      </button>
    </form>
  );
}
