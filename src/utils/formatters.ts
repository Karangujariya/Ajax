// Utility formatters for ARGO 4000 Fleet ERP

export function formatCurrency(amount: number, symbol: string = '₹'): string {
  if (isNaN(amount)) return `${symbol} 0`;
  const absAmount = Math.abs(amount);
  
  // Format with Indian numbering system (Lakhs and Crores)
  const parts = absAmount.toFixed(2).split('.');
  let integerPart = parts[0];
  const decimalPart = parts[1];

  let lastThree = integerPart.substring(integerPart.length - 3);
  const otherNumbers = integerPart.substring(0, integerPart.length - 3);
  if (otherNumbers !== '') {
    lastThree = ',' + lastThree;
  }
  const formatted = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree;
  const result = decimalPart === '00' ? formatted : `${formatted}.${decimalPart}`;

  return `${amount < 0 ? '-' : ''}${symbol} ${result}`;
}

export function formatCompactCurrency(amount: number, symbol: string = '₹'): string {
  if (Math.abs(amount) >= 10000000) {
    return `${symbol} ${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (Math.abs(amount) >= 100000) {
    return `${symbol} ${(amount / 100000).toFixed(2)} L`;
  }
  if (Math.abs(amount) >= 1000) {
    return `${symbol} ${(amount / 1000).toFixed(1)} k`;
  }
  return `${symbol} ${amount.toFixed(0)}`;
}

export function formatDate(dateString?: string): string {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// Generate serial ref format: "# - Month - Year - Letter" (e.g. "001-AUG-2026-A")
export function generateSerialRef(existingCount: number, dateStr?: string): string {
  const d = dateStr ? new Date(dateStr) : new Date();
  const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const month = monthNames[d.getMonth()] || 'AUG';
  const year = d.getFullYear();
  
  const num = (existingCount + 1).toString().padStart(3, '0');
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const letter = letters[existingCount % letters.length];

  return `${num}-${month}-${year}-${letter}`;
}

export function getDaysRemaining(targetDateStr: string): number {
  if (!targetDateStr) return 999;
  const target = new Date(targetDateStr);
  const now = new Date();
  const diffTime = target.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export function getExpiryBadge(daysRemaining: number): { text: string; color: string; bg: string } {
  if (daysRemaining < 0) {
    return {
      text: `EXPIRED (${Math.abs(daysRemaining)}d ago)`,
      color: 'text-rose-700',
      bg: 'bg-rose-50 border-rose-200 text-rose-700',
    };
  }
  if (daysRemaining <= 15) {
    return {
      text: `Due in ${daysRemaining} days`,
      color: 'text-amber-700',
      bg: 'bg-amber-50 border-amber-200 text-amber-800',
    };
  }
  return {
    text: `Valid (${daysRemaining}d)`,
    color: 'text-emerald-700',
    bg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  };
}

export function buildUpiPayload(
  upiId: string,
  payeeName: string,
  amount: number,
  invoiceNumber: string,
  companyName: string
): string {
  const cleanUpi = encodeURIComponent(upiId || 'argo.fleet@upi');
  const cleanName = encodeURIComponent(payeeName || companyName || 'ARGO Fleet ERP');
  const cleanNote = encodeURIComponent(`Payment for ${invoiceNumber}`);
  const cleanAmount = amount > 0 ? amount.toFixed(2) : '0';

  return `upi://pay?pa=${cleanUpi}&pn=${cleanName}&am=${cleanAmount}&cu=INR&tn=${cleanNote}`;
}

export function createWhatsAppInvoiceLink(
  clientPhone: string,
  clientName: string,
  invoiceNumber: string,
  amount: number,
  companyName: string,
  upiId: string
): string {
  const cleanPhone = clientPhone.replace(/\D/g, '');
  const phoneWithCode = cleanPhone.startsWith('91') || cleanPhone.length > 10 ? cleanPhone : `91${cleanPhone}`;
  
  const text = `*${companyName} - Invoice Summary*
Dear ${clientName},
Your machinery rental invoice *#${invoiceNumber}* for amount *${formatCurrency(amount)}* is ready.

Pay via UPI: ${upiId}
Thank you for your business!`;

  return `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`;
}

export function createWhatsAppPayslipLink(
  staffPhone: string,
  staffName: string,
  monthYear: string,
  netSalary: number,
  companyName: string
): string {
  const cleanPhone = staffPhone.replace(/\D/g, '');
  const phoneWithCode = cleanPhone.startsWith('91') || cleanPhone.length > 10 ? cleanPhone : `91${cleanPhone}`;
  
  const text = `*${companyName} - Salary Slip for ${monthYear}*
Employee: ${staffName}
Net Payable Wage: *${formatCurrency(netSalary)}*

Please collect your voucher or verify bank credit.`;

  return `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`;
}

export function numberToWordsIndian(num: number): string {
  if (isNaN(num) || num === 0) return 'Rupees Zero Only';
  const a = [
    '', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ',
    'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const n = ('000000000' + Math.floor(Math.abs(num))).substr(-9);
  const m = n.match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
  if (!m) return '';

  let str = '';
  str += Number(m[1]) !== 0 ? (a[Number(m[1])] || b[Number(m[1][0])] + ' ' + a[Number(m[1][1])]) + 'Crore ' : '';
  str += Number(m[2]) !== 0 ? (a[Number(m[2])] || b[Number(m[2][0])] + ' ' + a[Number(m[2][1])]) + 'Lakh ' : '';
  str += Number(m[3]) !== 0 ? (a[Number(m[3])] || b[Number(m[3][0])] + ' ' + a[Number(m[3][1])]) + 'Thousand ' : '';
  str += Number(m[4]) !== 0 ? (a[Number(m[4])] || b[Number(m[4][0])] + ' ' + a[Number(m[4][1])]) + 'Hundred ' : '';
  str += Number(m[5]) !== 0 ? ((str !== '') ? 'and ' : '') + (a[Number(m[5])] || b[Number(m[5][0])] + ' ' + a[Number(m[5][1])]) : '';

  return `Rupees ${str.trim()} Only`;
}

export const amountToWordsIndian = numberToWordsIndian;

export function createWhatsAppDetailedPayslipLink(
  staffPhone: string,
  staffName: string,
  monthYear: string,
  baseSalary: number,
  earnedWage: number,
  overtimePay: number,
  foodBatta: number,
  advanceDeducted: number,
  netSalary: number,
  paymentStatus: string,
  companyName: string
): string {
  const cleanPhone = (staffPhone || '').replace(/\D/g, '');
  const phoneWithCode = cleanPhone.startsWith('91') || cleanPhone.length > 10 ? cleanPhone : `91${cleanPhone || '9879500112'}`;
  
  const text = `*${companyName} - Official Salary Slip*
━━━━━━━━━━━━━━━━━━━
👤 *Employee:* ${staffName}
📅 *Month/Period:* ${monthYear}
💼 *Monthly Base:* ${formatCurrency(baseSalary)}
💵 *Earned Basic Wage:* ${formatCurrency(earnedWage)}
⏱️ *Overtime Pay:* +${formatCurrency(overtimePay)}
🍲 *Site Food Batta:* +${formatCurrency(foodBatta)}
📉 *Advance Recovered:* -${formatCurrency(advanceDeducted)}
━━━━━━━━━━━━━━━━━━━
💰 *NET DISBURSED WAGE:* *${formatCurrency(netSalary)}*
📌 *Status:* ${paymentStatus.toUpperCase()}
━━━━━━━━━━━━━━━━━━━
_Generated by ARGO 4000 Fleet Accounts System._`;

  return `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`;
}

export function createWhatsAppAdvanceReceiptLink(
  staffPhone: string,
  staffName: string,
  voucherNo: string,
  amount: number,
  date: string,
  paymentMode: string,
  pendingBalance: number,
  companyName: string
): string {
  const cleanPhone = (staffPhone || '').replace(/\D/g, '');
  const phoneWithCode = cleanPhone.startsWith('91') || cleanPhone.length > 10 ? cleanPhone : `91${cleanPhone || '9879500112'}`;
  
  const text = `*${companyName} - Advance Cash Voucher*
━━━━━━━━━━━━━━━━━━━
🔖 *Voucher No:* ${voucherNo}
👤 *Employee:* ${staffName}
📅 *Date:* ${formatDate(date)}
💳 *Payment Mode:* ${paymentMode}
💵 *Advance Disbursed:* *${formatCurrency(amount)}*
📊 *Total Outstanding Advance:* ${formatCurrency(pendingBalance)}
━━━━━━━━━━━━━━━━━━━
_This advance will be deducted in upcoming monthly payroll._`;

  return `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`;
}

export function createWhatsAppStatementLink(
  phone: string,
  partyName: string,
  ledgerType: string,
  totalDebit: number,
  totalCredit: number,
  closingBalance: number,
  companyName: string
): string {
  const cleanPhone = phone.replace(/\D/g, '');
  const phoneWithCode = cleanPhone.startsWith('91') || cleanPhone.length > 10 ? cleanPhone : `91${cleanPhone}`;
  
  const text = `*${companyName} - ${ledgerType} Statement*
Party: ${partyName}
Total Debit (Inflow/Bill): ${formatCurrency(totalDebit)}
Total Credit (Outflow/Payment): ${formatCurrency(totalCredit)}
*Net Outstanding / Balance: ${formatCurrency(closingBalance)}*

Generated on ${formatDate(new Date().toISOString())}. For complete ledger breakdown, contact accounts.`;

  return `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`;
}
