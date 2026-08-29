import React from 'react';
import { LedgerTransaction, CompanySettings, Language } from '../types/erp';
import { formatCurrency, formatDate, amountToWordsIndian } from '../utils/formatters';
import { getTranslation } from '../utils/translations';
import {
  Receipt,
  Printer,
  Share2,
  Download,
  X,
  CheckCircle2,
  Building2,
  CreditCard,
  Calendar,
  Layers,
  Copy,
  Check
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  transaction: LedgerTransaction | null;
  settings: CompanySettings;
  lang: Language;
}

export const PaymentReceiptModal: React.FC<Props> = ({
  isOpen,
  onClose,
  transaction,
  settings,
  lang,
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen || !transaction) return null;

  const isIncome = transaction.type === 'INCOME';
  const amountWords = amountToWordsIndian(transaction.amount);

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    const text = `*OFFICIAL PAYMENT VOUCHER / RECEIPT*\n` +
      `*${settings.companyName}*\n` +
      `--------------------------------\n` +
      `*Voucher No:* ${transaction.serialRef}\n` +
      `*Date:* ${transaction.date}\n` +
      `*Type:* ${transaction.type === 'INCOME' ? 'PAYMENT RECEIVED' : 'PAYMENT DISBURSED'}\n` +
      `*Party:* ${transaction.partyName}\n` +
      `*Category:* ${transaction.category}\n` +
      `*Amount:* ₹${transaction.amount.toLocaleString('en-IN')}\n` +
      `*In Words:* ${amountWords}\n` +
      `*Payment Mode:* ${transaction.paymentMode}\n` +
      (transaction.referenceNo ? `*Ref/UTR No:* ${transaction.referenceNo}\n` : '') +
      `*Narration:* ${transaction.narration}\n` +
      `--------------------------------\n` +
      `_Generated via ${settings.companyName} Fleet ERP_`;

    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleCopyText = () => {
    const text = `Payment Receipt Ref: ${transaction.serialRef} | Amount: ₹${transaction.amount.toLocaleString('en-IN')} | Party: ${transaction.partyName} | Date: ${transaction.date} | Mode: ${transaction.paymentMode}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 print:border-none print:shadow-none print:max-w-none">
        
        {/* Top Action Bar (Hidden on print) */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-4 sm:px-6 py-3 bg-slate-900 text-white border-b border-slate-800 gap-2.5 print:hidden">
          <div className="flex items-center gap-2.5">
            <Receipt className="w-5 h-5 text-blue-400 shrink-0" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold tracking-tight text-white">
                {isIncome ? 'Payment Received Receipt' : 'Payment Disbursement Voucher'}
              </h3>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-mono">
                {transaction.serialRef} • {transaction.date}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 self-end sm:self-auto flex-wrap">
            <button
              onClick={handleCopyText}
              className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold border border-slate-700 transition"
              title="Copy Summary"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden xs:inline">{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              onClick={handleWhatsAppShare}
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition shadow-sm"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Paper Container */}
        <div className="relative p-6 sm:p-8 bg-white text-slate-900 overflow-hidden">
          
          {/* Subtle Logo Watermark in Background */}
          {settings.watermarkEnabled !== false && settings.logoUrl && (
            <div
              className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0"
              style={{ opacity: settings.watermarkOpacity || 0.06 }}
            >
              <img
                src={settings.logoUrl}
                alt="Watermark"
                className="max-w-[280px] max-h-[280px] object-contain grayscale"
              />
            </div>
          )}

          <div className="relative z-10 space-y-6">
            
            {/* Header / Brand */}
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
              <div className="flex items-center gap-3.5">
                {settings.logoUrl ? (
                  <img src={settings.logoUrl} alt="Logo" className="w-12 h-12 object-contain rounded-lg border border-slate-200 p-1" />
                ) : (
                  <div className="w-12 h-12 bg-slate-900 rounded-lg flex items-center justify-center text-white font-black text-xl italic">
                    A4
                  </div>
                )}
                <div>
                  <h1 className="text-xl font-black tracking-tight text-slate-900 uppercase">
                    {settings.companyName || 'ARGO 4000 FLEET SERVICES'}
                  </h1>
                  <p className="text-xs text-slate-500 font-medium">{settings.tagline || 'Heavy Machinery Rental & Infrastructure Logistics'}</p>
                  <p className="text-[11px] text-slate-500">{settings.address || 'GIDC Industrial Estate, Ahmedabad, Gujarat'}</p>
                </div>
              </div>

              <div className="text-right">
                <span className={`inline-block text-[11px] font-mono font-bold px-2.5 py-1 rounded border uppercase tracking-wider ${
                  isIncome
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : 'bg-rose-50 text-rose-800 border-rose-300'
                }`}>
                  {isIncome ? 'RECEIPT VOUCHER' : 'PAYMENT VOUCHER'}
                </span>
                <p className="text-xs font-mono font-bold text-slate-900 mt-1.5">
                  Ref: {transaction.serialRef}
                </p>
                <p className="text-xs text-slate-600">
                  Date: <strong>{formatDate(transaction.date)}</strong>
                </p>
              </div>
            </div>

            {/* Amount Box */}
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  Transaction Amount
                </p>
                <p className="text-3xl font-black text-slate-900 font-mono tracking-tight">
                  ₹{transaction.amount.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                  Payment Mode
                </span>
                <span className="font-bold text-sm text-slate-800 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-xs inline-block mt-0.5">
                  {transaction.paymentMode}
                </span>
              </div>
            </div>

            {/* In Words */}
            <div className="border-l-4 border-blue-600 pl-3 py-1 bg-blue-50/50 rounded-r-lg">
              <span className="text-[10px] uppercase font-bold text-blue-900 block">Amount in Words:</span>
              <p className="text-xs font-bold text-blue-950 capitalize italic">
                {amountWords}
              </p>
            </div>

            {/* Voucher Details Matrix */}
            <div className="grid grid-cols-2 gap-4 text-xs border border-slate-200 rounded-xl p-4 bg-white shadow-xs">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">
                  {isIncome ? 'Received From (Party)' : 'Paid To (Beneficiary)'}
                </span>
                <strong className="text-slate-900 text-sm">{transaction.partyName || 'Self / Cash Account'}</strong>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Accounting Category</span>
                <strong className="text-slate-800">{transaction.category}</strong>
              </div>

              {transaction.referenceNo && (
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Bank UTR / Cheque Ref No</span>
                  <strong className="font-mono text-slate-800">{transaction.referenceNo}</strong>
                </div>
              )}

              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">GST / Tax Status</span>
                <strong className="text-slate-800">
                  {transaction.gstAmount ? `₹${transaction.gstAmount.toLocaleString('en-IN')} Included` : 'Exempt / Direct'}
                </strong>
              </div>

              <div className="col-span-2 pt-2 border-t border-slate-100">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Narration / Purpose</span>
                <p className="text-slate-700 text-xs mt-0.5 font-medium leading-relaxed">
                  {transaction.narration || 'Operational ledger voucher entry.'}
                </p>
              </div>

              {/* Uploaded Voucher / Bill Proof Attachment */}
              {transaction.voucherUrl && (
                <div className="col-span-2 pt-2.5 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-blue-700 block text-[10px] uppercase font-bold flex items-center gap-1">
                      <Receipt className="w-3.5 h-3.5" />
                      Uploaded Official Voucher / Receipt Proof (Stored in ERP)
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {transaction.voucherName || 'Proof_Attachment.jpg'}
                    </span>
                  </div>
                  
                  {transaction.voucherType?.startsWith('image/') ||
                  transaction.voucherUrl?.startsWith('data:image/') ||
                  transaction.voucherName?.match(/\.(jpg|jpeg|png|webp|gif)$/i) ? (
                    <div className="border border-slate-200 rounded-lg p-1.5 bg-slate-50 flex items-center justify-center max-h-56 overflow-hidden">
                      <img
                        src={transaction.voucherUrl}
                        alt="Voucher Receipt Proof"
                        className="max-h-52 max-w-full rounded object-contain"
                      />
                    </div>
                  ) : (
                    <div className="border border-slate-200 rounded-lg p-2.5 bg-slate-50 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">PDF / Document Proof Attached</span>
                      <a
                        href={transaction.voucherUrl}
                        download={transaction.voucherName || 'voucher_proof.pdf'}
                        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[11px] font-bold"
                      >
                        Download PDF
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Signatures & Seal */}
            <div className="grid grid-cols-2 gap-8 pt-8 border-t border-slate-200 mt-6">
              <div className="text-center">
                <div className="h-12 border-b border-dashed border-slate-300 flex items-end justify-center pb-1">
                  <span className="text-xs text-slate-400 italic">Received By / Beneficiary</span>
                </div>
                <p className="text-[10px] uppercase font-bold text-slate-500 mt-1">Party Signature</p>
              </div>

              <div className="text-center">
                <div className="h-12 border-b border-dashed border-slate-300 flex items-center justify-center">
                  {settings.digitalSignatureUrl ? (
                    <img src={settings.digitalSignatureUrl} alt="Signature" className="h-10 object-contain" />
                  ) : (
                    <span className="text-xs font-serif italic text-blue-900 font-bold">{settings.ownerName || 'Authorized Signatory'}</span>
                  )}
                </div>
                <p className="text-[10px] uppercase font-bold text-slate-900 mt-1">
                  For {settings.companyName || 'ARGO 4000 FLEET'}
                </p>
                <p className="text-[9px] text-slate-400">Authorized Signatory</p>
              </div>
            </div>

            <div className="text-center text-[10px] text-slate-400 pt-2 print:block">
              * This is an authentic computer-generated payment voucher stored securely in the ERP Master Cashbook.
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
