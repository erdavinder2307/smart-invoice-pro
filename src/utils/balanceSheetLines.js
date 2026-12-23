const NOTE = 'Worked out from your invoices, bills, expenses and the payments recorded on them. '
  + 'A payment counts on the date of its invoice or bill, not on the day it was made. '
  + 'Not included: your bank balance, money you put in or took out, loans, GST you have already paid '
  + 'to the government, and stock. So the cash here can differ from your bank.';

/**
 * The lines of the balance sheet, for the page and its PDF and Excel files.
 * An API that does not send the GST lines yet takes the cash from the bank accounts:
 * its answer keeps the old lines, and gets no note.
 */
export function balanceSheetLines({ assets, liabilities }) {
  const current = assets.current_assets || {};
  const owed = liabilities.current_liabilities || {};
  const fromPayments = owed.gst_owed !== undefined;
  return {
    assets: [
      { label: fromPayments ? 'Cash (from recorded payments)' : 'Cash', amount: current.cash },
      { label: 'Accounts Receivable', amount: current.accounts_receivable },
      ...(fromPayments ? [] : [{ label: 'Inventory', amount: current.inventory }]),
      ...(current.gst_to_claim > 0 ? [{ label: 'GST to Claim Back', amount: current.gst_to_claim }] : []),
    ],
    liabilities: [
      { label: 'Accounts Payable', amount: owed.accounts_payable },
      ...(fromPayments ? [{ label: 'GST Owed', amount: owed.gst_owed }] : []),
    ],
    note: fromPayments ? NOTE : '',
  };
}
