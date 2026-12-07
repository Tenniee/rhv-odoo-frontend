import { JournalForm } from "@/components/finance/JournalWorkspace";

export default async function EditJournalPage({ params }) {
  const { entryId } = await params;
  return <JournalForm entryId={entryId} />;
}
