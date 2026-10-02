import React, { useState, useMemo, useEffect } from 'react';
import {
  AssetLoan,
  PartnerEquity,
  Language,
  MachineAsset,
  EmiPaymentRecord,
  PartnerMaintenanceExpense,
  CompanySettings,
  PartnershipLedgerEntry,
  LedgerTransaction,
  RentalContract,
  HMRFuelLog,
} from '../types/erp';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  calculateMonthlyEmi,
  calculateMonthlyInterest,
  calculateEmiPortions,
  getLoanCalculationSummary
} from '../utils/loanCalculations';
import {
  Landmark,
  PieChart,
  PlusCircle,
  X,
  Trash2,
  Edit2,
  Calculator,
  Calendar,
  CreditCard,
  CheckCircle2,
  Sparkles,
  Paperclip,
  Percent,
  Wrench,
  Wallet,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Truck,
  Fuel,
  Printer,
  Share2,
  FileText,
  Scale,
} from 'lucide-react';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { VoucherUploadZone } from './VoucherUploadZone';
import { EMILedger } from './EMILedger';
import { PartnerCapitalStatementModal } from './PartnerCapitalStatementModal';

interface Props {
  loans: AssetLoan[];
  partners: PartnerEquity[];
  machines?: MachineAsset[];
  netProfit: number;
  lang: Language;
  onAddLoan: (loan: AssetLoan) => void;
  onUpdateLoan?: (loan: AssetLoan) => void;
  onDeleteLoan?: (loanId: string) => void;
  onAddPartner: (partner: PartnerEquity) => void;
  onDeletePartner?: (partnerId: string) => void;
  onRecordEmiPayment: (payment: EmiPaymentRecord, loanId: string) => void;
  onRecordPartnerDraw: (partnerId: string, amount: number) => void;

  // Partner Maintenance & Split-Payment Tracking
  partnerMaintenanceExpenses?: PartnerMaintenanceExpense[];
  settings?: CompanySettings;
  onAddPartnerMaintenanceExpense?: (expense: PartnerMaintenanceExpense) => void;
  onUpdatePartnerMaintenanceExpense?: (expense: PartnerMaintenanceExpense) => void;
  onDeletePartnerMaintenanceExpense?: (id: string) => void;
  onSettlePartnerSplit?: (
    expenseId: string,
    splitId: string,
    settlementData: {
      settledAmount: number;
      settlementDate: string;
      paymentMethod: string;
      referenceNo?: string;
      receiptUrl?: string;
      receiptName?: string;
      receiptType?: string;
      receiptSize?: number;
      notes?: string;
    }
  ) => void;

  // 50/50 Partnership Ledger Module
  partnershipLedger?: PartnershipLedgerEntry[];
  onSavePartnershipLedger?: (entries: PartnershipLedgerEntry[]) => void;

  // Machinery EMI Ledger Integration
  emiHistory?: EmiPaymentRecord[];
  onUpdateEmiPayment?: (payment: EmiPaymentRecord) => void;
  onApproveEmiPayment?: (paymentId: string) => void;
  onDeleteEmiPayment?: (paymentId: string) => void;
  onViewReceipt?: (tx: LedgerTransaction) => void;
  initialSubTab?: 'loans_emi' | 'equity' | 'asset_pnl';
  onNavigateToMasterCashFlow?: () => void;

  // Connected telemetry & transaction datasets for Asset-Level P&L
  contracts?: RentalContract[];
  ledger?: LedgerTransaction[];
  hmrLogs?: HMRFuelLog[];
}

