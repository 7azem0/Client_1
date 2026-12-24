import { getReviews } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/authorization";
import ReviewActions from "@/components/admin/ReviewActions";

export const dynamic = "force-dynamic";

const labels: Record<string, string> = { PENDING: "بانتظار المراجعة", APPROVED: "معتمد", REJECTED: "مرفوض" };

export default async function AdminReviewsPage() {
  await requireAdmin();
  const reviews = await getReviews();
  return <div className="space-y-6">
    <header><h1 className="text-2xl font-black">تقييمات العملاء</h1><p className="mt-1 text-sm text-ink/55">التقييمات الجديدة لا تظهر للعملاء إلا بعد اعتمادها.</p></header>
    <div className="space-y-3">
      {reviews.map((review) => <article key={review.id} className="rounded-2xl bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="font-black">{review.name}</h2><p className="mt-1 text-xs text-ink/55">{review.slug} — {new Date(review.createdAt).toLocaleDateString("ar-EG")}</p></div>
          <div className="rounded-full bg-sand px-3 py-1 text-xs font-black">{review.rating} / 5 — {labels[review.status ?? "APPROVED"]}</div>
        </div>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-ink/75">{review.comment}</p>
        <ReviewActions id={review.id} status={review.status ?? "APPROVED"} />
      </article>)}
      {!reviews.length && <div className="rounded-2xl bg-white p-10 text-center text-sm text-ink/45">لا توجد تقييمات حتى الآن.</div>}
    </div>
  </div>;
}
