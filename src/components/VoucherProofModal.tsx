import React, { useState, useRef } from 'react';
import { LedgerTransaction, CompanySettings, Language } from '../types/erp';
import { formatCurrency, formatDate, getActiveLanguage, toLocalizedDigits } from '../utils/formatters';
import { t } from '../utils/translations';
import { VoucherUploadZone } from './VoucherUploadZone';
import {
  FileText,
  Image as ImageIcon,
  Download,
  Printer,
  Share2,
  ZoomIn,
  ZoomOut,
  RotateCw,
  X,
  CheckCircle2,
  ShieldCheck,
  Building2,
  Paperclip,
  Maximize2,
  Copy,
  Check,
  Loader2,
} from 'lucide-react';
import { exportElementToPdf } from '../utils/pdfExport';
import { smartPrintDocument } from '../utils/printHelper';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';
import { AdrinoVectorLogo } from './AdrinoVectorLogo';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  transaction: LedgerTransaction | null;
  settings: CompanySettings;
  lang?: Language;
  onUpdateVoucher?: (txId: string, voucherData: {
    voucherUrl?: string;
    voucherName?: string;
    voucherType?: string;
    voucherSize?: number;
  }) => void;
}

export const VoucherProofModal: React.FC<Props> = ({
  isOpen,
  onClose,
  transaction,
  settings,
  lang,
  onUpdateVoucher,
}) => {
  const effectiveLang = lang || getActiveLanguage();
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isEditingVoucher, setIsEditingVoucher] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const printRef = useRef<HTMLDivElement | null>(null);

  if (!isOpen || !transaction) return null;

  const isIncome = transaction.type === 'INCOME';
  const hasProof = Boolean(transaction.voucherUrl);
  const isImage =
    transaction.voucherType?.startsWith('image/') ||
    transaction.voucherUrl?.startsWith('data:image/') ||
    transaction.voucherName?.match(/\.(jpg|jpeg|png|webp|gif)$/i);

  const handlePrint = async () => {
    if (!printRef.current || !transaction) return;
    await smartPrintDocument(printRef.current, {
      title: `Voucher Proof - ${transaction.serialRef}`,
      fileName: `VoucherProof_${transaction.serialRef}.pdf`,
    });
  };

  const handleSavePdf = async () => {
    if (!printRef.current || !transaction) return;
    setIsExportingPdf(true);
    try {
      await exportElementToPdf(printRef.current, {
        fileName: `VoucherProof_${transaction.serialRef}.pdf`,
        documentTitle: `Voucher Proof - ${transaction.serialRef}`,
        orientation: 'portrait',
        format: 'a4',
        scale: 2,
      });
    } catch (err) {
      console.error('Voucher PDF export error:', err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleDownloadProof = () => {
    if (!transaction.voucherUrl) return;
    const link = document.createElement('a');
    link.href = transaction.voucherUrl;
    link.download = transaction.voucherName || `Voucher_Proof_${transaction.serialRef}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyDetails = () => {
    const text = `Voucher: ${transaction.serialRef} | Amount: ₹${transaction.amount.toLocaleString('en-IN')} | Party: ${transaction.partyName || 'Cash'} | Date: ${formatDate(transaction.date)} | Category: ${transaction.category} | Mode: ${transaction.paymentMode}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div 
      id="a4-voucher-modal"
      className="printable-modal-root fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-950/85 backdrop-blur-md p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static"
    >
      <div className="bg-white border border-slate-300 rounded-2xl w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden shadow-2xl print:border-none print:shadow-none print:max-w-none print:max-h-none print:w-full">
        
        {/* Header Bar (Screen Only) */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-4 sm:px-6 py-3 bg-slate-900 text-white border-b border-slate-800 print:hidden shrink-0 gap-3">
          <div className="flex items-center justify-between w-full sm:w-auto min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-orange-400 shrink-0">
                <Paperclip className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-xs sm:text-sm font-bold text-white tracking-tight truncate">
                    {effectiveLang === 'gu' ? 'વ્યવહાર વાઉચર પુરાવો' : 'Transaction Proof'}
                  </h2>
                  <span className="text-[10px] bg-orange-500/20 text-orange-400 font-mono font-bold px-2 py-0.5 rounded border border-orange-500/30 truncate">
                    {toLocalizedDigits(transaction.serialRef, effectiveLang)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate">
                  {transaction.partyName || (effectiveLang === 'gu' ? 'રોકડ ખાતું' : 'Cash Account')}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="sm:hidden p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition ml-2 shrink-0"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            {hasProof && (
              <button
                onClick={handleDownloadProof}
                className="px-2.5 sm:px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition flex items-center gap-1.5"
                title="Download Attached Document"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{effectiveLang === 'gu' ? 'ફાઇલ ડાઉનલોડ કરો' : 'Download File'}</span>
              </button>
            )}

            <button
              onClick={handleSavePdf}
              disabled={isExportingPdf}
              className="px-2.5 sm:px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md active:scale-95"
              title="Save A4 PDF with Proof"
            >
              {isExportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>{isExportingPdf ? (effectiveLang === 'gu' ? 'સેવ થાય છે...' : 'Saving...') : (effectiveLang === 'gu' ? 'PDF સેવ કરો' : 'Save PDF')}</span>
            </button>

            {/* Print / Vector PDF */}
            <button
              onClick={handlePrint}
              className="px-3 sm:px-4 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md active:scale-95"
              title="Print / Save as 100% Vector PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{effectiveLang === 'gu' ? 'પ્રિન્ટ / PDF' : 'Print / Vector PDF'}</span>
            </button>

            <button
              onClick={onClose}
              className="hidden sm:block p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body / Printable Canvas */}
        <div 
          id="voucher-sheet"
          data-print-sheet="true"
          ref={printRef} 
          className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 space-y-4 bg-white text-slate-900 print:bg-white print:p-6" 
          style={{ backgroundColor: '#ffffff', color: '#020617' }}
        >
          
          {/* Company Printable Header */}
          <div className="border-b-2 border-slate-950 pb-3 flex justify-between items-start gap-4 bg-white">
            <div className="flex gap-3 items-center bg-white">
              <PrintableCompanyLogo
                logoUrl={settings.logoUrl}
                alt="Company Logo"
                className="w-14 h-14 rounded-lg border border-slate-300 p-1 bg-white shadow-xs shrink-0"
                fallbackVariant="badge"
              />
              <div className="bg-white">
                <h1 className="text-lg font-black uppercase text-slate-950 tracking-tight">{settings.companyName || 'ARGO INFRA'}</h1>
                <p className="text-[10px] text-orange-600 font-bold uppercase">{effectiveLang === 'gu' ? 'સત્તાવાર કેશબુક વ્યવહાર અને વાઉચર પુરાવો' : 'Official Cashbook Transaction & Physical Voucher Proof'}</p>
                <p className="text-[10.5px] text-slate-700 mt-0.5">{settings.address || 'Ahmedabad, Gujarat'}</p>
              </div>
            </div>
            <div className="text-right bg-slate-50 p-2.5 rounded border border-slate-300 min-w-[160px]" style={{ backgroundColor: '#f8fafc' }}>
              <span className="text-[9.5px] uppercase font-black text-slate-600 block">{effectiveLang === 'gu' ? 'વાઉચર નંબર' : 'Voucher Reference'}</span>
              <span className="text-sm font-mono font-black text-slate-950">{toLocalizedDigits(transaction.serialRef, effectiveLang)}</span>
              <span className="text-[10.5px] text-slate-600 block mt-0.5 font-mono">{formatDate(transaction.date, effectiveLang)}</span>
            </div>
          </div>

          {/* Top Transaction Context Strip */}
          <div className="bg-slate-50 border border-slate-300 rounded p-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs" style={{ backgroundColor: '#f8fafc' }}>
            <div>
              <span className="text-[9.5px] uppercase font-black text-slate-600 block">{effectiveLang === 'gu' ? 'વ્યવહાર પ્રકાર' : 'Transaction Type'}</span>
              <span className={`inline-block font-black mt-0.5 px-2 py-0.5 rounded text-[10.5px] font-mono border ${
                isIncome ? 'bg-emerald-100 text-emerald-950 border-emerald-300' : 'bg-rose-100 text-rose-950 border-rose-300'
              }`}>
                {isIncome 
                  ? (effectiveLang === 'gu' ? 'આવક (+ જમા)' : 'INCOME (+ CREDIT)') 
                  : (effectiveLang === 'gu' ? 'ખર્ચ (- ઉધાર)' : 'EXPENSE (- DEBIT)')}
              </span>
            </div>

            <div>
              <span className="text-[9.5px] uppercase font-black text-slate-600 block">{effectiveLang === 'gu' ? 'વાઉચર રકમ' : 'Voucher Amount'}</span>
              <span className="text-sm font-black font-mono text-slate-950 mt-0.5 block">
                {formatCurrency(transaction.amount, effectiveLang)}
              </span>
            </div>

            <div>
              <span className="text-[9.5px] uppercase font-black text-slate-600 block">{effectiveLang === 'gu' ? 'ચૂકવણી મોડ / રેફરન્સ' : 'Payment Mode / Ref'}</span>
              <span className="font-bold text-slate-900 block truncate">
                {t(effectiveLang, transaction.paymentMode)}
              </span>
              {transaction.referenceNo && (
                <span className="text-[10px] font-mono text-slate-600 truncate block">
                  {effectiveLang === 'gu' ? 'રેફ:' : 'Ref:'} {toLocalizedDigits(transaction.referenceNo, effectiveLang)}
                </span>
              )}
            </div>

            <div>
              <span className="text-[9.5px] uppercase font-black text-slate-600 block">{effectiveLang === 'gu' ? 'ઓડિટ અને ચકાસણી' : 'Audit & Storage'}</span>
              <span className="text-emerald-800 font-black flex items-center gap-1 mt-0.5 text-[11px]">
                <ShieldCheck className="w-3.5 h-3.5" />
                {effectiveLang === 'gu' ? 'માસ્ટર ચોપડામાં પ્રમાણિત' : 'Verified in Master Ledger'}
              </span>
            </div>

            {transaction.narration && (
              <div className="col-span-2 sm:col-span-4 pt-2 border-t border-slate-200 text-[11px]">
                <span className="text-slate-600 font-bold">{effectiveLang === 'gu' ? 'વિગતો/નોંધ: ' : 'Narration: '}</span>
                <span className="text-slate-900 font-medium">{transaction.narration}</span>
              </div>
            )}
          </div>

          {/* Proof Viewing / Uploading Section */}
          <div className="bg-white border border-slate-300 rounded p-4 space-y-3" style={{ backgroundColor: '#ffffff' }}>
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <div className="flex items-center gap-2">
                <Paperclip className="w-4 h-4 text-orange-600" />
                <h3 className="font-bold text-xs sm:text-sm text-slate-950">
                  {hasProof 
                    ? (effectiveLang === 'gu' ? 'એટેચ કરેલ વાઉચર / પહોંચ પુરાવો' : 'Attached Voucher / Physical Bill Proof Document') 
                    : (effectiveLang === 'gu' ? 'કોઈ વાઉચર એટેચ કરેલ નથી' : 'No Voucher Proof Attached Yet')}
                </h3>
              </div>

              {onUpdateVoucher && (
                <button
                  onClick={() => setIsEditingVoucher(!isEditingVoucher)}
                  className="text-xs text-orange-600 hover:underline font-bold print:hidden"
                >
                  {isEditingVoucher 
                    ? (effectiveLang === 'gu' ? 'રદ કરો' : 'Cancel') 
                    : hasProof 
                      ? (effectiveLang === 'gu' ? 'બદલો / નવો પુરાવો મૂકો' : 'Replace / Upload New Proof') 
                      : (effectiveLang === 'gu' ? '+ પુરાવો અપલોડ કરો' : '+ Upload Proof Receipt')}
                </button>
              )}
            </div>

            {/* If user is editing/replacing voucher */}
            {isEditingVoucher && onUpdateVoucher && (
              <div className="p-3 bg-orange-50 border border-orange-200 rounded-xl print:hidden">
                <VoucherUploadZone
                  voucherUrl={transaction.voucherUrl}
                  voucherName={transaction.voucherName}
                  voucherType={transaction.voucherType}
                  voucherSize={transaction.voucherSize}
                  onVoucherChange={(data) => {
                    onUpdateVoucher(transaction.id, data);
                    setIsEditingVoucher(false);
                  }}
                  label={effectiveLang === 'gu' ? 'વાઉચર પુરાવો પસંદ કરો (ઈમેજ અથવા PDF)' : 'Select Replacement Voucher Proof (Image or PDF)'}
                  subLabel={effectiveLang === 'gu' ? 'ફાઈલ સુરક્ષિત રીતે આ ટ્રાન્ઝેક્શન સાથે સચવાશે.' : 'File will be stored securely with this ledger transaction.'}
                />
              </div>
            )}

            {/* Proof Display View */}
            {hasProof ? (
              <div className="space-y-2">
                {/* Image Toolbar (Screen Only) */}
                {isImage && (
                  <div className="flex items-center justify-between bg-slate-100 rounded p-2 text-xs font-semibold text-slate-700 print:hidden">
                    <span className="font-mono text-[11px] text-slate-600 truncate">{transaction.voucherName || 'voucher_proof.jpg'}</span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setZoom((z) => Math.max(0.5, z - 0.2))}
                        className="p-1 rounded bg-white hover:bg-slate-200 text-slate-800 border border-slate-300"
                        title="Zoom Out"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono text-[11px] px-1 text-slate-800 font-bold">
                        {toLocalizedDigits(Math.round(zoom * 100), effectiveLang)}%
                      </span>
                      <button
                        onClick={() => setZoom((z) => Math.min(3, z + 0.2))}
                        className="p-1 rounded bg-white hover:bg-slate-200 text-slate-800 border border-slate-300"
                        title="Zoom In"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setRotation((r) => (r + 90) % 360)}
                        className="p-1 rounded bg-white hover:bg-slate-200 text-slate-800 border border-slate-300 ml-1"
                        title="Rotate 90°"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Proof Canvas / Frame */}
                <div className="border border-slate-300 rounded bg-slate-50 p-3 flex items-center justify-center min-h-[260px] overflow-auto" style={{ backgroundColor: '#f8fafc' }}>
                  {isImage ? (
                    <div
                      style={{
                        transform: `scale(${zoom}) rotate(${rotation}deg)`,
                        transition: 'transform 0.2s ease',
                      }}
                      className="max-w-full flex items-center justify-center"
                    >
                      <img
                        src={transaction.voucherUrl}
                        alt="Voucher Receipt Proof"
                        className="max-h-[50vh] max-w-full rounded object-contain shadow-md bg-white border border-slate-300"
                      />
                    </div>
                  ) : (
                    <iframe
                      src={transaction.voucherUrl}
                      title="Voucher Document"
                      className="w-full h-[55vh] rounded border border-slate-300 bg-white"
                    />
                  )}
                </div>
              </div>
            ) : (
              !isEditingVoucher && (
                <div className="py-8 text-center space-y-2 bg-slate-50 rounded border border-dashed border-slate-300">
                  <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-800">{effectiveLang === 'gu' ? 'કોઈ રસીદ અથવા વાઉચર ઈમેજ અપલોડ કરેલ નથી' : 'No Receipt / Voucher Image Uploaded'}</p>
                  <p className="text-[11px] text-slate-500">
                    {effectiveLang === 'gu' ? 'તમે કોઈપણ સમયે બિલ, પેમેન્ટ સ્લિપ અથવા વાઉચર પુરાવો અપલોડ કરી શકો છો.' : 'You can attach a bill, payment slip, pump receipt or document proof anytime.'}
                  </p>
                </div>
              )
            )}
          </div>

          {/* Spaced Footer */}
          <div className="pt-3 border-t border-slate-300 flex items-center justify-between text-[8.5px] font-mono text-slate-600 uppercase tracking-wider font-semibold">
            <span>{effectiveLang === 'gu' ? `* સત્તાવાર લેજર ટ્રાન્ઝેક્શન વાઉચર પ્રૂફ • ${settings.companyName || 'ARGO INFRA'}` : `* Official Ledger Transaction Voucher Proof • ${settings.companyName || 'Adrino ERP'}`}</span>
            <span className="font-bold text-slate-900">{effectiveLang === 'gu' ? 'પૃષ્ઠ ૧ માંથી ૧ • ચકાસાયેલ દસ્તાવેજ' : 'Page 1 of 1 • Verified Document'}</span>
          </div>

        </div>

        {/* Modal Bottom Footer (Screen Only) */}
        <div className="px-6 py-2.5 bg-slate-100 border-t border-slate-200 flex items-center justify-between print:hidden shrink-0">
          <button
            onClick={handleCopyDetails}
            className="text-xs text-slate-700 hover:text-slate-950 flex items-center gap-1 font-semibold"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? (effectiveLang === 'gu' ? 'કોપી થઈ ગયું' : 'Copied Summary') : (effectiveLang === 'gu' ? 'વાઉચર વિગતો કોપી કરો' : 'Copy Voucher Details')}</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition"
          >
            {effectiveLang === 'gu' ? 'બંધ કરો' : 'Close'}
          </button>
        </div>

      </div>
    </div>
  );
};
