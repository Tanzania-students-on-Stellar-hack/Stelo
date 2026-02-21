export const dynamic = "force-dynamic";

import AuthGate from "@/components/AuthGate";

export default function RootPage() {
  return <AuthGate />;
}
