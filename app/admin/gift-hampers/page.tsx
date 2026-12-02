import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import GiftHamperManager from "@/admin/gift-hampers/GiftHamperManager";

async function GiftHampersContent() {
  await connection();
  await requireAdmin();

  return <GiftHamperManager />;
}

export default function GiftHampersPage() {
  return (
    <Suspense
      fallback={
        <div style={{ padding: 30 }}>
          Loading gift hampers...
        </div>
      }
    >
      <GiftHampersContent />
    </Suspense>
  );
}