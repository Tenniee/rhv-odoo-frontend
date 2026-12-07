import { JournalDetail } from "@/components/finance/JournalWorkspace";

export default async function JournalDetailPage({ params }) {
  const { entryId } = await params;
  return <JournalDetail entryId={entryId} />;
}
