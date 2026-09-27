import React, { useEffect, useState, useRef } from 'react';
import { Invoice, CompanySettings, Language } from '../types/erp';
import { formatCurrency, formatDate, amountToWordsIndian, getActiveLanguage, toLocalizedDigits } from '../utils/formatters';
import { t } from '../utils/translations';
import { Printer, Share2, X, FileText, Copy, Check, Building2, ZoomIn, ZoomOut, Download, Loader2 } from 'lucide-react';
import { UniversalShareModal, SharePayload } from './UniversalShareModal';
import { exportElementToPdf } from '../utils/pdfExport';
import { smartPrintDocument } from '../utils/printHelper';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';
import { AdrinoVectorLogo } from './AdrinoVectorLogo';

interface Props {
  invoice: Invoice | null;
  isOpen: boolean;
  onClose: () => void;
  settings: CompanySettings;
  lang?: Language;
}

export const InvoicePrintModal: React.FC<Props> = ({
  invoice,
  isOpen,
  onClose,
  settings,
  lang,
}) => {
  const effectiveLang = lang || getActiveLanguage();
  const [showBankQr] = useState<boolean>(true);
  const [invoiceCopyType, setInvoiceCopyType] = useState<string>('ORIGINAL FOR RECIPIENT');
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const printContentRef = useRef<HTMLDivElement | null>(null);

  // Auto-fit scale on mobile screens
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth < 640) {
        setZoomScale(0.72);
      } else {
        setZoomScale(1);
      }
    }
  }, [isOpen]);

  if (!isOpen || !invoice) return null;

  const handlePrint = async () => {
    if (!printContentRef.current || !invoice) return;
    await smartPrintDocument(printContentRef.current, {
      title: `Tax Invoice ${invoice.invoiceNumber} - ${invoice.clientCompany || invoice.clientName}`,
      fileName: `TaxInvoice_${invoice.invoiceNumber}.pdf`,
    });
  };

  const handleSavePdf = async () => {
    if (!printContentRef.current || !invoice) return;
    setIsExportingPdf(true);
    try {
      await exportElementToPdf(printContentRef.current, {
        fileName: `TaxInvoice_${invoice.invoiceNumber}.pdf`,
        documentTitle: `Tax Invoice ${invoice.invoiceNumber} - ${invoice.clientCompany || invoice.clientName}`,
        orientation: 'portrait',
        format: 'a4',
        scale: 2,
      });
    } catch (e) {
      console.error('Invoice PDF Export Error:', e);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleOpenShare = () => {
    const formattedSummary = `*TAX INVOICE - ${settings.companyName || 'ADRINO CONSTRUCTIONS'}*
━━━━━━━━━━━━━━━━━━━━━━━━━━
📄 *Invoice No:* ${invoice.invoiceNumber}
📅 *Date:* ${formatDate(invoice.date)}
👤 *Billed To:* ${invoice.clientCompany || invoice.clientName}
🏗️ *Equipment:* ${invoice.machineName || invoice.machineCode || 'Heavy Machinery'}
📍 *Site Location:* ${invoice.siteLocation || 'Site'}
━━━━━━━━━━━━━━━━━━━━━━━━━━
💵 *Subtotal:* ${formatCurrency(invoice.subTotal)}
🧾 *GST (18%):* ${formatCurrency((invoice.cgstAmount || 0) + (invoice.sgstAmount || 0) + (invoice.igstAmount || 0))}
${invoice.advanceAdjusted > 0 ? `📉 *Advance Adjusted:* -${formatCurrency(invoice.advanceAdjusted)}\n` : ''}💰 *NET PAYABLE TOTAL:* *${formatCurrency(invoice.netPayable)}*
━━━━━━━━━━━━━━━━━━━━━━━━━━
🏦 *Bank Remittance Details:*
Bank: ${settings.bankName || 'HDFC Bank'}
A/C No: ${settings.bankAccountNo || '502000XXXX'}
IFSC: ${settings.bankIfsc || 'HDFC0001234'}
UPI ID: ${settings.upiId || 'adrino@upi'}
━━━━━━━━━━━━━━━━━━━━━━━━━━
_Thank you for your business!_`;

    setSharePayload({
      title: `Tax Invoice #${invoice.invoiceNumber}`,
      subtitle: `${invoice.clientCompany || invoice.clientName} • ${formatCurrency(invoice.netPayable)}`,
      category: 'INVOICE',
      referenceNo: invoice.invoiceNumber,
      amount: invoice.netPayable,
      partyName: invoice.clientCompany || invoice.clientName,
      partyPhone: '919879500112',
      date: formatDate(invoice.date),
      formattedText: formattedSummary,
      onPrint: handlePrint,
    });
    setIsShareModalOpen(true);
  };

  const handleQuickCopy = () => {
    const text = `Tax Invoice #${invoice.invoiceNumber} | Client: ${invoice.clientCompany || invoice.clientName} | Amount: ${formatCurrency(invoice.netPayable, '₹', effectiveLang)} | Date: ${formatDate(invoice.date, effectiveLang)}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const totalGst = (invoice.cgstAmount || 0) + (invoice.sgstAmount || 0) + (invoice.igstAmount || 0);
  const amountWords = amountToWordsIndian(invoice.netPayable, effectiveLang);

  return (
    <>
      <div 
        id="a4-invoice-modal"
        className="printable-modal-root fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-950/85 backdrop-blur-sm p-1 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static"
      >
        <div className="bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl w-full max-w-5xl overflow-hidden shadow-2xl flex flex-col max-h-[96vh] print:border-none print:shadow-none print:max-h-none print:w-full print:bg-white">
          
          {/* Modal Action Controls Header (Hidden on Print) */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3 bg-slate-900 border-b border-slate-800 print:hidden text-white gap-3 shrink-0">
            <div className="flex items-center justify-between w-full sm:w-auto min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-orange-500/20 text-orange-400 border border-orange-500/30 truncate">
                  {toLocalizedDigits(invoice.invoiceNumber, effectiveLang)}
                </span>
                <span className="text-xs sm:text-sm font-bold text-white truncate">
                  {t(effectiveLang, 'TAX INVOICE')}
                </span>
              </div>
              <button
                onClick={onClose}
                className="sm:hidden p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition ml-2 shrink-0"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
              {/* Copy Selector */}
              <select
                value={invoiceCopyType}
                onChange={(e) => setInvoiceCopyType(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-xl px-2 py-1 text-xs text-slate-200 font-medium focus:outline-none focus:border-orange-500 hidden sm:inline-block"
              >
                <option value="ORIGINAL FOR RECIPIENT">{t(effectiveLang, 'ORIGINAL FOR RECIPIENT')}</option>
                <option value="DUPLICATE FOR TRANSPORTER">{t(effectiveLang, 'DUPLICATE FOR TRANSPORTER')}</option>
                <option value="TRIPLICATE FOR SUPPLIER">{t(effectiveLang, 'TRIPLICATE FOR SUPPLIER')}</option>
              </select>

              {/* A4 Zoom Controls */}
              <div className="flex items-center bg-slate-800 border border-slate-700 rounded-xl p-0.5 text-xs">
                <button
                  onClick={() => setZoomScale(prev => Math.max(0.6, Number((prev - 0.1).toFixed(2))))}
                  className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-1.5 sm:px-2 text-[10px] sm:text-[11px] font-mono font-bold text-slate-300">
                  {toLocalizedDigits(Math.round(zoomScale * 100), effectiveLang)}%
                </span>
                <button
                  onClick={() => setZoomScale(prev => Math.min(1.3, Number((prev + 0.1).toFixed(2))))}
                  className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setZoomScale(1)}
                  className="px-2 py-1 text-[10px] font-semibold text-slate-400 hover:text-slate-200 border-l border-slate-700 hidden sm:inline-block"
                  title="Reset 100%"
                >
                  Fit
                </button>
              </div>

              {/* Quick Copy */}
              <button
                onClick={handleQuickCopy}
                className="hidden lg:flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition"
                title="Copy Invoice Summary"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              {/* Universal Share Hub */}
              <button
                onClick={handleOpenShare}
                className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-sm active:scale-95"
                title="Share via WhatsApp, Email, SMS"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Share</span>
              </button>

              {/* Direct Save PDF */}
              <button
                onClick={handleSavePdf}
                disabled={isExportingPdf}
                className="flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition shadow-md shadow-emerald-950/40 active:scale-95"
                title="Save & Download Standard A4 PDF"
              >
                {isExportingPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>{isExportingPdf ? (effectiveLang === 'gu' ? 'સેવ કરી રહ્યા છે...' : 'Saving...') : (effectiveLang === 'gu' ? 'PDF સેવ કરો' : 'Save PDF')}</span>
              </button>

              {/* Print / Vector PDF */}
              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition shadow-md shadow-orange-950/40 active:scale-95"
                title="Print / Save as 100% Vector PDF"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{effectiveLang === 'gu' ? 'પ્રિન્ટ / PDF ડાઉનલોડ' : 'Print / Vector PDF'}</span>
              </button>

              <button
                onClick={onClose}
                className="hidden sm:block p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition ml-1"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Printable A4 Paper Invoice Container */}
          <div className="p-2 sm:p-6 md:p-8 overflow-x-auto overflow-y-auto bg-slate-950 print:bg-white print:p-0 print:overflow-visible relative flex justify-center w-full">
            <div
              ref={printContentRef}
              style={{
                transform: `scale(${zoomScale})`,
                transformOrigin: 'top center',
                transition: 'transform 0.2s ease',
                backgroundColor: '#ffffff',
                color: '#020617',
              }}
              className="flex flex-col gap-8 print:gap-0 max-w-[210mm] w-full shrink-0 print:transform-none"
            >
              
              {/* FULL TAX INVOICE A4 SHEET */}
              <div 
                id="invoice-sheet"
                data-print-sheet="true"
                className="a4-paper-sheet bg-white text-slate-950 rounded-sm shadow-2xl max-w-[210mm] w-full print:shadow-none print:max-w-none relative font-sans min-h-[297mm] flex flex-col justify-between border border-slate-300 print:border-none shrink-0 p-6 sm:p-8 box-border"
                style={{ backgroundColor: '#ffffff', color: '#020617' }}
              >
                {/* TOP HEADER: TAX INVOICE BADGE & COPY TYPE */}
                <div>
                  <div className="flex items-center justify-between pb-2.5 mb-3 border-b-2 border-slate-950 bg-white">
                    <div className="flex items-center gap-2">
                      <span className="font-black tracking-widest text-lg sm:text-xl text-slate-950 uppercase">
                        {t(effectiveLang, 'TAX INVOICE')}
                      </span>
                      <span className="text-[9px] font-black bg-slate-950 text-white px-2 py-0.5 rounded uppercase font-mono">
                        {t(effectiveLang, 'GST COMPLIANT')}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-slate-950 tracking-wider uppercase bg-slate-100 px-2.5 py-1 rounded border border-slate-300 font-mono">
                        {t(effectiveLang, invoiceCopyType)}
                      </span>
                    </div>
                  </div>

                  {/* COMPANY BRANDING & REMITTANCE HEADER */}
                  <div className="grid grid-cols-12 gap-3 items-start pb-3 border-b border-slate-300 mb-3 bg-white">
                    {/* Left: Company Details (7 Cols) */}
                    <div className="col-span-12 sm:col-span-7 space-y-0.5 text-xs">
                      <h1 className="text-lg sm:text-xl font-black text-slate-950 tracking-tight uppercase">
                        {settings.companyName || 'ADRINO CONSTRUCTIONS'}
                      </h1>
                      <p className="text-[10px] font-black text-orange-600 uppercase tracking-wide">
                        {settings.tagline ? settings.tagline : t(effectiveLang, 'Heavy Construction Machinery Hire & Infra Logistics')}
                      </p>
                      
                      <div className="text-[10.5px] text-slate-800 space-y-0.5 pt-0.5 leading-snug font-medium">
                        <p className="break-words">{settings.address || 'Plot No. 42, GIDC Industrial Estate, Highway Road, Gujarat 380001'}</p>
                        <p>{effectiveLang === 'gu' ? 'ફોન: ' : 'Phone: '}<span className="font-bold text-slate-950">{toLocalizedDigits(settings.phone || '+91 98795 00112', effectiveLang)}</span> {settings.email && <span>• Email: {settings.email}</span>}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 pt-0.5 font-mono text-[10.5px]">
                          {settings.gstin && <p className="font-bold text-slate-950">GSTIN: <span className="text-orange-700 font-black">{settings.gstin}</span></p>}
                          {settings.panNumber && <p className="font-bold text-slate-950">PAN: {settings.panNumber}</p>}
                          <p className="text-slate-700">{effectiveLang === 'gu' ? 'રાજ્ય કોડ: ' : 'State Code: '}<span className="font-bold text-slate-950">{toLocalizedDigits('24 (Gujarat)', effectiveLang)}</span></p>
                        </div>
                      </div>
                    </div>

                    {/* Right: Company Logo & Payment QR (5 Cols) */}
                    <div className="col-span-12 sm:col-span-5 flex flex-col sm:items-end justify-between self-stretch bg-white">
                      <div className="flex items-center justify-end">
                        <PrintableCompanyLogo
                          logoUrl={settings.logoUrl}
                          alt="Company Logo"
                          className="h-10 sm:h-12 w-auto max-w-[140px] object-contain"
                          fallbackVariant="badge"
                        />
                      </div>

                    </div>
                  </div>

                  {/* BENTO GRID: INVOICE META & CLIENT PARTICULARS */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3 text-xs">
                    
                    {/* Left Box: Client (Billed To) */}
                    <div className="border border-slate-300 rounded p-2.5 bg-slate-50 space-y-0.5" style={{ backgroundColor: '#f8fafc' }}>
                      <div className="flex items-center justify-between border-b border-slate-300 pb-1 mb-1">
                        <span className="font-black text-[9.5px] uppercase tracking-wider text-slate-900">
                          {t(effectiveLang, 'BILLED TO (CLIENT DETAILS)')}
                        </span>
                        <span className="text-[8.5px] font-mono font-bold bg-slate-950 text-white px-1.5 py-0.2 rounded">
                          {t(effectiveLang, 'BUYER')}
                        </span>
                      </div>
                      
                      <p className="text-xs sm:text-sm font-black text-slate-950 leading-tight break-words">
                        {invoice.clientCompany || invoice.clientName}
                      </p>
                      {invoice.clientCompany && invoice.clientName && (
                        <p className="text-[10px] text-slate-800 font-semibold break-words">{effectiveLang === 'gu' ? 'ધ્યાનાકર્ષણ: ' : 'Attn: '}{invoice.clientName}</p>
                      )}
                      <p className="text-[10px] text-slate-800 leading-snug font-medium break-words">
                        {invoice.clientAddress || 'Project Site, Industrial Area, Gujarat'}
                      </p>
                      <div className="pt-0.5 space-y-0.5 font-mono text-[10px]">
                        <p>
                          <span className="text-slate-700 font-sans font-medium">GSTIN: </span>
                          <span className="font-bold text-slate-950">{invoice.clientGstin || (effectiveLang === 'gu' ? 'બિન-નોંધાયેલ પક્ષ (URP)' : 'URP (Unregistered Party)')}</span>
                        </p>
                        <p>
                          <span className="text-slate-700 font-sans font-medium">{effectiveLang === 'gu' ? 'પુરવઠા સ્થાન: ' : 'Place of Supply: '}</span>
                          <span className="font-bold text-slate-950">{invoice.siteLocation || (effectiveLang === 'gu' ? 'ગુજરાત (કોડ ૨૪)' : 'Gujarat (State Code 24)')}</span>
                        </p>
                      </div>
                    </div>

                    {/* Right Box: Invoice Reference & Execution */}
                    <div className="border border-slate-300 rounded p-2.5 bg-slate-50 space-y-0.5 font-mono" style={{ backgroundColor: '#f8fafc' }}>
                      <div className="flex items-center justify-between border-b border-slate-300 pb-1 mb-1 font-sans">
                        <span className="font-black text-[9.5px] uppercase tracking-wider text-slate-900">
                          {t(effectiveLang, 'INVOICE PARTICULARS')}
                        </span>
                        <span className="text-[8.5px] font-mono font-bold bg-orange-600 text-white px-1.5 py-0.2 rounded">
                          {t(effectiveLang, 'TAX DOC')}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                        <div>
                          <span className="text-[9px] font-sans text-slate-700 font-medium block">{t(effectiveLang, 'Invoice Number')}</span>
                          <span className="font-bold text-slate-950 text-xs">{toLocalizedDigits(invoice.invoiceNumber, effectiveLang)}</span>
                        </div>
                        <div>
                          <span className="text-[9px] font-sans text-slate-700 font-medium block">{t(effectiveLang, 'Invoice Date')}</span>
                          <span className="font-bold text-slate-950">{formatDate(invoice.date, effectiveLang)}</span>
                        </div>
                        <div>
                          <span className="text-[9px] font-sans text-slate-700 font-medium block">{t(effectiveLang, 'Payment Due')}</span>
                          <span className="font-bold text-slate-950">{formatDate(invoice.date, effectiveLang)}</span>
                        </div>
                        <div>
                          <span className="text-[9px] font-sans text-slate-700 font-medium block">{t(effectiveLang, 'Reverse Charge')}</span>
                          <span className="font-bold text-slate-950">{effectiveLang === 'gu' ? 'ના' : 'NO'}</span>
                        </div>
                      </div>

                      <div className="pt-1 border-t border-slate-200 text-[10px]">
                        <span className="text-[9px] font-sans text-slate-700 font-medium block">{t(effectiveLang, 'Machine / Equipment Ref:')}</span>
                        <span className="font-bold text-slate-950 font-sans truncate block">{invoice.machineName || invoice.machineCode || 'Heavy Construction Machine'}</span>
                      </div>
                    </div>

                  </div>

                  {/* ITEMIZED DESCRIPTION TABLE */}
                  <div className="w-full mb-3 bg-white overflow-hidden">
                    <table className="w-full text-xs text-left border-collapse border border-slate-300 bg-white" style={{ backgroundColor: '#ffffff' }}>
                      <thead>
                        <tr className="bg-slate-900 text-white font-bold uppercase text-[9.5px] tracking-wider">
                          <th className="py-2 px-2.5 border border-slate-700 w-10 text-center bg-slate-900 text-white">#</th>
                          <th className="py-2 px-2.5 border border-slate-700 bg-slate-900 text-white">{t(effectiveLang, 'DESCRIPTION OF SERVICES / HIRE')}</th>
                          <th className="py-2 px-2.5 border border-slate-700 text-center w-24 bg-slate-900 text-white">{t(effectiveLang, 'SAC CODE')}</th>
                          <th className="py-2 px-2.5 border border-slate-700 text-center w-24 bg-slate-900 text-white">{t(effectiveLang, 'QTY / UNIT')}</th>
                          <th className="py-2 px-2.5 border border-slate-700 text-right w-28 bg-slate-900 text-white">{t(effectiveLang, 'UNIT RATE (₹)')}</th>
                          <th className="py-2 px-2.5 border border-slate-700 text-right w-32 bg-slate-900 text-white">{t(effectiveLang, 'TAXABLE VALUE (₹)')}</th>
                        </tr>
                      </thead>
                      <tbody className="text-[10.5px] text-slate-900 bg-white" style={{ backgroundColor: '#ffffff' }}>
                        {invoice.items.map((item, idx) => (
                          <tr key={item.id || idx} className="border-b border-slate-300 bg-white" style={{ backgroundColor: '#ffffff' }}>
                            <td className="py-2 px-2.5 border border-slate-300 text-center font-mono font-bold text-slate-700 bg-white">
                              {toLocalizedDigits(idx + 1, effectiveLang)}
                            </td>
                            <td className="py-2 px-2.5 border border-slate-300 bg-white">
                              <span className="font-bold text-slate-950 block">{item.description}</span>
                              <span className="text-[9.5px] text-slate-700 block mt-0.5 font-medium">
                                {effectiveLang === 'gu' ? 'અનુભવી ઓપરેટર ટીમ સાથે સાઇટ પર મશીનરી તૈનાત સેવા' : 'Deployment at site location with qualified operational crew'}
                              </span>
                            </td>
                            <td className="py-2 px-2.5 border border-slate-300 text-center font-mono font-bold text-slate-900 bg-white">
                              {toLocalizedDigits(item.sacCode || '997312', effectiveLang)}
                            </td>
                            <td className="py-2 px-2.5 border border-slate-300 text-center font-mono font-bold text-slate-950 bg-white">
                              {toLocalizedDigits(item.quantity, effectiveLang)} <span className="font-sans text-[9.5px] font-normal text-slate-700">{item.unit || 'Unit'}</span>
                            </td>
                            <td className="py-2 px-2.5 border border-slate-300 text-right font-mono font-bold text-slate-950 bg-white">
                              {formatCurrency(item.unitRate, '', effectiveLang)}
                            </td>
                            <td className="py-2 px-2.5 border border-slate-300 text-right font-mono font-black text-slate-950 bg-white">
                              {formatCurrency(item.amount, '', effectiveLang)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* TAX COMPUTATION & NET PAYABLE SUMMARY */}
                  <div className="grid grid-cols-12 gap-3 mb-3 items-start bg-white">
                    
                    {/* Left: Amount in Words & Remittance (7 Cols) */}
                    <div className="col-span-12 sm:col-span-7 space-y-2 text-xs">
                      <div className="p-2.5 border border-slate-300 bg-slate-50 rounded" style={{ backgroundColor: '#f8fafc' }}>
                        <span className="text-[9px] font-black uppercase text-slate-900 tracking-wider block">
                          {t(effectiveLang, 'TOTAL AMOUNT IN WORDS (INR):')}
                        </span>
                        <p className="font-black text-slate-950 text-xs mt-0.5 leading-snug break-words">
                          {amountWords}
                        </p>
                      </div>

                      {/* Bank Remittance Box */}
                      {settings.bankName && (
                        <div className="p-2.5 border border-slate-300 bg-slate-50 rounded space-y-0.5 text-[9.5px]" style={{ backgroundColor: '#f8fafc' }}>
                          <div className="flex items-center gap-1 font-black uppercase text-slate-950 text-[10px] border-b border-slate-300 pb-1">
                            <Building2 className="w-3 h-3 text-orange-600" />
                            <span>{t(effectiveLang, 'OFFICIAL BANK REMITTANCE COORDINATES')}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 pt-0.5 font-medium text-slate-900">
                            <p><span className="text-slate-700">{t(effectiveLang, 'Bank:')}</span> <span className="font-bold text-slate-950">{settings.bankName}</span></p>
                            <p><span className="text-slate-700">{t(effectiveLang, 'A/C Type:')}</span> <span className="font-bold text-slate-950">{t(effectiveLang, 'Current Account')}</span></p>
                            <p className="font-mono"><span className="text-slate-700 font-sans">{t(effectiveLang, 'A/C No:')}</span> <span className="font-bold text-slate-950">{toLocalizedDigits(settings.bankAccountNo, effectiveLang)}</span></p>
                            <p className="font-mono"><span className="text-slate-700 font-sans">{t(effectiveLang, 'IFSC:')}</span> <span className="font-bold text-slate-950">{settings.bankIfsc}</span></p>
                            {settings.upiId && (
                              <p className="col-span-2 font-mono"><span className="text-slate-700 font-sans">{t(effectiveLang, 'UPI ID:')}</span> <span className="font-bold text-orange-700">{settings.upiId}</span></p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right: Calculations Summary (5 Cols) */}
                    <div className="col-span-12 sm:col-span-5 border border-slate-400 rounded overflow-hidden text-xs bg-white" style={{ backgroundColor: '#ffffff' }}>
                      <div className="flex justify-between border-b border-slate-300 py-1.5 px-2.5 bg-slate-50" style={{ backgroundColor: '#f8fafc' }}>
                        <span className="font-bold text-slate-800 text-[10.5px]">{t(effectiveLang, 'TAXABLE VALUE (SUBTOTAL)')}</span>
                        <span className="font-mono font-black text-slate-950">{formatCurrency(invoice.subTotal, '₹', effectiveLang)}</span>
                      </div>

                      {invoice.gstType === 'CGST_SGST' ? (
                        <>
                          <div className="flex justify-between border-b border-slate-300 py-1 px-2.5 text-slate-800 font-medium text-[10px] bg-white">
                            <span>{t(effectiveLang, 'Central GST (CGST @ 9%)')}</span>
                            <span className="font-mono font-bold text-slate-950">{formatCurrency(invoice.cgstAmount || (invoice.subTotal * 0.09), '₹', effectiveLang)}</span>
                          </div>
                          <div className="flex justify-between border-b border-slate-300 py-1 px-2.5 text-slate-800 font-medium text-[10px] bg-white">
                            <span>{t(effectiveLang, 'State GST (SGST @ 9%)')}</span>
                            <span className="font-mono font-bold text-slate-950">{formatCurrency(invoice.sgstAmount || (invoice.subTotal * 0.09), '₹', effectiveLang)}</span>
                          </div>
                        </>
                      ) : (
                        <div className="flex justify-between border-b border-slate-300 py-1 px-2.5 text-slate-800 font-medium text-[10px] bg-white">
                          <span>{t(effectiveLang, 'Integrated GST (IGST @ 18%)')}</span>
                          <span className="font-mono font-bold text-slate-950">{formatCurrency(invoice.igstAmount || (invoice.subTotal * 0.18), '₹', effectiveLang)}</span>
                        </div>
                      )}

                      <div className="flex justify-between border-b border-slate-300 py-1.5 px-2.5 bg-slate-100 font-black text-slate-950 text-[10.5px]" style={{ backgroundColor: '#f1f5f9' }}>
                        <span>{t(effectiveLang, 'TOTAL GST VALUE')}</span>
                        <span className="font-mono">{formatCurrency(totalGst, '₹', effectiveLang)}</span>
                      </div>

                      {invoice.advanceAdjusted > 0 && (
                        <div className="flex justify-between border-b border-slate-300 py-1 px-2.5 text-rose-800 bg-rose-50 font-bold text-[10px]" style={{ backgroundColor: '#fff1f2' }}>
                          <span>{t(effectiveLang, 'Less: Advance Adjusted')}</span>
                          <span className="font-mono">- {formatCurrency(invoice.advanceAdjusted, '₹', effectiveLang)}</span>
                        </div>
                      )}

                      <div className="flex justify-between py-2 px-2.5 bg-slate-950 text-white font-black text-xs sm:text-sm">
                        <span className="tracking-wide uppercase text-[11px] sm:text-xs">{t(effectiveLang, 'NET AMOUNT PAYABLE')}</span>
                        <span className="font-mono text-orange-400 font-bold">{formatCurrency(invoice.netPayable, '₹', effectiveLang)}</span>
                      </div>
                    </div>

                  </div>
                </div>

                {/* TERMS, DECLARATION & BILATERAL EXECUTION */}
                <div className="mt-auto pt-3 border-t-2 border-slate-950 break-inside-avoid bg-white">
                  <div className="grid grid-cols-12 gap-3 items-end">
                    
                    {/* Left: Terms & Declaration */}
                    <div className="col-span-7 text-[8.5px] text-slate-800 space-y-0.5 leading-tight font-medium">
                      <p className="font-black uppercase text-slate-950 text-[9.5px]">{t(effectiveLang, 'DECLARATION & TERMS OF PAYMENT:')}</p>
                      <p>
                        {effectiveLang === 'gu'
                          ? '૧. ચૂકવણી નિયત તારીખે અથવા તે પહેલાં RTGS / NEFT અથવા સીધા UPI દ્વારા ચૂકવવાની રહેશે. વિલંબિત બાકી રકમ પર વાર્ષિક ૧૮% વ્યાજ લાગુ થશે.'
                          : '1. Payment must be released on or before the due date via RTGS / NEFT or direct UPI. Overdue balances attract 18% p.a. commercial interest.'}
                      </p>
                      <p>
                        {effectiveLang === 'gu'
                          ? '૨. અમે જાહેર કરીએ છીએ કે આ ઇન્વોઇસ દર્શાવેલ મશીનરી ભાડાની સાચી કિંમત દર્શાવે છે અને તમામ વિગતો સાચી અને સચોટ છે.'
                          : '2. We declare that this invoice shows the actual price of the machinery hire services described and that all particulars are true and correct.'}
                      </p>
                      <p>
                        {effectiveLang === 'gu'
                          ? '૩. કોઈપણ કાનૂની વિવાદ ગુજરાતના સ્થાનિક ન્યાયાલયના અધિકારક્ષેત્રને આધીન રહેશે.'
                          : '3. Subject to jurisdiction of local courts in Gujarat.'}
                      </p>
                    </div>

                    {/* Right: Signature & Stamp Box */}
                    <div className="col-span-5 text-center bg-white">
                      <p className="text-[9.5px] font-black text-slate-950 uppercase mb-0.5">
                        {effectiveLang === 'gu' ? `માટે: ${settings.companyName || 'ADRINO CONSTRUCTIONS'}` : `FOR ${settings.companyName || 'ADRINO CONSTRUCTIONS'}`}
                      </p>
                      
                      <div className="h-10 flex items-center justify-center mb-0.5">
                        {settings.digitalSignatureUrl ? (
                          <img
                            src={settings.digitalSignatureUrl}
                            alt="Signature"
                            className="max-h-9 max-w-full object-contain"
                          />
                        ) : (
                          <div className="border border-dashed border-slate-400 rounded px-4 py-1 text-[9px] text-slate-700 italic font-medium">
                            {t(effectiveLang, 'Official Stamp & Signature')}
                          </div>
                        )}
                      </div>

                      <div className="border-t border-slate-900 pt-0.5">
                        <p className="font-black text-slate-950 text-[10px] uppercase">
                          {settings.ownerName || t(effectiveLang, 'AUTHORISED SIGNATORY')}
                        </p>
                        <p className="text-[8px] text-slate-600 font-semibold">{t(effectiveLang, 'Designated Accounts Representative')}</p>
                      </div>
                    </div>

                  </div>

                  {/* Header/Footer Spacing & Page Numbering */}
                  <div className="mt-3 pt-2 border-t border-slate-300 flex items-center justify-between text-[8.5px] font-mono text-slate-600 uppercase tracking-wider font-semibold">
                    <span>{t(effectiveLang, 'Computer Generated Tax Invoice • Adrino ERP Enterprise')}</span>
                    <span className="font-bold text-slate-800">
                      {t(effectiveLang, 'Page 1 of 1 • Standard A4 Tax Invoice')}
                    </span>
                  </div>
                </div>

              </div>

            </div>
          </div>
        </div>
      </div>

      {/* Universal Multi-Channel Share Modal */}
      <UniversalShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        payload={sharePayload}
      />
    </>
  );
};
