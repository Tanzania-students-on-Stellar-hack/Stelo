"use client";

export default function LoginTopImage() {
  return (
    <div className="flex flex-col items-center gap-6">
      <h2 className="text-xl font-bold text-gray-900">Create Wallet</h2>
      {/* Login illustration — references the original SVG asset */}
      <img
        src="/icons/login.svg"
        alt="Login illustration"
        className="w-64 h-64 object-contain"
      />
    </div>
  );
}
