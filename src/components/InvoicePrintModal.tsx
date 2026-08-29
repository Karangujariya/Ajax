import React, { useEffect, useState, useRef } from 'react';
import { Invoice, CompanySettings, Language } from '../types/erp';
import { formatCurrency, formatDate, createWhatsAppInvoiceLink } from '../utils/formatters';
import { Printer, Share2, Download, X, CheckCircle, QrCode } from 'lucide-react';
import QRCode from 'qrcode';

interface Props {
  invoice: Invoice | null;
  isOpen: boolean;
  onClose: () => void;
  settings: CompanySettings;
  lang: Language;
}

export const InvoicePrintModal: React.FC<Props> = ({
  invoice,
  isOpen,
  onClose,
  settings,
}) => {
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const printContentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (invoice && invoice.upiPaymentQrString) {
      QRCode.toDataURL(invoice.upiPaymentQrString, {
        width: 140,
        margin: 1,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      })
        .then((url) => setQrCodeDataUrl(url))
        .catch((err) => console.error('QR code generation error:', err));
    }
  }, [invoice]);

  if (!isOpen || !invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const whatsappUrl = createWhatsAppInvoiceLink(
    '919879500112',
    invoice.clientName,
    invoice.invoiceNumber,
    invoice.netPayable,
    settings.companyName,
    settings.upiId
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh] print:border-none print:shadow-none print:max-h-none print:w-full print:bg-white">
        {/* Modal Controls Header (Hidden on Print) */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-slate-900 border-b border-slate-800 print:hidden text-white">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-blue-600/30 text-blue-300 border border-blue-500/40">
              {invoice.invoiceNumber}
            </span>
            <span className="text-sm font-semibold text-white">Tax Invoice Preview</span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition shadow-sm"
            >
              <Share2 className="w-3.5 h-3.5" />
              WhatsApp Client
            </a>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable A4 Paper Invoice Container */}
        <div className="p-4 sm:p-8 overflow-y-auto bg-slate-800/50 print:bg-white print:p-0">
          <div
            ref={printContentRef}
            className="bg-white text-slate-900 rounded-xl p-6 sm:p-10 shadow-xl max-w-3xl mx-auto border border-slate-200 print:border-none print:shadow-none print:p-6"
          >
            {/* Header: Company Profile */}
            <div className="flex justify-between items-start border-b-2 border-slate-900 pb-5">
              <div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 uppercase">
                  {settings.companyName}
                </h1>
                <p className="text-xs font-medium text-slate-600 max-w-md mt-0.5">
                  {settings.tagline}
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  {settings.address}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-4 text-xs font-mono text-slate-700">
                  <span><strong>GSTIN:</strong> {settings.gstin}</span>
                  <span><strong>PAN:</strong> {settings.panNumber}</span>
                  <span><strong>Phone:</strong> {settings.phone}</span>
                </div>
              </div>

              <div className="text-right">
                <div className="inline-block bg-slate-900 text-white font-extrabold px-3 py-1 text-xs tracking-widest uppercase rounded">
                  TAX INVOICE
                </div>
                <div className="mt-3 text-xs space-y-0.5">
                  <p className="font-mono font-bold text-slate-950 text-sm">{invoice.invoiceNumber}</p>
                  <p className="text-slate-600"><strong>Date:</strong> {formatDate(invoice.date)}</p>
                  <p className="text-slate-600"><strong>Due Date:</strong> {formatDate(invoice.dueDate)}</p>
                </div>
              </div>
            </div>

            {/* Billed To & Machine Asset Details */}
            <div className="grid grid-cols-2 gap-6 py-4 border-b border-slate-200 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold tracking-wider uppercase text-slate-400 block mb-1">
                  BILLED TO (CLIENT)
                </span>
                <p className="font-bold text-sm text-slate-900">{invoice.clientCompany || invoice.clientName}</p>
                <p className="text-slate-600 mt-0.5">{invoice.clientAddress}</p>
                <p className="font-mono font-medium text-slate-700 mt-1">
                  GSTIN: {invoice.clientGstin || 'Unregistered'}
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold tracking-wider uppercase text-slate-400 block mb-1">
                  MACHINERY & SITE DEPLOYMENT
                </span>
                <p className="font-bold text-sm text-slate-900">{invoice.machineName}</p>
                <p className="text-slate-600 mt-0.5"><strong>Asset Code:</strong> {invoice.machineCode}</p>
                <p className="text-slate-600"><strong>Site:</strong> {invoice.siteLocation}</p>
              </div>
            </div>

            {/* Itemized Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-xs text-left min-w-[500px]">
                <thead>
                  <tr className="border-b-2 border-slate-900 bg-slate-100 text-slate-800 font-bold uppercase text-[11px]">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Description of Heavy Equipment Service</th>
                    <th className="py-2.5 px-2 text-center">SAC Code</th>
                    <th className="py-2.5 px-2 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right">Rate (₹)</th>
                    <th className="py-2.5 px-3 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {invoice.items.map((item, idx) => (
                    <tr key={item.id || idx}>
                      <td className="py-3 px-3 text-slate-500 font-mono">{idx + 1}</td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-slate-900">{item.description}</p>
                      </td>
                      <td className="py-3 px-2 text-center font-mono text-slate-600">{item.sacCode}</td>
                      <td className="py-3 px-2 text-right font-medium">{item.quantity} {item.unit}</td>
                      <td className="py-3 px-3 text-right font-mono">{formatCurrency(item.unitRate, '')}</td>
                      <td className="py-3 px-3 text-right font-mono font-bold">{formatCurrency(item.amount, '')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Calculations & GST Breakup */}
            <div className="mt-4 pt-3 border-t-2 border-slate-900 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              {/* Bank Details & QR Code */}
              <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 text-xs flex gap-3 items-center">
                {qrCodeDataUrl ? (
                  <div className="shrink-0 text-center">
                    <img src={qrCodeDataUrl} alt="UPI Payment QR" className="w-24 h-24 rounded border border-slate-300" />
                    <span className="text-[9px] font-bold text-slate-500 uppercase block mt-0.5">Scan to Pay UPI</span>
                  </div>
                ) : (
                  <div className="w-24 h-24 bg-slate-200 rounded flex items-center justify-center text-slate-400">
                    <QrCode className="w-8 h-8" />
                  </div>
                )}
                <div className="space-y-1 text-[11px] text-slate-700">
                  <p className="font-bold text-slate-900">Bank Transfer / UPI Details:</p>
                  <p><strong>Bank:</strong> {settings.bankName}</p>
                  <p><strong>A/C No:</strong> <span className="font-mono">{settings.bankAccountNo}</span></p>
                  <p><strong>IFSC:</strong> <span className="font-mono">{settings.bankIfsc}</span></p>
                  <p><strong>UPI ID:</strong> <span className="font-mono text-sky-800 font-bold">{settings.upiId}</span></p>
                </div>
              </div>

              {/* Total Calculation */}
              <div className="space-y-1.5 text-xs text-right">
                <div className="flex justify-between py-1 border-b border-slate-200 text-slate-600">
                  <span>Taxable Sub Total:</span>
                  <span className="font-mono font-bold text-slate-900">{formatCurrency(invoice.subTotal)}</span>
                </div>
                {invoice.gstType === 'CGST_SGST' ? (
                  <>
                    <div className="flex justify-between py-0.5 text-slate-600">
                      <span>CGST (9%):</span>
                      <span className="font-mono">{formatCurrency(invoice.cgstAmount)}</span>
                    </div>
                    <div className="flex justify-between py-0.5 text-slate-600">
                      <span>SGST (9%):</span>
                      <span className="font-mono">{formatCurrency(invoice.sgstAmount)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between py-0.5 text-slate-600">
                    <span>IGST (18%):</span>
                    <span className="font-mono">{formatCurrency(invoice.igstAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between py-1 border-t border-b border-slate-300 font-bold text-slate-900">
                  <span>Gross Invoice Value:</span>
                  <span className="font-mono text-sm">{formatCurrency(invoice.totalAmount)}</span>
                </div>
                {invoice.advanceAdjusted > 0 && (
                  <div className="flex justify-between py-0.5 text-emerald-700 font-medium">
                    <span>Less Advance Adjusted:</span>
                    <span className="font-mono">- {formatCurrency(invoice.advanceAdjusted)}</span>
                  </div>
                )}
                <div className="flex justify-between py-2 border-b-2 border-slate-950 text-sm font-black text-slate-950">
                  <span>NET PAYABLE AMOUNT:</span>
                  <span className="font-mono text-base text-slate-950">{formatCurrency(invoice.netPayable)}</span>
                </div>
              </div>
            </div>

            {/* Terms & Digital Signature Stamp */}
            <div className="mt-8 pt-4 border-t border-slate-300 flex justify-between items-end text-xs">
              <div className="max-w-md text-[11px] text-slate-500 space-y-1">
                <p className="font-bold text-slate-700 uppercase">Terms & Conditions:</p>
                <p>1. Payments are due within terms agreed from the date of invoice.</p>
                <p>2. Interest @ 18% per annum will be charged on overdue balances.</p>
                <p>3. Subject to Ahmedabad jurisdiction.</p>
              </div>

              <div className="text-center w-52">
                <div className="h-16 flex items-center justify-center">
                  {settings.digitalSignatureUrl ? (
                    <img
                      src={settings.digitalSignatureUrl}
                      alt="Authorized Signature"
                      className="max-h-14 max-w-full object-contain"
                    />
                  ) : (
                    <div className="text-[11px] text-slate-400 italic">Digitally Authorized</div>
                  )}
                </div>
                <div className="border-t border-slate-900 pt-1">
                  <p className="font-bold text-slate-900 text-xs">For, {settings.companyName}</p>
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider">Authorized Signatory</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
