
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import CustomerManager from "@/admin/customers/CustomerManager";

async function CustomersContent() {
  await connection();
  await requireAdmin();

  return <CustomerManager />;
}

export default function CustomersPage() {
  return (
    <Suspense fallback={<div style={{ padding: 30 }}>Loading customers...</div>}>
      <CustomersContent />
    </Suspense>
  );
}
