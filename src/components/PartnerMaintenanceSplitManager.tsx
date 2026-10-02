import React, { useState, useMemo } from 'react';
import {
  PartnerMaintenanceExpense,
  PartnerPaymentSplit,
  PartnerSettlementPayment,
  ItemizedPartCost,
  ItemizedLaborCost,
  PartnerEquity,
  MachineAsset,
  CompanySettings,
  Language,
} from '../types/erp';
import { formatCurrency, formatDate } from '../utils/formatters';
import { VoucherUploadZone } from './VoucherUploadZone';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import {
  PlusCircle,
  X,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  AlertCircle,
  Paperclip,
  Search,
  CreditCard,
  Building,
  UserCheck,
  Calendar,
  DollarSign,
  FileText,
  Eye,
  Check,
  Tag,
  Wallet,
  ArrowRight,
  History,
  FileCheck,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';

interface Props {
  expenses: PartnerMaintenanceExpense[];
  partners: PartnerEquity[];
  machines: MachineAsset[];
  settings: CompanySettings;
  lang: Language;
  onAddExpense: (expense: PartnerMaintenanceExpense) => void;
  onUpdateExpense: (expense: PartnerMaintenanceExpense) => void;
  onDeleteExpense: (id: string) => void;
  onSettleSplit?: (
    expenseId: string,
    splitId: string,
    settlementData: {
      settledAmount: number;
      paymentAmount?: number;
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
}

export const PartnerMaintenanceSplitManager: React.FC<Props> = ({
  expenses = [],
  partners = [],
  machines = [],
  settings,
  lang,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
  onSettleSplit,
}) => {
  // Navigation / View modes: Table of purchases & 50/50 splits, Repayment & Settlement log table, or Net Balance summary
  const [activeView, setActiveView] = useState<'EXPENSE_TABLE' | 'SETTLEMENT_LOG_TABLE' | 'NET_SUMMARY'>('EXPENSE_TABLE');

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'SETTLED' | 'PARTIAL' | 'PENDING'>('ALL');
  const [filterMachine, setFilterMachine] = useState<string>('ALL');
  const [filterPartner, setFilterPartner] = useState<string>('ALL');
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(expenses[0]?.id || null);

  // Modals
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<PartnerMaintenanceExpense | null>(null);
  const [deleteExpenseTarget, setDeleteExpenseTarget] = useState<PartnerMaintenanceExpense | null>(null);
  const [historyModalExpense, setHistoryModalExpense] = useState<PartnerMaintenanceExpense | null>(null);

  // Quick Settle Modal states (Partner B paying Partner A)
  const [quickSettleTarget, setQuickSettleTarget] = useState<{
    expense: PartnerMaintenanceExpense;
    split: PartnerPaymentSplit;
  } | null>(null);

  const [quickSettleForm, setQuickSettleForm] = useState<{
    settlementDate: string;
    payingAmount: number;
    paymentMethod: string;
    referenceNo: string;
    notes: string;
    receiptUrl?: string;
    receiptName?: string;
    receiptType?: string;
    receiptSize?: number;
  }>({
    settlementDate: new Date().toISOString().split('T')[0],
    payingAmount: 0,
    paymentMethod: 'UPI',
    referenceNo: '',
    notes: '',
  });

  // Receipt Preview Modal
  const [viewingReceipt, setViewingReceipt] = useState<{
    title: string;
    url: string;
    name?: string;
    date?: string;
    amount?: number;
  } | null>(null);

  // Purchase / Expense Form State
  const initialFormState = {
    voucherNumber: String(expenses.length + 1).padStart(2, '0'),
    date: new Date().toISOString().split('T')[0],
    machineId: machines[0]?.id || '',
    machineCode: machines[0]?.code || 'FLEET-GEN',
    machineName: machines[0]?.name || 'General Fleet Asset',
    vendorName: '',
    category: 'Preventive Maintenance',
    description: '',
    quantity: 1,
    pricePerUnit: 0,
    laborCost: 0,
    transportCost: 0,
    totalCost: 50000,
    parts: [] as ItemizedPartCost[],
    labor: [] as ItemizedLaborCost[],
    vendorPaymentMethod: 'Bank Transfer (NEFT/RTGS)',
    vendorPaymentRef: '',
    voucherUrl: '',
    voucherName: '',
    voucherType: '',
    voucherSize: 0,
    fundedByPartnerId: partners[0]?.id || '',
    splitRatioType: '50_50' as '50_50' | 'CUSTOM',
  };

  const [formData, setFormData] = useState(initialFormState);
  const [customSplits, setCustomSplits] = useState<PartnerPaymentSplit[]>([]);

  // Computed summary metrics
  const metrics = useMemo(() => {
    let totalExpense = 0;
    let totalSettled = 0;
    let totalPending = 0;

    expenses.forEach((exp) => {
      const gTotal = exp.grandTotal || exp.totalCost || 0;
      const sAmt = exp.totalSettledAmount || 0;
      totalExpense += gTotal;
      totalSettled += sAmt;
      totalPending += Math.max(0, gTotal - sAmt);
    });

    return {
      totalExpense,
      totalSettled,
      totalPending,
      percentSettled: totalExpense > 0 ? Math.round((totalSettled / totalExpense) * 100) : 0,
    };
  }, [expenses]);

  // Aggregate Chronological Settlement Payments Log across ALL expenses
  const allSettlementPayments = useMemo(() => {
    const list: (PartnerSettlementPayment & {
      expenseVoucher: string;
      expenseDescription: string;
      expenseMachineCode: string;
      expenseDate: string;
      expenseTotal: number;
      expenseStatus: string;
    })[] = [];

    expenses.forEach((exp) => {
      (exp.settlementHistory || []).forEach((sh) => {
        list.push({
          ...sh,
          expenseVoucher: exp.voucherNumber,
          expenseDescription: exp.description,
          expenseMachineCode: exp.machineCode,
          expenseDate: exp.date,
          expenseTotal: exp.grandTotal || exp.totalCost || 0,
          expenseStatus: exp.overallSettlementStatus,
        });
      });
    });

    return list.sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime());
  }, [expenses]);

  // Net Balance Settlement Summary across partners
  const netSettlementSummary = useMemo(() => {
    const pA = partners[0] || { id: 'p-01', partnerName: 'Partner A' };
    const pB = partners[1] || { id: 'p-02', partnerName: 'Partner B' };

    let pAPurchasesFunded = 0;
    let pBPurchasesFunded = 0;
    let pBSettledToA = 0;
    let pASettledToB = 0;

    expenses.forEach((exp) => {
      const total = exp.grandTotal || exp.totalCost || 0;
      const funderId = exp.fundedByPartnerId || pA.id;
      if (funderId === pA.id) {
        pAPurchasesFunded += total;
      } else {
        pBPurchasesFunded += total;
      }

      (exp.settlementHistory || []).forEach((pmt) => {
        if (pmt.paidByPartnerId === pB.id && pmt.receivedByPartnerId === pA.id) {
          pBSettledToA += pmt.amount;
        } else if (pmt.paidByPartnerId === pA.id && pmt.receivedByPartnerId === pB.id) {
          pASettledToB += pmt.amount;
        }
      });
    });

    const pBOwesForA = Math.round(pAPurchasesFunded * 0.5);
    const pAOwesForB = Math.round(pBPurchasesFunded * 0.5);

    const pBNetDebt = Math.max(0, (pBOwesForA - pBSettledToA) - (pAOwesForB - pASettledToB));
    const pANetDebt = Math.max(0, (pAOwesForB - pASettledToB) - (pBOwesForA - pBSettledToA));

    return {
      partnerA: pA,
      partnerB: pB,
      pAPurchasesFunded,
      pBPurchasesFunded,
      pBOwesForA,
      pAOwesForB,
      pBSettledToA,
      pASettledToB,
      pBRemainingOwed: Math.max(0, pBOwesForA - pBSettledToA),
      pARemainingOwed: Math.max(0, pAOwesForB - pASettledToB),
      netWhoOwesWhom: pBNetDebt > 0 ? 'B_OWES_A' : pANetDebt > 0 ? 'A_OWES_B' : 'ALL_SETTLED',
      netDebtAmount: Math.max(pBNetDebt, pANetDebt),
    };
  }, [expenses, partners]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      if (filterStatus === 'SETTLED' && exp.overallSettlementStatus !== 'SETTLED') return false;
      if (filterStatus === 'PARTIAL' && exp.overallSettlementStatus !== 'PARTIAL') return false;
      if (filterStatus === 'PENDING' && exp.overallSettlementStatus !== 'PENDING') return false;
      if (filterMachine !== 'ALL' && exp.machineId !== filterMachine) return false;
      if (filterPartner !== 'ALL' && !exp.splits?.some((s) => s.partnerId === filterPartner)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          exp.voucherNumber.toLowerCase().includes(q) ||
          exp.description.toLowerCase().includes(q) ||
          exp.machineCode.toLowerCase().includes(q) ||
          (exp.vendorName || '').toLowerCase().includes(q) ||
          (exp.fundedByPartnerName || '').toLowerCase().includes(q) ||
          (exp.dueFromPartnerName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [expenses, filterStatus, filterMachine, filterPartner, searchQuery]);

  const selectedEntry = useMemo(() => {
    return expenses.find((e) => e.id === selectedEntryId) || null;
  }, [expenses, selectedEntryId]);

  // Sync formData totals
  const formTotals = useMemo(() => {
    const partsTotal = formData.parts.reduce((sum, p) => sum + (p.total || 0), 0);
    const laborTotal = formData.labor.reduce((sum, l) => sum + (l.total || 0), 0);
    const directCost = formData.totalCost || 0;
    const base = (formData.quantity || 1) * (formData.pricePerUnit || 0);
    const itemizedSum = base + (formData.laborCost || 0) + (formData.transportCost || 0) + partsTotal + laborTotal;
    const grandTotal = Math.max(directCost, itemizedSum) || directCost || itemizedSum;

    return {
      partsTotal,
      laborTotal,
      grandTotal,
    };
  }, [formData]);

  const generateDefaultFiftyFiftySplits = (totalAmount: number, funderId: string) => {
    const pA = partners[0] || { id: 'p-01', partnerName: 'Partner A' };
    const pB = partners[1] || { id: 'p-02', partnerName: 'Partner B' };
    const activePartners = partners.length >= 2 ? partners : [pA, pB];

    const splitHalf = Math.round(totalAmount / 2);

    return activePartners.map((p, idx) => {
      const isFunder = p.id === funderId;
      const partnerName = p.partnerName || p.name || `Partner ${idx + 1}`;
      return {
        id: `sp-${Date.now()}-${idx}`,
        partnerId: p.id,
        partnerName,
        allocatedPercent: 50,
        allocatedAmount: splitHalf,
        settledAmount: isFunder ? splitHalf : 0,
        settlementStatus: isFunder ? 'SETTLED' : 'PENDING',
        settlementDate: new Date().toISOString().split('T')[0],
        paymentMethod: 'UPI',
        notes: isFunder
          ? `${partnerName} paid full amount upfront. 50% own share settled.`
          : `50% share (₹${splitHalf.toLocaleString()}) owed to ${activePartners.find((f) => f.id === funderId)?.partnerName || 'Partner A'}.`,
      } as PartnerPaymentSplit;
    });
  };

  const handleOpenAdd = () => {
    const nextNo = String(expenses.length + 1).padStart(2, '0');
    const funderId = partners[0]?.id || 'p-01';
    const initialCost = 50000;

    setFormData({
      ...initialFormState,
      voucherNumber: nextNo,
      fundedByPartnerId: funderId,
      totalCost: initialCost,
    });

    const initialSplits = generateDefaultFiftyFiftySplits(initialCost, funderId);
    setCustomSplits(initialSplits);
    setEditingExpense(null);
    setIsAddEditModalOpen(true);
  };

  const handleOpenEdit = (exp: PartnerMaintenanceExpense) => {
    setEditingExpense(exp);
    setFormData({
      voucherNumber: exp.voucherNumber,
      date: exp.date,
      machineId: exp.machineId,
      machineCode: exp.machineCode,
      machineName: exp.machineName || '',
      vendorName: exp.vendorName || '',
      category: exp.category,
      description: exp.description,
      quantity: exp.quantity || 1,
      pricePerUnit: exp.pricePerUnit || 0,
      laborCost: exp.laborCost || 0,
      transportCost: exp.transportCost || 0,
      totalCost: exp.totalCost || exp.grandTotal || 0,
      parts: exp.parts || [],
      labor: exp.labor || [],
      vendorPaymentMethod: exp.vendorPaymentMethod || 'Bank Transfer (NEFT/RTGS)',
      vendorPaymentRef: exp.vendorPaymentRef || '',
      voucherUrl: exp.voucherUrl || '',
      voucherName: exp.voucherName || '',
      voucherType: exp.voucherType || '',
      voucherSize: exp.voucherSize || 0,
      fundedByPartnerId: exp.fundedByPartnerId || partners[0]?.id || '',
      splitRatioType: '50_50',
    });
    setCustomSplits(exp.splits || []);
    setIsAddEditModalOpen(true);
  };

  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const { grandTotal, partsTotal, laborTotal } = formTotals;

    // Build 50-50 splits
    const funderPartner = partners.find((p) => p.id === formData.fundedByPartnerId) || partners[0] || { id: 'p-01', partnerName: 'Partner A' };
    const otherPartner = partners.find((p) => p.id !== formData.fundedByPartnerId) || partners[1] || { id: 'p-02', partnerName: 'Partner B' };

    const halfShare = Math.round(grandTotal / 2);

    let finalSplits: PartnerPaymentSplit[];
    if (customSplits.length >= 2) {
      finalSplits = customSplits.map((sp) => {
        const isFunder = sp.partnerId === formData.fundedByPartnerId;
        const allocated = Math.round((grandTotal * (sp.allocatedPercent || 50)) / 100);
        return {
          ...sp,
          allocatedAmount: allocated,
          settledAmount: isFunder ? allocated : sp.settledAmount,
          settlementStatus: isFunder || sp.settledAmount >= allocated ? 'SETTLED' : sp.settledAmount > 0 ? 'PARTIAL' : 'PENDING',
        } as PartnerPaymentSplit;
      });
    } else {
      finalSplits = [
        {
          id: `sp-${Date.now()}-1`,
          partnerId: funderPartner.id,
          partnerName: funderPartner.partnerName || funderPartner.name || 'Partner A',
          allocatedPercent: 50,
          allocatedAmount: halfShare,
          settledAmount: halfShare,
          settlementStatus: 'SETTLED',
          settlementDate: formData.date,
          paymentMethod: 'Bank Transfer (NEFT/RTGS)',
          notes: `${funderPartner.partnerName || 'Partner A'} funded 100% upfront (₹${grandTotal.toLocaleString()}). Own 50% share settled.`,
        },
        {
          id: `sp-${Date.now()}-2`,
          partnerId: otherPartner.id,
          partnerName: otherPartner.partnerName || otherPartner.name || 'Partner B',
          allocatedPercent: 50,
          allocatedAmount: halfShare,
          settledAmount: 0,
          settlementStatus: 'PENDING',
          settlementDate: formData.date,
          paymentMethod: 'UPI',
          notes: `50% share (₹${halfShare.toLocaleString()}) owed to ${funderPartner.partnerName || 'Partner A'}.`,
        },
      ];
    }

    const totalSettled = finalSplits.reduce((sum, s) => sum + (s.settledAmount || 0), 0);
    const nonFunderSplit = finalSplits.find((s) => s.partnerId !== formData.fundedByPartnerId);
    const amountOwed = nonFunderSplit ? Math.max(0, nonFunderSplit.allocatedAmount - nonFunderSplit.settledAmount) : 0;

    const expensePayload: PartnerMaintenanceExpense = {
      id: editingExpense?.id || `pmx-${Date.now()}`,
      voucherNumber: formData.voucherNumber,
      date: formData.date,
      machineId: formData.machineId || machines[0]?.id || 'm-gen',
      machineCode: formData.machineCode || machines[0]?.code || 'FLEET',
      machineName: formData.machineName || machines[0]?.name || 'Fleet Equipment',
      vendorName: formData.vendorName,
      category: formData.category,
      description: formData.description,
      quantity: formData.quantity,
      pricePerUnit: formData.pricePerUnit,
      laborCost: formData.laborCost,
      transportCost: formData.transportCost,
      totalCost: grandTotal,
      grandTotal: grandTotal,
      parts: formData.parts,
      labor: formData.labor,
      totalPartsCost: partsTotal,
      totalLaborCost: laborTotal,
      splits: finalSplits,
      totalSettledAmount: totalSettled,
      remainingPendingAmount: Math.max(0, grandTotal - totalSettled),
      overallSettlementStatus: totalSettled >= grandTotal ? 'SETTLED' : totalSettled > 0 ? 'PARTIAL' : 'PENDING',
      fundedByPartnerId: formData.fundedByPartnerId,
      fundedByPartnerName: funderPartner.partnerName || funderPartner.name || 'Partner A',
      dueFromPartnerId: nonFunderSplit?.partnerId,
      dueFromPartnerName: nonFunderSplit?.partnerName || 'Partner B',
      amountOwed,
      settlementHistory: editingExpense?.settlementHistory || [],
      vendorPaymentMethod: formData.vendorPaymentMethod,
      vendorPaymentRef: formData.vendorPaymentRef,
      voucherUrl: formData.voucherUrl,
      voucherName: formData.voucherName,
      voucherType: formData.voucherType,
      voucherSize: formData.voucherSize,
      createdAt: editingExpense?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (editingExpense) onUpdateExpense(expensePayload);
    else onAddExpense(expensePayload);

    setIsAddEditModalOpen(false);
  };

  const handleOpenQuickSettle = (exp: PartnerMaintenanceExpense, split?: PartnerPaymentSplit) => {
    const targetSplit = split || exp.splits.find((s) => s.partnerId !== exp.fundedByPartnerId) || exp.splits[1] || exp.splits[0];
    if (!targetSplit) return;

    setQuickSettleTarget({ expense: exp, split: targetSplit });
    const remainingBalance = Math.max(0, targetSplit.allocatedAmount - targetSplit.settledAmount);

    setQuickSettleForm({
      settlementDate: new Date().toISOString().split('T')[0],
      payingAmount: remainingBalance,
      paymentMethod: 'UPI',
      referenceNo: '',
      notes: `Reimbursed 50% split for ${exp.description || exp.voucherNumber}`,
      receiptUrl: '',
      receiptName: '',
      receiptType: '',
      receiptSize: 0,
    });
  };

  const handleConfirmQuickSettle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickSettleTarget) return;
    const { expense, split } = quickSettleTarget;
    const paymentAmount = Number(quickSettleForm.payingAmount) || 0;
    const prevSettled = split.settledAmount || 0;
    const newSettledTotal = prevSettled + paymentAmount;

    const newPaymentLog: PartnerSettlementPayment = {
      id: `pay-${Date.now()}`,
      expenseId: expense.id,
      splitId: split.id,
      date: quickSettleForm.settlementDate,
      amount: paymentAmount,
      paidByPartnerId: split.partnerId,
      paidByPartnerName: split.partnerName,
      receivedByPartnerId: expense.fundedByPartnerId || '',
      receivedByPartnerName: expense.fundedByPartnerName || 'Partner A',
      paymentMethod: quickSettleForm.paymentMethod as any,
      referenceNo: quickSettleForm.referenceNo,
      receiptUrl: quickSettleForm.receiptUrl,
      receiptName: quickSettleForm.receiptName,
      receiptType: quickSettleForm.receiptType,
      receiptSize: quickSettleForm.receiptSize,
      notes: quickSettleForm.notes,
      createdAt: new Date().toISOString(),
    };

    if (onSettleSplit) {
      onSettleSplit(expense.id, split.id, {
        settledAmount: newSettledTotal,
        paymentAmount,
        settlementDate: quickSettleForm.settlementDate,
        paymentMethod: quickSettleForm.paymentMethod,
        referenceNo: quickSettleForm.referenceNo,
        receiptUrl: quickSettleForm.receiptUrl,
        receiptName: quickSettleForm.receiptName,
        receiptType: quickSettleForm.receiptType,
        receiptSize: quickSettleForm.receiptSize,
        notes: quickSettleForm.notes,
      });
    } else {
      const updatedSplits = expense.splits.map((s) => {
        if (s.id !== split.id) return s;
        return {
          ...s,
          settledAmount: newSettledTotal,
          settlementDate: quickSettleForm.settlementDate,
          paymentMethod: quickSettleForm.paymentMethod as any,
          referenceNo: quickSettleForm.referenceNo,
          receiptUrl: quickSettleForm.receiptUrl,
          settlementStatus: newSettledTotal >= s.allocatedAmount ? 'SETTLED' : 'PARTIAL',
        } as PartnerPaymentSplit;
      });

      const totalSettled = updatedSplits.reduce((sum, s) => sum + (s.settledAmount || 0), 0);
      const otherSplit = updatedSplits.find((s) => s.partnerId !== expense.fundedByPartnerId);
      const updatedHistory = [newPaymentLog, ...(expense.settlementHistory || [])];

      const updatedExpense: PartnerMaintenanceExpense = {
        ...expense,
        splits: updatedSplits,
        totalSettledAmount: totalSettled,
        overallSettlementStatus: totalSettled >= expense.grandTotal ? 'SETTLED' : 'PARTIAL',
        amountOwed: otherSplit ? Math.max(0, otherSplit.allocatedAmount - otherSplit.settledAmount) : 0,
        settlementHistory: updatedHistory,
      };

      onUpdateExpense(updatedExpense);
      if (historyModalExpense?.id === expense.id) {
        setHistoryModalExpense(updatedExpense);
      }
    }

    setQuickSettleTarget(null);
  };

  const handleAddPartRow = () => {
    const newPart: ItemizedPartCost = { id: `part-${Date.now()}`, partName: '', quantity: 1, unitPrice: 0, total: 0 };
    setFormData({ ...formData, parts: [...formData.parts, newPart] });
  };

  const handleUpdatePartRow = (id: string, field: keyof ItemizedPartCost, value: any) => {
    const updated = formData.parts.map((p) => {
      if (p.id !== id) return p;
      const up = { ...p, [field]: value };
      up.total = (up.quantity || 0) * (up.unitPrice || 0);
      return up;
    });
    setFormData({ ...formData, parts: updated });
  };

  const handleRemovePartRow = (id: string) => {
    setFormData({ ...formData, parts: formData.parts.filter((p) => p.id !== id) });
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 font-sans">
      {/* 1. TOP HEADER & VIEW MODE SELECTOR */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3.5 sm:px-6 py-3 sm:py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
              Partner Split Ledger: 50% - 50% Maintenance & Asset Buy
            </h1>
            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300">
              Audit Ready
            </span>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5">
            Log purchases paid 100% by one partner • Auto 50/50 split • Maintain repayment & settlement history log
          </p>
        </div>

        {/* View switcher tabs */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl self-start md:self-auto border border-slate-200 dark:border-slate-700 text-xs font-bold">
          <button
            onClick={() => setActiveView('EXPENSE_TABLE')}
            className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
              activeView === 'EXPENSE_TABLE'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-orange-500" />
            <span>Purchases & Splits Table</span>
          </button>

          <button
            onClick={() => setActiveView('SETTLEMENT_LOG_TABLE')}
            className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
              activeView === 'SETTLEMENT_LOG_TABLE'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5 text-emerald-500" />
            <span>Repayment Log ({allSettlementPayments.length})</span>
          </button>

          <button
            onClick={() => setActiveView('NET_SUMMARY')}
            className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
              activeView === 'NET_SUMMARY'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Wallet className="w-3.5 h-3.5 text-indigo-500" />
            <span>Net Balance Position</span>
          </button>
        </div>
      </header>

      {/* 2. NET SETTLEMENT STATUS BANNER */}
      <div className="px-3.5 sm:px-6 pt-3.5 sm:pt-4">
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-md border border-indigo-900/40">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300">
                  Real-Time Mutual Settlement Balance
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-2">
                {netSettlementSummary.netWhoOwesWhom === 'B_OWES_A' ? (
                  <>
                    <h2 className="text-lg sm:text-2xl font-black font-display text-white">
                      {netSettlementSummary.partnerB.partnerName || 'Partner B'} owes{' '}
                      <span className="text-orange-400">{netSettlementSummary.partnerA.partnerName || 'Partner A'}</span>:
                    </h2>
                    <span className="text-xl sm:text-3xl font-black font-mono text-emerald-400">
                      {formatCurrency(netSettlementSummary.netDebtAmount)}
                    </span>
                  </>
                ) : netSettlementSummary.netWhoOwesWhom === 'A_OWES_B' ? (
                  <>
                    <h2 className="text-lg sm:text-2xl font-black font-display text-white">
                      {netSettlementSummary.partnerA.partnerName || 'Partner A'} owes{' '}
                      <span className="text-orange-400">{netSettlementSummary.partnerB.partnerName || 'Partner B'}</span>:
                    </h2>
                    <span className="text-xl sm:text-3xl font-black font-mono text-emerald-400">
                      {formatCurrency(netSettlementSummary.netDebtAmount)}
                    </span>
                  </>
                ) : (
                  <>
                    <h2 className="text-lg sm:text-2xl font-black font-display text-emerald-300">
                      All Partner Accounts Fully Settled!
                    </h2>
                    <span className="text-sm font-semibold text-slate-300">No outstanding mutual reimbursement due.</span>
                  </>
                )}
              </div>
              <p className="text-[11px] text-slate-300">
                Calculated from 100% upfront purchases divided 50%-50% minus all recorded reimbursement payments.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={handleOpenAdd}
                className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-black uppercase tracking-wider rounded-xl transition shadow-md shadow-orange-950/30 flex items-center gap-2 active:scale-95"
              >
                <PlusCircle className="w-4 h-4" />
                <span>+ Log New Purchase (100% Paid)</span>
              </button>

              {netSettlementSummary.netDebtAmount > 0 && (
                <button
                  onClick={() => {
                    // Find an unsettled expense to open quick settle
                    const pendingExp = expenses.find((e) => e.overallSettlementStatus !== 'SETTLED');
                    if (pendingExp) {
                      const otherSplit = pendingExp.splits.find((s) => s.partnerId !== pendingExp.fundedByPartnerId);
                      if (otherSplit) handleOpenQuickSettle(pendingExp, otherSplit);
                    }
                  }}
                  className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black uppercase tracking-wider rounded-xl transition shadow-md shadow-emerald-950/30 flex items-center gap-2 active:scale-95"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Settle Due Amount</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <main className="flex-1 overflow-y-auto lg:overflow-hidden flex flex-col p-3.5 sm:p-6 space-y-4 min-h-0">
        {/* 3. ACTIONS & SEARCH BAR (Visible for tables) */}
        {activeView !== 'NET_SUMMARY' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleOpenAdd}
                className="px-3.5 sm:px-4 py-2 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center gap-2"
              >
                <PlusCircle className="w-4 h-4 text-orange-400" />
                <span>New Purchase Log</span>
              </button>

              <div className="relative flex-1 sm:flex-initial">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search voucher, parts, vendor..."
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs w-full sm:w-64 focus:outline-hidden focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
                className="flex-1 sm:flex-initial bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 sm:px-3 py-2 text-xs font-bold focus:outline-hidden"
              >
                <option value="ALL">All Settlement Status</option>
                <option value="SETTLED">Settled Only</option>
                <option value="PARTIAL">Partially Settled</option>
                <option value="PENDING">Pending / Due</option>
              </select>

              <select
                value={filterMachine}
                onChange={(e) => setFilterMachine(e.target.value)}
                className="flex-1 sm:flex-initial bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 sm:px-3 py-2 text-xs font-bold focus:outline-hidden"
              >
                <option value="ALL">All Equipment</option>
                {machines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.code}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* 4. VIEW CONTENT AREA */}
        {activeView === 'EXPENSE_TABLE' && (
          <div className="flex-1 flex flex-col lg:flex-row gap-4 min-h-0 overflow-y-auto lg:overflow-hidden">
            {/* MAIN EXPENSES & 50/50 SPLIT TABLE */}
            <div className="flex-1 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col">
              {/* TABLE TOP BAR */}
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-orange-500" />
                  <span className="font-black text-slate-800 dark:text-slate-200 uppercase tracking-wide">
                    Purchases & 50/50 Partner Split Ledger
                  </span>
                  <span className="hidden sm:inline text-slate-400">• Click any row to view detail log</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-orange-600 dark:text-orange-400 font-semibold sm:hidden">
                    ⇄ Swipe table
                  </span>
                  <span className="font-mono text-[10px] font-bold bg-slate-200/60 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full">
                    {filteredExpenses.length} Logs
                  </span>
                </div>
              </div>

              {/* TABLE */}
              <div className="flex-1 overflow-auto scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700">
                <table className="w-full text-left border-collapse min-w-[1050px] text-xs">
                  <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-800 text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700 shadow-xs">
                    <tr>
                      <th className="py-3 px-3.5 border-r border-slate-200 dark:border-slate-700 sticky left-0 z-30 bg-slate-100 dark:bg-slate-800 shadow-[2px_0_4px_-1px_rgba(0,0,0,0.06)] min-w-[125px]">
                        Ser / Asset
                      </th>
                      <th className="py-3 px-3.5 border-r border-slate-200 dark:border-slate-700 min-w-[210px]">
                        Item Bought & Vendor
                      </th>
                      <th className="py-3 px-3 text-center border-r border-slate-200 dark:border-slate-700 min-w-[90px]">
                        Date
                      </th>
                      <th className="py-3 px-3.5 text-right border-r border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white min-w-[110px]">
                        Total Cost (100%)
                      </th>
                      <th className="py-3 px-3.5 border-r border-slate-200 dark:border-slate-700 min-w-[140px]">
                        100% Paid By
                      </th>
                      <th className="py-2.5 px-3 text-center border-r border-slate-200 dark:border-slate-700 bg-indigo-50/50 dark:bg-indigo-950/30 min-w-[150px]">
                        Partner A (50%)
                      </th>
                      <th className="py-2.5 px-3 text-center border-r border-slate-200 dark:border-slate-700 bg-orange-50/50 dark:bg-orange-950/30 min-w-[150px]">
                        Partner B (50%)
                      </th>
                      <th className="py-3 px-3 text-center border-r border-slate-200 dark:border-slate-700 min-w-[130px]">
                        Settlement Status
                      </th>
                      <th className="py-3 px-3 text-center border-r border-slate-200 dark:border-slate-700 min-w-[110px]">
                        Repayment Log
                      </th>
                      <th className="py-3 px-3 text-center min-w-[110px]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredExpenses.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-16 text-center text-slate-400">
                          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center mb-3">
                            <AlertCircle className="w-6 h-6" />
                          </div>
                          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No Shared Logs Found</p>
                          <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                            Click "+ Log New Purchase" to record any asset purchase, spare parts, or maintenance.
                          </p>
                          <button
                            onClick={handleOpenAdd}
                            className="mt-4 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-md transition"
                          >
                            + Log First Purchase
                          </button>
                        </td>
                      </tr>
                    ) : (
                      filteredExpenses.map((exp) => {
                        const splitA = exp.splits[0];
                        const splitB = exp.splits[1];
                        const isSelected = selectedEntryId === exp.id;
                        const isSettled = exp.overallSettlementStatus === 'SETTLED';
                        const historyCount = exp.settlementHistory?.length || 0;

                        return (
                          <tr
                            key={exp.id}
                            onClick={() => setSelectedEntryId(exp.id)}
                            className={`hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer group ${
                              isSelected ? 'bg-indigo-50/60 dark:bg-indigo-950/30' : ''
                            }`}
                          >
                            {/* Ser No & Asset */}
                            <td className="py-3.5 px-3.5 border-r border-slate-100 dark:border-slate-800 sticky left-0 z-10 bg-white dark:bg-slate-900 group-hover:bg-slate-50 dark:group-hover:bg-slate-800/90 shadow-[2px_0_4px_-1px_rgba(0,0,0,0.06)]">
                              <div className="flex flex-col gap-1">
                                <span className="font-mono font-bold text-orange-600 dark:text-orange-400 text-xs">
                                  #{exp.voucherNumber}
                                </span>
                                <span className="inline-block px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black text-[10px] w-max">
                                  {exp.machineCode}
                                </span>
                              </div>
                            </td>

                            {/* Item Description & Vendor */}
                            <td className="py-3.5 px-3.5 border-r border-slate-100 dark:border-slate-800">
                              <p className="font-bold text-slate-900 dark:text-white line-clamp-1">
                                {exp.description}
                              </p>
                              <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                                <span className="inline-flex items-center gap-1 truncate font-medium">
                                  <Building className="w-3 h-3 text-slate-400 shrink-0" />
                                  {exp.vendorName || 'Direct Vendor / Market'}
                                </span>
                                {exp.voucherUrl && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setViewingReceipt({
                                        title: `Invoice Bill • ${exp.voucherNumber}`,
                                        url: exp.voucherUrl!,
                                        name: exp.voucherName,
                                        date: exp.date,
                                        amount: exp.grandTotal,
                                      });
                                    }}
                                    className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5 font-bold"
                                  >
                                    <Paperclip className="w-3 h-3" />
                                    <span>Bill Slip</span>
                                  </button>
                                )}
                              </div>
                            </td>

                            {/* Date */}
                            <td className="py-3.5 px-3 text-center whitespace-nowrap text-slate-500 dark:text-slate-400 font-mono text-[11px] border-r border-slate-100 dark:border-slate-800">
                              {formatDate(exp.date)}
                            </td>

                            {/* Full Cost (100%) */}
                            <td className="py-3.5 px-3.5 text-right font-mono font-black text-slate-900 dark:text-white border-r border-slate-100 dark:border-slate-800 text-sm">
                              {formatCurrency(exp.grandTotal)}
                            </td>

                            {/* 100% Paid By */}
                            <td className="py-3.5 px-3.5 border-r border-slate-100 dark:border-slate-800">
                              <div className="flex flex-col">
                                <span className="font-black text-slate-900 dark:text-white text-xs truncate">
                                  {exp.fundedByPartnerName || 'Partner A'}
                                </span>
                                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                                  100% Paid Upfront
                                </span>
                              </div>
                            </td>

                            {/* Partner A Split (50%) */}
                            <td className="py-3 px-3 border-r border-slate-100 dark:border-slate-800 bg-indigo-50/20 dark:bg-indigo-950/10">
                              <div className="flex flex-col gap-0.5">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-bold text-slate-800 dark:text-slate-200 text-[11px] truncate">
                                    {splitA?.partnerName || 'Partner A'}
                                  </span>
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase shrink-0 ${
                                      splitA?.settlementStatus === 'SETTLED'
                                        ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                        : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                                    }`}
                                  >
                                    {splitA?.settlementStatus === 'SETTLED' ? 'Settled' : 'Due'}
                                  </span>
                                </div>
                                <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-400">
                                  {formatCurrency(splitA?.allocatedAmount || Math.round(exp.grandTotal / 2))}
                                </span>
                              </div>
                            </td>

                            {/* Partner B Split (50%) */}
                            <td className="py-3 px-3 border-r border-slate-100 dark:border-slate-800 bg-orange-50/20 dark:bg-orange-950/10">
                              <div className="flex flex-col gap-0.5">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-bold text-slate-800 dark:text-slate-200 text-[11px] truncate">
                                    {splitB?.partnerName || 'Partner B'}
                                  </span>
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase shrink-0 ${
                                      splitB?.settlementStatus === 'SETTLED'
                                        ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                        : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                                    }`}
                                  >
                                    {splitB?.settlementStatus === 'SETTLED' ? 'Settled' : 'Due'}
                                  </span>
                                </div>
                                <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-400">
                                  {formatCurrency(splitB?.allocatedAmount || Math.round(exp.grandTotal / 2))}
                                </span>
                              </div>
                            </td>

                            {/* Settlement Status */}
                            <td className="py-3 px-3 text-center border-r border-slate-100 dark:border-slate-800">
                              <div className="flex flex-col items-center gap-1">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                    isSettled
                                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                      : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                                  }`}
                                >
                                  {isSettled ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                  {exp.overallSettlementStatus}
                                </span>
                                {exp.amountOwed !== undefined && exp.amountOwed > 0 ? (
                                  <span className="text-[10px] font-bold text-orange-600 dark:text-orange-400 font-mono">
                                    Owed: {formatCurrency(exp.amountOwed)}
                                  </span>
                                ) : (
                                  <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                                    Fully Cleared
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Repayment Log badge */}
                            <td className="py-3 px-3 text-center border-r border-slate-100 dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={() => setHistoryModalExpense(exp)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition ${
                                  historyCount > 0
                                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200'
                                }`}
                                title="View repayment payments history"
                              >
                                <History className="w-3 h-3" />
                                <span>{historyCount} Paid</span>
                              </button>
                            </td>

                            {/* Actions */}
                            <td className="py-3 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-center gap-1.5">
                                {!isSettled ? (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenQuickSettle(exp)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition shadow-xs active:scale-95"
                                    title="Partner B pays Partner A to settle"
                                  >
                                    Settle
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedEntryId(exp.id)}
                                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-[11px] font-semibold transition"
                                  >
                                    View
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(exp)}
                                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                  title="Edit"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteExpenseTarget(exp)}
                                  className="p-1 rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* DETAIL SIDE PANEL FOR SELECTED ENTRY */}
            {selectedEntry && (
              <div className="w-full lg:w-84 flex flex-col gap-4 animate-in slide-in-from-right duration-300">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg p-4 sm:p-5 flex flex-col max-h-[750px] overflow-y-auto">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <span className="text-[10px] font-black uppercase text-orange-500 tracking-wider">Purchase Voucher</span>
                      <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                        Log #{selectedEntry.voucherNumber}
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono">
                          {selectedEntry.machineCode}
                        </span>
                      </h3>
                    </div>
                    <button
                      onClick={() => setSelectedEntryId(null)}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                      title="Close Details"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-4 pt-3 text-xs">
                    {/* 1. UPFRONT PURCHASE FUNDING */}
                    <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-100 dark:border-slate-700/60">
                      <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Stage 1: Upfront Purchase</p>
                      <p className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">{selectedEntry.description}</p>
                      <div className="flex justify-between items-baseline mt-2">
                        <span className="text-slate-500 text-[11px]">Total Paid to Vendor:</span>
                        <span className="text-base font-black font-mono text-slate-900 dark:text-white">
                          {formatCurrency(selectedEntry.grandTotal)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-[11px] text-slate-600 dark:text-slate-300 mt-1">
                        <span>100% Paid By:</span>
                        <strong className="text-indigo-600 dark:text-indigo-400">{selectedEntry.fundedByPartnerName}</strong>
                      </div>
                    </div>

                    {/* 2. 50% - 50% SPLIT BREAKDOWN */}
                    <div className="bg-indigo-50/50 dark:bg-indigo-950/20 p-3.5 rounded-xl border border-indigo-100 dark:border-indigo-900/40 space-y-2">
                      <p className="text-[10px] font-black uppercase text-indigo-500 tracking-wider">Stage 2: 50% - 50% Split Calculation</p>
                      <div className="grid grid-cols-2 gap-2 text-center">
                        <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-indigo-100 dark:border-indigo-950">
                          <p className="text-[10px] font-bold text-slate-500 truncate">{selectedEntry.fundedByPartnerName} (50%)</p>
                          <p className="text-xs font-mono font-black text-slate-900 dark:text-white mt-0.5">
                            {formatCurrency(Math.round(selectedEntry.grandTotal / 2))}
                          </p>
                          <span className="text-[9px] font-bold text-emerald-600">Funded Upfront</span>
                        </div>

                        <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-indigo-100 dark:border-indigo-950">
                          <p className="text-[10px] font-bold text-slate-500 truncate">{selectedEntry.dueFromPartnerName} (50%)</p>
                          <p className="text-xs font-mono font-black text-slate-900 dark:text-white mt-0.5">
                            {formatCurrency(Math.round(selectedEntry.grandTotal / 2))}
                          </p>
                          <span
                            className={`text-[9px] font-bold ${
                              selectedEntry.overallSettlementStatus === 'SETTLED' ? 'text-emerald-600' : 'text-orange-500'
                            }`}
                          >
                            {selectedEntry.overallSettlementStatus === 'SETTLED' ? 'Fully Settled' : 'Owed to Funder'}
                          </span>
                        </div>
                      </div>

                      {selectedEntry.amountOwed !== undefined && selectedEntry.amountOwed > 0 && (
                        <div className="p-2 bg-orange-100/70 dark:bg-orange-950/50 rounded-lg text-center text-xs font-bold text-orange-700 dark:text-orange-300">
                          Remaining Due: {formatCurrency(selectedEntry.amountOwed)}
                        </div>
                      )}
                    </div>

                    {/* 3. REPAYMENT & SETTLEMENT HISTORY FOR THIS VOUCHER */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                          Stage 3: Repayment Log ({selectedEntry.settlementHistory?.length || 0})
                        </p>
                        <button
                          onClick={() => setHistoryModalExpense(selectedEntry)}
                          className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          View Full Log
                        </button>
                      </div>

                      {!selectedEntry.settlementHistory || selectedEntry.settlementHistory.length === 0 ? (
                        <p className="text-[11px] text-slate-400 italic bg-slate-50 dark:bg-slate-800 p-2 rounded-lg text-center">
                          No settlement payments recorded yet.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {selectedEntry.settlementHistory.map((pmt) => (
                            <div
                              key={pmt.id}
                              className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] space-y-1"
                            >
                              <div className="flex justify-between items-center font-bold">
                                <span className="text-slate-700 dark:text-slate-300">{formatDate(pmt.date)}</span>
                                <span className="font-mono font-black text-emerald-600">{formatCurrency(pmt.amount)}</span>
                              </div>
                              <p className="text-slate-500 text-[10px]">
                                {pmt.paidByPartnerName} → {pmt.receivedByPartnerName} ({pmt.paymentMethod})
                              </p>
                              {pmt.referenceNo && (
                                <p className="text-slate-400 text-[10px] font-mono">Ref: {pmt.referenceNo}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* ACTIONS */}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      {selectedEntry.overallSettlementStatus !== 'SETTLED' ? (
                        <button
                          onClick={() => handleOpenQuickSettle(selectedEntry)}
                          className="w-full flex items-center justify-center gap-2 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider rounded-xl transition shadow-md shadow-emerald-950/20 active:scale-98"
                        >
                          <CreditCard className="w-4 h-4" />
                          <span>Record Settlement Payment</span>
                        </button>
                      ) : (
                        <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 rounded-xl text-center font-bold text-xs flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          <span>This Purchase Is Fully Settled!</span>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleOpenEdit(selectedEntry)}
                          className="flex items-center justify-center gap-1.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        <button
                          onClick={() => setDeleteExpenseTarget(selectedEntry)}
                          className="flex items-center justify-center gap-1.5 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-bold rounded-xl transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 5. VIEW: CHRONOLOGICAL REPAYMENT & SETTLEMENT LOG TABLE */}
        {activeView === 'SETTLEMENT_LOG_TABLE' && (
          <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-sm flex items-center gap-2">
                  <History className="w-4 h-4 text-emerald-500" />
                  Partner Repayment & Settlement Log
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Complete audit log of all repayments made from Partner B to Partner A (or Partner A to Partner B).
                </p>
              </div>
              <span className="font-mono text-xs font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-full">
                {allSettlementPayments.length} Transactions Logged
              </span>
            </div>

            <div className="flex-1 overflow-auto">
              <table className="w-full text-left border-collapse min-w-[950px] text-xs">
                <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-3 px-3.5 min-w-[100px]">Date</th>
                    <th className="py-3 px-3.5 min-w-[180px]">Against Purchase Voucher</th>
                    <th className="py-3 px-3.5 min-w-[140px]">Paying Partner</th>
                    <th className="py-3 px-3.5 min-w-[140px]">Receiving Partner</th>
                    <th className="py-3 px-3.5 text-right font-mono min-w-[120px]">Settled Amount</th>
                    <th className="py-3 px-3.5 min-w-[140px]">Payment Mode / UTR</th>
                    <th className="py-3 px-3.5 min-w-[150px]">Notes</th>
                    <th className="py-3 px-3 text-center min-w-[90px]">Receipt Proof</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {allSettlementPayments.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-16 text-center text-slate-400">
                        <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="font-bold text-slate-700 dark:text-slate-300">No Settlement Payments Recorded Yet</p>
                        <p className="text-xs text-slate-400 mt-1">
                          When Partner B pays Partner A, record it via the "Settle" button on any pending purchase.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    allSettlementPayments.map((pmt) => (
                      <tr key={pmt.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                        <td className="py-3 px-3.5 font-mono text-slate-700 dark:text-slate-300 font-bold">
                          {formatDate(pmt.date)}
                        </td>
                        <td className="py-3 px-3.5">
                          <p className="font-bold text-slate-900 dark:text-white">
                            #{pmt.expenseVoucher} • {pmt.expenseDescription}
                          </p>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {pmt.expenseMachineCode} • Total: {formatCurrency(pmt.expenseTotal)}
                          </span>
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-bold">
                            <ArrowUpRight className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span>{pmt.paidByPartnerName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-bold">
                            <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span>{pmt.receivedByPartnerName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                          {formatCurrency(pmt.amount)}
                        </td>
                        <td className="py-3 px-3.5">
                          <span className="font-bold text-slate-800 dark:text-slate-200">{pmt.paymentMethod}</span>
                          {pmt.referenceNo && (
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">Ref: {pmt.referenceNo}</p>
                          )}
                        </td>
                        <td className="py-3 px-3.5 text-slate-600 dark:text-slate-400 text-[11px]">
                          {pmt.notes || '50% split reimbursement'}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {pmt.receiptUrl ? (
                            <button
                              onClick={() =>
                                setViewingReceipt({
                                  title: `Payment Receipt • ${pmt.paidByPartnerName} to ${pmt.receivedByPartnerName}`,
                                  url: pmt.receiptUrl!,
                                  name: pmt.receiptName,
                                  date: pmt.date,
                                  amount: pmt.amount,
                                })
                              }
                              className="px-2 py-1 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 font-bold text-[10px] inline-flex items-center gap-1"
                            >
                              <Paperclip className="w-3 h-3" />
                              <span>View Slip</span>
                            </button>
                          ) : (
                            <span className="text-slate-400 text-[10px]">-</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6. VIEW: NET BALANCE POSITION & SETTLEMENT CARDS */}
        {activeView === 'NET_SUMMARY' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Partner A Card */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider">Partner Account A</span>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                      {netSettlementSummary.partnerA.partnerName || 'Partner A'}
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-black bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                    50% Partner
                  </span>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total Purchases Paid (100% Full):</span>
                    <strong className="font-mono text-slate-900 dark:text-white">
                      {formatCurrency(netSettlementSummary.pAPurchasesFunded)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Partner B's 50% Share to Reimburse:</span>
                    <strong className="font-mono text-orange-600">
                      {formatCurrency(netSettlementSummary.pBOwesForA)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Reimbursements Received from Partner B:</span>
                    <strong className="font-mono text-emerald-600">
                      {formatCurrency(netSettlementSummary.pBSettledToA)}
                    </strong>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-100 dark:border-slate-800 font-bold">
                    <span>Remaining Balance Owed by Partner B:</span>
                    <strong className="font-mono text-base text-rose-600">
                      {formatCurrency(netSettlementSummary.pBRemainingOwed)}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Partner B Card */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-black uppercase text-orange-500 tracking-wider">Partner Account B</span>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                      {netSettlementSummary.partnerB.partnerName || 'Partner B'}
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-black bg-orange-50 dark:bg-orange-950 text-orange-600 dark:text-orange-400">
                    50% Partner
                  </span>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total Purchases Paid (100% Full):</span>
                    <strong className="font-mono text-slate-900 dark:text-white">
                      {formatCurrency(netSettlementSummary.pBPurchasesFunded)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Partner A's 50% Share to Reimburse:</span>
                    <strong className="font-mono text-orange-600">
                      {formatCurrency(netSettlementSummary.pAOwesForB)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Reimbursements Received from Partner A:</span>
                    <strong className="font-mono text-emerald-600">
                      {formatCurrency(netSettlementSummary.pASettledToB)}
                    </strong>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-100 dark:border-slate-800 font-bold">
                    <span>Remaining Balance Owed by Partner A:</span>
                    <strong className="font-mono text-base text-rose-600">
                      {formatCurrency(netSettlementSummary.pARemainingOwed)}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Reconciliation Settlement Callout */}
            <div className="bg-emerald-50 dark:bg-emerald-950/40 p-5 rounded-2xl border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h4 className="font-black text-emerald-950 dark:text-emerald-200 text-base">
                  Net Settlement Obligation
                </h4>
                <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-1">
                  {netSettlementSummary.netWhoOwesWhom === 'B_OWES_A'
                    ? `${netSettlementSummary.partnerB.partnerName} needs to transfer ${formatCurrency(netSettlementSummary.netDebtAmount)} to ${netSettlementSummary.partnerA.partnerName} to fully clear the ledger.`
                    : netSettlementSummary.netWhoOwesWhom === 'A_OWES_B'
                    ? `${netSettlementSummary.partnerA.partnerName} needs to transfer ${formatCurrency(netSettlementSummary.netDebtAmount)} to ${netSettlementSummary.partnerB.partnerName} to fully clear the ledger.`
                    : 'All mutual purchase splits are 100% reconciled and settled!'}
                </p>
              </div>

              {netSettlementSummary.netDebtAmount > 0 && (
                <button
                  onClick={() => {
                    const pendingExp = expenses.find((e) => e.overallSettlementStatus !== 'SETTLED');
                    if (pendingExp) {
                      const otherSplit = pendingExp.splits.find((s) => s.partnerId !== pendingExp.fundedByPartnerId);
                      if (otherSplit) handleOpenQuickSettle(pendingExp, otherSplit);
                    }
                  }}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider rounded-xl transition shadow-md shrink-0 active:scale-95"
                >
                  Settle Balance Now
                </button>
              )}
            </div>
          </div>
        )}

        {/* 7. SUMMARY KPI FOOTER */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-2">
          <div className="bg-white dark:bg-slate-900 p-3 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <p className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">
              Total Purchases (100%)
            </p>
            <p className="text-base sm:text-xl font-black text-slate-900 dark:text-white mt-1 font-display truncate">
              {formatCurrency(metrics.totalExpense)}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-3 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <p className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">
              Total Repayments Settled
            </p>
            <p className="text-base sm:text-xl font-black text-emerald-600 mt-1 font-display truncate">
              {formatCurrency(metrics.totalSettled)}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-3 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <p className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">
              Pending Reimbursements
            </p>
            <p className="text-base sm:text-xl font-black text-rose-600 mt-1 font-display truncate">
              {formatCurrency(metrics.totalPending)}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-3 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-center">
            <div className="flex justify-between items-baseline mb-1">
              <p className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">
                Settlement Rate
              </p>
              <p className="text-[10px] font-black text-emerald-600 font-mono">{metrics.percentSettled}%</p>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-700"
                style={{ width: `${metrics.percentSettled}%` }}
              />
            </div>
          </div>
        </div>
      </main>

      {/* 8. NEW PURCHASE LOG MODAL (Partner pays 100% full amount + 50/50 Split) */}
      {isAddEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3.5 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl my-4 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <div>
                <h3 className="text-sm sm:text-base font-black uppercase tracking-wider flex items-center gap-2">
                  <Tag className="w-4 h-4 text-orange-400" />
                  {editingExpense ? 'Edit Purchase & Partner Split' : 'Log New Purchase (100% Paid by Partner)'}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Partner pays 100% full amount upfront • Automatically divided 50% - 50%
                </p>
              </div>
              <button
                onClick={() => setIsAddEditModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveExpense} className="p-5 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              {/* STAGE 1: PURCHASE DETAILS */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="w-5 h-5 rounded-full bg-orange-500 text-white text-[11px] font-black flex items-center justify-center">
                    1
                  </span>
                  <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    Purchase Details (What was bought & who paid 100%)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-500">Voucher / Bill No</label>
                    <input
                      type="text"
                      required
                      value={formData.voucherNumber}
                      onChange={(e) => setFormData({ ...formData, voucherNumber: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-500">Purchase Date</label>
                    <input
                      type="date"
                      required
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-500">Machine / Equipment</label>
                    <select
                      value={formData.machineId}
                      onChange={(e) => {
                        const sel = machines.find((m) => m.id === e.target.value);
                        setFormData({
                          ...formData,
                          machineId: e.target.value,
                          machineCode: sel?.code || 'FLEET',
                          machineName: sel?.name || 'General Equipment',
                        });
                      }}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold"
                    >
                      <option value="">General Fleet / Central Yard</option>
                      {machines.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.code} - {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-500">What was bought? (Description)</label>
                    <input
                      type="text"
                      required
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="e.g. Engine Overhaul, 200L Hydraulic Oil, New Tyres..."
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-500">Vendor / Shop Name</label>
                    <input
                      type="text"
                      value={formData.vendorName}
                      onChange={(e) => setFormData({ ...formData, vendorName: e.target.value })}
                      placeholder="e.g. Rexroth Depot, Cummins Garage, Apollo Tyres..."
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold"
                    />
                  </div>
                </div>

                {/* WHO PAID 100% FULL AMOUNT & TOTAL AMOUNT */}
                <div className="p-4 bg-orange-50/60 dark:bg-orange-950/20 rounded-2xl border border-orange-200/60 dark:border-orange-900/40 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-orange-700 dark:text-orange-400">
                      Who Paid 100% Full Amount Upfront?
                    </label>
                    <select
                      value={formData.fundedByPartnerId}
                      onChange={(e) => setFormData({ ...formData, fundedByPartnerId: e.target.value })}
                      className="w-full bg-white dark:bg-slate-900 border border-orange-300 dark:border-orange-800 rounded-xl px-3 py-2.5 text-xs font-black text-slate-900 dark:text-white"
                    >
                      {partners.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.partnerName || p.name} (100% Funder)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-orange-700 dark:text-orange-400">
                      Full Purchase Amount (₹)
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={formData.totalCost}
                      onChange={(e) => setFormData({ ...formData, totalCost: parseFloat(e.target.value) || 0 })}
                      className="w-full bg-white dark:bg-slate-900 border border-orange-300 dark:border-orange-800 rounded-xl px-3 py-2 text-sm font-mono font-black text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {/* Optional Itemized spare parts list */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black uppercase text-slate-400">Optional: Itemized Parts Breakdown</span>
                    <button
                      type="button"
                      onClick={handleAddPartRow}
                      className="text-[10px] font-black uppercase text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-1 rounded-lg border border-indigo-200"
                    >
                      + Add Itemized Part
                    </button>
                  </div>
                  {formData.parts.map((part) => (
                    <div
                      key={part.id}
                      className="grid grid-cols-12 gap-2 items-center bg-slate-50 dark:bg-slate-800 p-2 rounded-xl border border-slate-200 dark:border-slate-700"
                    >
                      <input
                        type="text"
                        placeholder="Part Name"
                        value={part.partName}
                        onChange={(e) => handleUpdatePartRow(part.id, 'partName', e.target.value)}
                        className="col-span-6 bg-transparent text-[11px] font-bold focus:outline-hidden"
                      />
                      <input
                        type="number"
                        placeholder="Qty"
                        value={part.quantity}
                        onChange={(e) => handleUpdatePartRow(part.id, 'quantity', parseInt(e.target.value) || 0)}
                        className="col-span-2 bg-white dark:bg-slate-900 rounded-lg px-1 text-center font-mono text-[11px]"
                      />
                      <input
                        type="number"
                        placeholder="Price"
                        value={part.unitPrice}
                        onChange={(e) => handleUpdatePartRow(part.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                        className="col-span-3 bg-white dark:bg-slate-900 rounded-lg px-2 text-right font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemovePartRow(part.id)}
                        className="col-span-1 text-rose-500 hover:text-rose-700 p-1"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Bill / Invoice Receipt Attachment */}
                <VoucherUploadZone
                  voucherUrl={formData.voucherUrl}
                  voucherName={formData.voucherName}
                  voucherType={formData.voucherType}
                  voucherSize={formData.voucherSize}
                  onVoucherChange={(vData) => setFormData({ ...formData, ...vData })}
                  label="Attach Vendor Bill / Invoice Copy"
                  subLabel="Attach workshop bill copy, cash memo or invoice (PNG, JPG, PDF)"
                  compact={true}
                />
              </div>

              {/* STAGE 2: 50% - 50% SPLIT CALCULATION PREVIEW */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2 pb-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-black flex items-center justify-center">
                    2
                  </span>
                  <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    50% - 50% Partner Split Calculation
                  </span>
                </div>

                {(() => {
                  const funder = partners.find((p) => p.id === formData.fundedByPartnerId) || partners[0] || ({ id: 'p-01', partnerName: 'Partner A', name: 'Partner A' } as PartnerEquity);
                  const other = partners.find((p) => p.id !== formData.fundedByPartnerId) || partners[1] || ({ id: 'p-02', partnerName: 'Partner B', name: 'Partner B' } as PartnerEquity);
                  const half = Math.round(formTotals.grandTotal / 2);

                  return (
                    <div className="bg-slate-900 text-white p-4 rounded-2xl space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400">Total Purchase:</span>
                        <span className="text-base font-black font-mono text-white">{formatCurrency(formTotals.grandTotal)}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                        <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
                          <p className="text-[10px] font-bold text-indigo-400 uppercase">50% Share (Paying Partner)</p>
                          <p className="font-bold text-white text-xs truncate mt-0.5">{funder.partnerName || funder.name || 'Partner A'}</p>
                          <p className="text-sm font-black font-mono text-emerald-400 mt-1">{formatCurrency(half)}</p>
                          <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-emerald-950 text-emerald-300 mt-1">
                            Settled Upfront
                          </span>
                        </div>

                        <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
                          <p className="text-[10px] font-bold text-orange-400 uppercase">50% Share (Owing Partner)</p>
                          <p className="font-bold text-white text-xs truncate mt-0.5">{other.partnerName || other.name || 'Partner B'}</p>
                          <p className="text-sm font-black font-mono text-orange-400 mt-1">{formatCurrency(half)}</p>
                          <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-orange-950 text-orange-300 mt-1">
                            Owed to {funder.partnerName || 'Partner A'}
                          </span>
                        </div>
                      </div>

                      <div className="p-2.5 bg-indigo-950/60 rounded-xl border border-indigo-900/60 text-[11px] text-indigo-200 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
                        <span>
                          <strong>Obligation:</strong> {other.partnerName || 'Partner B'} will owe{' '}
                          <strong>{formatCurrency(half)}</strong> to {funder.partnerName || 'Partner A'}, which can be settled anytime!
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* MODAL ACTIONS */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddEditModalOpen(false)}
                  className="px-5 py-2.5 text-xs font-bold text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-slate-900 hover:bg-black text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg transition active:scale-95"
                >
                  Save Log & Commit 50/50 Split
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 9. RECORD SETTLEMENT MODAL (Partner B pays Partner A xyz amount) */}
      {quickSettleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 my-4">
            <div className="bg-emerald-600 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm sm:text-base font-black uppercase tracking-wider flex items-center gap-2">
                  <CreditCard className="w-4 h-4" />
                  Record Settlement Payment
                </h3>
                <p className="text-[11px] text-emerald-100 mt-0.5">
                  Partner B pays Partner A to settle 50% split debt
                </p>
              </div>
              <button
                onClick={() => setQuickSettleTarget(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmQuickSettle} className="p-5 sm:p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* SUMMARY CARD */}
              <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex justify-between items-start text-xs">
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400">Against Purchase Log</span>
                    <p className="font-bold text-slate-900 dark:text-white">
                      #{quickSettleTarget.expense.voucherNumber} • {quickSettleTarget.expense.description}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-400">
                    Total: {formatCurrency(quickSettleTarget.expense.grandTotal)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold">Payer (50% Share)</span>
                    <p className="font-bold text-slate-800 dark:text-slate-200 truncate">
                      {quickSettleTarget.split.partnerName}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold">Payee (100% Funder)</span>
                    <p className="font-bold text-indigo-600 dark:text-indigo-400 truncate">
                      {quickSettleTarget.expense.fundedByPartnerName || 'Partner A'}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between items-baseline">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Remaining Debt Owed:</span>
                  <span className="text-lg font-mono font-black text-rose-600 dark:text-rose-400">
                    {formatCurrency(
                      quickSettleTarget.split.allocatedAmount - (quickSettleTarget.split.settledAmount || 0)
                    )}
                  </span>
                </div>
              </div>

              {/* PAYMENT INPUTS */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500">
                    Settlement Amount to Pay (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={quickSettleForm.payingAmount}
                    onChange={(e) =>
                      setQuickSettleForm({ ...quickSettleForm, payingAmount: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-base font-mono font-black text-emerald-600 dark:text-emerald-400 focus:outline-hidden"
                  />
                  <p className="text-[10px] text-slate-400">
                    Can pay full remaining debt or any partial installment.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-500">Payment Date</label>
                    <input
                      type="date"
                      required
                      value={quickSettleForm.settlementDate}
                      onChange={(e) =>
                        setQuickSettleForm({ ...quickSettleForm, settlementDate: e.target.value })
                      }
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-500">Payment Mode</label>
                    <select
                      value={quickSettleForm.paymentMethod}
                      onChange={(e) =>
                        setQuickSettleForm({ ...quickSettleForm, paymentMethod: e.target.value })
                      }
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                      <option value="Bank Transfer (NEFT/RTGS)">Bank Transfer (NEFT / IMPS)</option>
                      <option value="Cash">Cash Handover</option>
                      <option value="Cheque">Bank Cheque</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500">
                    Transaction Ref / UTR / Cheque No
                  </label>
                  <input
                    type="text"
                    value={quickSettleForm.referenceNo}
                    onChange={(e) =>
                      setQuickSettleForm({ ...quickSettleForm, referenceNo: e.target.value })
                    }
                    placeholder="e.g. UPI-992102910, IMPS Ref, or Cheque #..."
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500">Settlement Notes / Remarks</label>
                  <input
                    type="text"
                    value={quickSettleForm.notes}
                    onChange={(e) => setQuickSettleForm({ ...quickSettleForm, notes: e.target.value })}
                    placeholder="e.g. Reimbursed 50% split via UPI transfer"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold"
                  />
                </div>

                {/* Proof of Payment Upload */}
                <VoucherUploadZone
                  voucherUrl={quickSettleForm.receiptUrl}
                  voucherName={quickSettleForm.receiptName}
                  voucherType={quickSettleForm.receiptType}
                  voucherSize={quickSettleForm.receiptSize}
                  onVoucherChange={(vData) =>
                    setQuickSettleForm({
                      ...quickSettleForm,
                      receiptUrl: vData.voucherUrl,
                      receiptName: vData.voucherName,
                      receiptType: vData.voucherType,
                      receiptSize: vData.voucherSize,
                    })
                  }
                  label="Attach Payment Transfer Proof (Screenshot / Slip)"
                  subLabel="Attach UPI payment confirmation screenshot or bank slip"
                  compact={true}
                />
              </div>

              {/* POST-PAYMENT PREVIEW */}
              {(() => {
                const rem = quickSettleTarget.split.allocatedAmount - (quickSettleTarget.split.settledAmount || 0);
                const nextRem = Math.max(0, rem - (quickSettleForm.payingAmount || 0));

                return (
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 text-xs flex justify-between items-center font-bold">
                    <span className="text-emerald-800 dark:text-emerald-300">
                      Balance After This Payment:
                    </span>
                    <span className="font-mono text-sm text-emerald-700 dark:text-emerald-200">
                      {nextRem === 0 ? '₹0 (100% Fully Settled!)' : formatCurrency(nextRem) + ' Remaining'}
                    </span>
                  </div>
                );
              })()}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setQuickSettleTarget(null)}
                  className="px-5 py-2.5 text-xs font-bold text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg transition active:scale-95 flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Commit Payment & Settle Log</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 10. REPAYMENT HISTORY MODAL FOR A SPECIFIC EXPENSE */}
      {historyModalExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 my-4">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm sm:text-base font-black uppercase tracking-wider flex items-center gap-2">
                  <History className="w-4 h-4 text-emerald-400" />
                  Repayment Audit Log: #{historyModalExpense.voucherNumber}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {historyModalExpense.description} • {historyModalExpense.machineCode}
                </p>
              </div>
              <button
                onClick={() => setHistoryModalExpense(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Financial header */}
              <div className="grid grid-cols-3 gap-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-center text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase">Total Cost</span>
                  <p className="font-mono font-black text-slate-900 dark:text-white mt-0.5">
                    {formatCurrency(historyModalExpense.grandTotal)}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase">Total Repaid</span>
                  <p className="font-mono font-black text-emerald-600 mt-0.5">
                    {formatCurrency(historyModalExpense.totalSettledAmount || 0)}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase">Balance Owed</span>
                  <p className="font-mono font-black text-rose-600 mt-0.5">
                    {formatCurrency(historyModalExpense.amountOwed || 0)}
                  </p>
                </div>
              </div>

              {/* Transactions table */}
              {!historyModalExpense.settlementHistory || historyModalExpense.settlementHistory.length === 0 ? (
                <div className="py-8 text-center text-slate-400">
                  <Clock className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p className="font-bold text-slate-700 dark:text-slate-300">No Repayments Recorded Yet</p>
                  <p className="text-xs text-slate-400 mt-1">
                    When Partner B pays Partner A, record the payment using the button below.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider">
                    Recorded Repayment Transactions ({historyModalExpense.settlementHistory.length})
                  </h4>
                  {historyModalExpense.settlementHistory.map((sh, idx) => (
                    <div
                      key={sh.id || idx}
                      className="p-3 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2 font-bold">
                          <span className="text-slate-900 dark:text-white">{formatDate(sh.date)}</span>
                          <span className="text-indigo-600 dark:text-indigo-400">
                            {sh.paidByPartnerName} → {sh.receivedByPartnerName}
                          </span>
                        </div>
                        <p className="text-slate-500 text-[11px] mt-0.5">
                          Mode: <strong>{sh.paymentMethod}</strong> {sh.referenceNo && `• Ref: ${sh.referenceNo}`}
                        </p>
                        {sh.notes && <p className="text-slate-400 text-[11px] italic mt-0.5">"{sh.notes}"</p>}
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-center">
                        <span className="font-mono font-black text-sm text-emerald-600">
                          {formatCurrency(sh.amount)}
                        </span>
                        {sh.receiptUrl && (
                          <button
                            onClick={() =>
                              setViewingReceipt({
                                title: `Repayment Slip • ${sh.paidByPartnerName}`,
                                url: sh.receiptUrl!,
                                name: sh.receiptName,
                                date: sh.date,
                                amount: sh.amount,
                              })
                            }
                            className="px-2 py-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded font-bold text-[10px] hover:bg-slate-200"
                          >
                            Slip
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Action */}
              <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setHistoryModalExpense(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-500"
                >
                  Close
                </button>

                {historyModalExpense.overallSettlementStatus !== 'SETTLED' && (
                  <button
                    onClick={() => {
                      const exp = historyModalExpense;
                      setHistoryModalExpense(null);
                      handleOpenQuickSettle(exp);
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase rounded-xl transition flex items-center gap-1.5"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>+ Record Another Payment</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 11. RECEIPT PREVIEW MODAL */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="p-4 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <h3 className="font-bold text-sm truncate">{viewingReceipt.title}</h3>
                {viewingReceipt.amount && (
                  <p className="text-[11px] text-emerald-400 font-mono font-bold">
                    Amount: {formatCurrency(viewingReceipt.amount)}
                  </p>
                )}
              </div>
              <button
                onClick={() => setViewingReceipt(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 max-h-[70vh] overflow-auto flex items-center justify-center bg-slate-50 dark:bg-slate-950">
              {viewingReceipt.url.startsWith('data:image/') || viewingReceipt.url.includes('image') ? (
                <img
                  src={viewingReceipt.url}
                  alt={viewingReceipt.title}
                  className="max-h-[60vh] max-w-full rounded-xl object-contain shadow-md"
                />
              ) : (
                <div className="p-8 text-center space-y-3">
                  <FileText className="w-12 h-12 text-slate-400 mx-auto" />
                  <p className="font-bold text-slate-700 dark:text-slate-300">{viewingReceipt.name || 'Document Proof'}</p>
                  <a
                    href={viewingReceipt.url}
                    download={viewingReceipt.name || 'receipt'}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Download Attached File</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 12. CONFIRM DELETE MODAL */}
      <ConfirmDeleteModal
        isOpen={!!deleteExpenseTarget}
        title={lang === 'gu' ? 'રેકોર્ડ કાઢી નાખો' : 'Discard Shared Asset Entry'}
        itemName={deleteExpenseTarget ? `${deleteExpenseTarget.voucherNumber} • ${deleteExpenseTarget.description}` : ''}
        lang={lang}
        onConfirm={() => {
          if (deleteExpenseTarget) {
            onDeleteExpense(deleteExpenseTarget.id);
            setDeleteExpenseTarget(null);
            if (selectedEntryId === deleteExpenseTarget.id) setSelectedEntryId(null);
          }
        }}
        onClose={() => setDeleteExpenseTarget(null)}
      />
    </div>
  );
};
