import React, { useState } from 'react';
import {
  Share2,
  Copy,
  Check,
  Printer,
  Mail,
  MessageSquare,
  FileText,
  Download,
  X,
  Phone,
  Send,
  ExternalLink,
  Sparkles,
  FileDown
} from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import jsPDF from 'jspdf';

export interface SharePayload {
  title: string;
  subtitle?: string;
  category: 'INVOICE' | 'CONTRACT' | 'RECEIPT' | 'PAYSLIP' | 'STATEMENT' | 'REPORT' | 'GENERAL';
  referenceNo?: string;
  amount?: number;
  partyName?: string;
  partyPhone?: string;
  partyEmail?: string;
  date?: string;
  formattedText: string;
  url?: string;
  onPrint?: () => void;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  payload: SharePayload | null;
}

export const UniversalShareModal: React.FC<Props> = ({ isOpen, onClose, payload }) => {
  const [copied, setCopied] = useState(false);
  const [customPhone, setCustomPhone] = useState('');
  const [activeTab, setActiveTab] = useState<'OPTIONS' | 'PREVIEW'>('OPTIONS');

  // Reset or update custom phone when modal opens or payload changes
  React.useEffect(() => {
    if (payload?.partyPhone) {
      setCustomPhone(payload.partyPhone.replace(/\D/g, ''));
    } else {
      setCustomPhone('');
    }
    setCopied(false);
  }, [payload]);

  if (!isOpen || !payload) return null;

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: payload.title,
          text: payload.formattedText,
          url: payload.url || window.location.href,
        });
      } catch (err) {
        // User cancelled or share failed, fallback to copy
        if ((err as Error).name !== 'AbortError') {
          handleCopy();
        }
      }
    } else {
      handleCopy();
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(payload.formattedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSendWhatsApp = () => {
    const cleanPhone = customPhone.replace(/\D/g, '');
    const phoneWithCode = cleanPhone
      ? cleanPhone.startsWith('91') || cleanPhone.length > 10
        ? cleanPhone
        : `91${cleanPhone}`
      : '';
    
    const waUrl = phoneWithCode
      ? `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(payload.formattedText)}`
      : `https://wa.me/?text=${encodeURIComponent(payload.formattedText)}`;
    
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleSendEmail = () => {
    const emailTo = payload.partyEmail || '';
    const subject = encodeURIComponent(`${payload.title} ${payload.referenceNo ? `- ${payload.referenceNo}` : ''}`);
    const body = encodeURIComponent(payload.formattedText);
    window.open(`mailto:${emailTo}?subject=${subject}&body=${body}`, '_blank');
  };

  const handleSendSms = () => {
    const cleanPhone = customPhone.replace(/\D/g, '');
    const smsUrl = `sms:${cleanPhone}?body=${encodeURIComponent(payload.formattedText)}`;
    window.open(smsUrl, '_blank');
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([payload.formattedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${payload.category}_${payload.referenceNo || 'document'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = () => {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.setTextColor(249, 115, 22); // brand orange
      doc.text(payload.title, 14, 20);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(`Ref: ${payload.referenceNo || 'N/A'}  •  Date: ${payload.date || new Date().toLocaleDateString('en-IN')}`, 14, 27);
      if (payload.partyName) {
        doc.text(`Party: ${payload.partyName} ${payload.amount ? ` • Amount: ₹${payload.amount.toLocaleString('en-IN')}` : ''}`, 14, 33);
      }

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.line(14, 37, 196, 37);

      doc.setFont('courier', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);

      const splitText = doc.splitTextToSize(payload.formattedText, 182);
      doc.text(splitText, 14, 45);

      doc.save(`${payload.category}_${payload.referenceNo || 'document'}.pdf`);
    } catch (err) {
      console.error('UniversalShare PDF generation error:', err);
    }
  };

  const canNativeShare = typeof navigator !== 'undefined' && !!navigator.share;

  const categoryBadgeColors = {
    INVOICE: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    CONTRACT: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
    RECEIPT: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    PAYSLIP: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    STATEMENT: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    REPORT: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    GENERAL: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto print:hidden">
      <div className="bg-slate-900 border border-slate-800 rounded-[2rem] w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900/90 border-b border-slate-800/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-orange-500/20 text-orange-400 flex items-center justify-center border border-orange-500/30">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-white">{payload.title}</h3>
                <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md border ${categoryBadgeColors[payload.category] || categoryBadgeColors.GENERAL}`}>
                  {payload.category}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {payload.subtitle || 'Select your preferred export or communication channel'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex items-center px-6 pt-3 gap-2 border-b border-slate-800 bg-slate-900/50">
          <button
            onClick={() => setActiveTab('OPTIONS')}
            className={`pb-2.5 px-3 text-xs font-bold transition border-b-2 ${
              activeTab === 'OPTIONS'
                ? 'border-orange-500 text-orange-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Share Channels
          </button>
          <button
            onClick={() => setActiveTab('PREVIEW')}
            className={`pb-2.5 px-3 text-xs font-bold transition border-b-2 ${
              activeTab === 'PREVIEW'
                ? 'border-orange-500 text-orange-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Message Preview
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          
          {/* Quick Summary Card */}
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              {payload.partyName && (
                <p className="text-xs font-bold text-white">{payload.partyName}</p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-slate-400 font-mono">
                {payload.referenceNo && <span>Ref: {payload.referenceNo}</span>}
                {payload.date && <span>• Date: {payload.date}</span>}
              </div>
            </div>

            {payload.amount !== undefined && (
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Amount</span>
                <span className="text-base font-black font-mono text-emerald-400">
                  {formatCurrency(payload.amount)}
                </span>
              </div>
            )}
          </div>

          {activeTab === 'OPTIONS' ? (
            <div className="space-y-4">
              {/* 1. Primary One-Tap Actions Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Device Native Share */}
                {canNativeShare && (
                  <button
                    onClick={handleNativeShare}
                    className="flex items-center gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-blue-500/20 transition active:scale-[0.98] text-left"
                  >
                    <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <Share2 className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <div className="text-xs font-bold">System Share Sheet</div>
                      <div className="text-[10px] text-blue-100 font-normal">AirDrop, Drive, Apps</div>
                    </div>
                  </button>
                )}

                {/* Copy to Clipboard */}
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700/80 border border-slate-700 text-white font-bold text-xs transition active:scale-[0.98] text-left"
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${copied ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-300'}`}>
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="text-xs font-bold">{copied ? 'Copied to Clipboard!' : 'Copy Text Summary'}</div>
                    <div className="text-[10px] text-slate-400 font-normal">Formatted text & numbers</div>
                  </div>
                </button>
              </div>

              {/* 2. WhatsApp Controlled Dispatch */}
              <div className="bg-slate-950/70 border border-emerald-900/40 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
                    <MessageSquare className="w-4 h-4" />
                    <span>WhatsApp Dispatch</span>
                  </div>
                  <span className="text-[10px] text-slate-400">Review recipient & send</span>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="relative flex-1">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                    <input
                      type="tel"
                      value={customPhone}
                      onChange={(e) => setCustomPhone(e.target.value)}
                      placeholder="Recipient Mobile Number (e.g. 9876543210)"
                      className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono font-medium text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <button
                    onClick={handleSendWhatsApp}
                    className="flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-950/50 transition active:scale-95 whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Open WhatsApp</span>
                  </button>
                </div>
              </div>

              {/* 3. Secondary Export & Communication Channels */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {/* Email */}
                <button
                  onClick={handleSendEmail}
                  className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition group"
                >
                  <Mail className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
                  <span className="text-[11px] font-bold">Email / Mail</span>
                </button>

                {/* SMS */}
                <button
                  onClick={handleSendSms}
                  className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition group"
                >
                  <MessageSquare className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform" />
                  <span className="text-[11px] font-bold">SMS Text</span>
                </button>

                {/* Download PDF */}
                <button
                  onClick={handleDownloadPdf}
                  className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-800/50 hover:border-emerald-600 text-emerald-300 hover:text-white transition group"
                  title="Download Document as PDF"
                >
                  <FileDown className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                  <span className="text-[11px] font-bold">Save PDF</span>
                </button>

                {/* Print / PDF */}
                {payload.onPrint ? (
                  <button
                    onClick={() => {
                      onClose();
                      payload.onPrint?.();
                    }}
                    className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition group"
                  >
                    <Printer className="w-4 h-4 text-orange-400 group-hover:scale-110 transition-transform" />
                    <span className="text-[11px] font-bold">Print</span>
                  </button>
                ) : (
                  <button
                    onClick={() => window.print()}
                    className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition group"
                  >
                    <Printer className="w-4 h-4 text-orange-400 group-hover:scale-110 transition-transform" />
                    <span className="text-[11px] font-bold">Print</span>
                  </button>
                )}

                {/* Download Text */}
                <button
                  onClick={handleDownloadTxt}
                  className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition group"
                  title="Download Text File"
                >
                  <Download className="w-4 h-4 text-slate-400 group-hover:scale-110 transition-transform" />
                  <span className="text-[11px] font-bold">Save TXT</span>
                </button>
              </div>
            </div>
          ) : (
            /* Message Preview Tab */
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Exact Text Payload</span>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1 text-orange-400 hover:text-orange-300 font-bold"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy All'}</span>
                </button>
              </div>

              <pre className="p-4 bg-black/70 border border-slate-800 rounded-2xl text-slate-200 text-xs font-mono whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
                {payload.formattedText}
              </pre>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-950/90 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-orange-400" />
            <span>Adrino Multi-Channel Share Hub</span>
          </div>
          <button
            onClick={onClose}
            className="text-xs font-bold text-slate-400 hover:text-white transition"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
