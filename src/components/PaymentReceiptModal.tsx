import React, { useState, useEffect, useRef } from 'react';
import { LedgerTransaction, CompanySettings, Language, ClientRentalContract, MachineAsset } from '../types/erp';
import { formatCurrency, formatDate, amountToWordsIndian, getActiveLanguage, toLocalizedDigits, getLocalizedValue } from '../utils/formatters';
import { t } from '../utils/translations';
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
  Check,
  FileText,
  ShieldCheck,
  QrCode,
  ZoomIn,
  ZoomOut,
  Scale,
  Loader2,
  Pencil,
  FileSpreadsheet,
  Sparkles,
} from 'lucide-react';
import { UniversalShareModal, SharePayload } from './UniversalShareModal';
import { exportElementToPdf } from '../utils/pdfExport';
import { smartPrintDocument } from '../utils/printHelper';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';
import { AdrinoVectorLogo } from './AdrinoVectorLogo';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  transaction: LedgerTransaction | null;
  settings: CompanySettings;
  lang: Language;
  contracts?: ClientRentalContract[];
  machines?: MachineAsset[];
  onEdit?: (tx: LedgerTransaction) => void;
}

export const PaymentReceiptModal: React.FC<Props> = ({
  isOpen,
  onClose,
  transaction,
  settings,
  lang,
  contracts = [],
  machines = [],
  onEdit,
}) => {
  const effectiveLang = lang || getActiveLanguage();
  const [copied, setCopied] = useState(false);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [copyType, setCopyType] = useState<string>('ORIGINAL FOR PAYER');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  const [autoPrintEnabled, setAutoPrintEnabled] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem('argo_auto_print_enabled');
      return stored !== null ? stored === 'true' : true;
    } catch {
      return true;
    }
  });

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

  const isIncome = transaction?.type === 'INCOME';
  const amountWords = transaction 
    ? (getLocalizedValue((transaction as any).amountInWords, effectiveLang) || amountToWordsIndian(transaction.amount, effectiveLang)) 
    : '';
  
  const relatedContract = transaction
    ? (transaction.contractId 
        ? contracts.find(c => c.id === transaction.contractId) 
        : contracts.find(c => c.clientName === transaction.partyName || c.clientCompany === transaction.partyName))
    : null;
    
  const relatedMachine = transaction
    ? (relatedContract?.machineId 
        ? machines.find(m => m.id === relatedContract.machineId) 
        : transaction.machineId ? machines.find(m => m.id === transaction.machineId) : null)
    : null;

  const handlePrint = async () => {
    if (!sheetRef.current || !transaction) return;
    const docName = isIncome ? `PaymentReceipt_${transaction.serialRef}.pdf` : `PaymentVoucher_${transaction.serialRef}.pdf`;
    await smartPrintDocument(sheetRef.current, {
      title: `${isIncome ? 'Payment Receipt' : 'Payment Voucher'} ${transaction.serialRef} - ${transaction.partyName || 'Cash'}`,
      fileName: docName,
    });
  };

  // Auto-print effect when modal is opened
  useEffect(() => {
    if (isOpen && transaction && autoPrintEnabled) {
      const timer = setTimeout(() => {
        handlePrint();
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [isOpen, transaction]);

  if (!isOpen || !transaction) return null;

  const handleSavePdf = async () => {
    if (!sheetRef.current || !transaction) return;
    setIsExportingPdf(true);
    try {
      const docName = isIncome ? `PaymentReceipt_${transaction.serialRef}.pdf` : `PaymentVoucher_${transaction.serialRef}.pdf`;
      await exportElementToPdf(sheetRef.current, {
        fileName: docName,
        documentTitle: `${isIncome ? 'Payment Receipt' : 'Payment Voucher'} ${transaction.serialRef} - ${transaction.partyName || 'Cash'}`,
        orientation: 'portrait',
        format: 'a4',
        scale: 2,
      });
    } catch (err) {
      console.error('Receipt PDF export error:', err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleOpenShare = () => {
    const text = `*OFFICIAL PAYMENT RECEIPT - ${settings.companyName || 'ADRINO CONSTRUCTIONS'}*
━━━━━━━━━━━━━━━━━━━━━━━━━━
🔖 *Receipt No:* ${transaction.serialRef}
👤 *Party:* ${transaction.partyName || 'Cash Account'}
📅 *Date:* ${formatDate(transaction.date)}
💳 *Payment Mode:* ${transaction.paymentMode}
📁 *Category:* ${transaction.category}
${transaction.referenceNo ? `🔢 *UTR / Cheque Ref:* ${transaction.referenceNo}\n` : ''}${relatedMachine ? `🚜 *Equipment:* ${relatedMachine.code} - ${relatedMachine.name}\n` : ''}${relatedContract?.siteLocation ? `📍 *Project Site:* ${relatedContract.siteLocation}\n` : ''}💰 *TOTAL AMOUNT:* *₹${transaction.amount.toLocaleString('en-IN')}* (${isIncome ? 'Received' : 'Disbursed'})
📝 *Amount in Words:* ${amountWords}
━━━━━━━━━━━━━━━━━━━━━━━━━━
_Adrino Heavy Machinery ERP • Official Accounting Receipt_`;

    setSharePayload({
      title: isIncome ? `Payment Receipt #${transaction.serialRef}` : `Payment Voucher #${transaction.serialRef}`,
      subtitle: `${transaction.partyName || 'Cash'} • ₹${transaction.amount.toLocaleString('en-IN')}`,
      category: 'RECEIPT',
      referenceNo: transaction.serialRef,
      amount: transaction.amount,
      partyName: transaction.partyName,
      date: formatDate(transaction.date),
      formattedText: text,
      onPrint: handlePrint,
    });
    setIsShareModalOpen(true);
  };

  const handleCopyText = () => {
    const text = `Receipt #${transaction.serialRef} | Party: ${transaction.partyName || 'Cash'} | Amount: ₹${transaction.amount.toLocaleString('en-IN')} | Date: ${formatDate(transaction.date)} | Mode: ${transaction.paymentMode} | Ref: ${transaction.referenceNo || 'N/A'}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <>
      {/* Modal Backdrop with A4 Document Canvas */}
      <div 
        id="a4-receipt-modal"
        className="printable-modal-root fixed inset-0 z-50 flex flex-col items-center bg-slate-950/85 backdrop-blur-md overflow-y-auto print:p-0 print:bg-white print:static print:overflow-visible"
      >
        {/* Sticky Top Toolbar (Screen Only) */}
        <header className="sticky top-0 z-30 w-full bg-slate-900 border-b border-slate-800 text-white px-3 sm:px-6 py-2.5 sm:py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xl print:hidden">
          <div className="flex items-center justify-between w-full sm:w-auto min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <Receipt className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-bold text-white tracking-tight truncate">
                    {isIncome ? t(effectiveLang, 'Payment Receipt') : t(effectiveLang, 'Payment Voucher')}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 truncate">
                    {toLocalizedDigits(transaction.serialRef, effectiveLang)}
                  </span>
                </div>
              </div>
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
            {/* Auto-Print Toggle */}
            <button
              onClick={() => {
                const nextVal = !autoPrintEnabled;
                setAutoPrintEnabled(nextVal);
                try { localStorage.setItem('argo_auto_print_enabled', String(nextVal)); } catch {}
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                autoPrintEnabled
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}
              title="Automatically show print dialog when receipt opens"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{effectiveLang === 'gu' ? `ઓટો પ્રિન્ટ: ${autoPrintEnabled ? 'ચાલુ' : 'બંધ'}` : `Auto-Print: ${autoPrintEnabled ? 'ON' : 'OFF'}`}</span>
            </button>

            {/* Copy Selector */}
            <select
              value={copyType}
              onChange={(e) => setCopyType(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1 text-xs text-slate-200 font-medium focus:outline-none focus:border-emerald-500 hidden sm:inline-block"
            >
              <option value="ORIGINAL FOR PAYER">{t(effectiveLang, 'ORIGINAL FOR PAYER')}</option>
              <option value="DUPLICATE FOR ACCOUNTS">{t(effectiveLang, 'DUPLICATE FOR ACCOUNTS')}</option>
              <option value="TRIPLICATE FOR AUDIT">{t(effectiveLang, 'TRIPLICATE FOR AUDIT')}</option>
            </select>

            {/* Zoom Controls for A4 Preview */}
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
              onClick={handleCopyText}
              className="hidden lg:flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition"
              title="Copy Summary"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            {/* Edit Receipt */}
            {onEdit && transaction && (
              <button
                onClick={() => {
                  const tx = transaction;
                  onClose();
                  onEdit(tx);
                }}
                className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition shadow-sm active:scale-95"
                title="Edit this receipt"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{effectiveLang === 'gu' ? 'સુધારો' : 'Edit'}</span>
              </button>
            )}

            {/* Share */}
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
              <span>{isExportingPdf ? (effectiveLang === 'gu' ? 'સેવ કરી રહ્યા છે...' : 'Saving...') : (effectiveLang === 'gu' ? 'PDF સેવ કરો' : 'PDF')}</span>
            </button>

            {/* Print / Native Vector PDF */}
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-md shadow-emerald-950/40 active:scale-95"
              title="Print / Save as 100% Vector PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{effectiveLang === 'gu' ? 'પ્રિન્ટ / PDF ડાઉનલોડ' : 'Print / Vector PDF'}</span>
            </button>

            {/* Close */}
            <button
              onClick={onClose}
              className="hidden sm:block p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition ml-1"
              title="Close (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Outer Scrollable Stage for A4 Paper Preview */}
        <main className="w-full flex-1 flex justify-center py-4 sm:py-8 px-1 sm:px-4 overflow-x-auto print:p-0 print:m-0 print:w-full print:overflow-visible">
          
          <div
            ref={sheetRef}
            style={{
              transform: `scale(${zoomScale})`,
              transformOrigin: 'top center',
              transition: 'transform 0.2s ease',
              backgroundColor: '#ffffff',
              color: '#020617',
            }}
            className="flex flex-col gap-8 print:gap-0 max-w-[210mm] w-full shrink-0 print:transform-none"
          >
            {/* ========================================================= */}
            {/* PAGE 1: AUTHENTIC A4 RECEIPT VOUCHER */}
            {/* ========================================================= */}
            <div
              id="receipt-sheet"
              data-print-sheet="true"
              className="a4-paper-sheet bg-white text-slate-950 rounded-sm shadow-2xl max-w-[210mm] w-full print:shadow-none print:max-w-none relative font-sans min-h-[297mm] flex flex-col justify-between border border-slate-300 print:border-none shrink-0 p-5 sm:p-7 md:p-8"
              style={{ backgroundColor: '#ffffff', color: '#020617' }}
            >
              {/* Subtle Logo Watermark in Background */}
              {settings.watermarkEnabled !== false && (
                <div
                  className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0"
                  style={{ opacity: settings.watermarkOpacity || 0.03 }}
                >
                  <PrintableCompanyLogo
                    logoUrl={settings.logoUrl}
                    alt="Watermark"
                    className="w-80 h-80 max-w-[320px] max-h-[320px] object-contain grayscale"
                    fallbackVariant="badge"
                  />
                </div>
              )}

              {/* Top Sheet Header & Letterhead */}
              <div className="relative z-10 space-y-3 bg-white">
                
                {/* Top Banner with Company Identity & Legal Details */}
                <div className="border-b-2 border-slate-950 pb-3 bg-white">
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-3 bg-white">
                    
                    {/* Left: Logo & Company Address */}
                    <div className="flex items-start gap-3 bg-white">
                      <PrintableCompanyLogo
                        logoUrl={settings.logoUrl}
                        alt="Company Logo"
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg border border-slate-300 p-1 bg-white shadow-xs shrink-0"
                        fallbackVariant="badge"
                      />
                      <div className="bg-white">
                        <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-950 uppercase leading-none font-['Outfit',sans-serif]">
                          {settings.companyName || 'ADRINO CONSTRUCTIONS'}
                        </h1>
                        <p className="text-[10px] font-black text-emerald-700 tracking-wide mt-0.5 uppercase">
                          {settings.tagline ? settings.tagline : t(effectiveLang, 'Heavy Construction Machinery Hire & Infra Logistics')}
                        </p>
                        <p className="text-[10.5px] text-slate-800 mt-0.5 leading-snug max-w-md font-medium">
                          {settings.address || 'Plot No. 44, GIDC Phase II, Sanand Industrial Area, Ahmedabad, Gujarat - 382110'}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-slate-800 mt-0.5 font-medium">
                          {settings.phone && <span>📞 Phone: <strong className="text-slate-950">{settings.phone}</strong></span>}
                          {settings.email && <span>✉️ <strong className="text-slate-950">{settings.email}</strong></span>}
                          {settings.gstin && <span className="font-mono font-bold text-slate-950">GSTIN: <strong className="text-emerald-800">{settings.gstin}</strong></span>}
                          {settings.panNumber && <span className="font-mono font-bold text-slate-950">PAN: {settings.panNumber}</span>}
                        </div>
                      </div>
                    </div>

                    {/* Right: Document Classification Badge & Meta */}
                    <div className="text-left sm:text-right shrink-0 sm:self-start bg-white">
                      <div className="inline-flex flex-col items-start sm:items-end bg-white">
                        <span className={`text-[10px] font-mono font-black px-2.5 py-0.5 rounded uppercase tracking-wider border shadow-xs ${
                          isIncome
                            ? 'bg-emerald-100 text-emerald-950 border-emerald-400'
                            : 'bg-rose-100 text-rose-950 border-rose-400'
                        }`}>
                          {isIncome ? t(effectiveLang, 'RECEIPT VOUCHER') : t(effectiveLang, 'PAYMENT VOUCHER')}
                        </span>
                        <span className="text-[8.5px] font-bold text-slate-900 uppercase tracking-widest mt-1 bg-slate-100 px-2 py-0.5 rounded border border-slate-300">
                          {t(effectiveLang, copyType)}
                        </span>
                      </div>

                      <div className="mt-1.5 space-y-0.5 text-xs bg-white">
                        <p className="font-mono font-black text-slate-950 text-xs sm:text-sm">
                          {effectiveLang === 'gu' ? 'નં: ' : 'No: '}<span className="text-emerald-700">{toLocalizedDigits(transaction.serialRef, effectiveLang)}</span>
                        </p>
                        <p className="text-slate-800 font-medium text-[11px]">
                          {effectiveLang === 'gu' ? 'તારીખ: ' : 'Date: '}<strong className="text-slate-950">{formatDate(transaction.date, effectiveLang)}</strong>
                        </p>
                      </div>
                    </div>

                  </div>
                </div>

                {/* 4-Cell Metadata Matrix */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50 p-2.5 rounded border border-slate-300" style={{ backgroundColor: '#f8fafc' }}>
                  <div>
                    <span className="text-[9.5px] uppercase font-black text-slate-900 tracking-wider block">
                      {t(effectiveLang, 'Voucher Number')}
                    </span>
                    <strong className="font-mono font-bold text-slate-950 text-xs sm:text-sm">
                      {toLocalizedDigits(transaction.serialRef, effectiveLang)}
                    </strong>
                  </div>

                  <div>
                    <span className="text-[9.5px] uppercase font-black text-slate-900 tracking-wider block">
                      {t(effectiveLang, 'Payment Mode')}
                    </span>
                    <span className="inline-block font-mono font-black text-[11px] bg-white px-2 py-0.5 rounded border border-slate-300 text-slate-950 mt-0.5">
                      {transaction.paymentMode || 'NEFT / RTGS'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[9.5px] uppercase font-black text-slate-900 tracking-wider block">
                      {t(effectiveLang, 'Transaction / UTR Ref')}
                    </span>
                    <strong className="font-mono text-slate-950 truncate block text-[11px]">
                      {transaction.referenceNo ? toLocalizedDigits(transaction.referenceNo, effectiveLang) : (effectiveLang === 'gu' ? 'ડાયરેક્ટ સેટલમેન્ટ' : 'DIRECT SETTLEMENT')}
                    </strong>
                  </div>

                  <div>
                    <span className="text-[9.5px] uppercase font-black text-slate-900 tracking-wider block">
                      {t(effectiveLang, 'Account Category')}
                    </span>
                    <strong className="text-slate-950 text-[11px] truncate block font-bold">
                      {t(effectiveLang, transaction.category || 'Machinery Hire')}
                    </strong>
                  </div>
                </div>

                {/* Party (Payer / Payee) Box */}
                <div className="border border-slate-300 rounded p-3 bg-slate-50" style={{ backgroundColor: '#f8fafc' }}>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 border-b border-slate-300 pb-1 mb-2">
                    <span className="text-[9.5px] uppercase font-black tracking-wider text-emerald-800 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>{isIncome ? t(effectiveLang, 'RECEIVED WITH THANKS FROM (PARTY / CLIENT)') : t(effectiveLang, 'PAID TO BENEFICIARY (SUPPLIER / VENDOR)')}</span>
                    </span>
                    {relatedContract?.clientPhone && (
                      <span className="text-[10px] text-slate-800 font-mono font-medium">
                        {effectiveLang === 'gu' ? 'સંપર્ક: ' : 'Contact: '}{toLocalizedDigits(relatedContract.clientPhone, effectiveLang)}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <h3 className="text-sm sm:text-base font-black text-slate-950 font-['Outfit',sans-serif]">
                        {transaction.partyName || (effectiveLang === 'gu' ? 'કેશ એકાઉન્ટ / સામાન્ય ક્લાયન્ટ' : 'Cash Account / General Client')}
                      </h3>
                      {relatedContract && (
                        <p className="text-[11px] text-slate-800 font-semibold mt-0.5">
                          {effectiveLang === 'gu' ? 'કોન્ટ્રાક્ટ રેફરન્સ: ' : 'Contract Ref: '}<span className="font-mono font-bold text-slate-950">#{toLocalizedDigits(relatedContract.contractNumber, effectiveLang)}</span>
                        </p>
                      )}
                      {relatedContract?.clientGstin && (
                        <p className="text-[10.5px] text-slate-800 font-mono mt-0.5 font-medium">
                          GSTIN: <strong className="text-slate-950">{toLocalizedDigits(relatedContract.clientGstin, effectiveLang)}</strong>
                        </p>
                      )}
                    </div>

                    <div className="sm:border-l sm:border-slate-300 sm:pl-3 space-y-0.5 text-[11px]">
                      {relatedMachine && (
                        <div className="flex items-center justify-between">
                          <span className="text-slate-700 font-medium">{effectiveLang === 'gu' ? 'ફાળવેલ મશીનરી:' : 'Assigned Equipment:'}</span>
                          <strong className="text-slate-950 font-mono">{toLocalizedDigits(relatedMachine.code, effectiveLang)} ({relatedMachine.name})</strong>
                        </div>
                      )}
                      {relatedContract?.siteLocation && (
                        <div className="flex items-center justify-between">
                          <span className="text-slate-700 font-medium">{effectiveLang === 'gu' ? 'પ્રોજેક્ટ સ્થળ:' : 'Project Location:'}</span>
                          <strong className="text-slate-950 truncate max-w-[180px]">{relatedContract.siteLocation}</strong>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-slate-700 font-medium">{effectiveLang === 'gu' ? 'લેજર એન્ટ્રી રેફરન્સ:' : 'Ledger Entry Ref:'}</span>
                        <span className="font-mono text-[10px] text-slate-700 font-bold">{toLocalizedDigits(transaction.id.slice(0, 12), effectiveLang)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Itemized Accounting Table */}
                <div className="border border-slate-300 rounded overflow-hidden bg-white" style={{ backgroundColor: '#ffffff' }}>
                  <table className="w-full text-xs text-left border-collapse bg-white" style={{ backgroundColor: '#ffffff' }}>
                    <thead>
                      <tr className="bg-slate-900 text-white font-bold text-[9.5px] uppercase tracking-wider">
                        <th className="py-2 px-2.5 w-10 text-center border-r border-slate-700 bg-slate-900 text-white">#</th>
                        <th className="py-2 px-2.5 border-r border-slate-700 bg-slate-900 text-white">{t(effectiveLang, 'Particulars & Accounting Head')}</th>
                        <th className="py-2 px-2.5 text-center border-r border-slate-700 bg-slate-900 text-white">{t(effectiveLang, 'Category')}</th>
                        <th className="py-2 px-2.5 text-center border-r border-slate-700 bg-slate-900 text-white">{t(effectiveLang, 'Tax Status')}</th>
                        <th className="py-2 px-2.5 text-right bg-slate-900 text-white">{t(effectiveLang, 'Amount (₹)')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300 text-slate-950 font-medium bg-white" style={{ backgroundColor: '#ffffff' }}>
                      <tr className="bg-white" style={{ backgroundColor: '#ffffff' }}>
                        <td className="py-2 px-2.5 text-center font-mono font-bold text-slate-700 border-r border-slate-300 bg-white">{toLocalizedDigits('01', effectiveLang)}</td>
                        <td className="py-2 px-2.5 border-r border-slate-300 bg-white">
                          <strong className="text-slate-950 font-bold block">
                            {getLocalizedValue((transaction as any).narration, effectiveLang) || `${t(effectiveLang, transaction.category)} Transaction Settlement`}
                          </strong>
                          <span className="text-[10px] text-slate-700 block mt-0.5 font-medium">
                            {effectiveLang === 'gu' ? 'મોડ: ' : 'Mode: '}{transaction.paymentMode} {transaction.referenceNo ? `• ${effectiveLang === 'gu' ? 'રેફ: ' : 'Ref: '}${toLocalizedDigits(transaction.referenceNo, effectiveLang)}` : ''}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-center border-r border-slate-300 bg-white">
                          <span className="inline-block px-2 py-0.5 rounded bg-slate-100 font-bold text-[9.5px] text-slate-900 border border-slate-300">
                            {t(effectiveLang, transaction.category)}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-center font-mono text-slate-900 font-semibold border-r border-slate-300 bg-white text-[10px]">
                          {transaction.gstAmount ? (effectiveLang === 'gu' ? '૧૮% GST સહિત' : '18% GST Incl.') : (effectiveLang === 'gu' ? 'કરમુક્ત / સામાન્ય' : 'Exempt / General')}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono font-black text-slate-950 text-xs sm:text-sm bg-white">
                          {formatCurrency(transaction.amount, effectiveLang)}
                        </td>
                      </tr>

                      {/* Total Summary Row */}
                      <tr className="bg-slate-100 font-black text-slate-950 border-t-2 border-slate-950" style={{ backgroundColor: '#f1f5f9' }}>
                        <td colSpan={4} className="py-2 px-2.5 text-right text-[11px] uppercase tracking-wider border-r border-slate-300">
                          {isIncome ? t(effectiveLang, 'Total Amount Received:') : t(effectiveLang, 'Total Amount Paid:')}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono text-sm sm:text-base text-slate-950 font-black">
                          {formatCurrency(transaction.amount, effectiveLang)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Amount Highlight Box & In Words */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-stretch">
                  
                  {/* Amount in Words */}
                  <div className="sm:col-span-2 border-l-4 border-emerald-600 bg-emerald-50 p-2.5 rounded-r border border-slate-300 flex flex-col justify-center" style={{ backgroundColor: '#f0fdf4' }}>
                    <span className="text-[9px] uppercase font-black text-emerald-950 tracking-wider block">
                      {t(effectiveLang, 'AMOUNT IN WORDS (INR):')}
                    </span>
                    <p className="text-xs font-bold text-slate-950 capitalize italic mt-0.5 leading-snug">
                      {amountWords}
                    </p>
                  </div>

                  {/* Big Net Box */}
                  <div className="bg-slate-950 text-white p-2.5 rounded flex flex-col items-center justify-center text-center shadow-xs">
                    <span className="text-[8.5px] uppercase font-bold tracking-widest text-emerald-400">
                      {t(effectiveLang, 'NET TRANSACTION AMOUNT')}
                    </span>
                    <div className="text-lg sm:text-xl font-black font-mono tracking-tight text-white mt-0.5">
                      {formatCurrency(transaction.amount, effectiveLang)}
                    </div>
                  </div>

                </div>

                {/* Real-Time Settlement Coordinates */}
                <div className="border border-slate-300 rounded p-2.5 bg-slate-50 items-center" style={{ backgroundColor: '#f8fafc' }}>
                  {/* Bank Coordinates */}
                  <div className="text-xs text-slate-800 space-y-0.5">
                    <span className="text-[9.5px] uppercase font-black text-slate-900 block">
                      {t(effectiveLang, 'Enterprise Settlement Coordinates')}
                    </span>
                    <p className="font-medium text-slate-900 text-[10px]">
                      {effectiveLang === 'gu' ? 'બેંક: ' : 'Bank: '}<strong className="text-slate-950">{settings.bankName || 'HDFC Bank Ltd'}</strong> • {effectiveLang === 'gu' ? 'ખાતા નંબર: ' : 'A/C: '}<strong className="font-mono text-slate-950">{toLocalizedDigits(settings.bankAccountNo || '50200088991201', effectiveLang)}</strong>
                    </p>
                    <p className="text-[10px] font-medium text-slate-900">
                      IFSC: <strong className="font-mono text-slate-950">{settings.bankIfsc || 'HDFC0001234'}</strong> • UPI: <strong className="font-mono text-emerald-800">{settings.upiId || 'adrino.heavyfleet@okhdfcbank'}</strong>
                    </p>
                  </div>

                </div>

                {/* Declarations & Terms Note */}
                <div className="text-[8.5px] text-slate-700 leading-tight border-t border-dashed border-slate-300 pt-1.5 font-medium">
                  <p>
                    <strong>{effectiveLang === 'gu' ? 'શરતો અને નિયમો: ' : 'Terms & Declarations: '}</strong>
                    {effectiveLang === 'gu'
                      ? '૧. ચેક/ડ્રાફ્ટ ખાતામાં જમા થવાને આધીન છે. ૨. આ પહોંચમાં કોઈપણ અસંગતતા ૭ કામકાજના દિવસોમાં જણાવવાની રહેશે. ૩. આ એક પ્રમાણભૂત ડિજિટલ એકાઉન્ટિંગ વાઉચર છે.'
                      : '1. Cheques/Drafts are subject to realization. 2. Any discrepancies in this receipt must be notified within 7 business days. 3. This is an authentic digital accounting voucher certified in accordance with standard heavy machinery rental accounting norms.'}
                  </p>
                </div>

              </div>

              {/* Bottom Section: Signatures & Spaced Footer */}
              <div className="relative z-10 pt-3 mt-3 border-t-2 border-slate-950 space-y-2 bg-white">
                
                {/* Dual Signature Blocks */}
                <div className="grid grid-cols-2 gap-6 items-end bg-white">
                  
                  {/* Depositor / Payer Signature */}
                  <div className="text-center bg-white">
                    <div className="h-10 border-b border-dashed border-slate-400 flex items-end justify-center pb-0.5 bg-white">
                      <span className="text-[10.5px] text-slate-600 italic font-serif">
                        {isIncome ? t(effectiveLang, 'Client / Depositor Signature') : t(effectiveLang, 'Beneficiary Receiver Signature')}
                      </span>
                    </div>
                    <p className="text-[9.5px] uppercase font-bold text-slate-800 mt-1 tracking-wider">
                      {isIncome ? (effectiveLang === 'gu' ? 'ગ્રાહક / અધિકૃત પ્રતિનિધિ' : 'Customer / Authorized Rep') : (effectiveLang === 'gu' ? 'ચુકવણી મેળવનાર / કોન્ટ્રાક્ટર' : 'Payee / Contractor Signature')}
                    </p>
                  </div>

                  {/* Company Authorized Signatory with Seal */}
                  <div className="text-center relative bg-white">
                    <div className="h-10 border-b border-dashed border-slate-400 flex items-center justify-center relative bg-white">
                      {settings.digitalSignatureUrl ? (
                        <img
                          src={settings.digitalSignatureUrl}
                          alt="Signature"
                          className="h-8 object-contain"
                        />
                      ) : (
                        <span className="text-xs font-serif italic text-emerald-950 font-bold">
                          {settings.ownerName || 'Adrino Authorized Rep'}
                        </span>
                      )}
                    </div>
                    <p className="text-[9.5px] uppercase font-black text-slate-950 mt-1 tracking-wider">
                      {effectiveLang === 'gu' ? `માટે: ${settings.companyName || 'ADRINO CONSTRUCTIONS'}` : `For ${settings.companyName || 'ADRINO CONSTRUCTIONS'}`}
                    </p>
                    <p className="text-[8px] text-slate-700 font-semibold uppercase tracking-widest">
                      {t(effectiveLang, 'Authorized Signatory & Accounts Officer')}
                    </p>
                  </div>

                </div>

                {/* Bottom Sheet Spaced Footer & Page Number */}
                <div className="flex flex-col sm:flex-row items-center justify-between text-[8.5px] text-slate-600 border-t border-slate-300 pt-2 font-mono gap-1 font-semibold uppercase tracking-wider bg-white">
                  <span>
                    * {t(effectiveLang, 'Computer Generated A4 Voucher • Adrino ERP Enterprise')}
                  </span>
                  <span className="font-bold text-slate-900">
                    {effectiveLang === 'gu' ? 'પાનું ૧ માંથી ૧ • પ્રમાણભૂત A4 વાઉચર' : 'Page 1 of 1 • Standard A4 Payment Voucher'}
                  </span>
                </div>

              </div>

            </div>

          </div>

        </main>
      </div>

      {/* Universal Share Sheet */}
      <UniversalShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        payload={sharePayload}
      />
    </>
  );
};
