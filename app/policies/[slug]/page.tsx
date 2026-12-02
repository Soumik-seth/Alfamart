
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import styles from "./PolicyPage.module.css";

export const instant = false;

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function PolicyPage({ params }: Props) {
  await connection();

  const { slug } = await params;

  // Only allow these four policy pages
  const allowedSlugs = [
    "privacy-policy",
    "refund-policy",
    "shipping-policy",
    "terms-conditions",
  ];

  if (!allowedSlugs.includes(slug)) {
    notFound();
  }

  // Fetch policy content from database
  const policy = await prisma.policy.findFirst({
    where: {
      slug,
      status: "PUBLISHED",
    },
    select: {
      title: true,
      content: true,
      updatedAt: true,
    },
  });

  if (!policy) {
    notFound();
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <div className={styles.breadcrumb}>
          <a href="/">Home</a>
          <span>/</span>
          <span>{policy.title}</span>
        </div>

        <header className={styles.header}>
          <span className={styles.label}>ALFAMART POLICIES</span>

          <h1>{policy.title}</h1>

          <p>
            Last updated:{" "}
            {new Date(policy.updatedAt).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </header>

        <article className={styles.content}>
          {policy.content}
        </article>
      </div>
    </main>
  );
}
