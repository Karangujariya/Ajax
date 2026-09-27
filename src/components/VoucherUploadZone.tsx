import React, { useRef, useState } from 'react';
import { processVoucherFile, formatFileSize } from '../utils/fileCompressor';
import {
  Upload,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  X,
  Eye,
  Camera,
  Paperclip,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';

interface Props {
  voucherUrl?: string;
  voucherName?: string;
  voucherType?: string;
  voucherSize?: number;
  onVoucherChange: (data: {
    voucherUrl?: string;
    voucherName?: string;
    voucherType?: string;
    voucherSize?: number;
  }) => void;
  label?: string;
  subLabel?: string;
  required?: boolean;
  compact?: boolean;
}

export const VoucherUploadZone: React.FC<Props> = ({
  voucherUrl,
  voucherName,
  voucherType,
  voucherSize,
  onVoucherChange,
  label = 'Upload Voucher / Receipt Proof',
  subLabel = 'Attach official bill, bank UTR slip, fuel pump receipt, invoice copy or signed voucher (PNG, JPG, PDF)',
  required = false,
  compact = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const handleFileSelect = async (file: File) => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const processed = await processVoucherFile(file);
      
      let finalUrl = processed.dataUrl;

      onVoucherChange({
        voucherUrl: finalUrl,
        voucherName: processed.fileName,
        voucherType: processed.fileType,
        voucherSize: processed.fileSize,
      });
    } catch (err) {
      console.error('Error uploading receipt proof:', err);
      alert('Failed to process voucher attachment. Please try another file.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onVoucherChange({
      voucherUrl: undefined,
      voucherName: undefined,
      voucherType: undefined,
      voucherSize: undefined,
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const isImage =
    voucherType?.startsWith('image/') ||
    voucherUrl?.startsWith('data:image/') ||
    voucherName?.match(/\.(jpg|jpeg|png|webp|gif)$/i);

  const isPdf =
    voucherType === 'application/pdf' ||
    voucherUrl?.startsWith('data:application/pdf') ||
    voucherName?.toLowerCase().endsWith('.pdf');

  return (
    <div className="space-y-1.5">
      {/* Label header */}
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold text-slate-700 flex items-center gap-1.5">
          <Paperclip className="w-3.5 h-3.5 text-orange-500" />
          <span>{label}</span>
          {required && <span className="text-rose-500 font-bold">*</span>}
        </label>
        <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
          <ShieldCheck className="w-3 h-3 text-emerald-500" />
          Saved to ERP Storage
        </span>
      </div>

      {voucherUrl ? (
        /* Attached Proof Preview Card */
        <div className="border border-emerald-200 bg-emerald-50/50 rounded-xl p-3 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            {isImage ? (
              <div
                onClick={() => setPreviewOpen(true)}
                className="w-12 h-12 rounded-lg bg-white border border-emerald-300 overflow-hidden shrink-0 cursor-pointer hover:opacity-90 relative group shadow-xs"
                title="Click to view full voucher preview"
              >
                <img
                  src={voucherUrl}
                  alt="Voucher Preview"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                  <Eye className="w-4 h-4 text-white" />
                </div>
              </div>
            ) : (
              <div
                onClick={() => setPreviewOpen(true)}
                className="w-12 h-12 rounded-lg bg-white border border-emerald-300 flex flex-col items-center justify-center text-red-600 shrink-0 cursor-pointer shadow-xs"
                title="PDF Document Attached"
              >
                <FileText className="w-6 h-6" />
                <span className="text-[8px] font-bold uppercase font-mono">PDF</span>
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-900 truncate max-w-[180px] sm:max-w-xs">
                  {voucherName || 'Voucher_Receipt_Proof.jpg'}
                </span>
                <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded border border-emerald-300">
                  ATTACHED
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                {formatFileSize(voucherSize || 85000)} • Verified Proof
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="p-1.5 rounded-lg bg-white border border-slate-200 text-orange-500 hover:bg-orange-50 text-xs font-semibold flex items-center gap-1 shadow-xs transition"
              title="Preview Proof Document"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden xs:inline text-[11px]">View</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1 shadow-xs transition"
              title="Replace Voucher Proof"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden xs:inline text-[11px]">Replace</span>
            </button>

            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold shadow-xs transition"
              title="Remove Attachment"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        /* Empty Upload Dropzone */
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-3.5 sm:p-4 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2 ${
            isDragging
              ? 'border-orange-500 bg-orange-50/70'
              : 'border-slate-300 hover:border-blue-400 bg-slate-50/80 hover:bg-orange-50/30'
          }`}
        >
          <div className="flex items-center gap-2 text-orange-500">
            <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center shadow-xs">
              {isProcessing ? (
                <RefreshCw className="w-4 h-4 text-orange-500 animate-spin" />
              ) : (
                <Upload className="w-4 h-4 text-orange-500" />
              )}
            </div>
          </div>

          <div className="space-y-0.5">
            <p className="text-xs font-bold text-slate-800">
              {isProcessing ? (
                'Processing & Optimizing Receipt...'
              ) : (
                <>
                  <span className="text-orange-500 underline">Click to upload voucher/receipt</span> or drag & drop
                </>
              )}
            </p>
            <p className="text-[11px] text-slate-500 max-w-md mx-auto">{subLabel}</p>
          </div>

          <div className="flex items-center gap-3 text-[10px] text-slate-400 font-mono">
            <span className="flex items-center gap-1">
              <ImageIcon className="w-3 h-3 text-slate-500" /> PNG, JPG, WEBP
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <FileText className="w-3 h-3 text-slate-500" /> PDF Document
            </span>
          </div>
        </div>
      )}

      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleFileSelect(e.target.files[0]);
          }
        }}
        accept="image/*,application/pdf"
        className="hidden"
      />

      {/* Quick In-Modal Preview Modal */}
      {previewOpen && voucherUrl && (
        <div
          onClick={() => setPreviewOpen(false)}
          className="fixed inset-0 z-60 flex items-start sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between px-5 py-3 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <Paperclip className="w-4 h-4 text-blue-400" />
                <span className="text-xs font-bold truncate max-w-sm">
                  {voucherName || 'Attached Voucher Proof'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={voucherUrl}
                  download={voucherName || 'voucher_receipt.jpg'}
                  className="px-2.5 py-1 bg-orange-500 hover:bg-orange-500 text-white text-xs font-bold rounded-lg transition"
                >
                  Download
                </a>
                <button
                  onClick={() => setPreviewOpen(false)}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-slate-100">
              {isImage ? (
                <img
                  src={voucherUrl}
                  alt="Voucher Receipt Proof"
                  className="max-h-[75vh] max-w-full rounded-lg object-contain shadow-md"
                />
              ) : (
                <iframe
                  src={voucherUrl}
                  title="PDF Preview"
                  className="w-full h-[70vh] rounded-lg border border-slate-300"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
