
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import PolicyManager from "@/admin/policies/PolicyManager";

async function PoliciesContent() {
  await connection();
  await requireAdmin();

  return <PolicyManager />;
}

export default function PoliciesPage() {
  return (
    <Suspense
      fallback={
        <div style={{ padding: "24px" }}>
          Loading policies...
        </div>
      }
    >
      <PoliciesContent />
    </Suspense>
  );
}
