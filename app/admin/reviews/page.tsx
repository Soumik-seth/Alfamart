
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import ReviewManager from "@/admin/reviews/ReviewManager";

async function ReviewsContent() {
  await connection();
  await requireAdmin();

  return <ReviewManager />;
}

export default function ReviewsPage() {
  return (
    <Suspense fallback={<div style={{ padding: "24px" }}>Loading reviews...</div>}>
      <ReviewsContent />
    </Suspense>
  );
}
