// Utility formatters for ARGO 4000 Fleet ERP with Full Gujarati & Hindi Localization
import { Language } from '../types/erp';

// Global active language cache for seamless auto-localization across components
let currentGlobalLang: Language = ((): Language => {
  try {
    const saved = localStorage.getItem('argo_erp_lang') as Language;
    if (saved && (saved === 'gu' || saved === 'hi' || saved === 'en')) {
      return saved;
    }
  } catch (e) {}
  return 'gu'; // Default to Gujarati
})();

export function setActiveLanguage(lang: Language) {
  if (lang) {
    currentGlobalLang = lang;
    try {
      localStorage.setItem('argo_erp_lang', lang);
    } catch (e) {}
  }
}

export function getActiveLanguage(): Language {
  try {
    const saved = localStorage.getItem('argo_erp_lang') as Language;
    if (saved && (saved === 'gu' || saved === 'hi' || saved === 'en')) {
      return saved;
    }
  } catch (e) {}
  return currentGlobalLang;
}

export const GUJARATI_DIGITS: { [key: string]: string } = {
  '0': '૦',
  '1': '૧',
  '2': '૨',
  '3': '૩',
  '4': '૪',
  '5': '૫',
  '6': '૬',
  '7': '૭',
  '8': '૮',
  '9': '૯',
};

export const HINDI_DIGITS: { [key: string]: string } = {
  '0': '०',
  '1': '१',
  '2': '२',
  '3': '३',
  '4': '४',
  '5': '५',
  '6': '६',
  '7': '७',
  '8': '८',
  '9': '९',
};

export function toGujaratiDigits(input: string | number | undefined | null): string {
  if (input === null || input === undefined) return '';
  return String(input).replace(/[0-9]/g, (d) => GUJARATI_DIGITS[d] || d);
}

export function toLocalizedDigits(input: string | number | undefined | null, lang?: Language): string {
  if (input === null || input === undefined) return '';
  const effectiveLang = lang || getActiveLanguage();
  const str = String(input);
  if (effectiveLang === 'gu') {
    return str.replace(/[0-9]/g, (d) => GUJARATI_DIGITS[d] || d);
  }
  if (effectiveLang === 'hi') {
    return str.replace(/[0-9]/g, (d) => HINDI_DIGITS[d] || d);
  }
  return str;
}

export function formatNumber(amount: number, lang?: Language): string {
  if (isNaN(amount)) return toLocalizedDigits('0', lang);
  const formatted = amount.toLocaleString('en-IN');
  return toLocalizedDigits(formatted, lang);
}

export const GUJARATI_MONTHS_SHORT = [
  'જાન્યુ', 'ફેબ્રુ', 'માર્ચ', 'એપ્રિલ', 'મે', 'જૂન',
  'જુલાઈ', 'ઓગસ્ટ', 'સપ્ટે', 'ઓક્ટો', 'નવે', 'ડિસે'
];

export const GUJARATI_MONTHS_FULL = [
  'જાન્યુઆરી', 'ફેબ્રુઆરી', 'માર્ચ', 'એપ્રિલ', 'મે', 'જૂન',
  'જુલાઈ', 'ઓગસ્ટ', 'સપ્ટેમ્બર', 'ઓક્ટોબર', 'નવેમ્બર', 'ડિસેમ્બર'
];

export const HINDI_MONTHS_SHORT = [
  'जन', 'फर', 'मार्च', 'अप्रै', 'मई', 'जून',
  'जुलाई', 'अग', 'सितं', 'अक्टू', 'नव', 'दिसं'
];

export const HINDI_MONTHS_FULL = [
  'जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
  'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'
];

export function formatCurrency(amount: number, symbol: string = '₹', lang?: Language): string {
  if (isNaN(amount)) {
    const zero = toLocalizedDigits('0', lang);
    return `${symbol} ${zero}`;
  }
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
  const localized = toLocalizedDigits(result, lang);

  return `${amount < 0 ? '-' : ''}${symbol} ${localized}`;
}

