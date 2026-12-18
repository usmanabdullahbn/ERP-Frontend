import DocumentRegisterReport from './DocumentRegisterReport';

export default function PurchaseBillRegister() {
  return (
    <DocumentRegisterReport
      title="Purchase Bill Register"
      subtitleText="Complete audit register of all purchase bills — Draft, Posted, Partially Paid, Paid & Void"
      endpoint="/reports/bill-register"
      partyEndpoint="/suppliers"
      partyQueryKey="supplierId"
      partyLabel="Supplier"
      partyPluralLabel="suppliers"
      numberKey="billNumber"
      numberLabel="Bill #"
      detailBasePath="/bills"
      priceKey="unitCost"
      priceLabel="Unit Cost"
      paidLabel="Paid"
    />
  );
}
