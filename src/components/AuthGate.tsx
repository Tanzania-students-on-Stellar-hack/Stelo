"use client";

import { useEffect, useState } from "react";
import { stellarHelper } from "@/lib/stellar";
import { useAppStore } from "@/lib/store";
import { getSupabase, type DbUser } from "@/lib/supabase";
import LoginScreen from "@/components/login/LoginScreen";
import DashboardShell from "@/components/DashboardShell";

export default function AuthGate() {
  const { isLoggedIn, setIsLoggedIn, setBalance, setWalletPublicKey, setUsers } =
    useAppStore();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const kp = await stellarHelper.getOrRestoreKeypair();
        if (!kp) {
          setIsLoggedIn(false);
          setChecking(false);
          return;
        }

        await stellarHelper.getAccountData();
        const bal = await stellarHelper.getAccountBalance();
        setBalance(bal);
        setWalletPublicKey(kp.publicKey());

        // Fetch all users from Supabase
        const { data } = await getSupabase().from("users").select("*");
        if (data) {
          setUsers(
            data.map((u: DbUser) => ({
              email: u.email,
              phone: u.phone,
              accountId: u.account_id,
            }))
          );
        }

        setIsLoggedIn(true);
      } catch {
        setIsLoggedIn(false);
      } finally {
        setChecking(false);
      }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (checking) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-gray-900" />
      </div>
    );
  }

  if (!isLoggedIn) {
    return <LoginScreen />;
  }

  return <DashboardShell />;
}
