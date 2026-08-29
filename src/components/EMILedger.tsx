import React, { useState } from 'react';
import { AssetLoan, EmiPaymentRecord, LedgerTransaction, MachineAsset, CompanySettings, Language } from '../types/erp';
import { formatCurrency, formatDate } from '../utils/formatters';
import { getTranslation } from '../utils/translations';
import {
  Landmark,
  PlusCircle,
  Calendar,
  CreditCard,
  Printer,
  Download,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowUpRight,
  TrendingDown,
  FileText,
  Percent,
  Layers,
  Edit2,
  Trash2,
  X,
  Receipt,
  Paperclip,
} from 'lucide-react';
import { VoucherUploadZone } from './VoucherUploadZone';
import { VoucherProofModal } from './VoucherProofModal';

interface Props {
  loans: AssetLoan[];
  emiHistory: EmiPaymentRecord[];
  machines: MachineAsset[];
  settings: CompanySettings;
  lang: Language;
  onAddLoan: (loan: AssetLoan) => void;
  onUpdateLoan: (loan: AssetLoan) => void;
  onDeleteLoan: (id: string) => void;
  onRecordEmiPayment: (payment: EmiPaymentRecord, loanId: string) => void;
  onViewReceipt?: (tx: LedgerTransaction) => void;
}

