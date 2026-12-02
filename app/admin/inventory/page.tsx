
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import InventoryManager from "@/admin/inventory/InventoryManager";

async function InventoryContent() {
  await connection();
  await requireAdmin();

  return <InventoryManager />;
}

export default function InventoryPage() {
  return (
    <Suspense
      fallback={<div style={{ padding: 30 }}>Loading inventory...</div>}
    >
      <InventoryContent />
    </Suspense>
  );
}
