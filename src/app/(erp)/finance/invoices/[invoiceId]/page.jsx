import { InvoiceDetail } from "@/components/finance/ReceivablesWorkspace";

export default async function InvoiceDetailPage({ params }) {
  const { invoiceId } = await params;
  return <InvoiceDetail invoiceId={invoiceId} />;
}
