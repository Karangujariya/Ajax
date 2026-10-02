import React, { useState, useMemo } from 'react';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';
import { LedgerTransaction, CompanySettings, Language } from '../types/erp';
import { formatCurrency, formatDate } from '../utils/formatters';
import { getTranslation } from '../utils/translations';
import { VoucherUploadZone } from './VoucherUploadZone';
import { 
  FolderOpen, 
  Search, 
  FileText, 
  Image as ImageIcon, 
  Plus, 
  X,
  Filter,
  Eye,
  Calendar,
  ExternalLink,
  Wallet,
  Printer,
  LayoutGrid,
  FileCheck2,
  Download,
  Building2,
  ShieldCheck,
  Trash2,
  AlertTriangle
} from 'lucide-react';

interface Props {
  ledger: LedgerTransaction[];
  settings: CompanySettings;
  lang?: Language;
  onUpdateTransaction: (tx: LedgerTransaction) => void;
  onDeleteTransaction?: (id: string) => void;
}

export const DocumentVault: React.FC<Props> = ({ ledger, settings, lang, onUpdateTransaction, onDeleteTransaction }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'IMAGE' | 'PDF'>('ALL');
  const [viewMode, setViewMode] = useState<'GRID' | 'PRINT_REPORT'>('GRID');
  const [includeThumbnailsInPrint, setIncludeThumbnailsInPrint] = useState(true);
  
  // Modal for uploading new documents to existing ledger entries
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedLedgerId, setSelectedLedgerId] = useState<string>('');
  const [newVoucherData, setNewVoucherData] = useState<{
    voucherUrl?: string;
    voucherName?: string;
    voucherType?: string;
    voucherSize?: number;
  }>({});

  // Preview Modal
  const [previewVoucher, setPreviewVoucher] = useState<LedgerTransaction | null>(null);

  // Delete Target & Mode
  const [deleteTarget, setDeleteTarget] = useState<LedgerTransaction | null>(null);
  const [deleteMode, setDeleteMode] = useState<'ATTACHMENT_ONLY' | 'ENTIRE_RECORD'>('ATTACHMENT_ONLY');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  // Filter ledger items that have attachments
  const vaultItems = useMemo(() => {
    let items = ledger.filter(tx => tx.voucherUrl);

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      items = items.filter(tx => 
        (tx.voucherName || '').toLowerCase().includes(q) ||
        (tx.partyName || '').toLowerCase().includes(q) ||
        (tx.category || '').toLowerCase().includes(q) ||
        (tx.narration || '').toLowerCase().includes(q) ||
        (tx.serialRef || '').toLowerCase().includes(q)
      );
    }

    if (filterType === 'IMAGE') {
      items = items.filter(tx => tx.voucherType?.startsWith('image/') || tx.voucherName?.match(/\.(jpg|jpeg|png|webp|gif)$/i));
    } else if (filterType === 'PDF') {
      items = items.filter(tx => tx.voucherType === 'application/pdf' || tx.voucherName?.toLowerCase().endsWith('.pdf'));
    }

    return items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [ledger, searchQuery, filterType]);

  // Summary Metrics
  const stats = useMemo(() => {
    const totalCount = vaultItems.length;
    const incomeItems = vaultItems.filter(t => t.type === 'INCOME');
    const expenseItems = vaultItems.filter(t => t.type === 'EXPENSE');
    const totalIncomeAmount = incomeItems.reduce((acc, t) => acc + (t.amount || 0), 0);
    const totalExpenseAmount = expenseItems.reduce((acc, t) => acc + (t.amount || 0), 0);
    const pdfCount = vaultItems.filter(t => isPdf(t.voucherType, t.voucherName)).length;
    const imageCount = totalCount - pdfCount;

    return {
      totalCount,
      totalIncomeAmount,
      totalExpenseAmount,
      pdfCount,
      imageCount,
      netVolume: totalIncomeAmount + totalExpenseAmount
    };
  }, [vaultItems]);

  // Ledger items eligible for new attachments
  const ledgerWithoutAttachments = useMemo(() => {
    return ledger
      .filter(tx => !tx.voucherUrl)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 50); // limit to 50 recent
  }, [ledger]);

  const handleSaveUpload = () => {
    if (!selectedLedgerId || !newVoucherData.voucherUrl) {
      alert("Please select a ledger record and upload a document.");
      return;
    }

    const txToUpdate = ledger.find(tx => tx.id === selectedLedgerId);
    if (txToUpdate) {
      onUpdateTransaction({
        ...txToUpdate,
        voucherUrl: newVoucherData.voucherUrl,
        voucherName: newVoucherData.voucherName,
        voucherType: newVoucherData.voucherType,
        voucherSize: newVoucherData.voucherSize
      });
      setIsUploadModalOpen(false);
      setSelectedLedgerId('');
      setNewVoucherData({});
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const executeDelete = () => {
    if (!deleteTarget) return;

    if (settings.isPinLocked) {
      const effectivePin = settings.masterPin || '1234';
      if (pinInput !== effectivePin) {
        setPinError(true);
        return;
      }
    }

    if (deleteMode === 'ENTIRE_RECORD' && onDeleteTransaction) {
      onDeleteTransaction(deleteTarget.id);
    } else {
      onUpdateTransaction({
        ...deleteTarget,
        voucherUrl: undefined,
        voucherName: undefined,
        voucherType: undefined,
        voucherSize: undefined,
      });
    }

    if (previewVoucher?.id === deleteTarget.id) {
      setPreviewVoucher(null);
    }

    setDeleteTarget(null);
    setDeleteMode('ATTACHMENT_ONLY');
    setPinInput('');
    setPinError(false);
  };

  function isPdf(type?: string, name?: string) {
    return type === 'application/pdf' || name?.toLowerCase().endsWith('.pdf');
  }

  return (
    <div className="space-y-4 max-w-5xl w-full min-w-0 mx-auto pb-10">
      {/* 1. TOP HERO WIDGET: DOCUMENT VAULT & FINANCIAL PROOFS (Dashboard Blueprint) */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-800 p-6 sm:p-7 text-white shadow-xl shadow-indigo-500/15 print:hidden">
        {/* Floating Orb Badge */}
        <div className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <FolderOpen className="w-6 h-6 text-white" />
        </div>

        <div className="relative z-10 max-w-lg pr-12 sm:pr-0">
          <span className="text-[11px] font-black uppercase tracking-wider text-indigo-100">
            Document Vault & Verified Digital Audit Trail
          </span>

          <div className="flex flex-wrap items-baseline gap-2 sm:gap-3 my-2">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
              {stats.totalCount}{' '}
              <span className="text-lg font-normal text-indigo-100">Verified Files</span>
            </span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
              {stats.imageCount} Img • {stats.pdfCount} PDF
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-white/20 text-xs">
            <div>
              <p className="text-[10px] text-indigo-100 uppercase font-black">Linked Income Docs</p>
              <p className="text-base font-bold font-mono text-emerald-300">{formatCurrency(stats.totalIncomeAmount)}</p>
            </div>
            <div>
              <p className="text-[10px] text-indigo-100 uppercase font-black">Linked Expense Vouchers</p>
              <p className="text-base font-bold font-mono text-rose-200">{formatCurrency(stats.totalExpenseAmount)}</p>
            </div>
            <div className="col-span-2 sm:col-span-1 flex items-center gap-2 justify-start sm:justify-end">
              <button
                onClick={() => {
                  setSelectedLedgerId('');
                  setNewVoucherData({});
                  setIsUploadModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition active:scale-95 shadow-md backdrop-blur-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Upload</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. SUB NAVIGATION / CONTROLS PILL BAR (Print hidden) */}
      <div className="bg-slate-900 dark:bg-black rounded-[2rem] border border-slate-800 p-2.5 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between print:hidden">
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-xs font-medium text-white placeholder-slate-400 focus:outline-none focus:border-orange-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto scrollbar-none justify-start md:justify-end">
          <button
            onClick={() => setFilterType('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              filterType === 'ALL'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            All Docs ({ledger.filter(t => t.voucherUrl).length})
          </button>
          <button
            onClick={() => setFilterType('IMAGE')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
              filterType === 'IMAGE'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Images</span>
          </button>
          <button
            onClick={() => setFilterType('PDF')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
              filterType === 'PDF'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PDFs</span>
          </button>

          <div className="h-4 w-px bg-slate-700 mx-1 shrink-0" />

          {/* Mode Switcher */}
          <button
            onClick={() => setViewMode(viewMode === 'GRID' ? 'PRINT_REPORT' : 'GRID')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
              viewMode === 'PRINT_REPORT'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            {viewMode === 'GRID' ? <FileCheck2 className="w-3.5 h-3.5" /> : <LayoutGrid className="w-3.5 h-3.5" />}
            <span>{viewMode === 'GRID' ? 'Print Report' : 'Grid View'}</span>
          </button>
        </div>
      </div>

      {/* VIEW MODE 1: Interactive Grid (Standard UI) */}
      {viewMode === 'GRID' && (
        <>
          {vaultItems.length === 0 ? (
            <div className="rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-12 flex flex-col items-center justify-center text-center shadow-sm text-slate-800 dark:text-white">
              <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                <FolderOpen className="w-8 h-8 text-slate-300 dark:text-slate-600" />
              </div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-1">No documents found</h3>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 max-w-md">
                Upload fuel slips, bills, receipts, or contracts to your ledger entries to see them securely stored here.
              </p>
              <button
                onClick={() => setIsUploadModalOpen(true)}
                className="mt-5 px-5 py-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-bold rounded-xl text-xs transition active:scale-95"
              >
                + Upload First Document
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {vaultItems.map(tx => {
                const isDocPdf = isPdf(tx.voucherType, tx.voucherName);
                
                return (
                  <div 
                    key={tx.id} 
                    className="group rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between cursor-pointer text-slate-800 dark:text-white"
                    onClick={() => setPreviewVoucher(tx)}
                  >
                    {/* Image/PDF Thumbnail */}
                    <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800 relative overflow-hidden flex items-center justify-center">
                      {isDocPdf ? (
                        <div className="flex flex-col items-center justify-center text-rose-500 opacity-80 group-hover:scale-105 transition-transform duration-300">
                          <FileText className="w-12 h-12 mb-1" />
                          <span className="font-mono text-[10px] font-bold uppercase">PDF Document</span>
                        </div>
                      ) : (
                        <img 
                          src={tx.voucherUrl} 
                          alt="Voucher Thumbnail" 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      )}
                      
                      {/* Top Action Overlay Badges */}
                      <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(tx);
                            setDeleteMode('ATTACHMENT_ONLY');
                          }}
                          className="p-1.5 rounded-xl bg-white/90 hover:bg-rose-600 hover:text-white dark:bg-slate-900/90 text-rose-500 dark:text-rose-400 backdrop-blur-sm transition-all shadow-md active:scale-95"
                          title="Delete Document"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Badge overlays */}
                      <div className="absolute top-3 right-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase shadow-sm ${
                          tx.type === 'INCOME' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                        }`}>
                          {formatCurrency(tx.amount)}
                        </span>
                      </div>
                    </div>

                    {/* Details */}
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                          <Calendar className="w-3 h-3" /> {formatDate(tx.date)}
                        </div>
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1 leading-snug">
                          {tx.partyName || tx.category}
                        </h3>
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {tx.category}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                        <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-mono truncate max-w-[120px]">
                          {isDocPdf ? <FileText className="w-3 h-3 text-rose-500" /> : <ImageIcon className="w-3 h-3 text-indigo-500" />}
                          <span className="truncate">{tx.voucherName || 'Attachment'}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewVoucher(tx);
                            }}
                            className="p-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition"
                            title="View Document"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTarget(tx);
                              setDeleteMode('ATTACHMENT_ONLY');
                            }}
                            className="p-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition"
                            title="Delete Document"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* VIEW MODE 2: Dedicated Print-Friendly Report View */}
      {viewMode === 'PRINT_REPORT' && (
        <div className="bg-white text-black p-6 sm:p-10 rounded-2xl border border-slate-200 shadow-xl max-w-[1000px] mx-auto print:border-none print:shadow-none print:p-0 print:max-w-none">
          {/* Printable Report Options Header (Hidden in physical print) */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-slate-200 mb-6 print:hidden">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-indigo-600" />
              <span className="text-sm font-bold text-slate-900">A4 Document Vault Audit Ledger</span>
            </div>

            <div className="flex items-center gap-4">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeThumbnailsInPrint}
                  onChange={(e) => setIncludeThumbnailsInPrint(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-0 w-3.5 h-3.5"
                />
                Include Proof Visual Grid
              </label>

              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
              >
                <Printer className="w-4 h-4" />
                Print / Save PDF
              </button>
            </div>
          </div>

          {/* Letterhead Header for Paper */}
          <div className="border-b-2 border-black pb-4 mb-6">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-2xl font-black uppercase tracking-tight text-black">
                  {settings.companyName || 'ADRINO CONSTRUCTIONS'}
                </h1>
                <p className="text-xs font-bold text-slate-800 uppercase tracking-wider mt-0.5">
                  DOCUMENT VAULT & FINANCIAL PROOFS AUDIT REGISTER
                </p>
                <p className="text-[11px] text-slate-700 mt-1">
                  {settings.address} • Phone: {settings.phone}
                </p>
                {settings.gstin && (
                  <p className="text-[11px] font-mono text-slate-800 font-semibold">
                    GSTIN: {settings.gstin} {settings.panNumber ? `• PAN: ${settings.panNumber}` : ''}
                  </p>
                )}
              </div>

              <div className="text-right flex flex-col items-end">
                <PrintableCompanyLogo
                  logoUrl={settings.logoUrl}
                  alt="Company Logo"
                  className="h-12 w-auto max-w-[140px] object-contain shrink-0"
                  fallbackVariant="badge"
                />
                <span className="text-[10px] font-mono font-bold text-slate-600 mt-1">
                  DATE: {formatDate(new Date().toISOString())}
                </span>
              </div>
            </div>
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-4 gap-3 mb-6 text-xs">
            <div className="border border-black p-2.5 bg-slate-50">
              <span className="text-[10px] font-bold text-slate-600 uppercase block">Verified Files</span>
              <span className="text-base font-black font-mono text-black">{stats.totalCount} Documents</span>
              <span className="text-[9px] text-slate-500 block">{stats.imageCount} Images • {stats.pdfCount} PDFs</span>
            </div>
            <div className="border border-black p-2.5 bg-slate-50">
              <span className="text-[10px] font-bold text-slate-600 uppercase block">Income Attached</span>
              <span className="text-base font-black font-mono text-emerald-800">{formatCurrency(stats.totalIncomeAmount)}</span>
            </div>
            <div className="border border-black p-2.5 bg-slate-50">
              <span className="text-[10px] font-bold text-slate-600 uppercase block">Expense Attached</span>
              <span className="text-base font-black font-mono text-rose-800">{formatCurrency(stats.totalExpenseAmount)}</span>
            </div>
            <div className="border border-black p-2.5 bg-slate-50">
              <span className="text-[10px] font-bold text-slate-600 uppercase block">Total Linked Volume</span>
              <span className="text-base font-black font-mono text-black">{formatCurrency(stats.netVolume)}</span>
            </div>
          </div>

          {/* Itemized Audit Table */}
          <div className="mb-6">
            <table className="w-full text-[11px] border-collapse border border-black">
              <thead>
                <tr className="border-b-2 border-black bg-slate-100 text-black font-bold uppercase">
                  <th className="p-2 border border-black text-left w-20">Date</th>
                  <th className="p-2 border border-black text-left w-24">Voucher Ref</th>
                  <th className="p-2 border border-black text-left">Party / Payee</th>
                  <th className="p-2 border border-black text-left">Category</th>
                  <th className="p-2 border border-black text-left">Attached Document</th>
                  <th className="p-2 border border-black text-center w-16">Type</th>
                  <th className="p-2 border border-black text-right w-24">Amount</th>
                  <th className="p-2 border border-black text-center w-16 print:hidden">Action</th>
                </tr>
              </thead>
              <tbody>
                {vaultItems.map((tx, idx) => {
                  const isDocPdf = isPdf(tx.voucherType, tx.voucherName);
                  return (
                    <tr key={tx.id || idx} className="border-b border-black text-black">
                      <td className="p-2 border border-black font-mono text-[10px]">{formatDate(tx.date)}</td>
                      <td className="p-2 border border-black font-mono font-bold">{tx.serialRef}</td>
                      <td className="p-2 border border-black font-semibold">{tx.partyName || '—'}</td>
                      <td className="p-2 border border-black text-slate-800">{tx.category}</td>
                      <td className="p-2 border border-black font-mono text-[10px] truncate max-w-[150px]">
                        {tx.voucherName || 'Attachment'}
                      </td>
                      <td className="p-2 border border-black text-center font-bold text-[9px] uppercase">
                        {isDocPdf ? 'PDF' : 'IMAGE'}
                      </td>
                      <td className="p-2 border border-black text-right font-mono font-bold">
                        {tx.type === 'INCOME' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </td>
                      <td className="p-2 border border-black text-center print:hidden">
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteTarget(tx);
                            setDeleteMode('ATTACHMENT_ONLY');
                          }}
                          className="p-1 rounded text-rose-600 hover:text-rose-800 hover:bg-rose-50 transition"
                          title="Delete Document"
                        >
                          <Trash2 className="w-3.5 h-3.5 mx-auto" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Visual Proofs Grid (Optional for print) */}
          {includeThumbnailsInPrint && (
            <div className="mb-6 break-inside-avoid">
              <div className="bg-black text-white px-3 py-1 text-xs font-bold uppercase tracking-wide mb-3">
                ATTACHED PHYSICAL PROOFS & VOUCHER THUMBNAILS
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                {vaultItems.map((tx) => {
                  const isDocPdf = isPdf(tx.voucherType, tx.voucherName);
                  return (
                    <div key={`thumb-${tx.id}`} className="border border-black p-1.5 text-center bg-slate-50">
                      <div className="aspect-square bg-slate-200 overflow-hidden flex items-center justify-center mb-1">
                        {isDocPdf ? (
                          <FileText className="w-8 h-8 text-slate-600" />
                        ) : (
                          <img src={tx.voucherUrl} alt="Thumb" className="w-full h-full object-cover" />
                        )}
                      </div>
                      <p className="text-[9px] font-mono font-bold truncate">{tx.serialRef}</p>
                      <p className="text-[8px] text-slate-700 font-semibold">{formatCurrency(tx.amount)}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Signatures & Certification */}
          <div className="mt-8 pt-6 border-t-2 border-black break-inside-avoid">
            <div className="grid grid-cols-2 gap-10 text-xs">
              <div>
                <p className="font-bold uppercase text-black mb-10">AUDITED & PREPARED BY:</p>
                <div className="border-t border-black pt-1">
                  <p className="font-bold">{settings.ownerName || 'Finance Controller'}</p>
                  <p className="text-[10px] text-slate-600">Chief Accountant / Site Incharge</p>
                </div>
              </div>

              <div className="text-right">
                <p className="font-bold uppercase text-black mb-10">APPROVED & CERTIFIED:</p>
                <div className="border-t border-black pt-1">
                  <p className="font-bold">{settings.companyName || 'Adrino Constructions'}</p>
                  <p className="text-[10px] text-slate-600">Authorized Corporate Seal</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-500" /> Attach Document to Ledger
              </h3>
              <button onClick={() => setIsUploadModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600 bg-slate-50 dark:bg-slate-800 rounded-full transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              {/* Select Ledger Record */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Select Ledger Record
                </label>
                <select
                  value={selectedLedgerId}
                  onChange={(e) => setSelectedLedgerId(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
                >
                  <option value="">-- Choose a recent transaction --</option>
                  {ledgerWithoutAttachments.map(tx => (
                    <option key={tx.id} value={tx.id}>
                      {formatDate(tx.date)} | {formatCurrency(tx.amount)} | {tx.partyName || tx.category}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-500 font-medium px-1 mt-1">
                  Showing recent 50 transactions without attachments.
                </p>
              </div>

              {/* Upload Zone */}
              <div className="p-1 bg-indigo-50/50 dark:bg-indigo-900/10 rounded-2xl border border-indigo-100 dark:border-indigo-800">
                <VoucherUploadZone
                  voucherUrl={newVoucherData.voucherUrl}
                  voucherName={newVoucherData.voucherName}
                  voucherType={newVoucherData.voucherType}
                  voucherSize={newVoucherData.voucherSize}
                  onVoucherChange={setNewVoucherData}
                  label="Select File (Cloud Upload)"
                  subLabel="File will be optimized and saved securely to Firebase Storage."
                />
              </div>

            </div>
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="px-5 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveUpload}
                disabled={!selectedLedgerId || !newVoucherData.voucherUrl}
                className="px-6 py-2.5 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition shadow-sm"
              >
                Save & Attach Document
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal with Dedicated Print Support */}
      {previewVoucher && (
        <div 
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/90 backdrop-blur-md p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200 print:p-0 print:bg-white print:static"
          onClick={() => setPreviewVoucher(null)}
        >
          <div 
            className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 print:border-none print:shadow-none print:max-h-none print:w-full"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Controls Header (Hidden in Print) */}
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 print:hidden">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 dark:text-white text-sm">
                    {previewVoucher.partyName || previewVoucher.category}
                  </h3>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mt-0.5">
                    <span>{formatDate(previewVoucher.date)}</span>
                    <span>•</span>
                    <span className="font-mono">{previewVoucher.serialRef}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className={`px-3 py-1 rounded-lg text-sm font-black border ${
                  previewVoucher.type === 'INCOME' 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}>
                  {formatCurrency(previewVoucher.amount)}
                </div>
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition shadow-sm"
                  title="Print this voucher receipt"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
                <a
                  href={previewVoucher.voucherUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 text-slate-400 hover:text-indigo-600 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 rounded-lg transition shadow-sm"
                  title="Open Original in New Tab"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const target = previewVoucher;
                    setPreviewVoucher(null);
                    setDeleteTarget(target);
                    setDeleteMode('ATTACHMENT_ONLY');
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 rounded-lg text-xs font-bold transition shadow-sm active:scale-95"
                  title="Delete this document"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
                <button
                  onClick={() => setPreviewVoucher(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition ml-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Body */}
            <div className="flex-1 overflow-auto p-4 sm:p-6 flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-950/50 print:bg-white print:p-4">
              {/* Paper Voucher Header for Print Mode */}
              <div className="w-full border-b-2 border-black pb-3 mb-4 hidden print:block text-black">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-black uppercase">{settings.companyName || 'ADRINO CONSTRUCTIONS'}</h2>
                    <p className="text-xs font-bold uppercase">PAYMENT VOUCHER & EXPENSE PROOF</p>
                    <p className="text-[10px] text-slate-600 mt-0.5">{settings.address} • Phone: {settings.phone}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold text-sm">VOUCHER: {previewVoucher.serialRef}</p>
                    <p className="text-xs">DATE: {formatDate(previewVoucher.date)}</p>
                    <p className="text-sm font-black font-mono mt-1">{formatCurrency(previewVoucher.amount)}</p>
                  </div>
                </div>
              </div>

              {isPdf(previewVoucher.voucherType, previewVoucher.voucherName) ? (
                <iframe
                  src={previewVoucher.voucherUrl}
                  title="PDF Preview"
                  className="w-full h-full min-h-[65vh] rounded-xl border border-slate-300 dark:border-slate-700 bg-white print:border-none print:min-h-[800px]"
                />
              ) : (
                <img
                  src={previewVoucher.voucherUrl}
                  alt="Voucher Document"
                  className="max-h-full max-w-full object-contain rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 bg-white print:shadow-none print:border-black print:max-h-[850px]"
                />
              )}
            </div>
            
            {previewVoucher.narration && (
              <div className="px-5 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 text-sm print:border-black print:bg-white print:text-black">
                <span className="font-bold text-slate-700 dark:text-slate-300 print:text-black">Notes / Narration:</span> 
                <span className="text-slate-600 dark:text-slate-400 ml-2 print:text-black">{previewVoucher.narration}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-rose-600 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trash2 className="w-5 h-5" />
                <h3 className="text-sm font-black uppercase tracking-wider">
                  {lang === 'gu' ? 'દસ્તાવેજ કાઢી નાખો' : 'Delete Document'}
                </h3>
              </div>
              <button
                onClick={() => setDeleteTarget(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-slate-50 dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 text-slate-500 font-mono text-[11px]">
                  <Calendar className="w-3 h-3" />
                  <span>{formatDate(deleteTarget.date)}</span>
                  <span>•</span>
                  <span>{deleteTarget.serialRef}</span>
                </div>
                <p className="font-bold text-slate-900 dark:text-white text-sm">
                  {deleteTarget.voucherName || 'Attachment Document'}
                </p>
                <div className="flex justify-between items-center text-slate-600 dark:text-slate-400 text-xs pt-1 border-t border-slate-200 dark:border-slate-700">
                  <span>{deleteTarget.partyName || deleteTarget.category}</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {formatCurrency(deleteTarget.amount)}
                  </span>
                </div>
              </div>

              {/* Deletion Scope Radio Options */}
              <div className="space-y-2 pt-1 text-xs">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                  Select Deletion Scope
                </label>
                <div
                  onClick={() => setDeleteMode('ATTACHMENT_ONLY')}
                  className={`p-3 rounded-xl border cursor-pointer transition flex items-start gap-2.5 ${
                    deleteMode === 'ATTACHMENT_ONLY'
                      ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    checked={deleteMode === 'ATTACHMENT_ONLY'}
                    onChange={() => setDeleteMode('ATTACHMENT_ONLY')}
                    className="mt-0.5 text-indigo-600"
                  />
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {lang === 'gu' ? 'માત્ર દસ્તાવેજ ફાઇલ હટાવો' : 'Remove Document File from Vault'}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {lang === 'gu'
                        ? 'દસ્તાવેજ વૉલ્ટમાંથી હટી જશે, પરંતુ નાણાકીય લેજર રેકોર્ડ સુરક્ષિત રહેશે.'
                        : 'Removes the document attachment from vault, but keeps the financial ledger entry intact.'}
                    </p>
                  </div>
                </div>

                {onDeleteTransaction && (
                  <div
                    onClick={() => setDeleteMode('ENTIRE_RECORD')}
                    className={`p-3 rounded-xl border cursor-pointer transition flex items-start gap-2.5 ${
                      deleteMode === 'ENTIRE_RECORD'
                        ? 'border-rose-500 bg-rose-50/50 dark:bg-rose-950/30'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      checked={deleteMode === 'ENTIRE_RECORD'}
                      onChange={() => setDeleteMode('ENTIRE_RECORD')}
                      className="mt-0.5 text-rose-600"
                    />
                    <div>
                      <p className="font-bold text-rose-600 dark:text-rose-400">
                        {lang === 'gu' ? 'આખો લેજર રેકોર્ડ અને દસ્તાવેજ કાઢી નાખો' : 'Delete Entire Ledger Record & Document'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {lang === 'gu'
                          ? 'કાયમ માટે નાણાકીય વ્યવહાર અને દસ્તાવેજ બંને કાઢી નાખશે.'
                          : 'Permanently deletes both the financial transaction and the attached document.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Master PIN Protection if isPinLocked */}
              {settings.isPinLocked && (
                <div className="space-y-1 pt-2">
                  <label className="text-[10px] font-black uppercase text-slate-500">
                    Master PIN Required
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(e.target.value);
                      setPinError(false);
                    }}
                    placeholder="Enter Master PIN"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-center text-sm font-mono tracking-widest"
                  />
                  {pinError && (
                    <p className="text-[10px] text-rose-500 font-bold">Incorrect PIN. Try again.</p>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={executeDelete}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider rounded-xl transition shadow-md shadow-rose-950/20 active:scale-95 flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {deleteMode === 'ENTIRE_RECORD' ? 'Delete Record & Document' : 'Delete Document'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