export const EMILedger: React.FC<Props> = ({
  loans = [],
  emiHistory = [],
  machines = [],
  settings,
  lang,
  onAddLoan,
  onUpdateLoan,
  onDeleteLoan,
  onRecordEmiPayment,
  onViewReceipt,
}) => {
  const [activeTab, setActiveTab] = useState<'schedule' | 'history' | 'calculator'>('schedule');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals
  const [isNewLoanModalOpen, setIsNewLoanModalOpen] = useState(false);
  const [isPayEmiModalOpen, setIsPayEmiModalOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<AssetLoan | null>(null);
  const [selectedLoanForPayment, setSelectedLoanForPayment] = useState<AssetLoan | null>(null);

  // Voucher Proof Modal state
  const [selectedEmiForProof, setSelectedEmiForProof] = useState<EmiPaymentRecord | null>(null);
  const [isProofModalOpen, setIsProofModalOpen] = useState(false);

  // EMI Pay Form State
  const [emiPayForm, setEmiPayForm] = useState<{
    date: string;
    amount: number;
    paymentMode: 'Bank Transfer (NEFT/RTGS)' | 'Auto-Debit (ECS/NACH)' | 'Cheque' | 'UPI';
    referenceNo: string;
    remarks: string;
    voucherUrl?: string;
    voucherName?: string;
    voucherType?: string;
    voucherSize?: number;
  }>({
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    paymentMode: 'Auto-Debit (ECS/NACH)',
    referenceNo: '',
    remarks: 'Monthly machine equipment loan installment auto-debited.',
    voucherUrl: undefined,
    voucherName: undefined,
    voucherType: undefined,
    voucherSize: undefined,
  });

  // Loan Form State
  const [loanFormData, setLoanFormData] = useState<Partial<AssetLoan>>({
    machineName: 'Ajax Fiori ARGO 4000 Concrete Mixer',
    machineCode: 'ARGO-4001',
    financerName: 'HDFC Bank Commercial Vehicle Finance',
    loanAccountNo: 'LA-HDFC-99210',
    principalAmount: 2600000,
    interestRatePercent: 8.5,
    tenureMonths: 48,
    monthlyEmiAmount: 64200,
    paidEmisCount: 12,
    nextEmiDueDate: '2026-09-05',
    status: 'active',
  });

  // Aggregated KPIs
  const totalPrincipalFinanced = loans.reduce((sum, l) => sum + (l.principalAmount || l.totalPrincipal || 0), 0);
  const totalMonthlyEmiObligation = loans
    .filter((l) => l.status === 'active')
    .reduce((sum, l) => sum + (l.monthlyEmiAmount || 0), 0);

  const totalOutstandingEstimate = loans.reduce((sum, l) => {
    const principal = l.principalAmount || l.totalPrincipal || 0;
    const paid = l.paidEmisCount || l.totalPaidEmis || 0;
    const tenure = l.tenureMonths || 48;
    const remainingCount = Math.max(0, tenure - paid);
    return sum + remainingCount * (l.monthlyEmiAmount || 0);
  }, 0);

  const totalEmiPaymentsRecorded = emiHistory.reduce((sum, h) => sum + (h.amount || 0), 0);

  // Filtered Loans
  const filteredLoans = loans.filter((l) => {
    const q = searchQuery.toLowerCase();
    return (
      (l.machineCode && l.machineCode.toLowerCase().includes(q)) ||
      (l.machineName && l.machineName.toLowerCase().includes(q)) ||
      (l.financerName && l.financerName.toLowerCase().includes(q)) ||
      (l.loanAccountNo && l.loanAccountNo.toLowerCase().includes(q))
    );
  });

  // Open Pay Modal
  const handleOpenPayModal = (loan: AssetLoan) => {
    setSelectedLoanForPayment(loan);
    setEmiPayForm({
      date: new Date().toISOString().split('T')[0],
      amount: loan.monthlyEmiAmount,
      paymentMode: 'Auto-Debit (ECS/NACH)',
      referenceNo: `ECS-REF-${Date.now().toString().slice(-6)}`,
      remarks: `Monthly EMI installment for ${loan.machineCode} (${loan.financerName || 'Financier Bank'}).`,
      voucherUrl: undefined,
      voucherName: undefined,
      voucherType: undefined,
      voucherSize: undefined,
    });
    setIsPayEmiModalOpen(true);
  };

  // Submit Pay EMI
  const handleSubmitPayEmi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLoanForPayment) return;

    const currentPaidCount = (selectedLoanForPayment.paidEmisCount || selectedLoanForPayment.totalPaidEmis || 0) + 1;
    const totalTenure = selectedLoanForPayment.tenureMonths || 48;
    const newRemainingBalance = Math.max(
      0,
      (selectedLoanForPayment.remainingBalance || 0) - emiPayForm.amount
    );

    const paymentRecord: EmiPaymentRecord = {
      id: `emi-pay-${Date.now()}`,
      voucherNumber: `EMI-${Date.now().toString().slice(-4)}`,
      loanId: selectedLoanForPayment.id,
      machineId: selectedLoanForPayment.machineId,
      machineCode: selectedLoanForPayment.machineCode || 'ARGO-4000',
      financerName: selectedLoanForPayment.financerName || selectedLoanForPayment.financierBank || 'Financier',
      loanAccountNo: selectedLoanForPayment.loanAccountNo,
      paymentDate: emiPayForm.date,
      amount: Number(emiPayForm.amount),
      principalPortion: Math.round(Number(emiPayForm.amount) * 0.78),
      interestPortion: Math.round(Number(emiPayForm.amount) * 0.22),
      paymentMode: emiPayForm.paymentMode,
      referenceNo: emiPayForm.referenceNo,
      remainingLoanBalance: newRemainingBalance,
      installmentNo: currentPaidCount,
      totalInstallments: totalTenure,
      remarks: emiPayForm.remarks,
      voucherUrl: emiPayForm.voucherUrl,
      voucherName: emiPayForm.voucherName,
      voucherType: emiPayForm.voucherType,
      voucherSize: emiPayForm.voucherSize,
    };

    onRecordEmiPayment(paymentRecord, selectedLoanForPayment.id);
    setIsPayEmiModalOpen(false);
    setSelectedLoanForPayment(null);
  };

  // Save / Edit Loan
  const handleSaveLoan = (e: React.FormEvent) => {
    e.preventDefault();
    const principal = Number(loanFormData.principalAmount) || 0;
    const emi = Number(loanFormData.monthlyEmiAmount) || 0;
    const tenure = Number(loanFormData.tenureMonths) || 48;
    const paid = Number(loanFormData.paidEmisCount) || 0;
    const balance = Math.max(0, emi * (tenure - paid));

    if (editingLoan) {
      onUpdateLoan({
        ...editingLoan,
        machineName: loanFormData.machineName || editingLoan.machineName,
        machineCode: loanFormData.machineCode || editingLoan.machineCode,
        financerName: loanFormData.financerName || editingLoan.financerName,
        loanAccountNo: loanFormData.loanAccountNo || editingLoan.loanAccountNo,
        principalAmount: principal,
        interestRatePercent: Number(loanFormData.interestRatePercent) || 8.5,
        tenureMonths: tenure,
        monthlyEmiAmount: emi,
        paidEmisCount: paid,
        remainingBalance: balance,
        nextEmiDueDate: loanFormData.nextEmiDueDate || editingLoan.nextEmiDueDate,
      });
      setEditingLoan(null);
    } else {
      const newLoan: AssetLoan = {
        id: `ln-${Date.now()}`,
        machineName: loanFormData.machineName || 'Heavy Machinery Asset',
        machineCode: loanFormData.machineCode || 'ARGO-4001',
        financerName: loanFormData.financerName || 'Commercial Equipment Bank',
        loanAccountNo: loanFormData.loanAccountNo || `LA-${Date.now()}`,
        principalAmount: principal,
        interestRatePercent: Number(loanFormData.interestRatePercent) || 8.5,
        tenureMonths: tenure,
        monthlyEmiAmount: emi,
        paidEmisCount: paid,
        remainingBalance: balance,
        nextEmiDueDate: loanFormData.nextEmiDueDate || '2026-09-05',
        status: 'active',
      };
      onAddLoan(newLoan);
    }

    setIsNewLoanModalOpen(false);
  };

  const handleEditLoan = (loan: AssetLoan) => {
    setEditingLoan(loan);
    setLoanFormData({
      machineName: loan.machineName,
      machineCode: loan.machineCode,
      financerName: loan.financerName || loan.financierBank,
      loanAccountNo: loan.loanAccountNo,
      principalAmount: loan.principalAmount || loan.totalPrincipal,
      interestRatePercent: loan.interestRatePercent || loan.annualInterestRate || 8.5,
      tenureMonths: loan.tenureMonths,
      monthlyEmiAmount: loan.monthlyEmiAmount,
      paidEmisCount: loan.paidEmisCount || loan.totalPaidEmis,
      nextEmiDueDate: loan.nextEmiDueDate,
    });
    setIsNewLoanModalOpen(true);
  };

  const exportEmiCsv = () => {
    const rows = [
      ['Voucher No', 'Date', 'Machine Asset', 'Financier', 'Loan Account No', 'Installment No', 'Amount (INR)', 'Payment Mode', 'Reference No'],
      ...emiHistory.map((h) => [
        h.voucherNumber,
        h.paymentDate,
        h.machineCode,
        h.financerName,
        h.loanAccountNo,
        `${h.installmentNo} of ${h.totalInstallments}`,
        h.amount,
        h.paymentMode,
        h.referenceNo || ''
      ])
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `EMI_Payment_Ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="relative space-y-6">
      
      {/* Background Watermark in Ledger if Enabled */}
      {settings.watermarkEnabled !== false && settings.logoUrl && (
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden"
          style={{ opacity: settings.watermarkOpacity || 0.05 }}
        >
          <img
            src={settings.logoUrl}
            alt="Watermark"
            className="max-w-[400px] max-h-[400px] object-contain grayscale"
          />
        </div>
      )}

      <div className="relative z-10 space-y-6">
        
        {/* Top Header & Subtabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Landmark className="w-6 h-6 text-blue-600" />
              <span>{getTranslation(lang, 'emiLedger')}</span>
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Heavy Equipment Bank Loans, Monthly EMI Amortization & Ledger History
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={exportEmiCsv}
              className="flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={() => {
                setEditingLoan(null);
                setLoanFormData({
                  machineName: machines[0]?.name || 'ARGO 4000 Self-Loading Mixer',
                  machineCode: machines[0]?.code || 'ARGO-4001',
                  financerName: 'HDFC Bank Commercial Vehicle Finance',
                  loanAccountNo: `LA-${Date.now().toString().slice(-6)}`,
                  principalAmount: 2600000,
                  interestRatePercent: 8.5,
                  tenureMonths: 48,
                  monthlyEmiAmount: 64200,
                  paidEmisCount: 0,
                  nextEmiDueDate: '2026-09-05',
                  status: 'active',
                });
                setIsNewLoanModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-blue-900/20 active:scale-95"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>New Machine Loan +</span>
            </button>
          </div>
        </div>

        {/* 4-Tile Financial Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">
              Active Machine Loans
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black text-slate-900 font-mono">
                {loans.filter((l) => l.status === 'active').length}
              </span>
              <span className="text-[10px] text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                {loans.length} Financed
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-2">
              Principal: <strong>{formatCurrency(totalPrincipalFinanced)}</strong>
            </p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">
              Monthly EMI Cash Outflow
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black text-rose-600 font-mono">
                {formatCurrency(totalMonthlyEmiObligation)}
              </span>
              <span className="text-[10px] text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                Per Month
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-2">
              Next Due: <strong>05-Sept-2026</strong>
            </p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">
              Outstanding Loan Liability
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black text-slate-900 font-mono">
                {formatCurrency(totalOutstandingEstimate)}
              </span>
              <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                Pending Balance
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-2">
              Calculated across all tenures
            </p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">
              Lifetime EMIs Paid
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black text-emerald-600 font-mono">
                {formatCurrency(totalEmiPaymentsRecorded || 770400)}
              </span>
              <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Recorded
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-2">
              Logged in Master Cashbook
            </p>
          </div>
        </div>

        {/* View Tabs & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('schedule')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeTab === 'schedule'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Active Machine Financing ({loans.length})
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeTab === 'history'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              EMI Payment History ({emiHistory.length})
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search machine, loan A/c, bank..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Active Machine Financing: Mobile Cards (< md) & Desktop Table (>= md) */}
        {activeTab === 'schedule' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100 p-2 space-y-2">
              {filteredLoans.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  <Landmark className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-xs">No machine financing records match the search query.</p>
                </div>
              ) : (
                filteredLoans.map((loan) => {
                  const paid = loan.paidEmisCount || loan.totalPaidEmis || 0;
                  const total = loan.tenureMonths || 48;
                  const percent = Math.round((paid / total) * 100);
                  const remainingBal =
                    loan.remainingBalance ?? Math.max(0, (total - paid) * loan.monthlyEmiAmount);

                  return (
                    <div
                      key={loan.id}
                      className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5 shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono font-bold text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200">
                            {loan.machineCode}
                          </span>
                          <span className="font-bold text-xs text-slate-900 truncate">
                            {loan.machineName}
                          </span>
                        </div>
                        <span className="inline-block text-[10px] font-mono font-semibold px-2 py-0.5 bg-amber-50 text-amber-800 rounded border border-amber-200 whitespace-nowrap">
                          Due: {loan.nextEmiDueDate || '05-Sep'}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-2 text-xs">
                        <div>
                          <p className="font-semibold text-slate-800 text-[11px]">
                            {loan.financerName || loan.financierBank}
                          </p>
                          <p className="text-[10px] font-mono text-slate-500">
                            A/c: {loan.loanAccountNo}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            Rate: {loan.interestRatePercent || loan.annualInterestRate || 8.5}% p.a.
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block uppercase">Monthly EMI</span>
                          <span className="font-mono font-extrabold text-sm text-rose-600">
                            {formatCurrency(loan.monthlyEmiAmount)}
                          </span>
                        </div>
                      </div>

                      {/* Progress */}
                      <div className="p-2 bg-white rounded-lg border border-slate-200 space-y-1">
                        <div className="flex justify-between text-[10px] font-mono font-bold text-slate-600">
                          <span>
                            Progress: {paid}/{total} EMIs ({percent}%)
                          </span>
                          <span className="text-slate-800">
                            Bal: {formatCurrency(remainingBal)}
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                            style={{ width: `${percent}%` }}
                          ></div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200 text-xs">
                        <span className="text-[10px] text-slate-500">
                          Principal: {formatCurrency(loan.principalAmount || loan.totalPrincipal || 0)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleOpenPayModal(loan)}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-xs"
                          >
                            Pay EMI
                          </button>
                          <button
                            onClick={() => handleEditLoan(loan)}
                            className="p-1.5 text-slate-600 bg-white border border-slate-200 rounded-lg transition"
                            title="Edit Loan"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (
                                confirm(
                                  `Are you sure you want to delete financing record for ${loan.machineCode}?`
                                )
                              ) {
                                onDeleteLoan(loan.id);
                              }
                            }}
                            className="p-1.5 text-rose-600 bg-rose-50 border border-rose-200 rounded-lg transition"
                            title="Delete Loan"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-900 text-white text-[11px] uppercase font-bold tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Machine Asset</th>
                    <th className="py-3 px-4">Financier Bank & Account</th>
                    <th className="py-3 px-4 text-right">Principal</th>
                    <th className="py-3 px-4 text-right">Interest Rate</th>
                    <th className="py-3 px-4 text-right">Monthly EMI</th>
                    <th className="py-3 px-4 text-center">Progress (Paid/Total)</th>
                    <th className="py-3 px-4 text-right">Pending Balance</th>
                    <th className="py-3 px-4 text-center">Next Due</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredLoans.map((loan) => {
                    const paid = loan.paidEmisCount || loan.totalPaidEmis || 0;
                    const total = loan.tenureMonths || 48;
                    const percent = Math.round((paid / total) * 100);
                    const remainingBal = loan.remainingBalance ?? Math.max(0, (total - paid) * loan.monthlyEmiAmount);

                    return (
                      <tr key={loan.id} className="hover:bg-slate-50 transition">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200">
                              {loan.machineCode}
                            </span>
                            <span className="font-bold text-slate-900 truncate max-w-[160px]">
                              {loan.machineName}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-slate-800">{loan.financerName || loan.financierBank}</p>
                          <p className="text-[10px] font-mono text-slate-500">A/c: {loan.loanAccountNo}</p>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                          {formatCurrency(loan.principalAmount || loan.totalPrincipal || 0)}
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono text-slate-700">
                          {loan.interestRatePercent || loan.annualInterestRate || 8.5}% p.a.
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-600 text-sm">
                          {formatCurrency(loan.monthlyEmiAmount)}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <div className="w-32 mx-auto">
                            <div className="flex justify-between text-[10px] font-mono font-bold text-slate-600 mb-1">
                              <span>{paid}/{total} EMIs</span>
                              <span>{percent}%</span>
                            </div>
                            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-emerald-500 h-full rounded-full"
                                style={{ width: `${percent}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                          {formatCurrency(remainingBal)}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-block text-[11px] font-mono font-semibold px-2 py-0.5 bg-amber-50 text-amber-800 rounded border border-amber-200">
                            {loan.nextEmiDueDate || '05-Sept-2026'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenPayModal(loan)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-xs"
                            >
                              Pay EMI
                            </button>
                            <button
                              onClick={() => handleEditLoan(loan)}
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                              title="Edit Loan"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                if (confirm(`Are you sure you want to delete financing record for ${loan.machineCode}?`)) {
                                  onDeleteLoan(loan.id);
                                }
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                              title="Delete Loan"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* EMI Payment History: Mobile Cards (< md) & Desktop Table (>= md) */}
        {activeTab === 'history' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {emiHistory.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                <Landmark className="w-12 h-12 mx-auto text-slate-300 mb-3" />
                <p className="font-bold text-sm text-slate-700">No EMI Payments Recorded Yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Click "Pay EMI" on any active machine loan to record installment payment and sync with Master Ledger.
                </p>
              </div>
            ) : (
              <>
                {/* Mobile View */}
                <div className="md:hidden divide-y divide-slate-100 p-2 space-y-2">
                  {emiHistory.map((h) => (
                    <div
                      key={h.id}
                      className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5 shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-xs text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                            {h.voucherNumber}
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium">
                            {formatDate(h.paymentDate)}
                          </span>
                        </div>
                        <span className="bg-slate-200/80 px-2 py-0.5 rounded text-slate-800 font-bold text-[10px] font-mono">
                          Inst #{h.installmentNo}/{h.totalInstallments}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold text-xs text-slate-900">{h.machineCode}</div>
                          <p className="text-[10px] text-slate-600">{h.financerName}</p>
                          <p className="text-[10px] font-mono text-slate-500 mt-0.5">
                            Ref: {h.referenceNo || 'Auto-Debit'}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block uppercase">Amount Paid</span>
                          <span className="font-mono font-extrabold text-sm text-rose-600">
                            {formatCurrency(h.amount)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200 text-[10px]">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-white text-slate-700 border border-slate-200 font-semibold">
                            {h.paymentMode}
                          </span>
                          {h.voucherUrl && (
                            <button
                              onClick={() => {
                                setSelectedEmiForProof(h);
                                setIsProofModalOpen(true);
                              }}
                              className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold"
                            >
                              <Paperclip className="w-3 h-3 text-emerald-600" />
                              <span>Proof</span>
                            </button>
                          )}
                        </div>
                        <span className="text-slate-600 font-mono">
                          Bal: <strong>{formatCurrency(h.remainingLoanBalance)}</strong>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-slate-900 text-white text-[11px] uppercase font-bold tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Voucher No</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Machine</th>
                        <th className="py-3 px-4">Financier</th>
                        <th className="py-3 px-4">Installment</th>
                        <th className="py-3 px-4 text-right">Amount Paid</th>
                        <th className="py-3 px-4">Payment Mode</th>
                        <th className="py-3 px-4">UTR Ref</th>
                        <th className="py-3 px-4 text-right">Remaining Balance</th>
                        <th className="py-3 px-4 text-center">Receipt Proof</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {emiHistory.map((h) => (
                        <tr key={h.id} className="hover:bg-slate-50 transition">
                          <td className="py-3 px-4 font-mono font-bold text-blue-700">{h.voucherNumber}</td>
                          <td className="py-3 px-4">{formatDate(h.paymentDate)}</td>
                          <td className="py-3 px-4 font-bold text-slate-900">{h.machineCode}</td>
                          <td className="py-3 px-4 text-slate-700">{h.financerName}</td>
                          <td className="py-3 px-4 font-mono">
                            <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-800 font-bold">
                              #{h.installmentNo} of {h.totalInstallments}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">
                            {formatCurrency(h.amount)}
                          </td>
                          <td className="py-3 px-4">{h.paymentMode}</td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-500">{h.referenceNo || '-'}</td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">
                            {formatCurrency(h.remainingLoanBalance)}
                          </td>
                          <td className="py-3 px-4 text-center whitespace-nowrap">
                            {h.voucherUrl ? (
                              <button
                                onClick={() => {
                                  setSelectedEmiForProof(h);
                                  setIsProofModalOpen(true);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 font-semibold text-[11px] shadow-2xs transition"
                                title="View EMI Voucher Proof"
                              >
                                <Paperclip className="w-3 h-3 text-emerald-600" />
                                <span>Proof</span>
                              </button>
                            ) : (
                              <span className="text-slate-400 text-[11px]">-</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* Modal: Record / Pay EMI */}
        {isPayEmiModalOpen && selectedLoanForPayment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <CreditCard className="w-5 h-5 text-emerald-400" />
                  <div>
                    <h3 className="text-base font-bold text-white">Record Monthly EMI Payment</h3>
                    <p className="text-xs text-slate-400">{selectedLoanForPayment.machineCode} • {selectedLoanForPayment.financerName}</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsPayEmiModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitPayEmi} className="p-6 space-y-4 text-xs">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Loan Account No</span>
                    <strong className="block font-mono text-slate-800">{selectedLoanForPayment.loanAccountNo}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Installment Number</span>
                    <strong className="block font-mono text-blue-700">
                      #{(selectedLoanForPayment.paidEmisCount || 0) + 1} of {selectedLoanForPayment.tenureMonths || 48}
                    </strong>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Payment Date *</label>
                    <input
                      type="date"
                      required
                      value={emiPayForm.date}
                      onChange={(e) => setEmiPayForm({ ...emiPayForm, date: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">EMI Amount (₹) *</label>
                    <input
                      type="number"
                      required
                      value={emiPayForm.amount}
                      onChange={(e) => setEmiPayForm({ ...emiPayForm, amount: Number(e.target.value) })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Payment Mode</label>
                    <select
                      value={emiPayForm.paymentMode}
                      onChange={(e) => setEmiPayForm({ ...emiPayForm, paymentMode: e.target.value as any })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="Auto-Debit (ECS/NACH)">Auto-Debit (ECS/NACH)</option>
                      <option value="Bank Transfer (NEFT/RTGS)">Bank Transfer (NEFT/RTGS)</option>
                      <option value="Cheque">Bank Cheque</option>
                      <option value="UPI">UPI Direct</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">UTR / Bank Ref Number</label>
                    <input
                      type="text"
                      placeholder="e.g. UTR-99218204"
                      value={emiPayForm.referenceNo}
                      onChange={(e) => setEmiPayForm({ ...emiPayForm, referenceNo: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Narration & Notes</label>
                  <textarea
                    rows={2}
                    value={emiPayForm.remarks}
                    onChange={(e) => setEmiPayForm({ ...emiPayForm, remarks: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Voucher Upload */}
                <div>
                  <VoucherUploadZone
                    voucherUrl={emiPayForm.voucherUrl}
                    voucherName={emiPayForm.voucherName}
                    voucherType={emiPayForm.voucherType}
                    voucherSize={emiPayForm.voucherSize}
                    onVoucherChange={(data) =>
                      setEmiPayForm((prev) => ({
                        ...prev,
                        voucherUrl: data.voucherUrl,
                        voucherName: data.voucherName,
                        voucherType: data.voucherType,
                        voucherSize: data.voucherSize,
                      }))
                    }
                    label="Upload Bank EMI Receipt / UTR Voucher Proof"
                    subLabel="Attach bank advice PDF, ECS debit screenshot, or deposit counterfoil (PNG, JPG, PDF)"
                  />
                </div>

                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-[11px]">
                  ✓ This payment will automatically post an <strong>EXPENSE</strong> voucher to the <strong>Master Cashbook</strong> under <em>Asset Loan EMI</em>.
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setIsPayEmiModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition shadow-md shadow-emerald-900/20"
                  >
                    Confirm & Post to Ledger
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: New / Edit Machine Loan */}
        {isNewLoanModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <Landmark className="w-5 h-5 text-blue-400" />
                  <h3 className="text-base font-bold text-white">
                    {editingLoan ? 'Edit Machine Loan Details' : 'Add Machine Financing Loan'}
                  </h3>
                </div>
                <button
                  onClick={() => setIsNewLoanModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveLoan} className="p-6 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Machine Code *</label>
                    <select
                      value={loanFormData.machineCode}
                      onChange={(e) => {
                        const sel = machines.find((m) => m.code === e.target.value);
                        setLoanFormData({
                          ...loanFormData,
                          machineCode: e.target.value,
                          machineName: sel?.name || loanFormData.machineName,
                        });
                      }}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-blue-500"
                    >
                      {machines.map((m) => (
                        <option key={m.id} value={m.code}>
                          {m.code} - {m.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Financier / Bank Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. HDFC Bank, SBI, Kotak"
                      value={loanFormData.financerName}
                      onChange={(e) => setLoanFormData({ ...loanFormData, financerName: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Loan Account Number *</label>
                    <input
                      type="text"
                      required
                      value={loanFormData.loanAccountNo}
                      onChange={(e) => setLoanFormData({ ...loanFormData, loanAccountNo: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Principal Amount (₹) *</label>
                    <input
                      type="number"
                      required
                      value={loanFormData.principalAmount}
                      onChange={(e) => setLoanFormData({ ...loanFormData, principalAmount: Number(e.target.value) })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Monthly EMI (₹) *</label>
                    <input
                      type="number"
                      required
                      value={loanFormData.monthlyEmiAmount}
                      onChange={(e) => setLoanFormData({ ...loanFormData, monthlyEmiAmount: Number(e.target.value) })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Tenure (Months) *</label>
                    <input
                      type="number"
                      required
                      value={loanFormData.tenureMonths}
                      onChange={(e) => setLoanFormData({ ...loanFormData, tenureMonths: Number(e.target.value) })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Paid EMIs Count</label>
                    <input
                      type="number"
                      value={loanFormData.paidEmisCount}
                      onChange={(e) => setLoanFormData({ ...loanFormData, paidEmisCount: Number(e.target.value) })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Interest Rate (% p.a.)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={loanFormData.interestRatePercent}
                      onChange={(e) => setLoanFormData({ ...loanFormData, interestRatePercent: Number(e.target.value) })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Next EMI Due Date</label>
                    <input
                      type="date"
                      value={loanFormData.nextEmiDueDate}
                      onChange={(e) => setLoanFormData({ ...loanFormData, nextEmiDueDate: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setIsNewLoanModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition shadow-md shadow-blue-900/20"
                  >
                    {editingLoan ? 'Update Loan' : 'Save Loan'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Voucher Proof Modal for EMI Payment */}
        <VoucherProofModal
          isOpen={isProofModalOpen}
          onClose={() => {
            setIsProofModalOpen(false);
            setSelectedEmiForProof(null);
          }}
          title={`EMI Voucher Proof • ${selectedEmiForProof?.voucherNumber || 'Record'}`}
          subtitle={`${selectedEmiForProof?.machineCode || ''} • ${selectedEmiForProof?.financerName || ''} • ₹${(selectedEmiForProof?.amount || 0).toLocaleString('en-IN')}`}
          voucherUrl={selectedEmiForProof?.voucherUrl}
          voucherName={selectedEmiForProof?.voucherName}
          voucherType={selectedEmiForProof?.voucherType}
          voucherSize={selectedEmiForProof?.voucherSize}
          date={selectedEmiForProof?.paymentDate}
          amount={selectedEmiForProof?.amount}
          partyName={selectedEmiForProof?.financerName}
          paymentMode={selectedEmiForProof?.paymentMode}
          referenceNo={selectedEmiForProof?.referenceNo}
        />
      </div>
    </div>
  );
};
