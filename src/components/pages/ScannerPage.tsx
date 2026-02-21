"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import type { PageView, SendMoneyParams } from "@/components/DashboardShell";

export default function ScannerPage({
  navigate,
}: {
  navigate: (page: PageView, params?: SendMoneyParams) => void;
}) {
  const scannerRef = useRef<HTMLDivElement>(null);
  const html5QrRef = useRef<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const navigatedRef = useRef(false);

  useEffect(() => {
    let scanner: { clear: () => Promise<void>; stop: () => Promise<void> } | null = null;

    (async () => {
      try {
        // Dynamic import so html5-qrcode only loads client-side
        const { Html5Qrcode } = await import("html5-qrcode");

        if (!scannerRef.current) return;

        const scannerId = "qr-reader";
        scannerRef.current.id = scannerId;

        const qr = new Html5Qrcode(scannerId);
        html5QrRef.current = qr;
        scanner = qr as unknown as typeof scanner;

        await qr.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 200, height: 200 } },
          (decodedText: string) => {
            if (navigatedRef.current) return;
            navigatedRef.current = true;
            qr.stop().catch(() => {});
            
            // Try to parse JSON QR data for recipient details
            let recipientEmail = "";
            let recipientAddress = decodedText;
            
            try {
              const parsed = JSON.parse(decodedText);
              if (parsed.type === "stelo-payment" && parsed.address) {
                recipientAddress = parsed.address;
                recipientEmail = parsed.email || "";
                toast.success(`Scanned: ${recipientEmail || "Address"}`);
              }
            } catch {
              // Not JSON, treat as plain Stellar address
              toast.success("Address scanned");
            }
            
            navigate("send-money", {
              name: recipientEmail || "Scanned Address",
              avatar: "/images/avatar-1.png",
              qrData: recipientAddress,
            });
          },
          () => {
            // ignore scan failures
          }
        );
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Camera not available";
        setError(msg);
      }
    })();

    return () => {
      if (scanner) {
        (scanner as { stop: () => Promise<void> })
          .stop()
          .catch(() => {});
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-black/80 backdrop-blur-md flex items-center gap-3 px-4 py-3 border-b border-gray-800">
        <button
          onClick={() => navigate("home")}
          className="p-2 rounded-lg hover:bg-gray-800 transition-colors text-white"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-lg font-semibold text-white">Scanner</h1>
      </div>

      <div className="flex flex-col items-center justify-center px-4 pt-10">
        {error ? (
          <div className="text-center text-white space-y-3">
            <p className="text-red-400 text-sm">{error}</p>
            <p className="text-gray-400 text-xs">
              Make sure you allow camera access.
            </p>
          </div>
        ) : (
          <>
            <div
              ref={scannerRef}
              className="w-full max-w-sm rounded-xl overflow-hidden"
            />
            <p className="text-white text-sm mt-6 animate-pulse">
              Scanning QR code…
            </p>
          </>
        )}
      </div>
    </div>
  );
}
