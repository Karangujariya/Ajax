import React, { useState, useMemo } from 'react';
import {
  PartnerMaintenanceExpense,
  PartnerPaymentSplit,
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
  Wrench,
  PlusCircle,
  X,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  AlertCircle,
  Paperclip,
  Search,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Building,
  UserCheck,
  Calendar,
  Layers,
  DollarSign,
  FileText,
  Download,
  Eye,
  Check,
  Tag,
  Wallet,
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

  // Quick Settle Modal states
  const [quickSettleTarget, setQuickSettleTarget] = useState<{
    expense: PartnerMaintenanceExpense;
    split: PartnerPaymentSplit;
  } | null>(null);
  const [quickSettleForm, setQuickSettleForm] = useState<{
    settlementDate: string;
    settledAmount: number;
    paymentMethod: string;
    referenceNo: string;
    notes: string;
    receiptUrl?: string;
    receiptName?: string;
    receiptType?: string;
    receiptSize?: number;
  }>({
    settlementDate: new Date().toISOString().split('T')[0],
    settledAmount: 0,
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

  // Maintenance Expense Form State
  const initialFormState = {
    voucherNumber: String(expenses.length + 1).padStart(2, '0'),
    date: new Date().toISOString().split('T')[0],
    machineId: machines[0]?.id || '',
    machineCode: machines[0]?.code || '',
    machineName: machines[0]?.name || '',
    vendorName: '',
    category: 'Preventive Maintenance',
    description: '',
    quantity: 1,
    pricePerUnit: 0,
    laborCost: 0,
    transportCost: 0,
    totalCost: 0,
    parts: [] as ItemizedPartCost[],
    labor: [] as ItemizedLaborCost[],
    vendorPaymentMethod: 'Bank Transfer (NEFT/RTGS)',
    vendorPaymentRef: '',
    voucherUrl: '',
    voucherName: '',
    voucherType: '',
    voucherSize: 0,
    fundedByPartnerId: partners[0]?.id || '',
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

  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      if (filterStatus === 'SETTLED' && exp.overallSettlementStatus !== 'SETTLED') return false;
      if (filterStatus === 'PARTIAL' && exp.overallSettlementStatus !== 'PARTIAL') return false;
      if (filterStatus === 'PENDING' && exp.overallSettlementStatus !== 'PENDING') return false;
      if (filterMachine !== 'ALL' && exp.machineId !== filterMachine) return false;
      if (filterPartner !== 'ALL' && !exp.splits?.some(s => s.partnerId === filterPartner)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          exp.voucherNumber.toLowerCase().includes(q) ||
          exp.description.toLowerCase().includes(q) ||
          exp.machineCode.toLowerCase().includes(q) ||
          (exp.vendorName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [expenses, filterStatus, filterMachine, filterPartner, searchQuery]);

  const selectedEntry = useMemo(() => {
    return expenses.find(e => e.id === selectedEntryId) || null;
  }, [expenses, selectedEntryId]);

  // Sync formData totals
  const formTotals = useMemo(() => {
    const partsTotal = formData.parts.reduce((sum, p) => sum + (p.total || 0), 0);
    const laborTotal = formData.labor.reduce((sum, l) => sum + (l.total || 0), 0);
    const base = (formData.quantity || 1) * (formData.pricePerUnit || 0);
    const grandTotal = base + (formData.laborCost || 0) + (formData.transportCost || 0) + partsTotal + laborTotal;
    return {
      partsTotal,
      laborTotal,
      grandTotal
    };
  }, [formData]);

  const handleOpenAdd = () => {
    const nextNo = String(expenses.length + 1).padStart(2, '0');
    setFormData({ ...initialFormState, voucherNumber: nextNo });
    
    // Default splits based on partners ownership if available
    const initialSplits: PartnerPaymentSplit[] = partners.map((p, idx) => ({
      id: `sp-${Date.now()}-${idx}`,
      partnerId: p.id,
      partnerName: p.partnerName || p.name || `Partner ${idx + 1}`,
      allocatedPercent: p.ownershipPercent || p.sharePercent || (100 / partners.length),
      allocatedAmount: 0,
      settledAmount: 0,
      settlementStatus: 'PENDING',
      settlementDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'UPI',
    }));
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
      totalCost: exp.totalCost || 0,
      parts: exp.parts || [],
      labor: exp.labor || [],
      vendorPaymentMethod: exp.vendorPaymentMethod || 'Bank Transfer (NEFT/RTGS)',
      vendorPaymentRef: exp.vendorPaymentRef || '',
      voucherUrl: exp.voucherUrl || '',
      voucherName: exp.voucherName || '',
      voucherType: exp.voucherType || '',
      voucherSize: exp.voucherSize || 0,
      fundedByPartnerId: exp.fundedByPartnerId || partners[0]?.id || '',
    });
    setCustomSplits(exp.splits || []);
    setIsAddEditModalOpen(true);
  };

  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const { grandTotal, partsTotal, laborTotal } = formTotals;
    
    const finalSplits = customSplits.map(sp => {
      const allocated = Math.round((grandTotal * sp.allocatedPercent) / 100);
      const isFunder = sp.partnerId === formData.fundedByPartnerId;
      // In the funding model, the funder's contribution settles their own share immediately
      // The other partners shares are pending to the pool/funder
      return {
        ...sp,
        allocatedAmount: allocated,
        settledAmount: isFunder ? allocated : sp.settledAmount,
        settlementStatus: (isFunder || sp.settledAmount >= allocated) ? 'SETTLED' : sp.settledAmount > 0 ? 'PARTIAL' : 'PENDING'
      } as PartnerPaymentSplit;
    });

    const totalSettled = finalSplits.reduce((sum, s) => sum + (s.settledAmount || 0), 0);
    const funder = partners.find(p => p.id === formData.fundedByPartnerId);
    const otherSplit = finalSplits.find(s => s.partnerId !== formData.fundedByPartnerId);
    
    const expensePayload: PartnerMaintenanceExpense = {
      id: editingExpense?.id || `pmx-${Date.now()}`,
      voucherNumber: formData.voucherNumber,
      date: formData.date,
      machineId: formData.machineId,
      machineCode: formData.machineCode,
      machineName: formData.machineName,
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
      fundedByPartnerName: funder?.partnerName || funder?.name,
      dueFromPartnerId: otherSplit?.partnerId,
      dueFromPartnerName: otherSplit?.partnerName,
      amountOwed: otherSplit ? Math.max(0, otherSplit.allocatedAmount - otherSplit.settledAmount) : 0,
      vendorPaymentMethod: formData.vendorPaymentMethod,
      vendorPaymentRef: formData.vendorPaymentRef,
      voucherUrl: formData.voucherUrl,
      voucherName: formData.voucherName,
      voucherType: formData.voucherType,
      voucherSize: formData.voucherSize,
    };

    if (editingExpense) onUpdateExpense(expensePayload);
    else onAddExpense(expensePayload);

    setIsAddEditModalOpen(false);
  };

  const handleOpenQuickSettle = (exp: PartnerMaintenanceExpense, split: PartnerPaymentSplit) => {
    setQuickSettleTarget({ expense: exp, split });
    setQuickSettleForm({
      settlementDate: new Date().toISOString().split('T')[0],
      settledAmount: Math.max(0, split.allocatedAmount - split.settledAmount),
      paymentMethod: 'UPI',
      referenceNo: '',
      notes: '',
    });
  };

  const handleConfirmQuickSettle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickSettleTarget) return;
    const { expense, split } = quickSettleTarget;

    if (onSettleSplit) {
      onSettleSplit(expense.id, split.id, {
        settledAmount: (split.settledAmount || 0) + Number(quickSettleForm.settledAmount),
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
      const updatedSplits = expense.splits.map(s => {
        if (s.id !== split.id) return s;
        const newSettled = (s.settledAmount || 0) + Number(quickSettleForm.settledAmount);
        return {
          ...s,
          settledAmount: newSettled,
          settlementDate: quickSettleForm.settlementDate,
          paymentMethod: quickSettleForm.paymentMethod,
          referenceNo: quickSettleForm.referenceNo,
          receiptUrl: quickSettleForm.receiptUrl,
          settlementStatus: newSettled >= s.allocatedAmount ? 'SETTLED' : 'PARTIAL'
        } as PartnerPaymentSplit;
      });

      const totalSettled = updatedSplits.reduce((sum, s) => sum + (s.settledAmount || 0), 0);
      const otherSplit = updatedSplits.find(s => s.partnerId !== expense.fundedByPartnerId);

      onUpdateExpense({
        ...expense,
        splits: updatedSplits,
        totalSettledAmount: totalSettled,
        overallSettlementStatus: totalSettled >= expense.grandTotal ? 'SETTLED' : 'PARTIAL',
        amountOwed: otherSplit ? Math.max(0, otherSplit.allocatedAmount - otherSplit.settledAmount) : 0,
      });
    }

    setQuickSettleTarget(null);
  };

  const handleAddPartRow = () => {
    const newPart: ItemizedPartCost = { id: `part-${Date.now()}`, partName: '', quantity: 1, unitPrice: 0, total: 0 };
    setFormData({ ...formData, parts: [...formData.parts, newPart] });
  };

  const handleUpdatePartRow = (id: string, field: keyof ItemizedPartCost, value: any) => {
    const updated = formData.parts.map(p => {
      if (p.id !== id) return p;
      const up = { ...p, [field]: value };
      up.total = (up.quantity || 0) * (up.unitPrice || 0);
      return up;
    });
    setFormData({ ...formData, parts: updated });
  };

  const handleRemovePartRow = (id: string) => {
    setFormData({ ...formData, parts: formData.parts.filter(p => p.id !== id) });
  };

  const handleAddLaborRow = () => {
    const newLab: ItemizedLaborCost = { id: `lab-${Date.now()}`, description: '', hours: 1, rate: 0, total: 0 };
    setFormData({ ...formData, labor: [...formData.labor, newLab] });
  };

  const handleUpdateLaborRow = (id: string, field: keyof ItemizedLaborCost, value: any) => {
    const updated = formData.labor.map(l => {
      if (l.id !== id) return l;
      const up = { ...l, [field]: value };
      up.total = (up.hours || 0) * (up.rate || (up.total / up.hours) || 0) || up.total;
      if (field === 'total' && up.hours) up.rate = up.total / up.hours;
      return up;
    });
    setFormData({ ...formData, labor: updated });
  };

  const handleRemoveLaborRow = (id: string) => {
    setFormData({ ...formData, labor: formData.labor.filter(l => l.id !== id) });
  };

  const handleUpdateSplit = (id: string, updates: Partial<PartnerPaymentSplit>) => {
    setCustomSplits(customSplits.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 font-sans">
      {/* 1. TOP HEADER */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex flex-col">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Asset Partnership Ledger: Specialized Machinery Split
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5 uppercase tracking-wide">
            Detailed Financial Log & Reimbursement Tracker
          </p>
        </div>
        <div className="flex items-center gap-6 text-xs font-bold text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-orange-500" />
            <span>Date: {formatDate(new Date().toISOString())}</span>
          </div>
          <div className="flex items-center gap-2">
            <UserCheck className="w-3.5 h-3.5 text-indigo-500" />
            <span>Admin Control Panel</span>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-hidden flex flex-col p-6 space-y-4">
        {/* 2. ACTIONS & FILTERS BAR */}
        <div className="flex flex-wrap items-center justify-between gap-4">
           <div className="flex items-center gap-2">
             <button
               onClick={handleOpenAdd}
               className="px-4 py-2 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-lg transition shadow-sm flex items-center gap-2"
             >
               <PlusCircle className="w-4 h-4" />
               <span>New Shared Log</span>
             </button>
             
             <div className="h-6 w-px bg-slate-300 dark:bg-slate-700 mx-2" />
             
             <div className="relative">
               <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
               <input
                 type="text"
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
                 placeholder="Search by serial, machine, vendor..."
                 className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs w-64 focus:outline-none focus:border-indigo-500"
               />
             </div>
           </div>

           <div className="flex items-center gap-3">
             <select 
               value={filterStatus}
               onChange={e => setFilterStatus(e.target.value as any)}
               className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-bold focus:outline-none"
             >
               <option value="ALL">All Status</option>
               <option value="SETTLED">Settled</option>
               <option value="PARTIAL">Partial</option>
               <option value="PENDING">Pending</option>
             </select>

             <select 
               value={filterMachine}
               onChange={e => setFilterMachine(e.target.value)}
               className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-bold focus:outline-none"
             >
               <option value="ALL">All Machines</option>
               {machines.map(m => <option key={m.id} value={m.id}>{m.code}</option>)}
             </select>
           </div>
        </div>

        {/* 3. LEDGER TABLE */}
        <div className="flex-1 flex gap-4 overflow-hidden">
          <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden flex flex-col">
            <div className="overflow-auto scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
              <table className="w-full text-left border-collapse min-w-[1400px]">
                <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-3 px-4 border-r border-slate-200 dark:border-slate-700 w-12 text-center">Ser No</th>
                    <th className="py-3 px-4 border-r border-slate-200 dark:border-slate-700">Description / Narration</th>
                    <th className="py-3 px-4 border-r border-slate-200 dark:border-slate-700">Asset</th>
                    <th className="py-3 px-4 border-r border-slate-200 dark:border-slate-700 text-right">Parts Cost</th>
                    <th className="py-3 px-4 border-r border-slate-200 dark:border-slate-700 text-right">Labour Cost</th>
                    <th className="py-3 px-4 border-r border-slate-200 dark:border-slate-700 text-right">Grand Total</th>
                    <th className="py-3 px-4 border-r border-slate-200 dark:border-slate-700 text-center">Trans. Date</th>
                    <th className="py-3 px-0 border-r border-slate-200 dark:border-slate-700 text-center bg-indigo-50/30 dark:bg-indigo-900/10" colSpan={2}>Partner Split A</th>
                    <th className="py-3 px-0 border-r border-slate-200 dark:border-slate-700 text-center bg-orange-50/30 dark:bg-orange-900/10" colSpan={2}>Partner Split B</th>
                    <th className="py-3 px-4 text-center">Settlement Status</th>
                  </tr>
                  <tr className="bg-slate-100/50 dark:bg-slate-800/50 text-[9px]">
                    <th colSpan={7} />
                    <th className="py-1.5 px-3 border-r border-slate-200 dark:border-slate-700 font-bold">Partner Name</th>
                    <th className="py-1.5 px-3 border-r border-slate-200 dark:border-slate-700 text-center font-bold">Status</th>
                    <th className="py-1.5 px-3 border-r border-slate-200 dark:border-slate-700 font-bold">Partner Name</th>
                    <th className="py-1.5 px-3 border-r border-slate-200 dark:border-slate-700 text-center font-bold">Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                  {filteredExpenses.map((exp) => {
                    const splitA = exp.splits[0];
                    const splitB = exp.splits[1];
                    const isSelected = selectedEntryId === exp.id;
                    
                    return (
                      <tr 
                        key={exp.id} 
                        onClick={() => setSelectedEntryId(exp.id)}
                        className={`hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer ${isSelected ? "bg-indigo-50/50 dark:bg-indigo-900/20" : ""}`}
                      >
                        <td className="py-4 px-4 text-center font-mono font-bold text-slate-400 border-r border-slate-100 dark:border-slate-800">{exp.voucherNumber}</td>
                        <td className="py-4 px-4 border-r border-slate-100 dark:border-slate-800">
                          <p className="font-bold text-slate-900 dark:text-white">{exp.description}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">{exp.vendorName || 'General Workshop'}</p>
                        </td>
                        <td className="py-4 px-4 border-r border-slate-100 dark:border-slate-800">
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-black text-[10px]">{exp.machineCode}</span>
                        </td>
                        <td className="py-4 px-4 text-right font-mono border-r border-slate-100 dark:border-slate-800">{formatCurrency(exp.totalPartsCost || 0)}</td>
                        <td className="py-4 px-4 text-right font-mono border-r border-slate-100 dark:border-slate-800">{formatCurrency(exp.totalLaborCost || 0)}</td>
                        <td className="py-4 px-4 text-right font-mono font-black text-slate-900 dark:text-white border-r border-slate-100 dark:border-slate-800">{formatCurrency(exp.grandTotal)}</td>
                        <td className="py-4 px-4 text-center whitespace-nowrap text-slate-500 border-r border-slate-100 dark:border-slate-800">{formatDate(exp.date)}</td>
                        
                        {/* Partner A */}
                        <td className="py-4 px-3 font-bold border-r border-slate-100 dark:border-slate-800 bg-indigo-50/20 dark:bg-indigo-900/5">
                          {splitA?.partnerName || "N/A"}
                        </td>
                        <td className="py-4 px-3 border-r border-slate-100 dark:border-slate-800 bg-indigo-50/20 dark:bg-indigo-900/5 text-center">
                          <span className={`px-2 py-1 rounded text-[9px] font-black uppercase ${splitA?.settlementStatus === 'SETTLED' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                            {splitA?.settlementStatus === 'SETTLED' ? 'Settled' : 'Due'}
                          </span>
                        </td>

                        {/* Partner B */}
                        <td className="py-4 px-3 font-bold border-r border-slate-100 dark:border-slate-800 bg-orange-50/20 dark:bg-orange-900/5">
                          {splitB?.partnerName || "N/A"}
                        </td>
                        <td className="py-4 px-3 border-r border-slate-100 dark:border-slate-800 bg-orange-50/20 dark:bg-orange-900/5 text-center">
                          <span className={`px-2 py-1 rounded text-[9px] font-black uppercase ${splitB?.settlementStatus === 'SETTLED' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                            {splitB?.settlementStatus === 'SETTLED' ? 'Settled' : 'Due'}
                          </span>
                        </td>

                        {/* Partnership Status */}
                        <td className="py-4 px-4 bg-slate-50/50 dark:bg-slate-800/50">
                           <div className="flex flex-col gap-1 items-end">
                             <div className={`text-[10px] font-black uppercase flex items-center gap-1 ${exp.overallSettlementStatus === 'SETTLED' ? 'text-emerald-600' : 'text-rose-600'}`}>
                               {exp.overallSettlementStatus === 'SETTLED' ? <CheckCircle2 className="w-3 h-3"/> : <Clock className="w-3 h-3"/>}
                               {exp.overallSettlementStatus}
                             </div>
                             {exp.amountOwed !== undefined && exp.amountOwed > 0 && (
                               <p className="text-[10px] font-bold text-orange-600">
                                 Owed: {formatCurrency(exp.amountOwed)}
                               </p>
                             )}
                           </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 4. DETAIL SIDE PANEL */}
          {selectedEntry && (
            <div className="w-80 flex flex-col gap-4 animate-in slide-in-from-right duration-300">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-5 flex flex-col">
                <h3 className="text-lg font-black text-slate-900 dark:text-white mb-4 flex items-center justify-between">
                  Log #{selectedEntry.voucherNumber}
                  <Tag className="w-4 h-4 text-orange-500" />
                </h3>
                
                <div className="space-y-5 flex-1 overflow-auto pr-1">
                  <div className="space-y-2">
                    <p className="text-[10px] font-black uppercase text-slate-400">Funding Summary</p>
                    <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-lg border border-slate-100 dark:border-slate-700 text-xs">
                       <p className="font-bold text-slate-700 dark:text-slate-300">
                         {selectedEntry.fundedByPartnerName} funded upfront.
                       </p>
                       <p className="text-lg font-black font-mono mt-1">{formatCurrency(selectedEntry.grandTotal)}</p>
                       {selectedEntry.amountOwed !== undefined && selectedEntry.amountOwed > 0 && (
                         <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                           <p className="text-[10px] font-black text-orange-500 uppercase">Settlement Debt</p>
                           <p className="font-bold text-orange-600">
                             {selectedEntry.dueFromPartnerName} owes {formatCurrency(selectedEntry.amountOwed)}
                           </p>
                         </div>
                       )}
                    </div>
                  </div>

                  {selectedEntry.parts.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[10px] font-black uppercase text-slate-400">Itemized Spare Parts</p>
                      <div className="space-y-1.5">
                        {selectedEntry.parts.map(p => (
                          <div key={p.id} className="flex justify-between text-[11px]">
                            <span className="text-slate-500 truncate pr-2">{p.partName} (x{p.quantity})</span>
                            <span className="font-mono font-bold">{formatCurrency(p.total)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <button
                      onClick={() => handleOpenEdit(selectedEntry)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-black uppercase rounded-lg transition"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      Edit Detailed Log
                    </button>

                    <button
                      onClick={() => {
                        const otherSplit = selectedEntry.splits.find(s => s.partnerId !== selectedEntry.fundedByPartnerId);
                        if (otherSplit) handleOpenQuickSettle(selectedEntry, otherSplit);
                      }}
                      disabled={selectedEntry.overallSettlementStatus === 'SETTLED'}
                      className="w-full flex items-center justify-center gap-2 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:bg-slate-400 text-white text-[11px] font-black uppercase rounded-lg transition shadow-md shadow-emerald-900/20"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      Record Settlement
                    </button>
                    
                    <button
                      onClick={() => setDeleteExpenseTarget(selectedEntry)}
                      className="w-full flex items-center justify-center gap-2 py-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-[10px] font-black uppercase rounded-lg transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Discard Entry
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 5. SUMMARY KPI FOOTER */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Gross Asset Costs</p>
            <p className="text-xl font-black text-slate-900 dark:text-white mt-1 font-display">
              {formatCurrency(metrics.totalExpense)}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Recovery</p>
            <p className="text-xl font-black text-emerald-600 mt-1 font-display">
              {formatCurrency(metrics.totalSettled)}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Net Debt Pool</p>
            <p className="text-xl font-black text-rose-600 mt-1 font-display">
              {formatCurrency(metrics.totalPending)}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-center">
            <div className="flex justify-between items-baseline mb-1">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Settlement Health</p>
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

      {/* 6. LOG MODAL */}
      {isAddEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl my-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <h3 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                <Wrench className="w-4 h-4 text-orange-400" />
                {editingExpense ? 'Edit Shared Asset Log' : 'New Specialized Asset Log'}
              </h3>
              <button onClick={() => setIsAddEditModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveExpense} className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500">Voucher No</label>
                  <input
                    type="text"
                    required
                    value={formData.voucherNumber}
                    onChange={e => setFormData({ ...formData, voucherNumber: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-mono font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500">Log Date</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={e => setFormData({ ...formData, date: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500">Asset Selection</label>
                  <select
                    value={formData.machineId}
                    onChange={e => {
                      const sel = machines.find(m => m.id === e.target.value);
                      setFormData({ ...formData, machineId: e.target.value, machineCode: sel?.code || '' });
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-bold"
                  >
                    {machines.map(m => <option key={m.id} value={m.id}>{m.code} - {m.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-500">Log Description</label>
                <textarea
                  required
                  rows={2}
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  placeholder="e.g. Engine Overhaul Split..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold"
                />
              </div>

              {/* Itemized Parts */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex justify-between items-center">
                  <p className="text-[10px] font-black uppercase text-slate-500">Spare Parts & Components</p>
                  <button type="button" onClick={handleAddPartRow} className="text-[10px] font-black uppercase text-orange-600 bg-orange-50 dark:bg-orange-950/40 px-2 py-1 rounded border border-orange-200">+ Add Item</button>
                </div>
                <div className="space-y-2">
                  {formData.parts.map(part => (
                    <div key={part.id} className="grid grid-cols-12 gap-2 items-center bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                      <input
                        type="text"
                        placeholder="Part Name"
                        value={part.partName}
                        onChange={e => handleUpdatePartRow(part.id, 'partName', e.target.value)}
                        className="col-span-6 bg-transparent text-[11px] font-bold focus:outline-none"
                      />
                      <input
                        type="number"
                        placeholder="Qty"
                        value={part.quantity}
                        onChange={e => handleUpdatePartRow(part.id, 'quantity', parseInt(e.target.value) || 0)}
                        className="col-span-2 bg-slate-50 dark:bg-slate-800 rounded px-1 text-center font-mono text-[11px]"
                      />
                      <input
                        type="number"
                        placeholder="Price"
                        value={part.unitPrice}
                        onChange={e => handleUpdatePartRow(part.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                        className="col-span-3 bg-slate-50 dark:bg-slate-800 rounded px-1 text-right font-mono text-[11px]"
                      />
                      <button type="button" onClick={() => handleRemovePartRow(part.id)} className="col-span-1 text-rose-500"><X className="w-3 h-3"/></button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-1">
                   <label className="text-[10px] font-black uppercase text-slate-500">Primary Funder</label>
                   <select
                     value={formData.fundedByPartnerId}
                     onChange={e => setFormData({ ...formData, fundedByPartnerId: e.target.value })}
                     className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-bold"
                   >
                     {partners.map(p => <option key={p.id} value={p.id}>{p.partnerName || p.name}</option>)}
                   </select>
                 </div>
                 <div className="bg-slate-900 p-3 rounded-xl flex items-center justify-between text-white">
                   <span className="text-[9px] font-bold uppercase text-slate-400">Total Asset Cost</span>
                   <span className="text-lg font-black font-mono">{formatCurrency(formTotals.grandTotal)}</span>
                 </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setIsAddEditModalOpen(false)} className="px-6 py-2 text-xs font-black uppercase text-slate-400">Cancel</button>
                <button type="submit" className="px-8 py-2 bg-slate-900 text-white rounded-lg text-xs font-black uppercase shadow-lg active:scale-95 transition">Commit to Ledger</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. QUICK SETTLE MODAL */}
      {quickSettleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="bg-emerald-600 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                <CreditCard className="w-4 h-4" />
                Settle Partnership Due
              </h3>
              <button onClick={() => setQuickSettleTarget(null)} className="text-white/70 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmQuickSettle} className="p-6 space-y-6">
              <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
                <p className="text-[10px] font-black uppercase text-slate-400">Target Settlement Value</p>
                <p className="text-2xl font-black text-emerald-600 font-mono">
                  {formatCurrency(quickSettleTarget.split.allocatedAmount - quickSettleTarget.split.settledAmount)}
                </p>
                <p className="text-[10px] text-slate-500 font-medium">Payment from {quickSettleTarget.split.partnerName}</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500">Settlement Date</label>
                  <input
                    type="date"
                    required
                    value={quickSettleForm.settlementDate}
                    onChange={e => setQuickSettleForm({ ...quickSettleForm, settlementDate: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500">Amount Paid (₹)</label>
                  <input
                    type="number"
                    required
                    value={quickSettleForm.settledAmount}
                    onChange={e => setQuickSettleForm({ ...quickSettleForm, settledAmount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-mono font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500">Payment Mode</label>
                  <select
                    value={quickSettleForm.paymentMethod}
                    onChange={e => setQuickSettleForm({ ...quickSettleForm, paymentMethod: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setQuickSettleTarget(null)} className="px-6 py-2 text-xs font-black uppercase text-slate-400">Cancel</button>
                <button type="submit" className="px-8 py-2 bg-emerald-600 text-white rounded-lg text-xs font-black uppercase shadow-lg active:scale-95 transition">Confirm Settlement</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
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
