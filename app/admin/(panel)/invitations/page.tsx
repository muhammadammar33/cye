import { PageHeader } from "@/components/admin/StatusBadge";
import { InvitationForm } from "@/components/admin/InvitationForm";

/** Send an official, personalised invitation to CYE 2026 (guests, dignitaries, partners). */
export default function InvitationsPage() {
  return (
    <>
      <PageHeader title="Invitations" description="Send an official invitation to CYE 2026. Paste recipients, tailor the wording, and each gets a personalised, branded email — queued to the Email outbox for your approval." />
      <InvitationForm />
    </>
  );
}
