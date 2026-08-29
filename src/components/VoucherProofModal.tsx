import React, { useState } from 'react';
import { LedgerTransaction, CompanySettings, Language } from '../types/erp';
import { formatCurrency, formatDate } from '../utils/formatters';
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
  Check
} from 'lucide-react';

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
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isEditingVoucher, setIsEditingVoucher] = useState(false);

  if (!isOpen || !transaction) return null;

  const isIncome = transaction.type === 'INCOME';
  const hasProof = Boolean(transaction.voucherUrl);
  const isImage =
    transaction.voucherType?.startsWith('image/') ||
    transaction.voucherUrl?.startsWith('data:image/') ||
    transaction.voucherName?.match(/\.(jpg|jpeg|png|webp|gif)$/i);

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    if (!transaction.voucherUrl) return;
    const link = document.createElement('a');
    link.href = transaction.voucherUrl;
    link.download = transaction.voucherName || `Voucher_Proof_${transaction.serialRef}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyDetails = () => {
    const text = `Voucher: ${transaction.serialRef} | Amount: ₹${transaction.amount.toLocaleString('en-IN')} | Party: ${transaction.partyName} | Date: ${transaction.date} | Category: ${transaction.category} | Proof: ${hasProof ? 'Attached' : 'None'}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto print:p-0 print:bg-white animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden shadow-2xl print:border-none print:shadow-none print:max-w-none">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 bg-slate-900 text-white border-b border-slate-800 print:hidden shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0">
              <Paperclip className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <span>Transaction Voucher & Receipt Proof</span>
                <span className="text-[10px] bg-blue-500/20 text-blue-300 font-mono px-2 py-0.5 rounded border border-blue-500/30">
                  {transaction.serialRef}
                </span>
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {transaction.partyName} • {transaction.category} • {formatDate(transaction.date)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasProof && (
              <>
                <button
                  onClick={handleDownload}
                  className="px-2.5 sm:px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold border border-slate-700 transition flex items-center gap-1.5"
                  title="Download Voucher Document"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Download</span>
                </button>

                <button
                  onClick={handlePrint}
                  className="px-2.5 sm:px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
                  title="Print Voucher with Proof"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Print</span>
                </button>
              </>
            )}

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50 text-slate-800">
          
          {/* Top Transaction Context Strip */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Transaction Type</span>
              <span className={`inline-block font-bold mt-0.5 px-2 py-0.5 rounded text-[11px] font-mono ${
                isIncome ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
              }`}>
                {isIncome ? 'INCOME (+ CREDIT)' : 'EXPENSE (- DEBIT)'}
              </span>
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Voucher Amount</span>
              <span className="text-sm font-black font-mono text-slate-900 mt-0.5 block">
                ₹{transaction.amount.toLocaleString('en-IN')}
              </span>
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Payment Mode / Ref</span>
              <span className="font-semibold text-slate-800 block truncate">
                {transaction.paymentMode}
              </span>
              {transaction.referenceNo && (
                <span className="text-[10px] font-mono text-slate-500 truncate block">
                  Ref: {transaction.referenceNo}
                </span>
              )}
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Audit & Storage</span>
              <span className="text-emerald-700 font-bold flex items-center gap-1 mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified in Cashbook
              </span>
            </div>

            {transaction.narration && (
              <div className="col-span-2 sm:col-span-4 pt-2 border-t border-slate-100 text-[11px]">
                <span className="text-slate-400 font-semibold">Narration: </span>
                <span className="text-slate-700 font-medium">{transaction.narration}</span>
              </div>
            )}
          </div>

          {/* Proof Viewing / Uploading Section */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <Paperclip className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-sm text-slate-900">
                  {hasProof ? 'Attached Voucher / Bill Proof Document' : 'No Voucher Proof Attached Yet'}
                </h3>
              </div>

              {onUpdateVoucher && (
                <button
                  onClick={() => setIsEditingVoucher(!isEditingVoucher)}
                  className="text-xs text-blue-600 hover:underline font-bold"
                >
                  {isEditingVoucher ? 'Cancel' : hasProof ? 'Replace / Upload New Proof' : '+ Upload Proof Receipt'}
                </button>
              )}
            </div>

            {/* If user is editing/replacing voucher */}
            {isEditingVoucher && onUpdateVoucher && (
              <div className="p-3 bg-blue-50/50 border border-blue-200 rounded-xl">
                <VoucherUploadZone
                  voucherUrl={transaction.voucherUrl}
                  voucherName={transaction.voucherName}
                  voucherType={transaction.voucherType}
                  voucherSize={transaction.voucherSize}
                  onVoucherChange={(data) => {
                    onUpdateVoucher(transaction.id, data);
                    setIsEditingVoucher(false);
                  }}
                  label="Select Replacement Voucher Proof (Image or PDF)"
                  subLabel="File will be stored securely with this ledger transaction."
                />
              </div>
            )}

            {/* Proof Display View */}
            {hasProof ? (
              <div className="space-y-3">
                {/* Image Toolbar */}
                {isImage && (
                  <div className="flex items-center justify-between bg-slate-100 rounded-lg p-2 text-xs font-semibold text-slate-600 print:hidden">
                    <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
                      <span>{transaction.voucherName || 'voucher_proof.jpg'}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setZoom((z) => Math.max(0.5, z - 0.2))}
                        className="p-1 rounded bg-white hover:bg-slate-200 text-slate-700 shadow-xs border border-slate-200"
                        title="Zoom Out"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono text-[11px] px-1 text-slate-700">
                        {Math.round(zoom * 100)}%
                      </span>
                      <button
                        onClick={() => setZoom((z) => Math.min(3, z + 0.2))}
                        className="p-1 rounded bg-white hover:bg-slate-200 text-slate-700 shadow-xs border border-slate-200"
                        title="Zoom In"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setRotation((r) => (r + 90) % 360)}
                        className="p-1 rounded bg-white hover:bg-slate-200 text-slate-700 shadow-xs border border-slate-200 ml-1"
                        title="Rotate 90°"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          setZoom(1);
                          setRotation(0);
                        }}
                        className="px-2 py-0.5 rounded bg-white hover:bg-slate-200 text-slate-700 shadow-xs border border-slate-200 text-[10px]"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                )}

                {/* Proof Canvas / Frame */}
                <div className="border border-slate-200 rounded-xl bg-slate-900/5 p-4 flex items-center justify-center min-h-[300px] overflow-auto">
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
                        className="max-h-[60vh] max-w-full rounded-lg object-contain shadow-lg bg-white"
                      />
                    </div>
                  ) : (
                    <iframe
                      src={transaction.voucherUrl}
                      title="Voucher Document"
                      className="w-full h-[65vh] rounded-lg border border-slate-300 bg-white"
                    />
                  )}
                </div>
              </div>
            ) : (
              !isEditingVoucher && (
                <div className="py-10 text-center space-y-3 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                  <div className="w-12 h-12 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center mx-auto">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">No Receipt / Voucher Image Uploaded</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      You can attach a bill, payment slip, pump receipt or document proof anytime.
                    </p>
                  </div>
                  {onUpdateVoucher && (
                    <button
                      onClick={() => setIsEditingVoucher(true)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition active:scale-95"
                    >
                      Upload Voucher Proof Now
                    </button>
                  )}
                </div>
              )
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between print:hidden">
          <button
            onClick={handleCopyDetails}
            className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 font-semibold"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied Summary' : 'Copy Voucher Summary'}</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg transition"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