export const LoansPartnerEquity: React.FC<Props> = ({
  loans = [],
  partners = [],
  machines = [],
  netProfit = 0,
  lang,
  onAddLoan,
  onUpdateLoan,
  onDeleteLoan,
  onAddPartner,
  onDeletePartner,
  onRecordEmiPayment,
  onRecordPartnerDraw,
  partnerMaintenanceExpenses = [],
  settings,
  onAddPartnerMaintenanceExpense,
  onUpdatePartnerMaintenanceExpense,
  onDeletePartnerMaintenanceExpense,
  onSettlePartnerSplit,
  partnershipLedger = [],
  onSavePartnershipLedger,
  emiHistory = [],
  onUpdateEmiPayment,
  onApproveEmiPayment,
  onDeleteEmiPayment,
  onViewReceipt,
  initialSubTab,
  onNavigateToMasterCashFlow,
  contracts = [],
  ledger = [],
  hmrLogs = [],
}) => {
  const [activeTab, setActiveTab] = useState<'loans_emi' | 'equity' | 'asset_pnl'>(
    initialSubTab || 'loans_emi'
  );

  useEffect(() => {
    if (initialSubTab) {
      setActiveTab(initialSubTab);
    }
  }, [initialSubTab]);
  const [isLoanModalOpen, setIsLoanModalOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<AssetLoan | null>(null);
  const [isPartnerModalOpen, setIsPartnerModalOpen] = useState(false);
  const [isDrawModalOpen, setIsDrawModalOpen] = useState(false);
  const [selectedPartnerForDraw, setSelectedPartnerForDraw] = useState<PartnerEquity | null>(null);
  const [drawAmount, setDrawAmount] = useState<number>(50000);
  const [deleteLoanTarget, setDeleteLoanTarget] = useState<AssetLoan | null>(null);
  const [deletePartnerTarget, setDeletePartnerTarget] = useState<PartnerEquity | null>(null);
  const [selectedPartnerForStatement, setSelectedPartnerForStatement] = useState<PartnerEquity | null>(null);

  // EMI Repayment Modal state (Draft support & receipt attachment)
  const [repayLoanTarget, setRepayLoanTarget] = useState<AssetLoan | null>(null);
  const [repayForm, setRepayForm] = useState<{
    date: string;
    amount: number;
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
    paymentMode: 'Auto-Debit (ECS/NACH)',
    referenceNo: '',
    remarks: '',
    saveAsDraft: true,
  });

  // Loan form
  const [loanForm, setLoanForm] = useState<Partial<AssetLoan>>({
    machineName: 'Ajax Fiori ARGO 4000 Self-Loading Mixer',
    machineCode: 'ARGO-4001',
    financerName: 'HDFC Bank Commercial Vehicle Finance',
    loanAccountNo: '',
    principalAmount: 2600000,
    interestRatePercent: 8.5,
    tenureMonths: 48,
    monthlyEmiAmount: 64200,
    paidEmisCount: 0,
    nextEmiDueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    status: 'active',
  });

  // Partner form
  const [partnerForm, setPartnerForm] = useState<Partial<PartnerEquity>>({
    partnerName: '',
    phone: '',
    ownershipPercent: 20,
    initialCapitalInvested: 1000000,
    totalDrawsTaken: 0,
  });

  // Partner Maintenance Expense contribution summary per partner
  const partnerMaintenanceSummary = useMemo(() => {
    const map: Record<string, { totalAllocated: number; totalSettled: number; pending: number }> = {};
    partners.forEach((p) => {
      map[p.id] = { totalAllocated: 0, totalSettled: 0, pending: 0 };
    });
    (partnerMaintenanceExpenses || []).forEach((exp) => {
      (exp.splits || []).forEach((sp) => {
        if (!map[sp.partnerId]) {
          map[sp.partnerId] = { totalAllocated: 0, totalSettled: 0, pending: 0 };
        }
        const alloc = sp.allocatedAmount || 0;
        const settled = sp.settledAmount || 0;
        map[sp.partnerId].totalAllocated += alloc;
        map[sp.partnerId].totalSettled += settled;
        map[sp.partnerId].pending += Math.max(0, alloc - settled);
      });
    });
    return map;
  }, [partners, partnerMaintenanceExpenses]);

  const totalMonthlyEmi = loans
    .filter((l) => l.status === 'active')
    .reduce((sum, l) => sum + (l.monthlyEmiAmount || 0), 0);

  const totalFinancedPrincipal = loans.reduce(
    (sum, l) => sum + (l.principalAmount ?? l.totalPrincipal ?? 0),
    0
  );

  const totalCapitalInvested = partners.reduce(
    (sum, p) => sum + (p.initialCapitalInvested ?? p.capitalInvested ?? 0),
    0
  );

  // Asset-Level P&L Computation per machinery asset
  const assetPnlReport = useMemo(() => {
    return (machines || []).map((m) => {
      // 1. Revenue: contracts + ledger income for this machine
      const contractRevenue = (contracts || [])
        .filter((c) => c.machineId === m.id)
        .reduce((sum, c) => sum + (c.totalPaidAmount || c.totalBilledAmount || 0), 0);
      const ledgerRevenue = (ledger || [])
        .filter((tx) => tx.machineId === m.id && tx.type === 'INCOME')
        .reduce((sum, tx) => sum + (tx.amount || 0), 0);
      const totalRevenue = Math.max(contractRevenue, ledgerRevenue) > 0 ? Math.max(contractRevenue, ledgerRevenue) : (contractRevenue + ledgerRevenue);

      // 2. Fuel: HMR fuel cost + ledger fuel expense
      const hmrFuelCost = (hmrLogs || [])
        .filter((h) => h.machineId === m.id)
        .reduce((sum, h) => sum + (h.fuelTotalCost || 0), 0);
      const ledgerFuelCost = (ledger || [])
        .filter((tx) => tx.machineId === m.id && tx.type === 'EXPENSE' && (tx.category.toLowerCase().includes('fuel') || tx.category.toLowerCase().includes('diesel')))
        .reduce((sum, tx) => sum + (tx.amount || 0), 0);
      const totalFuelCost = Math.max(hmrFuelCost, ledgerFuelCost);

      // 3. Maintenance: maintenance expenses + repair ledger
      const maintExpenses = (partnerMaintenanceExpenses || [])
        .filter((e) => e.machineId === m.id)
        .reduce((sum, e) => sum + (e.grandTotal || e.totalCost || 0), 0);
      const ledgerMaintCost = (ledger || [])
        .filter((tx) => tx.machineId === m.id && tx.type === 'EXPENSE' && (tx.category.toLowerCase().includes('repair') || tx.category.toLowerCase().includes('maint') || tx.category.toLowerCase().includes('spare')))
        .reduce((sum, tx) => sum + (tx.amount || 0), 0);
      const totalMaintenanceCost = maintExpenses + ledgerMaintCost;

      // 4. Financing EMI: emi payments recorded for this machine
      const totalEmiPaid = (emiHistory || [])
        .filter((h) => h.machineId === m.id || h.machineCode === m.code)
        .reduce((sum, h) => sum + (h.amount || 0), 0);
      const machineLoans = (loans || []).filter((l) => l.machineId === m.id || l.machineCode === m.code);
      const activeMonthlyEmi = machineLoans.reduce((sum, l) => sum + (l.monthlyEmiAmount || 0), 0);

      // 5. Net Operating Profit
      const totalExpenses = totalFuelCost + totalMaintenanceCost + totalEmiPaid;
      const netOperatingProfit = totalRevenue - totalExpenses;
      const marginPercent = totalRevenue > 0 ? Math.round((netOperatingProfit / totalRevenue) * 100) : 0;

      // 6. Partner Distributions
      const partnerDistributions = (partners || []).map((p) => {
        const pct = p.ownershipPercent || p.sharePercent || (partners.length > 0 ? Math.round(100 / partners.length) : 50);
        const allocatedProfit = Math.round((netOperatingProfit * pct) / 100);
        return {
          partnerId: p.id,
          partnerName: p.partnerName || p.name || 'Partner',
          ownershipPercent: pct,
          allocatedProfit,
        };
      });

      return {
        machine: m,
        totalRevenue,
        totalFuelCost,
        totalMaintenanceCost,
        totalEmiPaid,
        activeMonthlyEmi,
        totalExpenses,
        netOperatingProfit,
        marginPercent,
        partnerDistributions,
      };
    });
  }, [machines, contracts, ledger, hmrLogs, partnerMaintenanceExpenses, loans, emiHistory, partners]);

  // Automated interest calculation helper
  const handleAutoCalculateInterest = () => {
    const principal = Number(loanForm.principalAmount) || 0;
    const rate = Number(loanForm.interestRatePercent) || 8.5;
    const tenure = Number(loanForm.tenureMonths) || 48;
    const emi = calculateMonthlyEmi(principal, rate, tenure, 'reducing');
    setLoanForm((prev) => ({
      ...prev,
      monthlyEmiAmount: emi,
    }));
  };

  const handleOpenAddLoan = () => {
    setEditingLoan(null);
    setLoanForm({
      machineName: machines[0]?.name || 'Ajax Fiori ARGO 4000 Concrete Mixer',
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
    setIsLoanModalOpen(true);
  };

  const handleEditLoan = (loan: AssetLoan) => {
    setEditingLoan(loan);
    setLoanForm({
      machineName: loan.machineName,
      machineCode: loan.machineCode,
      financerName: loan.financerName || loan.financierBank,
      loanAccountNo: loan.loanAccountNo,
      principalAmount: loan.principalAmount ?? loan.totalPrincipal ?? 0,
      interestRatePercent: loan.interestRatePercent ?? loan.annualInterestRate ?? 8.5,
      tenureMonths: loan.tenureMonths || 48,
      monthlyEmiAmount: loan.monthlyEmiAmount || 0,
      paidEmisCount: loan.paidEmisCount ?? loan.totalPaidEmis ?? 0,
      nextEmiDueDate: loan.nextEmiDueDate || '2026-09-05',
      status: loan.status || 'active',
    });
    setIsLoanModalOpen(true);
  };

  const handleSaveLoan = (e: React.FormEvent) => {
    e.preventDefault();
    const principal = Number(loanForm.principalAmount) || 0;
    const emi = Number(loanForm.monthlyEmiAmount) || 0;
    const tenure = Number(loanForm.tenureMonths) || 48;
    const paid = Number(loanForm.paidEmisCount) || 0;
    const totalLoanCost = emi * tenure;
    const balance = Math.max(0, totalLoanCost - emi * paid);

    if (editingLoan && onUpdateLoan) {
      const updated: AssetLoan = {
        ...editingLoan,
        machineName: loanForm.machineName || editingLoan.machineName,
        machineCode: loanForm.machineCode || editingLoan.machineCode,
        financerName: loanForm.financerName || editingLoan.financerName,
        loanAccountNo: loanForm.loanAccountNo || editingLoan.loanAccountNo,
        principalAmount: principal,
        totalPrincipal: principal,
        interestRatePercent: Number(loanForm.interestRatePercent) || 8.5,
        annualInterestRate: Number(loanForm.interestRatePercent) || 8.5,
        tenureMonths: tenure,
        monthlyEmiAmount: emi,
        paidEmisCount: paid,
        remainingBalance: balance,
        nextEmiDueDate: loanForm.nextEmiDueDate || editingLoan.nextEmiDueDate,
        status: balance <= 0 ? 'closed' : 'active',
      };
      onUpdateLoan(updated);
      setEditingLoan(null);
    } else {
      const newLoan: AssetLoan = {
        id: `ln-${Date.now()}`,
        machineName: loanForm.machineName || 'Equipment Asset',
        machineCode: loanForm.machineCode || 'ARGO-4000',
        financerName: loanForm.financerName || 'Commercial Bank',
        loanAccountNo: loanForm.loanAccountNo || `LA-${Date.now()}`,
        principalAmount: principal,
        totalPrincipal: principal,
        interestRatePercent: Number(loanForm.interestRatePercent) || 8.5,
        annualInterestRate: Number(loanForm.interestRatePercent) || 8.5,
        tenureMonths: tenure,
        monthlyEmiAmount: emi,
        paidEmisCount: paid,
        remainingBalance: balance,
        nextEmiDueDate: loanForm.nextEmiDueDate || '2026-09-05',
        status: 'active',
      };
      onAddLoan(newLoan);
    }

    setIsLoanModalOpen(false);
  };

  const handleOpenRepayModal = (loan: AssetLoan) => {
    setRepayLoanTarget(loan);
    setRepayForm({
      date: new Date().toISOString().split('T')[0],
      amount: loan.monthlyEmiAmount || 0,
      paymentMode: 'Auto-Debit (ECS/NACH)',
      referenceNo: `UTR-${Date.now().toString().slice(-6)}`,
      remarks: `Monthly EMI repayment for ${loan.machineCode} (${loan.financerName || 'Bank'}).`,
      saveAsDraft: true,
      voucherUrl: undefined,
      voucherName: undefined,
      voucherType: undefined,
      voucherSize: undefined,
    });
  };

  const handleSubmitRepay = (e: React.FormEvent, forceStatus?: 'DRAFT' | 'APPROVED') => {
    e.preventDefault();
    if (!repayLoanTarget) return;

    const statusToUse = forceStatus || (repayForm.saveAsDraft ? 'DRAFT' : 'APPROVED');
    const amountNum = Number(repayForm.amount) || 0;
    const balance = repayLoanTarget.remainingBalance ?? repayLoanTarget.principalAmount ?? 0;
    const rate = repayLoanTarget.interestRatePercent ?? repayLoanTarget.annualInterestRate ?? 8.5;
    const { principalPortion, interestPortion } = calculateEmiPortions(balance, amountNum, rate);

    const paymentRecord: EmiPaymentRecord = {
      id: `emi-${statusToUse === 'DRAFT' ? 'draft' : 'pay'}-${Date.now()}`,
      voucherNumber: `EMI-${statusToUse === 'DRAFT' ? 'DRAFT-' : ''}${Date.now().toString().slice(-4)}`,
      loanId: repayLoanTarget.id,
      machineId: repayLoanTarget.machineId,
      machineCode: repayLoanTarget.machineCode || 'ARGO-4000',
      financerName: repayLoanTarget.financerName || repayLoanTarget.financierBank || 'Financier',
      loanAccountNo: repayLoanTarget.loanAccountNo,
      paymentDate: repayForm.date,
      date: repayForm.date,
      amount: amountNum,
      principalPortion,
      interestPortion,
      principalComponent: principalPortion,
      interestComponent: interestPortion,
      paymentMode: repayForm.paymentMode,
      referenceNo: repayForm.referenceNo,
      bankRef: repayForm.referenceNo,
      remainingLoanBalance: Math.max(0, balance - amountNum),
      installmentNo: (repayLoanTarget.paidEmisCount || 0) + 1,
      totalInstallments: repayLoanTarget.tenureMonths || 48,
      status: statusToUse,
      remarks: repayForm.remarks,
      voucherUrl: repayForm.voucherUrl,
      voucherName: repayForm.voucherName,
      voucherType: repayForm.voucherType,
      voucherSize: repayForm.voucherSize,
    };

    onRecordEmiPayment(paymentRecord, repayLoanTarget.id);
    setRepayLoanTarget(null);
  };

  const handleSavePartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerForm.partnerName || !partnerForm.ownershipPercent) return;

    const newPart: PartnerEquity = {
      id: `pt-${Date.now()}`,
      partnerName: partnerForm.partnerName,
      phone: partnerForm.phone,
      ownershipPercent: Number(partnerForm.ownershipPercent) || 0,
      initialCapitalInvested: Number(partnerForm.initialCapitalInvested) || 0,
      totalDrawsTaken: 0,
      netDividendShare: (netProfit * (Number(partnerForm.ownershipPercent) || 0)) / 100,
    };

    onAddPartner(newPart);
    setIsPartnerModalOpen(false);
  };

  const handleSaveDraw = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartnerForDraw || drawAmount <= 0) return;
    onRecordPartnerDraw(selectedPartnerForDraw.id, drawAmount);
    setIsDrawModalOpen(false);
    setSelectedPartnerForDraw(null);
  };

  return (
    <div className="space-y-4 max-w-5xl w-full min-w-0 mx-auto pb-10">
      {/* 1. TOP HERO WIDGET: CAPITAL STRUCTURE & EQUITY TELEMETRY (Dashboard Blueprint) */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 p-6 sm:p-7 text-white shadow-xl shadow-teal-500/15">
        {/* Floating Orb Badge */}
        <div className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <PieChart className="w-6 h-6 text-white" />
        </div>

        <div className="relative z-10 max-w-lg pr-12 sm:pr-0">
          <span className="text-[11px] font-black uppercase tracking-wider text-teal-100">
            Capital Structure & Partner Equity Distribution
          </span>

          <div className="flex flex-wrap items-baseline gap-2 sm:gap-3 my-2">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
              {formatCurrency(netProfit)}
            </span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
              Net Profit for Dividends
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-white/20 text-xs">
            <div>
              <p className="text-[10px] text-teal-100 uppercase font-black">Total Capital Base</p>
              <p className="text-base font-bold font-mono text-white">{formatCurrency(totalCapitalInvested)}</p>
            </div>
            <div>
              <p className="text-[10px] text-teal-100 uppercase font-black">Monthly Loan EMI</p>
              <p className="text-base font-bold font-mono text-amber-200">{formatCurrency(totalMonthlyEmi)}</p>
            </div>
            <div className="col-span-2 sm:col-span-1 flex items-center gap-2 justify-start sm:justify-end">
              {activeTab === 'loans_emi' ? (
                <button
                  onClick={handleOpenAddLoan}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition active:scale-95 shadow-md backdrop-blur-sm"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>+ Loan</span>
                </button>
              ) : (
                <button
                  onClick={() => setIsPartnerModalOpen(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition active:scale-95 shadow-md backdrop-blur-sm"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>+ Partner</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. SUB TABS & CONTROLS PILL BAR */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-slate-900 dark:bg-black p-2 rounded-[2rem] border border-slate-800">
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveTab('loans_emi')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              activeTab === 'loans_emi'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>{settings?.customAliases?.emiLedger || (lang === 'gu' ? 'મશીનરી લોન અને EMI લેજર' : 'Machinery Loans & EMI Ledger')} ({loans.length})</span>
            <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-white/20 text-white uppercase font-black">
              Active
            </span>
          </button>
          <button
            onClick={() => setActiveTab('equity')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              activeTab === 'equity'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <PieChart className="w-3.5 h-3.5" />
            <span>{settings?.customAliases?.equity || (lang === 'gu' ? 'પાર્ટનર મૂડી અને ડિવિડન્ડ' : 'Partner Equity & Dividends')} ({partners.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('asset_pnl')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              activeTab === 'asset_pnl'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{lang === 'gu' ? 'મશીનવાર P&L અને વહેંચણી' : lang === 'hi' ? 'मशीनवार लाभ-हानि व साझेदारी' : 'Asset-Level P&L & Splits'}</span>
            <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-emerald-500/30 text-emerald-300 uppercase font-black">
              Fleet P&L
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {onNavigateToMasterCashFlow && (
            <button
              type="button"
              onClick={onNavigateToMasterCashFlow}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 text-orange-400 text-xs font-bold transition active:scale-95"
              title={lang === 'gu' ? '૫૦/૫૦ ભાગીદારી ખાતાવહી માસ્ટર કેશ ફ્લો માં જુઓ' : 'View 50/50 Partnership in Master Cash Flow'}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>{lang === 'gu' ? '૫૦/૫૦ ભાગીદારી (કેશ ફ્લો) →' : '50/50 Partnership (Cash Flow) →'}</span>
            </button>
          )}
          {activeTab === 'equity' ? (
            <button
              onClick={() => setIsPartnerModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add Partner</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Information Banner: 50% Partnership now in Master Cash Flow */}
      {onNavigateToMasterCashFlow && (
        <div className="p-3 rounded-2xl bg-gradient-to-r from-orange-500/10 via-amber-500/5 to-slate-900 border border-orange-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-lg bg-orange-500 text-white">
              <Scale className="w-3.5 h-3.5" />
            </span>
            <span className="text-slate-600 dark:text-slate-300">
              {lang === 'gu'
                ? '૫૦/૫૦ ભાગીદારી અને મેન્ટેનન્સ ખાતાવહી હવે મુખ્ય કેશ ફ્લો (Master Cash Flow) માં સામેલ કરવામાં આવી છે.'
                : '50/50 Partnership & Maintenance Ledger is now officially located inside Master Cash Flow.'}
            </span>
          </div>
          <button
            type="button"
            onClick={onNavigateToMasterCashFlow}
            className="px-3 py-1 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold transition self-start sm:self-auto shrink-0 shadow-sm"
          >
            {lang === 'gu' ? 'કેશ ફ્લો પર જાઓ →' : 'Go to Master Cash Flow →'}
          </button>
        </div>
      )}

      {/* Machinery Loans & EMI Ledger Merged View */}
      {activeTab === 'loans_emi' && (
        <div className="space-y-4">
          <EMILedger
            loans={loans}
            emiHistory={emiHistory || []}
            machines={machines}
            settings={settings || ({ companyName: 'Master Machinery' } as any)}
            lang={lang}
            onAddLoan={onAddLoan}
            onUpdateLoan={onUpdateLoan || (() => {})}
            onDeleteLoan={onDeleteLoan || (() => {})}
            onRecordEmiPayment={onRecordEmiPayment}
            onUpdateEmiPayment={onUpdateEmiPayment}
            onApproveEmiPayment={onApproveEmiPayment}
            onDeleteEmiPayment={onDeleteEmiPayment}
            onViewReceipt={onViewReceipt}
          />
        </div>
      )}

      {/* Partner Equity View */}
      {activeTab === 'equity' && (() => {
        const dividendRules = settings?.dividendRules;
        const isReserveActive = dividendRules?.reserveThresholdEnabled !== false;
        const minOperatingFloat = isReserveActive ? (dividendRules?.minOperatingFloat ?? 100000) : 0;
        const depreciationPercent = isReserveActive ? (dividendRules?.depreciationReservePercent ?? 10) : 0;
        const emergencyBuffer = isReserveActive ? (dividendRules?.emergencyRepairBuffer ?? 50000) : 0;

        const fleetDepreciationReserve = (Math.max(0, netProfit) * depreciationPercent) / 100;
        const totalReservedCapital = isReserveActive ? (minOperatingFloat + fleetDepreciationReserve + emergencyBuffer) : 0;
        const distributableProfitPool = Math.max(0, netProfit - totalReservedCapital);
        const isFloatProtected = netProfit < totalReservedCapital && isReserveActive;

        return (
          <div className="space-y-4">
            {/* Working Capital Reserve Guardrail Banner */}
            <div className="p-4 sm:p-5 rounded-[2rem] bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-slate-900 border border-amber-500/30 text-slate-800 dark:text-white space-y-3 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-500/20 pb-2.5">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-xl bg-amber-500 text-white font-bold">
                    <Landmark className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      {lang === 'gu' ? 'કાર્યકારી મૂડી અને અનામત ભંડોળ ગાર્ડરેલ' : 'Working Capital & Dividend Reserve Engine'}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {lang === 'gu'
                        ? 'ઓપરેશનલ કેશ ફ્લોટ, મશીનરી ઘસારો અને આકસ્મિક રીપેરિંગ બાદ કર્યા પછી જ ડિવિડન્ડ વહેંચણી.'
                        : 'Enforces mandatory operating float and fleet depreciation reserves before calculating partner dividend pool.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    isFloatProtected 
                      ? 'bg-rose-100 text-rose-800 border border-rose-300' 
                      : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  }`}>
                    {isFloatProtected ? 'Float Locked • અનામત સુરક્ષિત' : 'Dividends Unlocked • વહેંચણી યોગ્ય'}
                  </span>
                </div>
              </div>

              {/* Reserve Breakdown Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-white/70 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-500 block font-semibold uppercase">Gross Net Profit</span>
                  <p className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-0.5">
                    {formatCurrency(netProfit)}
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-white/70 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 block font-semibold uppercase">Min Float Reserve</span>
                  <p className="text-sm font-bold font-mono text-amber-600 dark:text-amber-400 mt-0.5">
                    -{formatCurrency(minOperatingFloat)}
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-white/70 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 block font-semibold uppercase">Depreciation ({depreciationPercent}%)</span>
                  <p className="text-sm font-bold font-mono text-amber-600 dark:text-amber-400 mt-0.5">
                    -{formatCurrency(fleetDepreciationReserve)}
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-white/70 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 block font-semibold uppercase">Breakdown Buffer</span>
                  <p className="text-sm font-bold font-mono text-amber-600 dark:text-amber-400 mt-0.5">
                    -{formatCurrency(emergencyBuffer)}
                  </p>
                </div>

                <div className="col-span-2 sm:col-span-1 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block font-semibold uppercase">Distributable Pool</span>
                  <p className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {formatCurrency(distributableProfitPool)}
                  </p>
                </div>
              </div>

              {isFloatProtected && (
                <div className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 p-2 rounded-xl border border-rose-200 dark:border-rose-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'gu'
                      ? `સુરક્ષા ચેતવણી: ન્યૂનતમ કાર્યકારી મૂડી (₹${minOperatingFloat.toLocaleString('en-IN')}) જાળવવા માટે ડિવિડન્ડ ઉપાડ અનામત રખાયેલ છે.`
                      : `Capital Guard: Dividend draws restricted to maintain minimum working float (₹${minOperatingFloat.toLocaleString('en-IN')}).`}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {partners.map((p) => {
                const partnerName = p.partnerName || p.name || 'Partner';
                const ownership = p.ownershipPercent ?? p.sharePercent ?? 0;
                const capital = p.initialCapitalInvested ?? p.capitalInvested ?? 0;
                const draws = p.totalDrawsTaken ?? p.totalDrawingsWithdrawn ?? 0;
                const phone = p.phone || p.contactNumber || '';

                const profitShare = (distributableProfitPool * ownership) / 100;
                const netReceivableDividend = Math.max(0, profitShare - draws);

                return (
                <div
                  key={p.id}
                  className="rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-3 flex flex-col justify-between hover:shadow-md transition text-slate-800 dark:text-white"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">{partnerName}</h3>
                        <span className="text-xs text-slate-500 dark:text-slate-400">{phone || 'Partner'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-900/50 text-xs font-mono font-bold">
                          {ownership}% Equity
                        </span>
                        {onDeletePartner && (
                          <button
                            onClick={() => {
                              setDeletePartnerTarget(p);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 rounded-xl transition"
                            title="Delete Partner Account"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">Capital Invested:</span>
                        <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{formatCurrency(capital)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">Calculated Profit Share:</span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(profitShare)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">Draws / Withdrawals:</span>
                        <span className="font-mono text-rose-600 dark:text-rose-400">-{formatCurrency(draws)}</span>
                      </div>

                      {/* Partner Shared Maintenance Split info */}
                      {partnerMaintenanceSummary[p.id] && partnerMaintenanceSummary[p.id].totalAllocated > 0 && (
                        <div className="pt-1.5 mt-1 border-t border-slate-100 dark:border-slate-800 text-[11px] space-y-0.5">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Shared Maintenance Share:</span>
                            <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                              {formatCurrency(partnerMaintenanceSummary[p.id].totalAllocated)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Settled Maintenance:</span>
                            <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                              {formatCurrency(partnerMaintenanceSummary[p.id].totalSettled)}
                            </span>
                          </div>
                          {partnerMaintenanceSummary[p.id].pending > 0 && (
                            <div className="flex justify-between font-bold text-amber-600 dark:text-amber-400">
                              <span>Pending Maintenance Split:</span>
                              <span className="font-mono">{formatCurrency(partnerMaintenanceSummary[p.id].pending)}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
                      <span className="text-slate-700 dark:text-slate-300 font-semibold">Net Dividend Due:</span>
                      <span className="font-mono font-black text-sm text-slate-900 dark:text-white">{formatCurrency(netReceivableDividend)}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                    <button
                      onClick={() => setSelectedPartnerForStatement(p)}
                      className="flex-1 py-2 px-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-xs font-bold text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-900/50 transition active:scale-98 flex items-center justify-center gap-1.5"
                      title="View Capital Passbook & Full Account Statement"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Passbook (ખાતાવહી)</span>
                    </button>
                    <button
                      onClick={() => {
                        setSelectedPartnerForDraw(p);
                        setIsDrawModalOpen(true);
                      }}
                      className="py-2 px-3 rounded-xl bg-orange-50 dark:bg-orange-950/40 hover:bg-orange-100 text-xs font-bold text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-900/40 transition active:scale-98"
                    >
                      + Draw
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ); })()}


      {/* Asset-Level P&L & Profit Distribution Module */}
      {activeTab === 'asset_pnl' && (() => {
        const fleetTotalRevenue = assetPnlReport.reduce((sum, a) => sum + a.totalRevenue, 0);
        const fleetTotalFuel = assetPnlReport.reduce((sum, a) => sum + a.totalFuelCost, 0);
        const fleetTotalMaint = assetPnlReport.reduce((sum, a) => sum + a.totalMaintenanceCost, 0);
        const fleetTotalEmi = assetPnlReport.reduce((sum, a) => sum + a.totalEmiPaid, 0);
        const fleetNetProfit = assetPnlReport.reduce((sum, a) => sum + a.netOperatingProfit, 0);
        const fleetMarginPercent = fleetTotalRevenue > 0 ? Math.round((fleetNetProfit / fleetTotalRevenue) * 100) : 0;

        const handleShareAssetWhatsApp = (asset: typeof assetPnlReport[0]) => {
          const partnersText = asset.partnerDistributions
            .map((p) => `• ${p.partnerName} (${p.ownershipPercent}%): ₹${p.allocatedProfit.toLocaleString('en-IN')}`)
            .join('\n');

          const text = `🚜 *${settings?.companyName || 'ADRINO CONSTRUCTIONS'} - ASSET P&L REPORT*\n` +
            `*Machine:* ${asset.machine.code} • ${asset.machine.name}\n` +
            `*Site Location:* ${asset.machine.currentSite || 'Active Yard'}\n` +
            `-----------------------------------\n` +
            `• *Total Revenue:* ₹${asset.totalRevenue.toLocaleString('en-IN')}\n` +
            `• *Fuel (Diesel):* ₹${asset.totalFuelCost.toLocaleString('en-IN')}\n` +
            `• *Maintenance & Spares:* ₹${asset.totalMaintenanceCost.toLocaleString('en-IN')}\n` +
            `• *EMI Paid:* ₹${asset.totalEmiPaid.toLocaleString('en-IN')}\n` +
            `-----------------------------------\n` +
            `*NET ASSET OPERATING PROFIT:* ₹${asset.netOperatingProfit.toLocaleString('en-IN')} (${asset.marginPercent}% Margin)\n\n` +
            `*Partner Profit Allocation:*\n${partnersText}\n\n` +
            `_Generated via Adrino Fleet & Heavy Machinery ERP_`;

          const encoded = encodeURIComponent(text);
          window.open(`https://wa.me/?text=${encoded}`, '_blank');
        };

        return (
          <div className="space-y-4">
            {/* Top Aggregate Fleet Operating Margin Hero */}
            <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 text-white shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-orange-400 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                    Asset-Level Machinery P&L & Equity Distribution Engine
                  </span>
                  <h3 className="text-xl font-black mt-1">
                    {lang === 'gu' ? 'મશીનવાર આવક, ખર્ચ અને નફા વહેંચણી' : lang === 'hi' ? 'मशीनवार आय, व्यय व लाभ बंटवारा' : 'Per-Machine Operating P&L & Profit Splits'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {lang === 'gu' ? 'દરેક મશીન માટે ભાડું, ડીઝલ, મેન્ટેનન્સ અને લોન હપ્તા ગણીને ભાગીદારો વચ્ચે નફાની ચોક્કસ ગણતરી.' : 'Individual machinery revenue minus direct diesel, spares, and financing costs partitioned by partner equity.'}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Fleet Net Operating Margin</span>
                  <span className={`text-2xl font-black font-mono ${fleetNetProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatCurrency(fleetNetProfit)}
                  </span>
                  <span className="block text-[10px] font-mono text-slate-400">
                    {fleetMarginPercent}% overall margin
                  </span>
                </div>
              </div>

              {/* 4-KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-800 text-xs">
                <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Machine Revenue</span>
                  <p className="text-base font-bold font-mono text-emerald-400 mt-0.5">{formatCurrency(fleetTotalRevenue)}</p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Diesel & Fuel</span>
                  <p className="text-base font-bold font-mono text-amber-400 mt-0.5">{formatCurrency(fleetTotalFuel)}</p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Spares & Maintenance</span>
                  <p className="text-base font-bold font-mono text-rose-400 mt-0.5">{formatCurrency(fleetTotalMaint)}</p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">EMI Financing Cost</span>
                  <p className="text-base font-bold font-mono text-blue-400 mt-0.5">{formatCurrency(fleetTotalEmi)}</p>
                </div>
              </div>
            </div>

            {/* Machine-by-Machine List */}
            {assetPnlReport.length === 0 ? (
              <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
                <Truck className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                <p className="text-xs font-bold">No machinery assets registered in the system.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {assetPnlReport.map((asset) => {
                  const m = asset.machine;
                  const isProfitable = asset.netOperatingProfit >= 0;

                  return (
                    <div
                      key={m.id}
                      className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4 text-slate-800 dark:text-slate-200"
                    >
                      {/* Asset Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-orange-50 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-800/60 flex items-center justify-center shrink-0">
                            <Truck className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-xs bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                                {m.code}
                              </span>
                              <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                                {m.name}
                              </h4>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {m.type} &middot; Site: <strong className="text-slate-700 dark:text-slate-300">{m.currentSite || 'Main Depot'}</strong>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-auto">
                          <button
                            onClick={() => handleShareAssetWhatsApp(asset)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shadow-xs"
                            title="Share Asset P&L Report on WhatsApp"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>WhatsApp Report</span>
                          </button>
                        </div>
                      </div>

                      {/* Revenue, Costs & Operating Margin Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                        <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60">
                          <span className="text-[10px] text-slate-500 uppercase font-bold block">Rental Revenue</span>
                          <span className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(asset.totalRevenue)}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60">
                          <span className="text-[10px] text-slate-500 uppercase font-bold block">Diesel Fuel</span>
                          <span className="text-sm font-bold font-mono text-amber-600 dark:text-amber-400">
                            -{formatCurrency(asset.totalFuelCost)}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60">
                          <span className="text-[10px] text-slate-500 uppercase font-bold block">Maintenance</span>
                          <span className="text-sm font-bold font-mono text-rose-600 dark:text-rose-400">
                            -{formatCurrency(asset.totalMaintenanceCost)}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60">
                          <span className="text-[10px] text-slate-500 uppercase font-bold block">Loan EMI Paid</span>
                          <span className="text-sm font-bold font-mono text-blue-600 dark:text-blue-400">
                            -{formatCurrency(asset.totalEmiPaid)}
                          </span>
                        </div>
                        <div className={`col-span-2 sm:col-span-1 p-2.5 rounded-2xl border ${
                          isProfitable
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300'
                            : 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-300'
                        }`}>
                          <span className="text-[10px] uppercase font-bold block opacity-80">Net Machine P&L</span>
                          <span className="text-sm font-black font-mono">
                            {formatCurrency(asset.netOperatingProfit)}
                          </span>
                          <span className="block text-[9px] font-bold mt-0.5 opacity-75">
                            {asset.marginPercent}% Operating Margin
                          </span>
                        </div>
                      </div>

                      {/* Partner Distribution Breakdown */}
                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Partner Net Dividend Allocation for {m.code}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Partitioned by Partner Ownership %
                          </span>
                        </div>

                        {asset.partnerDistributions.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">No partners configured. Go to the "Partner Equity" tab to add partners.</p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                            {asset.partnerDistributions.map((p) => (
                              <div
                                key={p.partnerId}
                                className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                              >
                                <div>
                                  <p className="font-bold text-slate-900 dark:text-white">{p.partnerName}</p>
                                  <span className="text-[10px] text-slate-400 font-mono">
                                    Equity: {p.ownershipPercent}%
                                  </span>
                                </div>
                                <div className="text-right">
                                  <span className="text-[9px] text-slate-400 uppercase font-semibold block">Share</span>
                                  <span className={`font-mono font-bold text-xs ${p.allocatedProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                    {formatCurrency(p.allocatedProfit)}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* Record Partner Draw Modal */}
      {isDrawModalOpen && selectedPartnerForDraw && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <h3 className="text-sm font-bold uppercase tracking-wider">Record Partner Profit Drawing</h3>
              <button onClick={() => setIsDrawModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDraw} className="p-6 space-y-4 text-slate-800">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <p className="text-slate-900 font-bold">{selectedPartnerForDraw.partnerName || selectedPartnerForDraw.name || 'Partner'}</p>
                <p className="text-slate-500">Equity Share: {selectedPartnerForDraw.ownershipPercent ?? selectedPartnerForDraw.sharePercent ?? 0}%</p>
                <p className="text-slate-500">Total Drawn Till Date: <strong className="text-slate-800 font-mono">{formatCurrency(selectedPartnerForDraw.totalDrawsTaken ?? selectedPartnerForDraw.totalDrawingsWithdrawn ?? 0)}</strong></p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Drawing Amount (₹)</label>
                <input
                  type="number"
                  required
                  min="1000"
                  step="1000"
                  value={drawAmount}
                  onChange={(e) => setDrawAmount(parseFloat(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsDrawModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-900/20"
                >
                  Save Partner Draw
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Loan Facility Modal (Enables Modifying Loan Amounts & Automated Monthly Interest Calculation) */}
      {isLoanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl my-2 sm:my-auto animate-in fade-in duration-150">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                <Landmark className="w-4 h-4 text-orange-400" />
                <span>{editingLoan ? 'Modify Loan Amount & Parameters' : 'Add Commercial Asset Loan Facility'}</span>
              </h3>
              <button onClick={() => setIsLoanModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLoan} className="p-6 space-y-4 text-slate-800 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Equipment Name *</label>
                  <input
                    type="text"
                    required
                    value={loanForm.machineName}
                    onChange={(e) => setLoanForm({ ...loanForm, machineName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Equipment Code *</label>
                  <input
                    type="text"
                    required
                    value={loanForm.machineCode}
                    onChange={(e) => setLoanForm({ ...loanForm, machineCode: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Financer / Bank *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. HDFC Commercial Finance"
                    value={loanForm.financerName}
                    onChange={(e) => setLoanForm({ ...loanForm, financerName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Loan Account No. *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. LN-9988112"
                    value={loanForm.loanAccountNo}
                    onChange={(e) => setLoanForm({ ...loanForm, loanAccountNo: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Principal Amount (Loan Amount) & Automated Calculation Trigger */}
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-900 flex items-center gap-1.5 text-xs">
                    <Calculator className="w-3.5 h-3.5 text-amber-600" />
                    Loan Amount & Automated Interest Engine
                  </span>
                  <button
                    type="button"
                    onClick={handleAutoCalculateInterest}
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
                      value={loanForm.principalAmount}
                      onChange={(e) => setLoanForm({ ...loanForm, principalAmount: parseFloat(e.target.value) || 0 })}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Interest Rate (% p.a.) *</label>
                    <input
                      type="number"
                      step="0.05"
                      required
                      value={loanForm.interestRatePercent}
                      onChange={(e) => setLoanForm({ ...loanForm, interestRatePercent: parseFloat(e.target.value) || 0 })}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tenure (Months) *</label>
                    <input
                      type="number"
                      required
                      value={loanForm.tenureMonths}
                      onChange={(e) => setLoanForm({ ...loanForm, tenureMonths: parseInt(e.target.value) || 0 })}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                {/* Live Calculated Stats */}
                {(() => {
                  const p = Number(loanForm.principalAmount) || 0;
                  const r = Number(loanForm.interestRatePercent) || 8.5;
                  const t = Number(loanForm.tenureMonths) || 48;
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

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly EMI Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    value={loanForm.monthlyEmiAmount}
                    onChange={(e) => setLoanForm({ ...loanForm, monthlyEmiAmount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 font-bold focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lang === 'gu' ? 'ચૂકવેલ EMI સંખ્યા (0 કે 1 થી શરૂ કરો)' : 'Paid EMIs Count (Start at 0 or 1)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={loanForm.paidEmisCount ?? 0}
                    onChange={(e) => setLoanForm({ ...loanForm, paidEmisCount: Math.max(0, parseInt(e.target.value) || 0) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Next EMI Due Date</label>
                  <input
                    type="date"
                    value={loanForm.nextEmiDueDate}
                    onChange={(e) => setLoanForm({ ...loanForm, nextEmiDueDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsLoanModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-900/20"
                >
                  {editingLoan ? 'Update Loan Facility' : 'Save Loan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Repayment Modal (Drafts & Receipt Attachment Support) */}
      {repayLoanTarget && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl my-2 sm:my-auto animate-in fade-in duration-150">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-400" />
                <span>Record Loan Repayment (Draft or Confirm)</span>
              </h3>
              <button onClick={() => setRepayLoanTarget(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => handleSubmitRepay(e)} className="p-6 space-y-4 text-slate-800 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold">Equipment</span>
                  <p className="font-bold text-slate-900">{repayLoanTarget.machineCode} - {repayLoanTarget.machineName}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold">Financier / A/c</span>
                  <p className="text-slate-700">{repayLoanTarget.financerName || repayLoanTarget.financierBank} • {repayLoanTarget.loanAccountNo}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Repayment Date *</label>
                  <input
                    type="date"
                    required
                    value={repayForm.date}
                    onChange={(e) => setRepayForm({ ...repayForm, date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Repayment Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    min="100"
                    value={repayForm.amount}
                    onChange={(e) => setRepayForm({ ...repayForm, amount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Automated Monthly Interest Split Preview */}
              {(() => {
                const amt = Number(repayForm.amount) || 0;
                const bal = repayLoanTarget.remainingBalance ?? repayLoanTarget.principalAmount ?? 0;
                const rate = repayLoanTarget.interestRatePercent ?? repayLoanTarget.annualInterestRate ?? 8.5;
                const { principalPortion, interestPortion } = calculateEmiPortions(bal, amt, rate);
                return (
                  <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-emerald-800 uppercase font-bold block">Principal Component</span>
                      <strong className="text-emerald-900 font-mono">{formatCurrency(principalPortion)}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-amber-800 uppercase font-bold block">Interest Component</span>
                      <strong className="text-amber-900 font-mono">{formatCurrency(interestPortion)}</strong>
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Mode</label>
                  <select
                    value={repayForm.paymentMode}
                    onChange={(e) => setRepayForm({ ...repayForm, paymentMode: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  >
                    <option value="Auto-Debit (ECS/NACH)">Auto-Debit (ECS/NACH)</option>
                    <option value="Bank Transfer (NEFT/RTGS)">Bank Transfer (NEFT/RTGS)</option>
                    <option value="Cheque">Bank Cheque</option>
                    <option value="UPI">UPI Direct</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bank UTR / Ref Number</label>
                  <input
                    type="text"
                    placeholder="e.g. UTR-99881122"
                    value={repayForm.referenceNo}
                    onChange={(e) => setRepayForm({ ...repayForm, referenceNo: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Narration & Remarks</label>
                <input
                  type="text"
                  value={repayForm.remarks}
                  onChange={(e) => setRepayForm({ ...repayForm, remarks: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>

              {/* Bank-issued payment receipt attachment */}
              <div>
                <VoucherUploadZone
                  voucherUrl={repayForm.voucherUrl}
                  voucherName={repayForm.voucherName}
                  voucherType={repayForm.voucherType}
                  voucherSize={repayForm.voucherSize}
                  onVoucherChange={(data) =>
                    setRepayForm((prev) => ({
                      ...prev,
                      voucherUrl: data.voucherUrl,
                      voucherName: data.voucherName,
                      voucherType: data.voucherType,
                      voucherSize: data.voucherSize,
                    }))
                  }
                  label="Attach Bank-Issued Payment Receipt / UTR Slip"
                  subLabel="Upload official bank advice slip, debit screenshot or receipt (PNG, JPG, PDF)"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setRepayLoanTarget(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold w-full sm:w-auto"
                >
                  Cancel
                </button>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={(e) => handleSubmitRepay(e, 'DRAFT')}
                    className="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold transition flex-1 sm:flex-initial"
                  >
                    Save as Draft Repayment
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleSubmitRepay(e, 'APPROVED')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-900/20 transition flex-1 sm:flex-initial"
                  >
                    Post to Master Ledger
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Partner Modal */}
      {isPartnerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                <PieChart className="w-4 h-4 text-blue-400" />
                Add Business Partner / Shareholder
              </h3>
              <button onClick={() => setIsPartnerModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePartner} className="p-6 space-y-4 text-slate-800">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Partner Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Vikramaditya Solanki"
                  value={partnerForm.partnerName}
                  onChange={(e) => setPartnerForm({ ...partnerForm, partnerName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ownership Percent (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={partnerForm.ownershipPercent}
                    onChange={(e) => setPartnerForm({ ...partnerForm, ownershipPercent: parseFloat(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 font-bold focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Capital (₹)</label>
                  <input
                    type="number"
                    value={partnerForm.initialCapitalInvested}
                    onChange={(e) => setPartnerForm({ ...partnerForm, initialCapitalInvested: parseFloat(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsPartnerModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-900/20"
                >
                  Save Partner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Loan Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={!!deleteLoanTarget}
        title={lang === 'gu' ? 'લોન રેકોર્ડ કાઢી નાખો' : lang === 'hi' ? 'ऋण रिकॉर्ड हटाएं' : 'Delete Loan Facility'}
        itemName={deleteLoanTarget ? `${deleteLoanTarget.machineCode || deleteLoanTarget.machineName} • ${deleteLoanTarget.financerName || 'Financer'}` : ''}
        lang={lang}
        onConfirm={() => {
          if (deleteLoanTarget && onDeleteLoan) {
            onDeleteLoan(deleteLoanTarget.id);
            setDeleteLoanTarget(null);
          }
        }}
        onClose={() => setDeleteLoanTarget(null)}
      />

      {/* Delete Partner Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={!!deletePartnerTarget}
        title={lang === 'gu' ? 'ભાગીદાર ખાતું કાઢી નાખો' : lang === 'hi' ? 'ભાગીદાર ખાતું કાઢી નાખો' : 'Delete Partner Equity Record'}
        itemName={deletePartnerTarget ? `${deletePartnerTarget.partnerName || deletePartnerTarget.name} • ${deletePartnerTarget.ownershipPercent ?? deletePartnerTarget.sharePercent}% Equity` : ''}
        lang={lang}
        onConfirm={() => {
          if (deletePartnerTarget && onDeletePartner) {
            onDeletePartner(deletePartnerTarget.id);
            setDeletePartnerTarget(null);
          }
        }}
        onClose={() => setDeletePartnerTarget(null)}
      />

      {/* Partner Capital Passbook (ખાતાવહી) & Statement Modal */}
      <PartnerCapitalStatementModal
        isOpen={!!selectedPartnerForStatement}
        onClose={() => setSelectedPartnerForStatement(null)}
        partner={selectedPartnerForStatement}
        settings={settings || ({ companyName: 'Master Machinery' } as any)}
        lang={lang}
        netProfit={netProfit}
        partnerMaintenanceExpenses={partnerMaintenanceExpenses}
        ledger={ledger}
        onRecordPartnerDraw={onRecordPartnerDraw}
      />
    </div>
  );
};
