"use client";

import { useState } from "react";
import { useAppStore } from "@/lib/store";
import { stellarHelper } from "@/lib/stellar";
import {
  Home,
  BarChart2,
  Users,
  Settings,
  LogOut,
  HelpCircle,
  Menu,
  X,
} from "lucide-react";
import HomePage from "@/components/pages/HomePage";
import ContactPage from "@/components/pages/ContactPage";
import SendMoneyPage from "@/components/pages/SendMoneyPage";
import MyQrPage from "@/components/pages/MyQrPage";
import RewardsPage from "@/components/pages/RewardsPage";
import ScannerPage from "@/components/pages/ScannerPage";
import TransactionHistoryPage from "@/components/pages/TransactionHistoryPage";
import PayBillPage from "@/components/pages/PayBillPage";
import SavingsPage from "@/components/pages/SavingsPage";
import OnRampPage from "@/components/pages/OnRampPage";
import OffRampPage from "@/components/pages/OffRampPage";

export type PageView =
  | "home"
  | "contacts"
  | "send-money"
  | "my-qr"
  | "rewards"
  | "scanner"
  | "tx-history"
  | "pay-bill"
  | "savings"
  | "on-ramp"
  | "off-ramp";

export interface SendMoneyParams {
  name: string;
  avatar: string;
  qrData: string;
}

export default function DashboardShell() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState<PageView>("home");
  const [sendMoneyParams, setSendMoneyParams] =
    useState<SendMoneyParams | null>(null);
  const { setIsLoggedIn, reset } = useAppStore();
  const users = useAppStore((s) => s.users);

  // Find current user's email for the drawer
  const accountId = stellarHelper.getAccountId();
  const currentUser = users.find((u) => u.accountId === accountId);
  const email = currentUser?.email ?? "";

  function navigate(page: PageView, params?: SendMoneyParams) {
    setCurrentPage(page);
    if (params) setSendMoneyParams(params);
    setDrawerOpen(false);
  }

  function handleLogout() {
    stellarHelper.logout();
    reset();
    setIsLoggedIn(false);
  }

  const drawerItems = [
    { icon: Home, label: "Dashboard", action: () => navigate("home") },
    { icon: BarChart2, label: "Transactions", action: () => navigate("tx-history") },
    { icon: Users, label: "Contacts", action: () => navigate("contacts") },
  ];

  const drawerBottomItems = [
    { icon: Settings, label: "Settings", action: () => {} },
    { icon: LogOut, label: "Logout", action: handleLogout },
    { icon: HelpCircle, label: "Support", action: () => {} },
  ];

  function renderPage() {
    switch (currentPage) {
      case "home":
        return <HomePage navigate={navigate} />;
      case "contacts":
        return <ContactPage navigate={navigate} />;
      case "send-money":
        return (
          <SendMoneyPage
            params={sendMoneyParams!}
            navigate={navigate}
          />
        );
      case "my-qr":
        return <MyQrPage navigate={navigate} />;
      case "rewards":
        return <RewardsPage navigate={navigate} />;
      case "scanner":
        return <ScannerPage navigate={navigate} />;
      case "tx-history":
        return <TransactionHistoryPage navigate={navigate} />;
      case "pay-bill":
        return <PayBillPage navigate={navigate} />;
      case "savings":
        return <SavingsPage navigate={navigate} />;
      case "on-ramp":
        return <OnRampPage navigate={navigate} />;
      case "off-ramp":
        return <OffRampPage navigate={navigate} />;
      default:
        return <HomePage navigate={navigate} />;
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 flex justify-center items-center">
      <div className="w-full h-screen sm:h-[850px] sm:max-h-[90vh] sm:max-w-md bg-white shadow-none sm:shadow-2xl relative overflow-y-auto overflow-x-hidden sm:rounded-3xl border-0 sm:border border-gray-200">
        {/* Overlay */}
        {drawerOpen && (
          <div
            className="drawer-overlay absolute inset-0 z-40"
            onClick={() => setDrawerOpen(false)}
          />
        )}

        {/* Drawer */}
        <aside
          className={`absolute top-0 left-0 h-full w-72 bg-gray-900 text-white z-50 transform transition-transform duration-300 ease-in-out ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
        <div className="flex flex-col h-full p-5 pt-8">
          {/* Avatar + Email */}
          <div className="flex items-center gap-3 mb-2">
            <div className="w-16 h-16 rounded-full bg-gray-700 overflow-hidden flex-shrink-0">
              <img
                src="/images/avatar-1.png"
                alt="avatar"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <p className="text-sm font-semibold ml-1 mb-6 truncate">{email}</p>

          <hr className="border-gray-700 mb-2" />

          {/* Nav items */}
          {drawerItems.map((item) => (
            <button
              key={item.label}
              onClick={item.action}
              className="flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-gray-800 transition-colors text-sm"
            >
              <item.icon size={18} />
              {item.label}
            </button>
          ))}

          <div className="flex-1" />

          <hr className="border-gray-700 mb-2" />

          {drawerBottomItems.map((item) => (
            <button
              key={item.label}
              onClick={item.action}
              className="flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-gray-800 transition-colors text-sm"
            >
              <item.icon size={18} />
              {item.label}
            </button>
          ))}

          <p className="text-xs text-gray-500 mt-4">Version 1.0.0</p>
        </div>
      </aside>

      {/* Top bar with menu button - only show on Home */}
      {currentPage === "home" && (
        <header className="sticky top-0 z-30 bg-white rounded-b-3xl shadow-sm px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => setDrawerOpen((v) => !v)}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            {drawerOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <span className="font-bold text-lg">Stelo</span>

          <div className="flex items-center gap-1">
            <button
              onClick={() => navigate("my-qr")}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect width="5" height="5" x="3" y="3" rx="1" />
                <rect width="5" height="5" x="16" y="3" rx="1" />
                <rect width="5" height="5" x="3" y="16" rx="1" />
                <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
                <path d="M21 21v.01" />
                <path d="M12 7v3a2 2 0 0 1-2 2H7" />
                <path d="M3 12h.01" />
                <path d="M12 3h.01" />
                <path d="M12 16v.01" />
                <path d="M16 12h1" />
                <path d="M21 12v.01" />
                <path d="M12 21v-1" />
              </svg>
            </button>
          </div>
        </header>
      )}

      {/* Page content */}
      <main className="pb-10">{renderPage()}</main>
      </div>
    </div>
  );
}