export function formatCompactCurrency(amount: number, symbol: string = '₹', lang?: Language): string {
  if (isNaN(amount)) return `${symbol} 0`;
  const effectiveLang = lang || getActiveLanguage();
  const absAmount = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (effectiveLang === 'gu') {
    if (absAmount >= 10000000) {
      const val = toGujaratiDigits((absAmount / 10000000).toFixed(2));
      return `${sign}${symbol} ${val} કરોડ`;
    }
    if (absAmount >= 100000) {
      const val = toGujaratiDigits((absAmount / 100000).toFixed(2));
      return `${sign}${symbol} ${val} લાખ`;
    }
    if (absAmount >= 1000) {
      const val = toGujaratiDigits((absAmount / 1000).toFixed(1));
      return `${sign}${symbol} ${val} હજાર`;
    }
    return `${sign}${symbol} ${toGujaratiDigits(absAmount.toFixed(0))}`;
  }

  if (effectiveLang === 'hi') {
    if (absAmount >= 10000000) {
      const val = toLocalizedDigits((absAmount / 10000000).toFixed(2), 'hi');
      return `${sign}${symbol} ${val} करोड़`;
    }
    if (absAmount >= 100000) {
      const val = toLocalizedDigits((absAmount / 100000).toFixed(2), 'hi');
      return `${sign}${symbol} ${val} लाख`;
    }
    if (absAmount >= 1000) {
      const val = toLocalizedDigits((absAmount / 1000).toFixed(1), 'hi');
      return `${sign}${symbol} ${val} हज़ार`;
    }
    return `${sign}${symbol} ${toLocalizedDigits(absAmount.toFixed(0), 'hi')}`;
  }

  if (absAmount >= 10000000) {
    return `${sign}${symbol} ${(absAmount / 10000000).toFixed(2)} Cr`;
  }
  if (absAmount >= 100000) {
    return `${sign}${symbol} ${(absAmount / 100000).toFixed(2)} L`;
  }
  if (absAmount >= 1000) {
    return `${sign}${symbol} ${(absAmount / 1000).toFixed(1)} k`;
  }
  return `${sign}${symbol} ${absAmount.toFixed(0)}`;
}

