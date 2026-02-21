"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Receipt, Zap, Wifi, Droplets, GraduationCap, Building2 } from "lucide-react";
import { toast } from "sonner";
import { stellarHelper } from "@/lib/stellar";
import { useAppStore } from "@/lib/store";
import type { PageView, SendMoneyParams } from "@/components/DashboardShell";

const BILL_CATEGORIES = [
  { 
    label: "Electricity", 
    icon: Zap, 
    color: "bg-amber-100 text-amber-700", 
    merchantAddress: "GBZXN7PIRZGNMHGA7MUUUF4GWPY5AYPV6LY4UV2GL6VJGIQRXFDNMADI",
    merchantName: "TANESCO"
  },
  { 
    label: "Internet", 
    icon: Wifi, 
    color: "bg-sky-100 text-sky-700", 
    merchantAddress: "GCZJM35NKGVK47BB4SPBDV25477PZYIYPVVG453LPYFNXLS3FGHDXOCM",
    merchantName: "Vodacom"
  },
  { 
    label: "Water", 
    icon: Droplets, 
    color: "bg-blue-100 text-blue-700", 
    merchantAddress: "GC4KAS6W2YFYMM5YGQHXQWWLMUAYGTPXKF5AHIABMXIIR4YBZQKA5UNX",
    merchantName: "DAWASA"
  },
  { 
    label: "School Fees", 
    icon: GraduationCap, 
    color: "bg-violet-100 text-violet-700", 
    merchantAddress: "GDRXE2BQUC3AZNHVQOQD6RQCF4VGZQHOCHOFDPW2X2LWTGF4RJLXQOQF",
    merchantName: "University of Dar es Salaam"
  },
];

