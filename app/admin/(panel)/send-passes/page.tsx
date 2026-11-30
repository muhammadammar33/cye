import { PageHeader } from "@/components/admin/StatusBadge";
import { SendPassesForm } from "@/components/admin/SendPassesForm";
import { DISPLAY_ORDER, PASS_CATEGORIES } from "@/lib/passCategories";

/** Issue passes to a pasted list of manually-qualified / offline candidates. */
export default function SendPassesPage() {
  const categories = DISPLAY_ORDER.map((key) => ({ key, label: PASS_CATEGORIES[key].label }));
  return (
    <>
      <PageHeader title="Send passes" description="Issue passes to a list of candidates by email — for people qualified manually or registered offline. Pick the pass type, paste the list, and the pass emails go to the Email outbox for your approval." />
      <SendPassesForm categories={categories} />
    </>
  );
}