export function formatDate(dateString?: string, lang?: Language): string {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  const effectiveLang = lang || getActiveLanguage();

  const day = d.getDate().toString().padStart(2, '0');
  const monthIdx = d.getMonth();
  const year = d.getFullYear();

  if (effectiveLang === 'gu') {
    const guDay = toGujaratiDigits(day);
    const guMonth = GUJARATI_MONTHS_SHORT[monthIdx] || 'ઓગ';
    const guYear = toGujaratiDigits(year);
    return `${guDay} ${guMonth} ${guYear}`;
  }

  if (effectiveLang === 'hi') {
    const hiDay = toLocalizedDigits(day, 'hi');
    const hiMonth = HINDI_MONTHS_SHORT[monthIdx] || 'अग';
    const hiYear = toLocalizedDigits(year, 'hi');
    return `${hiDay} ${hiMonth} ${hiYear}`;
  }

  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMonthYear(dateString?: string, lang?: Language): string {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  const effectiveLang = lang || getActiveLanguage();

  const monthIdx = d.getMonth();
  const year = d.getFullYear();

  if (effectiveLang === 'gu') {
    return `${GUJARATI_MONTHS_FULL[monthIdx]} ${toGujaratiDigits(year)}`;
  }
  if (effectiveLang === 'hi') {
    return `${HINDI_MONTHS_FULL[monthIdx]} ${toLocalizedDigits(year, 'hi')}`;
  }
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

// Generate serial ref format: "# - Month - Year - Letter" (e.g. "001-AUG-2026-A")
export function generateSerialRef(existingCount: number, dateStr?: string, lang?: Language): string {
  const d = dateStr ? new Date(dateStr) : new Date();
  const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const month = monthNames[d.getMonth()] || 'AUG';
  const year = d.getFullYear();
  
  const num = (existingCount + 1).toString().padStart(3, '0');
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const letter = letters[existingCount % letters.length];

  const effectiveLang = lang || getActiveLanguage();
  if (effectiveLang === 'gu') {
    const guMonth = GUJARATI_MONTHS_SHORT[d.getMonth()] || 'ઓગ';
    return `${toGujaratiDigits(num)}-${guMonth}-${toGujaratiDigits(year)}-${letter}`;
  }

  return `${num}-${month}-${year}-${letter}`;
}

export function getDaysRemaining(targetDateStr: string): number {
  if (!targetDateStr) return 999;
  const target = new Date(targetDateStr);
  const now = new Date();
  const diffTime = target.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export function getExpiryBadge(daysRemaining: number, lang?: Language): { text: string; color: string; bg: string } {
  const effectiveLang = lang || getActiveLanguage();
  const absDays = Math.abs(daysRemaining);

  if (daysRemaining < 0) {
    let text = `EXPIRED (${absDays}d ago)`;
    if (effectiveLang === 'gu') {
      text = `સમાપ્ત (${toGujaratiDigits(absDays)} દિવસ પહેલાં)`;
    } else if (effectiveLang === 'hi') {
      text = `समाप्त (${toLocalizedDigits(absDays, 'hi')} दिन पहले)`;
    }
    return {
      text,
      color: 'text-rose-700 dark:text-rose-400',
      bg: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300',
    };
  }

  if (daysRemaining <= 15) {
    let text = `Due in ${daysRemaining} days`;
    if (effectiveLang === 'gu') {
      text = `${toGujaratiDigits(daysRemaining)} દિવસમાં બાકી`;
    } else if (effectiveLang === 'hi') {
      text = `${toLocalizedDigits(daysRemaining, 'hi')} दिन में देय`;
    }
    return {
      text,
      color: 'text-amber-700 dark:text-amber-400',
      bg: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300',
    };
  }

  let text = `Valid (${daysRemaining}d)`;
  if (effectiveLang === 'gu') {
    text = `માન્ય (${toGujaratiDigits(daysRemaining)} દિવસ)`;
  } else if (effectiveLang === 'hi') {
    text = `वैध (${toLocalizedDigits(daysRemaining, 'hi')} दिन)`;
  }
  return {
    text,
    color: 'text-emerald-700 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300',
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
  const cleanName = encodeURIComponent(payeeName || companyName || 'Adrino Constructions');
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
  upiId: string,
  lang?: Language
): string {
  const cleanPhone = clientPhone.replace(/\D/g, '');
  const phoneWithCode = cleanPhone.startsWith('91') || cleanPhone.length > 10 ? cleanPhone : `91${cleanPhone}`;
  const effectiveLang = lang || getActiveLanguage();
  
  let text = `*${companyName} - Invoice Summary*
Dear ${clientName},
Your machinery rental invoice *#${invoiceNumber}* for amount *${formatCurrency(amount, '₹', effectiveLang)}* is ready.

Pay via UPI: ${upiId}
Thank you for your business!`;

  if (effectiveLang === 'gu') {
    text = `*${companyName} - GST ભાડા બિલ વિગત*
માનનીય ${clientName},
આપનું મશીનરી ભાડા ઇન્વોઇસ *#${invoiceNumber}* રકમ *${formatCurrency(amount, '₹', 'gu')}* તૈયાર છે.

UPI દ્વારા ચૂકવો: ${upiId}
આપના સાથ બદલ આભાર!`;
  }

  return `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`;
}

export function createWhatsAppPayslipLink(
  staffPhone: string,
  staffName: string,
  monthYear: string,
  netSalary: number,
  companyName: string,
  lang?: Language
): string {
  const cleanPhone = staffPhone.replace(/\D/g, '');
  const phoneWithCode = cleanPhone.startsWith('91') || cleanPhone.length > 10 ? cleanPhone : `91${cleanPhone}`;
  const effectiveLang = lang || getActiveLanguage();
  
  let text = `*${companyName} - Salary Slip for ${monthYear}*
Employee: ${staffName}
Net Payable Wage: *${formatCurrency(netSalary, '₹', effectiveLang)}*

Please collect your voucher or verify bank credit.`;

  if (effectiveLang === 'gu') {
    text = `*${companyName} - માસિક પગાર સ્લિપ (${monthYear})*
કર્મચારી: ${staffName}
ચોખ્ખો ચૂકવવાપાત્ર પગાર: *${formatCurrency(netSalary, '₹', 'gu')}*

મહેરબાની કરીને આપનું વાઉચર તપાસો અથવા બેંક જમા ચકાસો.`;
  }

  return `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`;
}

const GUJARATI_NUMBERS_1_TO_99: Record<number, string> = {
  1: 'એક', 2: 'બે', 3: 'ત્રણ', 4: 'ચાર', 5: 'પાંચ', 6: 'છ', 7: 'સાત', 8: 'આઠ', 9: 'નવ', 10: 'દસ',
  11: 'અગિયાર', 12: 'બાર', 13: 'તેર', 14: 'ચૌદ', 15: 'પંદર', 16: 'સોળ', 17: 'સત્તર', 18: 'અઢાર', 19: 'ઓગણીસ', 20: 'વીસ',
  21: 'એકવીસ', 22: 'બાવીસ', 23: 'તેવીસ', 24: 'ચોવીસ', 25: 'પચ્ચીસ', 26: 'છવીસ', 27: 'સત્તાવીસ', 28: 'અઠ્ઠાવીસ', 29: 'ઓગણત્રીસ', 30: 'ત્રીસ',
  31: 'એકત્રીસ', 32: 'બત્રીસ', 33: 'તેત્રીસ', 34: 'ચોત્રીસ', 35: 'પાંત્રીસ', 36: 'છત્રીસ', 37: 'સાડત્રીસ', 38: 'આડત્રીસ', 39: 'ઓગણચાલીસ', 40: 'ચાલીસ',
  41: 'એકતાલીસ', 42: 'બેતાલીસ', 43: 'તેતાલીસ', 44: 'ચુંમાલીસ', 45: 'પિસ્તાલીસ', 46: 'છેતાલીસ', 47: 'સુડતાલીસ', 48: 'અડતાલીસ', 49: 'ઓગણપચાસ', 50: 'પચાસ',
  51: 'એકાવન', 52: 'બાવન', 53: 'ત્રેપન', 54: 'ચોપન', 55: 'પંચાવન', 56: 'છપ્પન', 57: 'સત્તાવન', 58: 'અઠ્ઠાવન', 59: 'ઓગણસાઠ', 60: 'સાઈઠ',
  61: 'એકસઠ', 62: 'બાસઠ', 63: 'ત્રેસઠ', 64: 'ચોસઠ', 65: 'પાંસઠ', 66: 'છાસઠ', 67: 'સડસઠ', 68: 'અડસઠ', 69: 'ઓગણસિત્તેર', 70: 'સિત્તેર',
  71: 'એકોતેર', 72: 'બોતેર', 73: 'તેંતેર', 74: 'ચુમોતેર', 75: 'પંચોતેર', 76: 'છોતેર', 77: 'સિત્તોતેર', 78: 'ઇઠ્ઠોતેર', 79: 'ઓગણએંસી', 80: 'એંસી',
  81: 'એક્યાસી', 82: 'બ્યાસી', 83: 'ત્યાસી', 84: 'ચોર્યાસી', 85: 'પંચાસી', 86: 'છ્યાસી', 87: 'સિત્યાસી', 88: 'અઠ્યાસી', 89: 'નેવ્યાસી', 90: 'નેવું',
  91: 'એકણું', 92: 'બાણું', 93: 'ત્રાણું', 94: 'ચોરાણું', 95: 'પંચાણું', 96: 'છન્નું', 97: 'સત્તાણું', 98: 'અઠ્ઠાણું', 99: 'નવ્વાણું'
};

export function amountToWordsGujaratiPlain(num: number): string {
  if (isNaN(num) || num === 0) return 'શૂન્ય પૂરા';
  const absNum = Math.floor(Math.abs(num));

  function getBelowHundred(n: number): string {
    if (n === 0) return '';
    return GUJARATI_NUMBERS_1_TO_99[n] || String(n);
  }

  function getBelowThousand(n: number): string {
    let res = '';
    const h = Math.floor(n / 100);
    const rem = n % 100;
    if (h > 0) {
      res += `${GUJARATI_NUMBERS_1_TO_99[h] || h} સો `;
    }
    if (rem > 0) {
      res += getBelowHundred(rem);
    }
    return res.trim();
  }

  const crores = Math.floor(absNum / 10000000);
  const lakhs = Math.floor((absNum % 10000000) / 100000);
  const thousands = Math.floor((absNum % 100000) / 1000);
  const remainder = absNum % 1000;

  let words = '';
  if (crores > 0) words += `${getBelowHundred(crores)} કરોડ `;
  if (lakhs > 0) words += `${getBelowHundred(lakhs)} લાખ `;
  if (thousands > 0) words += `${getBelowHundred(thousands)} હજાર `;
  if (remainder > 0) words += getBelowThousand(remainder);

  return `${words.trim()} પૂરા`;
}

export function amountToWordsGujarati(num: number): string {
  if (isNaN(num) || num === 0) return 'રૂપિયા શૂન્ય પૂરા';
  return `રૂપિયા ${amountToWordsGujaratiPlain(num)}`;
}

export function numberToWordsIndian(num: number, lang?: Language): string {
  const effectiveLang = lang || getActiveLanguage();
  if (effectiveLang === 'gu') {
    return amountToWordsGujarati(num);
  }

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
  companyName: string,
  lang?: Language
): string {
  const cleanPhone = (staffPhone || '').replace(/\D/g, '');
  const phoneWithCode = cleanPhone.startsWith('91') || cleanPhone.length > 10 ? cleanPhone : `91${cleanPhone || '9879500112'}`;
  const effectiveLang = lang || getActiveLanguage();
  
  if (effectiveLang === 'gu') {
    const text = `*${companyName} - સત્તાવાર પગાર સ્લિપ*
━━━━━━━━━━━━━━━━━━━
👤 *કર્મચારી:* ${staffName}
📅 *મહિનો/સમયગાળો:* ${monthYear}
💼 *માસિક ફિક્સ પગાર:* ${formatCurrency(baseSalary, '₹', 'gu')}
💵 *હાજરી મુજબ મૂળ વેતન:* ${formatCurrency(earnedWage, '₹', 'gu')}
⏱️ *ઓવરટાઇમ (OT):* +${formatCurrency(overtimePay, '₹', 'gu')}
🍲 *સાઇટ ખોરાકી ભથ્થું (Batta):* +${formatCurrency(foodBatta, '₹', 'gu')}
📉 *ઉપાડ કપાત (Advance):* -${formatCurrency(advanceDeducted, '₹', 'gu')}
━━━━━━━━━━━━━━━━━━━
💰 *ચોખ્ખી ચૂકવેલ રકમ (Net):* *${formatCurrency(netSalary, '₹', 'gu')}*
📌 *સ્થિતિ:* ${paymentStatus === 'PAID' ? 'ચૂકવેલ (PAID)' : 'બાકી (PENDING)'}
━━━━━━━━━━━━━━━━━━━
_આદરિનો કન્સ્ટ્રક્શન્સ એકાઉન્ટ્સ સિસ્ટમ દ્વારા જનરેટ થયેલ._`;
    return `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`;
  }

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
_Generated by Adrino Constructions Accounts System._`;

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
  companyName: string,
  lang?: Language
): string {
  const cleanPhone = (staffPhone || '').replace(/\D/g, '');
  const phoneWithCode = cleanPhone.startsWith('91') || cleanPhone.length > 10 ? cleanPhone : `91${cleanPhone || '9879500112'}`;
  const effectiveLang = lang || getActiveLanguage();
  
  if (effectiveLang === 'gu') {
    const text = `*${companyName} - કર્મચારી ઉપાડ વાઉચર*
━━━━━━━━━━━━━━━━━━━
🔖 *વાઉચર નં:* ${voucherNo}
👤 *કર્મચારી:* ${staffName}
📅 *તારીખ:* ${formatDate(date, 'gu')}
💳 *ચુકવણી મોડ:* ${paymentMode}
💵 *આપેલ ઉપાડ રકમ:* *${formatCurrency(amount, '₹', 'gu')}*
📊 *કુલ બાકી ઉપાડ બેલેન્સ:* ${formatCurrency(pendingBalance, '₹', 'gu')}
━━━━━━━━━━━━━━━━━━━
_આ ઉપાડ આગામી મહિનાના પગારમાંથી કાપવામાં આવશે._`;
    return `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`;
  }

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
  companyName: string,
  lang?: Language
): string {
  const cleanPhone = phone.replace(/\D/g, '');
  const phoneWithCode = cleanPhone.startsWith('91') || cleanPhone.length > 10 ? cleanPhone : `91${cleanPhone}`;
  const effectiveLang = lang || getActiveLanguage();
  
  if (effectiveLang === 'gu') {
    const text = `*${companyName} - ${ledgerType} સ્ટેટમેન્ટ*
પાર્ટીનું નામ: ${partyName}
કુલ ઉધાર (બિલ/આવક): ${formatCurrency(totalDebit, '₹', 'gu')}
કુલ જમા (ચૂકવણી/ખર્ચ): ${formatCurrency(totalCredit, '₹', 'gu')}
*ચોખ્ખી બાકી રકમ / સિલક: ${formatCurrency(closingBalance, '₹', 'gu')}*

તારીખ ${formatDate(new Date().toISOString(), 'gu')} ના રોજ જનરેટ થયેલ. વિગતવાર ખાતાવહી માટે સંપર્ક કરો.`;
    return `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`;
  }

  const text = `*${companyName} - ${ledgerType} Statement*
Party: ${partyName}
Total Debit (Inflow/Bill): ${formatCurrency(totalDebit)}
Total Credit (Outflow/Payment): ${formatCurrency(totalCredit)}
*Net Outstanding / Balance: ${formatCurrency(closingBalance)}*

Generated on ${formatDate(new Date().toISOString())}. For complete ledger breakdown, contact accounts.`;

  return `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`;
}

export function getLocalizedValue(
  val: string | { en?: string; gu?: string; hi?: string } | undefined | null,
  lang?: Language
): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  const effectiveLang = lang || getActiveLanguage();
  if (effectiveLang === 'gu' && val.gu) return val.gu;
  if (effectiveLang === 'hi' && val.hi) return val.hi;
  if (val.en) return val.en;
  return val.gu || val.hi || '';
}

/**
 * Utility to convert application runtime data into pure Gujarati script.
 */
export const GujaratiFormatter = {
  // 1. Converts numbers and prices (e.g., 218300 -> ૨,૧૮,૩૦૦)
  formatCurrency: function(amount: number | null | undefined): string {
    if (amount === null || amount === undefined) return '';
    const formattedEn = new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: 0
    }).format(amount);
    return this.translateNumerals(formattedEn);
  },

  // 2. Transliterates standard English digits into Gujarati numerals
  translateNumerals: function(inputString: string | number | null | undefined): string {
    if (inputString === null || inputString === undefined) return '';
    const englishDigits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    const gujaratiDigits = ['૦', '૧', '૨', '૩', '૪', '૫', '૬', '૭', '૮', '૯'];
    
    let result = String(inputString);
    for (let i = 0; i < 10; i++) {
      result = result.split(englishDigits[i]).join(gujaratiDigits[i]);
    }
    return result;
  },

  // 3. Converts standard Dates into pure Gujarati (e.g., "2026-09-02" -> "૦૨ સપ્ટેમ્બર ૨૦૨૬")
  formatDate: function(dateInput: string | Date | null | undefined): string {
    if (!dateInput) return '';
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return String(dateInput);
    
    const gujaratiMonths = [
      "જાન્યુઆરી", "ફેબ્રુઆરી", "માર્ચ", "એપ્રિલ", "મે", "જૂન",
      "જુલાઈ", "ઓગસ્ટ", "સપ્ટેમ્બર", "ઓક્ટોબર", "નવેમ્બર", "ડિસેમ્બર"
    ];

    const day = this.translateNumerals(String(date.getDate()).padStart(2, '0'));
    const month = gujaratiMonths[date.getMonth()];
    const year = this.translateNumerals(date.getFullYear());

    return `${day} ${month} ${year}`;
  },

  // 4. Translates common dynamic systemic parameters
  translatePaymentMode: function(mode: string | null | undefined): string {
    if (!mode) return '';
    const modes: Record<string, string> = {
      'BANK_TRANSFER': 'બેંક ટ્રાન્સફર',
      'NEFT': 'બેંક ટ્રાન્સફર',
      'RTGS': 'બેંક ટ્રાન્સફર',
      'CASH': 'રોકડા'
    };
    return modes[String(mode).toUpperCase()] || String(mode);
  }
};