export default function PayBillPage({
  navigate,
}: {
  navigate: (page: PageView, params?: SendMoneyParams) => void;
}) {
  const { setUsdtestBalance, setXlmBalance, usdtestBalance, xlmBalance } = useAppStore();
  const [step, setStep] = useState<"select" | "form">("select");
  const [selectedBill, setSelectedBill] = useState<string>("");
  const [merchantAddress, setMerchantAddress] = useState("");
  const [merchantName, setMerchantName] = useState("");
  const [reference, setReference] = useState("");
  const [amount, setAmount] = useState("");
  const [paying, setPaying] = useState(false);

  function handleSelectCategory(label: string, address: string, name: string) {
    setSelectedBill(label);
    setMerchantAddress(address);
    setMerchantName(name);
    setStep("form");
  }

  async function handlePay() {
    if (!merchantAddress.trim()) {
      toast.error("Merchant address is required");
      return;
    }
    if (!amount.trim()) {
      toast.error("Amount is required");
      return;
    }
    
    const cleanedTsh = amount.replace(/[^0-9.]/g, "");
    const tshAmount = parseFloat(cleanedTsh);
    
    if (isNaN(tshAmount) || tshAmount <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    
    // Convert TSh to USDTEST (1 USDTEST = 2580 TSh)
    const usdtestAmount = (tshAmount / 2580).toFixed(2);
    
    if (parseFloat(usdtestAmount) > parseFloat(usdtestBalance)) {
      toast.error("Insufficient USDTEST balance");
      return;
    }
    
    setPaying(true);
    try {
      await stellarHelper.sendUSDTEST(usdtestAmount, merchantAddress.trim());

      await stellarHelper.getAccountData();
      setUsdtestBalance(stellarHelper.getUSDTESTBalance());
      setXlmBalance(stellarHelper.getXLMBalance());

      toast.success(`✅ ${selectedBill} bill paid — TSh ${cleanedTsh}`);
      navigate("home");
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Payment failed";
      
      // Check for trustline error
      if (errorMsg.includes("op_no_trust") || errorMsg.includes("no_trust")) {
        toast.error("Merchant doesn't accept USDTEST. They need to add a trustline first.");
      } else if (errorMsg.includes("op_underfunded")) {
        toast.error("Insufficient balance to complete this transaction.");
      } else if (errorMsg.includes("op_no_destination")) {
        toast.error("Invalid merchant address. Please check and try again.");
      } else {
        toast.error(errorMsg);
      }
    } finally {
      setPaying(false);
    }
  }

  return (
    <div className="min-h-screen pb-10">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-md flex items-center gap-3 px-4 py-3 border-b border-gray-100">
        <button
          onClick={() => (step === "form" ? setStep("select") : navigate("home"))}
          className="p-2 rounded-lg hover:bg-gray-200 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-lg font-semibold">🧾 Pay Bill</h1>
      </div>

      {step === "select" && (
        <div className="px-5 pt-4">
          <p className="text-sm text-gray-500 mb-4">Select a bill category</p>
          <div className="grid grid-cols-2 gap-3">
            {BILL_CATEGORIES.map((cat, i) => (
              <motion.button
                key={cat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                onClick={() => handleSelectCategory(cat.label, cat.merchantAddress, cat.merchantName)}
                className={`flex flex-col items-center gap-3 p-6 rounded-2xl ${cat.color} hover:opacity-80 transition-opacity`}
              >
                <cat.icon size={28} />
                <span className="text-sm font-semibold">{cat.label}</span>
              </motion.button>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-6"
          >
            <button
              onClick={() => {
                setSelectedBill("Custom");
                setMerchantAddress("");
                setMerchantName("");
                setStep("form");
              }}
              className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-gray-300 rounded-2xl text-sm text-gray-500 hover:border-gray-400 transition-colors"
            >
              <Receipt size={18} />
              Custom Bill
            </button>
          </motion.div>
        </div>
      )}

      {step === "form" && (
        <div className="px-5 pt-4 space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-4 border border-gray-200"
          >
            <div className="flex items-center justify-center gap-2 mb-1">
              <Building2 size={16} className="text-gray-500" />
              <p className="text-xs text-gray-500 font-medium">Paying</p>
            </div>
            <p className="text-lg font-bold text-center">{selectedBill}</p>
            {merchantName && (
              <p className="text-xs text-gray-500 text-center mt-1">{merchantName}</p>
            )}
          </motion.div>

          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1.5 block">🌟 Merchant Stellar Address *</label>
            <input
              type="text"
              placeholder="G..."
              value={merchantAddress}
              onChange={(e) => setMerchantAddress(e.target.value)}
              disabled={selectedBill !== "Custom"}
              className="w-full px-4 py-3 bg-gray-100 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-black disabled:opacity-60 disabled:cursor-not-allowed"
            />
            {merchantAddress && (
              <p className="text-xs text-gray-400 mt-1 font-mono truncate">
                {merchantAddress.substring(0, 20)}...{merchantAddress.slice(-10)}
              </p>
            )}
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1.5 block">🔖 Reference / Account Number</label>
            <input
              type="text"
              placeholder="e.g. meter number, student ID"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="w-full px-4 py-3 bg-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1.5 block">💰 Amount (TSh) *</label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-3 bg-gray-100 rounded-xl text-sm text-center text-xl font-bold focus:outline-none focus:ring-2 focus:ring-black"
            />
            {amount && parseFloat(amount.replace(/[^0-9.]/g, "")) > 0 && (
              <div className="mt-2 space-y-1">
                <p className="text-xs text-gray-500 text-center">
                  ≈ ${(parseFloat(amount.replace(/[^0-9.]/g, "")) / 2580).toFixed(2)} USDTEST
                </p>
                <div className="flex justify-center gap-3">
                  <span className="text-xs bg-gray-200 rounded-full px-2.5 py-1 text-gray-600">
                    Available: <span className="font-semibold">${usdtestBalance}</span>
                  </span>
                  <span className="text-xs bg-gray-200 rounded-full px-2.5 py-1 text-gray-600">
                    XLM: <span className="font-semibold">{xlmBalance}</span>
                  </span>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handlePay}
            disabled={paying || !merchantAddress || !amount}
            className="w-full py-4 bg-black text-white rounded-2xl font-semibold text-base hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
          >
            {paying ? "Processing Payment…" : `Pay ${selectedBill} Bill`}
          </button>
        </div>
      )}
    </div>
  );
}
