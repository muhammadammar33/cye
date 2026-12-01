import { PageHeader } from "@/components/admin/StatusBadge";
import { SendPassesForm } from "@/components/admin/SendPassesForm";
import { DISPLAY_ORDER, PASS_CATEGORIES } from "@/lib/passCategories";

/** Issue passes to a pasted list of manually-qualified / offline candidates. */
export default function SendPassesPage() {
  const categories = DISPLAY_ORDER.map((key) => ({ key, label: PASS_CATEGORIES[key].label }));
  return (
    <>
      <PageHeader title="Send passes" description="Issue passes to a list of candidates by email — for people qualified manually or registered offline. Pick the pass type and paste the list; the pass emails send right away and are recorded in Sent emails." />
      <SendPassesForm categories={categories} />
    </>
  );
}
