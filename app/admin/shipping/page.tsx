
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import ShippingManager from "@/admin/shipping/ShippingManager";

async function ShippingContent() {
  await connection();
  await requireAdmin();

  return <ShippingManager />;
}

export default function ShippingPage() {
  return (
    <Suspense fallback={<div style={{ padding: 30 }}>Loading shipping...</div>}>
      <ShippingContent />
    </Suspense>
  );
}
