import DocumentRegisterReport from './DocumentRegisterReport';

export default function SalesInvoiceRegister() {
  return (
    <DocumentRegisterReport
      title="Sales Invoice Register"
      subtitleText="Complete audit register of all sales invoices — Draft, Posted, Partially Paid, Paid & Void"
      endpoint="/reports/invoice-register"
      partyEndpoint="/customers"
      partyQueryKey="customerId"
      partyLabel="Customer"
      partyPluralLabel="customers"
      numberKey="invoiceNumber"
      numberLabel="Invoice #"
      detailBasePath="/invoices"
      priceKey="unitPrice"
      priceLabel="Unit Price"
      paidLabel="Received"
    />
  );
}
