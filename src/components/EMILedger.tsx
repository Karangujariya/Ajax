import React, { useState, useMemo } from 'react';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';
import { AssetLoan, EmiPaymentRecord, LedgerTransaction, MachineAsset, CompanySettings, Language } from '../types/erp';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  calculateMonthlyEmi,
  calculateMonthlyInterest,
  calculateEmiPortions,
  generateAmortizationSchedule,
  getLoanCalculationSummary,
  AmortizationRow
} from '../utils/loanCalculations';
import {
  Landmark,
  PlusCircle,
  Calendar,
  CreditCard,
  Download,
  Search,
  CheckCircle2,
  Clock,
  FileText,
  Percent,
  Edit2,
  Trash2,
  X,
  Paperclip,
  Calculator,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  TrendingDown,
  Sparkles,
  Layers,
  ArrowRight,
  Filter,
  Share2,
} from 'lucide-react';
import { VoucherUploadZone } from './VoucherUploadZone';
import { VoucherProofModal } from './VoucherProofModal';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { LoanAmortizationAndForeclosureModal } from './LoanAmortizationAndForeclosureModal';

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
  onUpdateEmiPayment?: (payment: EmiPaymentRecord) => void;
  onApproveEmiPayment?: (paymentId: string) => void;
  onDeleteEmiPayment?: (paymentId: string) => void;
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
  onUpdateEmiPayment,
  onApproveEmiPayment,
  onDeleteEmiPayment,
  onViewReceipt,
}) => {
  const [activeTab, setActiveTab] = useState<'schedule' | 'history' | 'calculator'>('schedule');
  const [searchQuery, setSearchQuery] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'ALL' | 'DRAFTS' | 'POSTED'>('ALL');

  // Modals
  const [isNewLoanModalOpen, setIsNewLoanModalOpen] = useState(false);
  const [isPayEmiModalOpen, setIsPayEmiModalOpen] = useState(false);
  const [deleteLoanTarget, setDeleteLoanTarget] = useState<AssetLoan | null>(null);
  const [deleteEmiTarget, setDeleteEmiTarget] = useState<EmiPaymentRecord | null>(null);
  const [editingLoan, setEditingLoan] = useState<AssetLoan | null>(null);
  const [selectedLoanForPayment, setSelectedLoanForPayment] = useState<AssetLoan | null>(null);

  // Edit Draft Repayment Modal
  const [editingDraftPayment, setEditingDraftPayment] = useState<EmiPaymentRecord | null>(null);

  // Voucher Proof Modal state
  const [selectedEmiForProof, setSelectedEmiForProof] = useState<EmiPaymentRecord | null>(null);
  const [isProofModalOpen, setIsProofModalOpen] = useState(false);

  // Amortization Schedule & Prepayment Simulator Modal State
  const [selectedLoanForSchedule, setSelectedLoanForSchedule] = useState<AssetLoan | null>(null);
  const [simulatorPrepayment, setSimulatorPrepayment] = useState<number>(200000);
  const [simulatorStrategy, setSimulatorStrategy] = useState<'reduce_tenure' | 'reduce_emi'>('reduce_tenure');
  const [simulatorAtMonth, setSimulatorAtMonth] = useState<number>(12);
  const [scheduleModalTab, setScheduleModalTab] = useState<'table' | 'simulator'>('table');

  // Pay EMI Form State (Supports Saving as Draft, Late Fee / NACH Penalty, and Bank Receipt Attachment)
  const [emiPayForm, setEmiPayForm] = useState<{
    date: string;
    amount: number;
    lateFee: number;
    paymentMode: 'Bank Transfer (NEFT/RTGS)' | 'Auto-Debit (ECS/NACH)' | 'Cheque' | 'UPI';
    referenceNo: string;
    remarks: string;
    saveAsDraft: boolean;
    voucherUrl?: string;
    voucherName?: string;
    voucherType?: string;
    voucherSize?: number;
  }>({
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    lateFee: 0,
    paymentMode: 'Auto-Debit (ECS/NACH)',
    referenceNo: '',
    remarks: 'Monthly machine equipment loan installment.',
    saveAsDraft: true,
    voucherUrl: undefined,
    voucherName: undefined,
    voucherType: undefined,
    voucherSize: undefined,
  });

  // Loan Form State (Allows Modifying Loan Amounts & Parameters)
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

  // Automated Calculator Workbench State
  const [calculatorLoanId, setCalculatorLoanId] = useState<string>(loans[0]?.id || 'custom');
  const [calcPrincipal, setCalcPrincipal] = useState<number>(loans[0]?.principalAmount || loans[0]?.totalPrincipal || 2600000);
  const [calcRate, setCalcRate] = useState<number>(loans[0]?.interestRatePercent || loans[0]?.annualInterestRate || 8.5);
  const [calcTenure, setCalcTenure] = useState<number>(loans[0]?.tenureMonths || 48);
  const [calcMethod, setCalcMethod] = useState<'reducing' | 'flat'>('reducing');

  // Aggregated KPIs
  const totalPrincipalFinanced = loans.reduce(
    (sum, l) => sum + (l.principalAmount || l.totalPrincipal || 0),
    0
  );
  const totalMonthlyEmiObligation = loans
    .filter((l) => l.status === 'active')
    .reduce((sum, l) => sum + (l.monthlyEmiAmount || 0), 0);

  const totalOutstandingEstimate = loans.reduce((sum, l) => {
    return sum + (l.remainingBalance ?? ((l.tenureMonths || 48) - (l.paidEmisCount || 0)) * (l.monthlyEmiAmount || 0));
  }, 0);

  // Total current month interest accrual across active fleet loans
  const totalMonthlyInterestAccrual = loans
    .filter((l) => l.status === 'active')
    .reduce((sum, l) => {
      const bal = l.remainingBalance ?? (l.principalAmount || l.totalPrincipal || 0);
      const rate = l.interestRatePercent ?? l.annualInterestRate ?? 8.5;
      return sum + calculateMonthlyInterest(bal, rate);
    }, 0);

  // Draft vs Posted count
  const draftCount = emiHistory.filter((h) => h.status === 'DRAFT').length;
  const postedCount = emiHistory.filter((h) => h.status !== 'DRAFT').length;

  // Automated Overdue & Upcoming Impending EMI Radar
  const upcomingAndOverdueAlerts = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return loans
      .filter((l) => l.status === 'active' && (l.remainingBalance == null || l.remainingBalance > 0))
      .map((l) => {
        const dueDateStr = l.nextEmiDueDate || '2026-09-05';
        const dueDate = new Date(dueDateStr);
        dueDate.setHours(0, 0, 0, 0);
        const diffTime = dueDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        const isOverdue = diffDays < 0;
        const isDueSoon = diffDays >= 0 && diffDays <= 7;

        return {
          loan: l,
          dueDateStr,
          diffDays,
          isOverdue,
          isDueSoon,
          daysOverdue: Math.abs(diffDays),
          daysRemaining: diffDays,
        };
      })
      .filter((a) => a.isOverdue || a.isDueSoon)
      .sort((a, b) => a.diffDays - b.diffDays);
  }, [loans]);

  const handleSendEmiDueWhatsApp = (alert: { loan: AssetLoan; dueDateStr: string; diffDays: number; isOverdue: boolean }) => {
    const l = alert.loan;
    const statusLabel = alert.isOverdue
      ? `🚨 *OVERDUE by ${alert.diffDays === 0 ? 'TODAY' : `${Math.abs(alert.diffDays)} DAYS`}*`
      : `⚠️ *Due ${alert.diffDays === 0 ? 'TODAY' : `in ${alert.diffDays} Days`}*`;

    const text = `🏦 *${settings.companyName || 'ADRINO CONSTRUCTIONS'} - EMI INSTALLMENT NOTICE*\n` +
      `${statusLabel}\n` +
      `-----------------------------------\n` +
      `• *Asset Code:* ${l.machineCode} (${l.machineName || 'Heavy Equipment'})\n` +
      `• *Financier Bank:* ${l.financerName || 'Bank'}\n` +
      `• *Loan Account No:* ${l.loanAccountNo}\n` +
      `• *Due Date:* ${formatDate(alert.dueDateStr)}\n` +
      `• *Monthly EMI Amount:* ₹${(l.monthlyEmiAmount || 0).toLocaleString('en-IN')}\n` +
      `-----------------------------------\n` +
      `• *Bank Debit Account:* ${settings.bankName || 'Company Operating Bank'} (A/c: ${settings.bankAccountNo || 'XXXX'})\n` +
      `• *Bank IFSC:* ${settings.bankIfsc || 'XXXX'}\n\n` +
      `_Please maintain adequate ledger balance to prevent NACH bounce charges._`;

    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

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

  // Filtered Payment History
  const filteredEmiHistory = emiHistory.filter((h) => {
    if (historyFilter === 'DRAFTS' && h.status !== 'DRAFT') return false;
    if (historyFilter === 'POSTED' && h.status === 'DRAFT') return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (h.voucherNumber && h.voucherNumber.toLowerCase().includes(q)) ||
      (h.machineCode && h.machineCode.toLowerCase().includes(q)) ||
      (h.financerName && h.financerName.toLowerCase().includes(q)) ||
      (h.loanAccountNo && h.loanAccountNo.toLowerCase().includes(q)) ||
      (h.referenceNo && h.referenceNo.toLowerCase().includes(q))
    );
  });

  // Open Pay Modal
  const handleOpenPayModal = (loan: AssetLoan) => {
    setSelectedLoanForPayment(loan);
    setEmiPayForm({
      date: new Date().toISOString().split('T')[0],
      amount: loan.monthlyEmiAmount || 0,
      lateFee: 0,
      paymentMode: 'Auto-Debit (ECS/NACH)',
      referenceNo: `ECS-REF-${Date.now().toString().slice(-6)}`,
      remarks: `Monthly EMI installment for ${loan.machineCode} (${loan.financerName || 'Bank'}).`,
      saveAsDraft: true, // Initially saved as draft
      voucherUrl: undefined,
      voucherName: undefined,
      voucherType: undefined,
      voucherSize: undefined,
    });
    setIsPayEmiModalOpen(true);
  };

  // Submit Pay EMI (Can be Draft or Direct Post)
  const handleSubmitPayEmi = (e: React.FormEvent, forceStatus?: 'DRAFT' | 'APPROVED') => {
    e.preventDefault();
    if (!selectedLoanForPayment) return;

    const statusToUse = forceStatus || (emiPayForm.saveAsDraft ? 'DRAFT' : 'APPROVED');
    const baseAmount = Number(emiPayForm.amount) || 0;
    const lateFee = Number(emiPayForm.lateFee) || 0;
    const totalAmountPaid = baseAmount + lateFee;
    const balance = selectedLoanForPayment.remainingBalance ?? (selectedLoanForPayment.principalAmount || 0);
    const rate = selectedLoanForPayment.interestRatePercent ?? selectedLoanForPayment.annualInterestRate ?? 8.5;
    const { principalPortion, interestPortion } = calculateEmiPortions(balance, baseAmount, rate);

    const paymentRecord: EmiPaymentRecord = {
      id: `emi-${statusToUse === 'DRAFT' ? 'draft' : 'pay'}-${Date.now()}`,
      voucherNumber: `EMI-${statusToUse === 'DRAFT' ? 'DRAFT-' : ''}${Date.now().toString().slice(-4)}`,
      loanId: selectedLoanForPayment.id,
      machineId: selectedLoanForPayment.machineId,
      machineCode: selectedLoanForPayment.machineCode || 'ARGO-4000',
      financerName: selectedLoanForPayment.financerName || selectedLoanForPayment.financierBank || 'Financier',
      loanAccountNo: selectedLoanForPayment.loanAccountNo,
      paymentDate: emiPayForm.date,
      date: emiPayForm.date,
      amount: totalAmountPaid,
      principalPortion,
      interestPortion,
      principalComponent: principalPortion,
      interestComponent: interestPortion,
      paymentMode: emiPayForm.paymentMode,
      referenceNo: emiPayForm.referenceNo,
      bankRef: emiPayForm.referenceNo,
      remainingLoanBalance: Math.max(0, balance - (statusToUse === 'APPROVED' ? baseAmount : 0)),
      installmentNo: (selectedLoanForPayment.paidEmisCount || selectedLoanForPayment.totalPaidEmis || 0) + 1,
      totalInstallments: selectedLoanForPayment.tenureMonths || 48,
      status: statusToUse,
      remarks: lateFee > 0 ? `${emiPayForm.remarks} (Includes NACH Bounce / Late Fee: ₹${lateFee.toLocaleString('en-IN')})` : emiPayForm.remarks,
      voucherUrl: emiPayForm.voucherUrl,
      voucherName: emiPayForm.voucherName,
      voucherType: emiPayForm.voucherType,
      voucherSize: emiPayForm.voucherSize,
    };

    onRecordEmiPayment(paymentRecord, selectedLoanForPayment.id);
    setIsPayEmiModalOpen(false);
    setSelectedLoanForPayment(null);
  };

  // Submit Edit Draft Repayment
  const handleSaveEditDraftPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDraftPayment || !onUpdateEmiPayment) return;

    onUpdateEmiPayment(editingDraftPayment);
    setEditingDraftPayment(null);
  };

  // Automated live calculation inside loan modal
  const handleTriggerAutoCalculateEmi = () => {
    const p = Number(loanFormData.principalAmount) || 0;
    const r = Number(loanFormData.interestRatePercent) || 8.5;
    const t = Number(loanFormData.tenureMonths) || 48;
    const computedEmi = calculateMonthlyEmi(p, r, t, 'reducing');
    setLoanFormData((prev) => ({
      ...prev,
      monthlyEmiAmount: computedEmi,
    }));
  };

  // Save / Edit Loan Facility (Enables Modifying Loan Amounts)
  const handleSaveLoan = (e: React.FormEvent) => {
    e.preventDefault();
    const principal = Number(loanFormData.principalAmount) || 0;
    const emi = Number(loanFormData.monthlyEmiAmount) || 0;
    const tenure = Number(loanFormData.tenureMonths) || 48;
    const paid = Number(loanFormData.paidEmisCount) || 0;
    const balance = Math.max(0, (tenure - paid) * emi);

    if (editingLoan) {
      onUpdateLoan({
        ...editingLoan,
        machineName: loanFormData.machineName || editingLoan.machineName,
        machineCode: loanFormData.machineCode || editingLoan.machineCode,
        financerName: loanFormData.financerName || editingLoan.financerName,
        loanAccountNo: loanFormData.loanAccountNo || editingLoan.loanAccountNo,
        principalAmount: principal,
        totalPrincipal: principal,
        interestRatePercent: Number(loanFormData.interestRatePercent) || 8.5,
        annualInterestRate: Number(loanFormData.interestRatePercent) || 8.5,
        tenureMonths: tenure,
        monthlyEmiAmount: emi,
        paidEmisCount: paid,
        totalPaidEmis: paid,
        remainingBalance: balance,
        nextEmiDueDate: loanFormData.nextEmiDueDate || editingLoan.nextEmiDueDate,
        status: balance <= 0 ? 'closed' : 'active',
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
        totalPrincipal: principal,
        interestRatePercent: Number(loanFormData.interestRatePercent) || 8.5,
        annualInterestRate: Number(loanFormData.interestRatePercent) || 8.5,
        tenureMonths: tenure,
        monthlyEmiAmount: emi,
        paidEmisCount: paid,
        totalPaidEmis: paid,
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
      principalAmount: loan.principalAmount || loan.totalPrincipal || 0,
      interestRatePercent: loan.interestRatePercent || loan.annualInterestRate || 8.5,
      tenureMonths: loan.tenureMonths || 48,
      monthlyEmiAmount: loan.monthlyEmiAmount || 0,
      paidEmisCount: loan.paidEmisCount || loan.totalPaidEmis || 0,
      nextEmiDueDate: loan.nextEmiDueDate || '2026-09-05',
      status: loan.status || 'active',
    });
    setIsNewLoanModalOpen(true);
  };

  // Sync selected loan into calculator workbench
  const handleSelectLoanForCalculator = (loanId: string) => {
    setCalculatorLoanId(loanId);
    if (loanId === 'custom') return;
    const l = loans.find((item) => item.id === loanId);
    if (l) {
      setCalcPrincipal(l.principalAmount || l.totalPrincipal || 2600000);
      setCalcRate(l.interestRatePercent || l.annualInterestRate || 8.5);
      setCalcTenure(l.tenureMonths || 48);
    }
  };

  // Computed summary for calculator workbench
  const calcSummary = useMemo(() => {
    return getLoanCalculationSummary(calcPrincipal, calcRate, calcTenure, calcMethod);
  }, [calcPrincipal, calcRate, calcTenure, calcMethod]);

  // Computed amortization schedule
  const calcAmortizationRows: AmortizationRow[] = useMemo(() => {
    return generateAmortizationSchedule(calcPrincipal, calcRate, calcTenure, '2026-09-05', calcMethod);
  }, [calcPrincipal, calcRate, calcTenure, calcMethod]);

  const exportEmiCsv = () => {
    const rows = [
      ['Voucher No', 'Status', 'Date', 'Machine Asset', 'Financier', 'Loan Account No', 'Installment No', 'Amount (INR)', 'Principal Port.', 'Interest Port.', 'Payment Mode', 'Reference No'],
      ...emiHistory.map((h) => [
        h.voucherNumber || h.voucherNo || '',
        h.status || 'APPROVED',
        h.paymentDate || h.date || '',
        h.machineCode || '',
        h.financerName || '',
        h.loanAccountNo || '',
        `${h.installmentNo || 1} of ${h.totalInstallments || 48}`,
        h.amount || 0,
        h.principalPortion || h.principalComponent || 0,
        h.interestPortion || h.interestComponent || 0,
        h.paymentMode || '',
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

  const exportAmortizationCsv = () => {
    const rows = [
      ['Inst #', 'Due Date', 'Opening Balance', 'EMI Amount', 'Principal Portion', 'Interest Portion', 'Closing Balance'],
      ...calcAmortizationRows.map((r) => [
        r.installmentNo,
        r.dueDate,
        r.openingBalance,
        r.emiAmount,
        r.principalPortion,
        r.interestPortion,
        r.closingBalance,
      ])
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Amortization_Schedule_${calcPrincipal}_${calcRate}pct.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="relative space-y-4 max-w-5xl w-full min-w-0 mx-auto pb-10">
      {/* Background Watermark in Ledger if Enabled */}
      {settings.watermarkEnabled !== false && (
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden"
          style={{ opacity: settings.watermarkOpacity || 0.05 }}
        >
          <PrintableCompanyLogo
            logoUrl={settings.logoUrl}
            alt="Watermark"
            className="w-96 h-96 max-w-[400px] max-h-[400px] object-contain grayscale"
            fallbackVariant="badge"
          />
        </div>
      )}

      <div className="relative z-10 space-y-4">
        {/* 1. TOP HERO WIDGET: EQUIPMENT FINANCING & EMI TELEMETRY */}
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 p-6 sm:p-7 text-white shadow-xl shadow-orange-500/15">
          <div className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center pointer-events-none">
            <Landmark className="w-6 h-6 text-white" />
          </div>

          <div className="relative z-10 max-w-xl pr-12 sm:pr-0">
            <span className="text-[11px] font-black uppercase tracking-wider text-amber-100 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-200" />
              Equipment Financing, Automated Interest & Loan Amortization
            </span>

            <div className="flex flex-wrap items-baseline gap-2 sm:gap-3 my-2">
              <span className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
                {formatCurrency(totalMonthlyEmiObligation)}
              </span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
                Monthly EMI Obligation
              </span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-black/20 text-amber-100 backdrop-blur-sm font-mono">
                Interest: ~{formatCurrency(totalMonthlyInterestAccrual)}/mo
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-white/20 text-xs">
              <div>
                <p className="text-[10px] text-amber-100 uppercase font-black">Principal Financed</p>
                <p className="text-base font-bold font-mono text-white">{formatCurrency(totalPrincipalFinanced)}</p>
              </div>
              <div>
                <p className="text-[10px] text-amber-100 uppercase font-black">Pending Liability</p>
                <p className="text-base font-bold font-mono text-amber-200">{formatCurrency(totalOutstandingEstimate)}</p>
              </div>
              <div className="col-span-2 sm:col-span-1 flex items-center gap-2 justify-start sm:justify-end">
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
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition active:scale-95 shadow-md backdrop-blur-sm"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>+ New Loan</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* OVERDUE & UPCOMING DUE EMI RADAR BANNER */}
        {upcomingAndOverdueAlerts.length > 0 && (
          <div className="p-4 rounded-[2rem] bg-gradient-to-r from-rose-500/10 via-amber-500/10 to-slate-900 border border-amber-500/30 text-slate-800 dark:text-white space-y-3 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-500/20 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-xl bg-amber-500 text-white font-bold">
                  <AlertCircle className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                    <span>Automated EMI Due Radar & Impending Installments</span>
                    <span className="px-2 py-0.2 rounded-full bg-amber-500/20 text-amber-500 text-[10px] font-mono font-bold">
                      {upcomingAndOverdueAlerts.length} Action Items
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Active monitoring of machine bank debit dates to protect company credit rating and prevent NACH bounce charges.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {upcomingAndOverdueAlerts.map((alert) => (
                <div
                  key={alert.loan.id}
                  className={`p-3.5 rounded-2xl border transition flex flex-col justify-between space-y-2.5 ${
                    alert.isOverdue
                      ? 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-300 dark:border-rose-900/60 shadow-xs'
                      : 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-300 dark:border-amber-900/60 shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-xs px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                          {alert.loan.machineCode}
                        </span>
                        <strong className="text-xs text-slate-900 dark:text-white truncate max-w-[130px]">
                          {alert.loan.financerName || 'Financier'}
                        </strong>
                      </div>
                      <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                        A/c: {alert.loan.loanAccountNo}
                      </p>
                    </div>

                    <div className="text-right">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          alert.isOverdue
                            ? 'bg-rose-500 text-white animate-pulse'
                            : 'bg-amber-500 text-slate-950 font-bold'
                        }`}
                      >
                        {alert.isOverdue
                          ? `${alert.daysOverdue}D OVERDUE`
                          : alert.daysRemaining === 0
                          ? 'DUE TODAY'
                          : `DUE IN ${alert.daysRemaining}D`}
                      </span>
                      <div className="font-mono font-extrabold text-sm text-slate-900 dark:text-white mt-1">
                        {formatCurrency(alert.loan.monthlyEmiAmount || 0)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5 dark:border-white/10 text-xs">
                    <span className="text-[10px] text-slate-500 font-mono">
                      Due: {formatDate(alert.dueDateStr)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleSendEmiDueWhatsApp(alert)}
                        className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold transition flex items-center gap-1 shadow-xs"
                        title="Send WhatsApp Payment Notice to Accounts / Bank"
                      >
                        <Share2 className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </button>
                      <button
                        onClick={() => handleOpenPayModal(alert.loan)}
                        className="px-2.5 py-1 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-[11px] font-bold transition shadow-xs active:scale-95"
                      >
                        Repay
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. SUB TABS & CONTROLS PILL BAR (Schedule, History & Drafts, Automated Calculator) */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-slate-900 dark:bg-black p-2 rounded-[2rem] border border-slate-800">
          <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto scrollbar-none">
            <button
              onClick={() => setActiveTab('schedule')}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
                activeTab === 'schedule'
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>Machine Loans ({loans.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
                activeTab === 'history'
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Repayments & Drafts ({emiHistory.length})</span>
              {draftCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 font-black text-[10px]">
                  {draftCount} Draft
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('calculator')}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
                activeTab === 'calculator'
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Automated Interest & Amortization</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search loan, UTR, ref..."
                className="bg-slate-800 border border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-orange-500 w-36 sm:w-48"
              />
            </div>

            <button
              onClick={activeTab === 'calculator' ? exportAmortizationCsv : exportEmiCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
              title="Export CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* TAB 1: ACTIVE MACHINE FINANCING (With Ability to Modify Loan Amounts) */}
        {activeTab === 'schedule' && (
          <div className="rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden text-slate-800 dark:text-white">
            {/* Mobile Cards */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800 p-2 space-y-2">
              {filteredLoans.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  <Landmark className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                  <p className="text-xs">No machine financing records match the search query.</p>
                </div>
              ) : (
                filteredLoans.map((loan) => {
                  const paid = loan.paidEmisCount || loan.totalPaidEmis || 0;
                  const total = loan.tenureMonths || 48;
                  const percent = Math.round((paid / total) * 100);
                  const remainingBal =
                    loan.remainingBalance ?? Math.max(0, (total - paid) * loan.monthlyEmiAmount);
                  const monthlyInterest = calculateMonthlyInterest(
                    remainingBal,
                    loan.interestRatePercent || loan.annualInterestRate || 8.5
                  );

                  return (
                    <div
                      key={loan.id}
                      className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-3.5 space-y-2.5 shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono font-bold text-xs bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 px-2 py-0.5 rounded-lg border border-orange-200 dark:border-orange-900/50">
                            {loan.machineCode}
                          </span>
                          <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                            {loan.machineName}
                          </span>
                        </div>
                        <span className="inline-block text-[10px] font-mono font-semibold px-2 py-0.5 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-400 rounded-lg border border-amber-200 dark:border-amber-900/40 whitespace-nowrap">
                          Due: {loan.nextEmiDueDate || '05-Sep'}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-2 text-xs">
                        <div>
                          <p className="font-semibold text-slate-800 dark:text-slate-200 text-[11px]">
                            {loan.financerName || loan.financierBank}
                          </p>
                          <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            A/c: {loan.loanAccountNo}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                              Rate: <strong>{loan.interestRatePercent || loan.annualInterestRate || 8.5}% p.a.</strong>
                            </span>
                            <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono">
                              (Int: ~{formatCurrency(monthlyInterest)}/mo)
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block uppercase font-bold">Monthly EMI</span>
                          <span className="font-mono font-extrabold text-sm text-rose-600 dark:text-rose-400">
                            {formatCurrency(loan.monthlyEmiAmount)}
                          </span>
                        </div>
                      </div>

                      {/* Progress */}
                      <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                        <div className="flex justify-between text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300">
                          <span>
                            Progress: {paid}/{total} EMIs ({percent}%)
                          </span>
                          <span className="text-slate-800 dark:text-slate-200">
                            Bal: {formatCurrency(remainingBal)}
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                            style={{ width: `${percent}%` }}
                          ></div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Loan Principal: <strong className="text-slate-800 dark:text-white font-mono">{formatCurrency(loan.principalAmount || loan.totalPrincipal || 0)}</strong>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setSelectedLoanForSchedule(loan)}
                            className="px-2.5 py-1.5 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/40 rounded-xl text-xs font-bold transition flex items-center gap-1"
                            title="Amortization Schedule, Prepayment Simulator & Foreclosure NOC"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Simulator / NOC</span>
                          </button>
                          <button
                            onClick={() => handleOpenPayModal(loan)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition active:scale-95 shadow-sm flex items-center gap-1"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Repay</span>
                          </button>
                          <button
                            onClick={() => handleEditLoan(loan)}
                            className="p-1.5 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl transition hover:text-orange-500"
                            title="Edit Loan Facility & Modify Loan Amount"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteLoanTarget(loan)}
                            className="p-1.5 text-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 rounded-xl transition"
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

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                <thead className="bg-slate-900 dark:bg-black text-white text-[11px] uppercase font-bold tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Machine Asset</th>
                    <th className="py-3 px-4">Financier & Account</th>
                    <th className="py-3 px-4 text-right">Loan Amount</th>
                    <th className="py-3 px-4 text-right">Interest Rate</th>
                    <th className="py-3 px-4 text-right">Monthly EMI</th>
                    <th className="py-3 px-4 text-center">Progress (Paid/Total)</th>
                    <th className="py-3 px-4 text-right">Pending Balance</th>
                    <th className="py-3 px-4 text-center">Next Due</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredLoans.map((loan) => {
                    const paid = loan.paidEmisCount || loan.totalPaidEmis || 0;
                    const total = loan.tenureMonths || 48;
                    const percent = Math.round((paid / total) * 100);
                    const remainingBal = loan.remainingBalance ?? Math.max(0, (total - paid) * loan.monthlyEmiAmount);
                    const monthlyInterest = calculateMonthlyInterest(
                      remainingBal,
                      loan.interestRatePercent || loan.annualInterestRate || 8.5
                    );

                    return (
                      <tr key={loan.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 px-2 py-0.5 rounded-lg border border-orange-200 dark:border-orange-900/50">
                              {loan.machineCode}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white truncate max-w-[160px]">
                              {loan.machineName}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">{loan.financerName || loan.financierBank}</p>
                          <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">A/c: {loan.loanAccountNo}</p>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {formatCurrency(loan.principalAmount || loan.totalPrincipal || 0)}
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono text-slate-700 dark:text-slate-300">
                          <div>{loan.interestRatePercent || loan.annualInterestRate || 8.5}% p.a.</div>
                          <span className="text-[10px] text-amber-600 dark:text-amber-400 block">
                            ~{formatCurrency(monthlyInterest)}/mo
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-600 dark:text-rose-400 text-sm">
                          {formatCurrency(loan.monthlyEmiAmount)}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <div className="w-32 mx-auto">
                            <div className="flex justify-between text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 mb-1">
                              <span>{paid}/{total} EMIs</span>
                              <span>{percent}%</span>
                            </div>
                            <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-emerald-500 h-full rounded-full"
                                style={{ width: `${percent}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {formatCurrency(remainingBal)}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-block text-[11px] font-mono font-semibold px-2 py-0.5 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-400 rounded-lg border border-amber-200 dark:border-amber-900/40">
                            {loan.nextEmiDueDate || '05-Sept-2026'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setSelectedLoanForSchedule(loan)}
                              className="p-1.5 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-200 dark:border-indigo-900/40 rounded-xl transition"
                              title="Amortization Schedule, Prepayment Simulator & Foreclosure NOC"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenPayModal(loan)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs active:scale-95"
                            >
                              Repay
                            </button>
                            <button
                              onClick={() => handleEditLoan(loan)}
                              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-orange-500 hover:bg-orange-50 dark:hover:bg-slate-800 rounded-xl transition"
                              title="Edit Loan Facility & Modify Loan Amount"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteLoanTarget(loan)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl transition"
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

        {/* TAB 2: REPAYMENTS & DRAFTS (With Draft Status, Edits, Bank Receipt Proof & Auto-Reversion on Delete) */}
        {activeTab === 'history' && (
          <div className="space-y-3">
            {/* Status Filter Sub-Bar */}
            <div className="flex items-center justify-between gap-2 p-2 bg-slate-100 dark:bg-slate-800/60 rounded-2xl text-xs border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setHistoryFilter('ALL')}
                  className={`px-3 py-1 rounded-xl font-bold transition ${
                    historyFilter === 'ALL'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  All ({emiHistory.length})
                </button>
                <button
                  onClick={() => setHistoryFilter('DRAFTS')}
                  className={`px-3 py-1 rounded-xl font-bold transition flex items-center gap-1.5 ${
                    historyFilter === 'DRAFTS'
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  <span>Drafts Pending ({draftCount})</span>
                </button>
                <button
                  onClick={() => setHistoryFilter('POSTED')}
                  className={`px-3 py-1 rounded-xl font-bold transition flex items-center gap-1.5 ${
                    historyFilter === 'POSTED'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Reconciled / Posted ({postedCount})</span>
                </button>
              </div>

              <span className="text-[11px] text-slate-500 hidden sm:inline">
                Draft payments can be edited & receipts attached before posting.
              </span>
            </div>

            <div className="rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden text-slate-800 dark:text-white">
              {filteredEmiHistory.length === 0 ? (
                <div className="p-12 text-center text-slate-400">
                  <Landmark className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                  <p className="font-bold text-sm text-slate-700 dark:text-slate-200">No EMI Payments Found</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Record repayments from active loans. Payments can be saved as drafts, edited, and bank receipts attached.
                  </p>
                </div>
              ) : (
                <>
                  {/* Mobile View */}
                  <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800 p-2 space-y-2">
                    {filteredEmiHistory.map((h) => {
                      const isDraft = h.status === 'DRAFT';

                      return (
                        <div
                          key={h.id}
                          className={`rounded-2xl p-3.5 space-y-2.5 shadow-xs border ${
                            isDraft
                              ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50'
                              : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-xs text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-900/50 px-2 py-0.5 rounded-lg">
                                {h.voucherNumber || h.voucherNo}
                              </span>
                              {isDraft ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 font-bold text-[10px]">
                                  <Clock className="w-3 h-3" />
                                  Draft
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-bold text-[10px]">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Posted
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                              {formatDate(h.paymentDate || h.date)}
                            </span>
                          </div>

                          <div className="flex items-start justify-between gap-2 text-xs">
                            <div>
                              <div className="font-bold text-xs text-slate-900 dark:text-white">{h.machineCode}</div>
                              <p className="text-[10px] text-slate-600 dark:text-slate-400">{h.financerName}</p>
                              <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                                Ref: {h.referenceNo || h.bankRef || 'Auto-Debit'}
                              </p>
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] text-slate-400 block uppercase font-bold">Amount Paid</span>
                              <span className="font-mono font-extrabold text-sm text-rose-600 dark:text-rose-400">
                                {formatCurrency(h.amount)}
                              </span>
                            </div>
                          </div>

                          {/* Principal vs Interest Split */}
                          <div className="grid grid-cols-2 gap-2 p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-[10px]">
                            <div>
                              <span className="text-slate-400 block font-semibold">Principal Port.</span>
                              <strong className="text-emerald-700 dark:text-emerald-400 font-mono">
                                {formatCurrency(h.principalPortion || h.principalComponent || 0)}
                              </strong>
                            </div>
                            <div>
                              <span className="text-slate-400 block font-semibold">Interest Port.</span>
                              <strong className="text-amber-700 dark:text-amber-400 font-mono">
                                {formatCurrency(h.interestPortion || h.interestComponent || 0)}
                              </strong>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-700 text-[10px]">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-semibold">
                                {h.paymentMode}
                              </span>
                              {h.voucherUrl ? (
                                <button
                                  onClick={() => {
                                    setSelectedEmiForProof(h);
                                    setIsProofModalOpen(true);
                                  }}
                                  className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-bold"
                                >
                                  <Paperclip className="w-3 h-3 text-emerald-600" />
                                  <span>Receipt Proof</span>
                                </button>
                              ) : isDraft ? (
                                <span className="text-amber-600 text-[10px] font-semibold italic">Receipt pending</span>
                              ) : null}
                            </div>

                            <div className="flex items-center gap-1.5">
                              {isDraft ? (
                                <>
                                  <button
                                    onClick={() => setEditingDraftPayment(h)}
                                    className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-bold text-[10px] transition flex items-center gap-1"
                                    title="Edit Draft & Attach Receipt"
                                  >
                                    <Edit2 className="w-3 h-3" />
                                    <span>Edit</span>
                                  </button>
                                  {onApproveEmiPayment && (
                                    <button
                                      onClick={() => onApproveEmiPayment(h.id)}
                                      className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[10px] transition flex items-center gap-1 shadow-xs"
                                      title="Confirm & Post to Master Ledger"
                                    >
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>Post</span>
                                    </button>
                                  )}
                                </>
                              ) : null}

                              <button
                                onClick={() => setDeleteEmiTarget(h)}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 rounded-lg transition"
                                title="Delete EMI Entry & Revert Balance"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                      <thead className="bg-slate-900 dark:bg-black text-white text-[11px] uppercase font-bold tracking-wider">
                        <tr>
                          <th className="py-3 px-4">Voucher No</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4">Date</th>
                          <th className="py-3 px-4">Machine</th>
                          <th className="py-3 px-4">Financier</th>
                          <th className="py-3 px-4 text-right">Amount Paid</th>
                          <th className="py-3 px-4 text-right">Principal</th>
                          <th className="py-3 px-4 text-right">Interest</th>
                          <th className="py-3 px-4">Mode / UTR</th>
                          <th className="py-3 px-4 text-center">Receipt Proof</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {filteredEmiHistory.map((h) => {
                          const isDraft = h.status === 'DRAFT';

                          return (
                            <tr
                              key={h.id}
                              className={`transition ${
                                isDraft
                                  ? 'bg-amber-50/30 dark:bg-amber-950/15 hover:bg-amber-50/60'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                              }`}
                            >
                              <td className="py-3 px-4 font-mono font-bold text-orange-600 dark:text-orange-400">
                                {h.voucherNumber || h.voucherNo}
                              </td>

                              <td className="py-3 px-4">
                                {isDraft ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 font-bold text-[10px]">
                                    <Clock className="w-3 h-3" />
                                    Draft
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-bold text-[10px]">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Posted
                                  </span>
                                )}
                              </td>

                              <td className="py-3 px-4">{formatDate(h.paymentDate || h.date)}</td>
                              <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{h.machineCode}</td>
                              <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{h.financerName}</td>

                              <td className="py-3 px-4 text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                                {formatCurrency(h.amount)}
                              </td>

                              <td className="py-3 px-4 text-right font-mono text-emerald-700 dark:text-emerald-400">
                                {formatCurrency(h.principalPortion || h.principalComponent || 0)}
                              </td>

                              <td className="py-3 px-4 text-right font-mono text-amber-700 dark:text-amber-400">
                                {formatCurrency(h.interestPortion || h.interestComponent || 0)}
                              </td>

                              <td className="py-3 px-4">
                                <span className="font-semibold">{h.paymentMode}</span>
                                {h.referenceNo && (
                                  <span className="block font-mono text-[10px] text-slate-500">{h.referenceNo}</span>
                                )}
                              </td>

                              <td className="py-3 px-4 text-center whitespace-nowrap">
                                {h.voucherUrl ? (
                                  <button
                                    onClick={() => {
                                      setSelectedEmiForProof(h);
                                      setIsProofModalOpen(true);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 font-semibold text-[11px] shadow-2xs transition"
                                    title="View Attached Bank Receipt Proof"
                                  >
                                    <Paperclip className="w-3 h-3 text-emerald-600" />
                                    <span>Proof</span>
                                  </button>
                                ) : isDraft ? (
                                  <button
                                    onClick={() => setEditingDraftPayment(h)}
                                    className="text-amber-600 dark:text-amber-400 hover:underline text-[10px] font-bold"
                                  >
                                    + Attach Receipt
                                  </button>
                                ) : (
                                  <span className="text-slate-400 text-[11px]">-</span>
                                )}
                              </td>

                              <td className="py-3 px-4 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {isDraft && (
                                    <>
                                      <button
                                        onClick={() => setEditingDraftPayment(h)}
                                        className="p-1 text-slate-500 hover:text-orange-500 hover:bg-orange-50 dark:hover:bg-slate-800 rounded-lg transition"
                                        title="Edit Draft Details & Receipts"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>
                                      {onApproveEmiPayment && (
                                        <button
                                          onClick={() => onApproveEmiPayment(h.id)}
                                          className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[10px] shadow-xs transition"
                                          title="Confirm & Post to Master Ledger"
                                        >
                                          Approve
                                        </button>
                                      )}
                                    </>
                                  )}

                                  <button
                                    onClick={() => setDeleteEmiTarget(h)}
                                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition"
                                    title="Delete EMI Entry & Revert Balance"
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
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: AUTOMATED MONTHLY INTEREST ENGINE & AMORTIZATION CALCULATOR */}
        {activeTab === 'calculator' && (
          <div className="space-y-4">
            {/* Top Section: Active Fleet Monthly Interest Accrual */}
            <div className="rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-orange-500" />
                    <span>Automated Monthly Interest Accrual (Active Machine Fleet)</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Real-time calculation of interest charges accrued across all active commercial vehicle loans.
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Monthly Fleet Interest</span>
                  <span className="font-mono font-extrabold text-base text-amber-600 dark:text-amber-400">
                    {formatCurrency(totalMonthlyInterestAccrual)}/mo
                  </span>
                </div>
              </div>

              {/* Grid of machines with monthly interest calculation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {loans.filter((l) => l.status === 'active').map((l) => {
                  const bal = l.remainingBalance ?? (l.principalAmount || l.totalPrincipal || 0);
                  const rate = l.interestRatePercent ?? l.annualInterestRate ?? 8.5;
                  const intPart = calculateMonthlyInterest(bal, rate);
                  const emi = l.monthlyEmiAmount || 0;
                  const princPart = Math.max(0, emi - intPart);

                  return (
                    <div
                      key={l.id}
                      className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-xs bg-orange-100 dark:bg-orange-950/60 text-orange-800 dark:text-orange-300 px-2 py-0.5 rounded-lg">
                          {l.machineCode}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          {rate}% p.a.
                        </span>
                      </div>
                      <p className="font-semibold text-slate-900 dark:text-white truncate">{l.machineName}</p>

                      <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-700 text-[11px]">
                        <div>
                          <span className="text-[10px] text-slate-400 block font-semibold">Monthly Interest</span>
                          <strong className="text-amber-600 dark:text-amber-400 font-mono">{formatCurrency(intPart)}</strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block font-semibold">Monthly Principal</span>
                          <strong className="text-emerald-600 dark:text-emerald-400 font-mono">{formatCurrency(princPart)}</strong>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1">
                        <span>Balance: <strong>{formatCurrency(bal)}</strong></span>
                        <button
                          onClick={() => handleSelectLoanForCalculator(l.id)}
                          className="text-orange-500 font-bold hover:underline"
                        >
                          View Schedule →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Interactive Loan Calculation Workbench */}
            <div className="rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-orange-500" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Loan Amortization & Repayment Schedule Simulator
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Configure principal, interest rate, and tenure to compute precise month-by-month debt service.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={calculatorLoanId}
                    onChange={(e) => handleSelectLoanForCalculator(e.target.value)}
                    className="p-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold focus:ring-1 focus:ring-orange-500 text-slate-800 dark:text-white"
                  >
                    <option value="custom">-- Custom Scenario --</option>
                    {loans.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.machineCode} • {formatCurrency(l.principalAmount || l.totalPrincipal || 0)}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-300 dark:border-slate-700 text-xs">
                    <button
                      onClick={() => setCalcMethod('reducing')}
                      className={`px-2 py-1 rounded-lg font-bold transition text-[11px] ${
                        calcMethod === 'reducing' ? 'bg-orange-500 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Reducing Balance
                    </button>
                    <button
                      onClick={() => setCalcMethod('flat')}
                      className={`px-2 py-1 rounded-lg font-bold transition text-[11px] ${
                        calcMethod === 'flat' ? 'bg-orange-500 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Flat Rate
                    </button>
                  </div>
                </div>
              </div>

              {/* Input Sliders & Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Loan Principal (₹)</label>
                  <input
                    type="number"
                    min="10000"
                    step="10000"
                    value={calcPrincipal}
                    onChange={(e) => setCalcPrincipal(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-mono font-bold text-xs"
                  />
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Annual Interest Rate (% p.a.)</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    step="0.1"
                    value={calcRate}
                    onChange={(e) => setCalcRate(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-mono font-bold text-xs"
                  />
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Tenure (Months)</label>
                  <input
                    type="number"
                    min="6"
                    max="120"
                    step="6"
                    value={calcTenure}
                    onChange={(e) => setCalcTenure(parseInt(e.target.value) || 0)}
                    className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-mono font-bold text-xs"
                  />
                </div>
              </div>

              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-orange-50/70 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/50 rounded-2xl">
                  <span className="text-[10px] text-orange-800 dark:text-orange-300 uppercase font-black">Monthly EMI</span>
                  <div className="font-mono font-extrabold text-base sm:text-lg text-orange-950 dark:text-orange-200">
                    {formatCurrency(calcSummary.monthlyEmi)}
                  </div>
                </div>
                <div className="p-3 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-2xl">
                  <span className="text-[10px] text-amber-800 dark:text-amber-300 uppercase font-black">Avg. Monthly Interest</span>
                  <div className="font-mono font-extrabold text-base sm:text-lg text-amber-950 dark:text-amber-200">
                    {formatCurrency(calcSummary.monthlyInterestEstimate)}
                  </div>
                </div>
                <div className="p-3 bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-2xl">
                  <span className="text-[10px] text-rose-800 dark:text-rose-300 uppercase font-black">Total Interest Payable</span>
                  <div className="font-mono font-extrabold text-base sm:text-lg text-rose-950 dark:text-rose-200">
                    {formatCurrency(calcSummary.totalInterestPayable)}
                  </div>
                </div>
                <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl">
                  <span className="text-[10px] text-emerald-800 dark:text-emerald-300 uppercase font-black">Total Repayment Amount</span>
                  <div className="font-mono font-extrabold text-base sm:text-lg text-emerald-950 dark:text-emerald-200">
                    {formatCurrency(calcSummary.totalRepayment)}
                  </div>
                </div>
              </div>

              {/* Month-by-Month Amortization Schedule Table */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-900 text-white flex items-center justify-between text-xs font-bold">
                  <span>Month-by-Month Amortization Table ({calcAmortizationRows.length} installments)</span>
                  <button
                    onClick={exportAmortizationCsv}
                    className="flex items-center gap-1 text-[11px] font-semibold text-orange-400 hover:text-orange-300"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download Schedule</span>
                  </button>
                </div>

                <div className="max-h-80 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 text-[10px] uppercase font-bold sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Inst #</th>
                        <th className="py-2 px-3">Due Date</th>
                        <th className="py-2 px-3 text-right">Opening Balance</th>
                        <th className="py-2 px-3 text-right">EMI Amount</th>
                        <th className="py-2 px-3 text-right">Principal</th>
                        <th className="py-2 px-3 text-right">Interest</th>
                        <th className="py-2 px-3 text-right">Closing Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                      {calcAmortizationRows.map((row) => (
                        <tr key={row.installmentNo} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 font-mono">
                          <td className="py-2 px-3 font-bold text-orange-600 dark:text-orange-400">#{row.installmentNo}</td>
                          <td className="py-2 px-3 font-sans text-slate-600 dark:text-slate-400">{formatDate(row.dueDate)}</td>
                          <td className="py-2 px-3 text-right">{formatCurrency(row.openingBalance)}</td>
                          <td className="py-2 px-3 text-right font-bold text-slate-900 dark:text-white">{formatCurrency(row.emiAmount)}</td>
                          <td className="py-2 px-3 text-right text-emerald-600 dark:text-emerald-400">{formatCurrency(row.principalPortion)}</td>
                          <td className="py-2 px-3 text-right text-amber-600 dark:text-amber-400">{formatCurrency(row.interestPortion)}</td>
                          <td className="py-2 px-3 text-right font-bold">{formatCurrency(row.closingBalance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 1: RECORD EMI REPAYMENT (Draft Support & Receipt Upload) */}
        {isPayEmiModalOpen && selectedLoanForPayment && (
          <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-auto text-slate-800 text-xs">
              <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <CreditCard className="w-5 h-5 text-emerald-400" />
                  <div>
                    <h3 className="text-base font-bold text-white">Record Loan Repayment</h3>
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

              <form onSubmit={(e) => handleSubmitPayEmi(e)} className="p-6 space-y-4">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Loan Account No</span>
                    <strong className="block font-mono text-slate-800">{selectedLoanForPayment.loanAccountNo}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Installment Number</span>
                    <strong className="block font-mono text-orange-600">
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
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Repayment Amount (₹) *</label>
                    <input
                      type="number"
                      required
                      min="100"
                      value={emiPayForm.amount}
                      onChange={(e) => setEmiPayForm({ ...emiPayForm, amount: Number(e.target.value) })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-orange-500"
                    />
                  </div>
                </div>

                <div className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-xl space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-amber-900 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      <span>NACH Bounce Fee / Late Penalty (₹)</span>
                    </label>
                    <span className="text-[10px] text-amber-700 font-mono">Optional</span>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={emiPayForm.lateFee || 0}
                    onChange={(e) => setEmiPayForm({ ...emiPayForm, lateFee: Number(e.target.value) })}
                    className="w-full p-1.5 bg-white border border-amber-300 rounded-lg font-mono text-xs focus:ring-1 focus:ring-orange-500"
                    placeholder="Enter penalty or bounce fee if any (e.g. 500)"
                  />
                </div>

                {/* Automated Principal & Interest Split Preview */}
                {(() => {
                  const amt = Number(emiPayForm.amount) || 0;
                  const late = Number(emiPayForm.lateFee) || 0;
                  const bal = selectedLoanForPayment.remainingBalance ?? (selectedLoanForPayment.principalAmount || 0);
                  const rate = selectedLoanForPayment.interestRatePercent ?? selectedLoanForPayment.annualInterestRate ?? 8.5;
                  const { principalPortion, interestPortion } = calculateEmiPortions(bal, amt, rate);
                  return (
                    <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] text-emerald-800 uppercase font-bold block">Principal</span>
                        <strong className="text-emerald-900 font-mono">{formatCurrency(principalPortion)}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-amber-800 uppercase font-bold block">Interest</span>
                        <strong className="text-amber-900 font-mono">{formatCurrency(interestPortion)}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-rose-800 uppercase font-bold block">Penalty / Fee</span>
                        <strong className="text-rose-900 font-mono">{formatCurrency(late)}</strong>
                      </div>
                    </div>
                  );
                })()}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Payment Mode</label>
                    <select
                      value={emiPayForm.paymentMode}
                      onChange={(e) => setEmiPayForm({ ...emiPayForm, paymentMode: e.target.value as any })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-orange-500"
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
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Narration & Notes</label>
                  <textarea
                    rows={2}
                    value={emiPayForm.remarks}
                    onChange={(e) => setEmiPayForm({ ...emiPayForm, remarks: e.target.value })}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                {/* Bank Receipt Attachment */}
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
                    label="Attach Bank-Issued Payment Receipt / UTR Voucher"
                    subLabel="Upload bank payment advice PDF, ECS debit screenshot, or deposit counterfoil (PNG, JPG, PDF)"
                  />
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setIsPayEmiModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition w-full sm:w-auto"
                  >
                    Cancel
                  </button>
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={(e) => handleSubmitPayEmi(e, 'DRAFT')}
                      className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold rounded-xl transition flex-1 sm:flex-initial"
                    >
                      Save as Draft Repayment
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleSubmitPayEmi(e, 'APPROVED')}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition shadow-md shadow-emerald-900/20 flex-1 sm:flex-initial"
                    >
                      Confirm & Post to Ledger
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: EDIT DRAFT EMI REPAYMENT (Allows Editing & Attaching Bank Receipts) */}
        {editingDraftPayment && (
          <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-auto text-slate-800 text-xs">
              <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <Edit2 className="w-5 h-5 text-amber-400" />
                  <div>
                    <h3 className="text-base font-bold text-white">Edit Draft EMI Repayment</h3>
                    <p className="text-xs text-slate-400">{editingDraftPayment.voucherNumber} • {editingDraftPayment.machineCode}</p>
                  </div>
                </div>
                <button
                  onClick={() => setEditingDraftPayment(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEditDraftPayment} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Payment Date *</label>
                    <input
                      type="date"
                      required
                      value={editingDraftPayment.paymentDate || editingDraftPayment.date}
                      onChange={(e) =>
                        setEditingDraftPayment({
                          ...editingDraftPayment,
                          paymentDate: e.target.value,
                          date: e.target.value,
                        })
                      }
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Amount (₹) *</label>
                    <input
                      type="number"
                      required
                      min="100"
                      value={editingDraftPayment.amount}
                      onChange={(e) =>
                        setEditingDraftPayment({
                          ...editingDraftPayment,
                          amount: Number(e.target.value),
                        })
                      }
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-orange-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Payment Mode</label>
                    <select
                      value={editingDraftPayment.paymentMode}
                      onChange={(e) =>
                        setEditingDraftPayment({
                          ...editingDraftPayment,
                          paymentMode: e.target.value as any,
                        })
                      }
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-orange-500"
                    >
                      <option value="Auto-Debit (ECS/NACH)">Auto-Debit (ECS/NACH)</option>
                      <option value="Bank Transfer (NEFT/RTGS)">Bank Transfer (NEFT/RTGS)</option>
                      <option value="Cheque">Bank Cheque</option>
                      <option value="UPI">UPI Direct</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Bank UTR / Ref Number</label>
                    <input
                      type="text"
                      value={editingDraftPayment.referenceNo || ''}
                      onChange={(e) =>
                        setEditingDraftPayment({
                          ...editingDraftPayment,
                          referenceNo: e.target.value,
                          bankRef: e.target.value,
                        })
                      }
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Narration & Remarks</label>
                  <textarea
                    rows={2}
                    value={editingDraftPayment.remarks || ''}
                    onChange={(e) =>
                      setEditingDraftPayment({
                        ...editingDraftPayment,
                        remarks: e.target.value,
                      })
                    }
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                {/* Attach Bank-Issued Payment Receipt in Draft */}
                <div>
                  <VoucherUploadZone
                    voucherUrl={editingDraftPayment.voucherUrl}
                    voucherName={editingDraftPayment.voucherName}
                    voucherType={editingDraftPayment.voucherType}
                    voucherSize={editingDraftPayment.voucherSize}
                    onVoucherChange={(data) =>
                      setEditingDraftPayment({
                        ...editingDraftPayment,
                        voucherUrl: data.voucherUrl,
                        voucherName: data.voucherName,
                        voucherType: data.voucherType,
                        voucherSize: data.voucherSize,
                      })
                    }
                    label="Attach / Replace Bank Payment Receipt"
                    subLabel="Upload official bank advice slip, UTR voucher, or debit confirmation (PNG, JPG, PDF)"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setEditingDraftPayment(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl transition shadow-md shadow-orange-900/20"
                  >
                    Save Draft Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 3: NEW / EDIT LOAN (Enables Modifying Loan Amounts & Auto-Calculating Interest) */}
        {isNewLoanModalOpen && (
          <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-auto text-slate-800 text-xs">
              <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <Landmark className="w-5 h-5 text-orange-400" />
                  <h3 className="text-base font-bold text-white">
                    {editingLoan ? 'Modify Loan Amount & Financing Facility' : 'Add Machine Financing Loan'}
                  </h3>
                </div>
                <button
                  onClick={() => setIsNewLoanModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveLoan} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Machine Asset *</label>
                    <select
                      value={loanFormData.machineCode}
                      onChange={(e) => {
                        const sel = machines.find((m) => m.code === e.target.value);
                        setLoanFormData({
                          ...loanFormData,
                          machineCode: e.target.value,
                          machineName: sel?.name || loanFormData.machineName,
                          machineId: sel?.id,
                        });
                      }}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-orange-500"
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
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-orange-500"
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
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Next EMI Due Date</label>
                    <input
                      type="date"
                      value={loanFormData.nextEmiDueDate}
                      onChange={(e) => setLoanFormData({ ...loanFormData, nextEmiDueDate: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
                    />
                  </div>
                </div>

                {/* Loan Amount (Principal) & Automated Interest Calculation Box */}
                <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-900 flex items-center gap-1.5 text-xs">
                      <Calculator className="w-3.5 h-3.5 text-amber-600" />
                      Loan Amount & Automated Interest Engine
                    </span>
                    <button
                      type="button"
                      onClick={handleTriggerAutoCalculateEmi}
                      className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-bold shadow-xs transition"
                    >
                      ⚡ Auto-Calculate EMI
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Loan Amount / Principal (₹) *</label>
                      <input
                        type="number"
                        required
                        min="10000"
                        value={loanFormData.principalAmount}
                        onChange={(e) => setLoanFormData({ ...loanFormData, principalAmount: Number(e.target.value) })}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-xs focus:ring-1 focus:ring-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Interest Rate (% p.a.)</label>
                      <input
                        type="number"
                        step="0.05"
                        value={loanFormData.interestRatePercent}
                        onChange={(e) => setLoanFormData({ ...loanFormData, interestRatePercent: Number(e.target.value) })}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono text-xs focus:ring-1 focus:ring-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tenure (Months) *</label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={loanFormData.tenureMonths}
                        onChange={(e) => setLoanFormData({ ...loanFormData, tenureMonths: Number(e.target.value) })}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono text-xs focus:ring-1 focus:ring-orange-500"
                      />
                    </div>
                  </div>

                  {/* Realtime Interest Statistics */}
                  {(() => {
                    const p = Number(loanFormData.principalAmount) || 0;
                    const r = Number(loanFormData.interestRatePercent) || 8.5;
                    const t = Number(loanFormData.tenureMonths) || 48;
                    const summary = getLoanCalculationSummary(p, r, t);
                    return (
                      <div className="grid grid-cols-3 gap-2 pt-1 text-[10px] text-slate-600 border-t border-amber-200">
                        <div>
                          <span className="block text-slate-400">Monthly Interest</span>
                          <strong className="text-amber-800 font-mono">{formatCurrency(summary.monthlyInterestEstimate)}/mo</strong>
                        </div>
                        <div>
                          <span className="block text-slate-400">Total Interest</span>
                          <strong className="text-rose-700 font-mono">{formatCurrency(summary.totalInterestPayable)}</strong>
                        </div>
                        <div>
                          <span className="block text-slate-400">Total Repayment</span>
                          <strong className="text-slate-800 font-mono">{formatCurrency(summary.totalRepayment)}</strong>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Monthly EMI Amount (₹) *</label>
                    <input
                      type="number"
                      required
                      value={loanFormData.monthlyEmiAmount}
                      onChange={(e) => setLoanFormData({ ...loanFormData, monthlyEmiAmount: Number(e.target.value) })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold focus:ring-1 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Paid EMIs Count</label>
                    <input
                      type="number"
                      min="0"
                      value={loanFormData.paidEmisCount}
                      onChange={(e) => setLoanFormData({ ...loanFormData, paidEmisCount: Number(e.target.value) })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono focus:ring-1 focus:ring-orange-500"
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
                    className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-lg transition shadow-md shadow-orange-900/20"
                  >
                    {editingLoan ? 'Update Loan Facility' : 'Save Loan'}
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
          transaction={
            selectedEmiForProof
              ? ({
                  id: selectedEmiForProof.id,
                  serialRef:
                    selectedEmiForProof.voucherNumber ||
                    selectedEmiForProof.voucherNo ||
                    `EMI-${selectedEmiForProof.id.slice(0, 4)}`,
                  date: selectedEmiForProof.paymentDate || selectedEmiForProof.date || new Date().toISOString(),
                  type: 'EXPENSE',
                  category: 'Asset Loan EMI',
                  partyName: selectedEmiForProof.financerName || 'Finance Company',
                  amount: selectedEmiForProof.amount,
                  paymentMode: selectedEmiForProof.paymentMode || 'Bank Transfer',
                  referenceNo: selectedEmiForProof.referenceNo,
                  narration: selectedEmiForProof.remarks || `EMI for ${selectedEmiForProof.machineCode}`,
                  isVerified: selectedEmiForProof.status !== 'DRAFT',
                  voucherUrl: selectedEmiForProof.voucherUrl,
                  voucherName: selectedEmiForProof.voucherName,
                  voucherType: selectedEmiForProof.voucherType,
                  voucherSize: selectedEmiForProof.voucherSize,
                } as LedgerTransaction)
              : null
          }
          settings={settings}
          lang={lang}
        />

        {/* Delete Loan Confirmation Modal */}
        <ConfirmDeleteModal
          isOpen={!!deleteLoanTarget}
          title={lang === 'gu' ? 'લોન રેકોર્ડ કાઢી નાખો' : lang === 'hi' ? 'ऋण रिकॉर्ड हटाएं' : 'Delete Financing Loan Record'}
          itemName={
            deleteLoanTarget
              ? `${deleteLoanTarget.machineCode} • ${deleteLoanTarget.financerName || 'Financer'} (${formatCurrency(
                  deleteLoanTarget.monthlyEmiAmount || 0,
                  '₹',
                  lang
                )}/mo)`
              : ''
          }
          isPinLocked={settings.isPinLocked}
          masterPin={settings.masterPin}
          lang={lang}
          onConfirm={() => {
            if (deleteLoanTarget) {
              onDeleteLoan(deleteLoanTarget.id);
              setDeleteLoanTarget(null);
            }
          }}
          onClose={() => setDeleteLoanTarget(null)}
        />

        {/* Delete EMI Entry Confirmation Modal (Reverts Outstanding Balance & Updates Ledger) */}
        <ConfirmDeleteModal
          isOpen={!!deleteEmiTarget}
          title={lang === 'gu' ? 'EMI પતાવટ કાઢી નાખો' : lang === 'hi' ? 'ईएमआई प्रविष्टि हटाएं' : 'Delete EMI Payment Entry'}
          itemName={
            deleteEmiTarget
              ? `${deleteEmiTarget.voucherNumber || deleteEmiTarget.voucherNo} • ${deleteEmiTarget.machineCode} (${formatCurrency(
                  deleteEmiTarget.amount || 0,
                  '₹',
                  lang
                )})`
              : ''
          }
          isPinLocked={settings.isPinLocked}
          masterPin={settings.masterPin}
          lang={lang}
          onConfirm={() => {
            if (deleteEmiTarget && onDeleteEmiPayment) {
              onDeleteEmiPayment(deleteEmiTarget.id);
              setDeleteEmiTarget(null);
            }
          }}
          onClose={() => setDeleteEmiTarget(null)}
        />

        {/* Amortization, Prepayment Simulator & Loan NOC Modal */}
        <LoanAmortizationAndForeclosureModal
          isOpen={!!selectedLoanForSchedule}
          onClose={() => setSelectedLoanForSchedule(null)}
          loan={selectedLoanForSchedule}
          settings={settings}
          lang={lang}
          onUpdateLoan={onUpdateLoan}
        />
      </div>
    </div>
  );
};
