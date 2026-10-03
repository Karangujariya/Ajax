import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  PartnershipLedgerEntry, 
  Language, 
  PartnerMaintenanceExpense, 
  PartnerEquity, 
  MachineAsset, 
  CompanySettings,
  LedgerTransaction 
} from '../types/erp';
import { formatCurrency, formatDate } from '../utils/formatters';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';
import { exportElementToPdf } from '../utils/pdfExport';
import { VoucherUploadZone } from './VoucherUploadZone';
import { markIdAsDeleted, unmarkIdAsDeleted } from '../App';
import { PartnerMaintenanceSplitManager } from './PartnerMaintenanceSplitManager';
import { PartnershipWhatsAppVoucherModal } from './PartnershipWhatsAppVoucherModal';
import { 
  FileSpreadsheet, 
  Download, 
  Upload, 
  Printer, 
  Trash2, 
  Edit2, 
  Plus, 
  PlusCircle,
  X, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  ArrowRight, 
  FileText, 
  Eye, 
  Paperclip,
  Check, 
  Wrench, 
  BookOpen, 
  Layers, 
  MessageCircle,
  Search,
  Filter,
  RefreshCw,
  Tag,
  ShieldCheck,
  Scale,
  Sparkles,
  Share2,
  Loader2,
  Calendar,
  Wallet
} from 'lucide-react';

interface Props {
  entries?: PartnershipLedgerEntry[];
  lang?: Language;
  onSaveEntries?: (entries: PartnershipLedgerEntry[]) => void;
  partnerMaintenanceExpenses?: PartnerMaintenanceExpense[];
  partners?: PartnerEquity[];
  machines?: MachineAsset[];
  settings?: CompanySettings;
  ledger?: LedgerTransaction[];
  onAddPartnerMaintenanceExpense?: (expense: PartnerMaintenanceExpense) => void;
  onUpdatePartnerMaintenanceExpense?: (expense: PartnerMaintenanceExpense) => void;
  onDeletePartnerMaintenanceExpense?: (id: string) => void;
  onSettlePartnerSplit?: (
    expenseId: string,
    splitId: string,
    settlementData: any
  ) => void;
  pendingAction?: { action: string; timestamp: number } | null;
}

const STORAGE_KEY = 'partnership_ledger_v1';

const DEFAULT_SEEDED_ENTRIES: PartnershipLedgerEntry[] = [
  {
    id: "1",
    voucherNumber: "50-50-VOUC-2026-0001",
    serialRef: "50-50-VOUC-2026-0001",
    type: "Expense",
    date: "2026-10-01",
    category: "Machinery Purchase / Capital",
    description: "મશીન કિંમત",
    amount: 200000.00,
    payee: "Karan",
    paymentMethod: "Cash",
    status: "APPROVED",
    syncedToMasterLedger: true,
    receipt: null,
    receiptType: null,
    remarks: "મશીનરી એસેટ રોકાણ હિસ્સો"
  },
  {
    id: "2",
    voucherNumber: "50-50-VOUC-2026-0002",
    serialRef: "50-50-VOUC-2026-0002",
    type: "Expense",
    date: "2026-10-01",
    category: "Machinery Purchase / Capital",
    description: "મશીન કિંમત",
    amount: 100000.00,
    payee: "Jayeshbhai",
    paymentMethod: "Cash",
    status: "APPROVED",
    syncedToMasterLedger: true,
    receipt: null,
    receiptType: null,
    remarks: "મશીનરી એસેટ રોકાણ હિસ્સો"
  },
  {
    id: "3",
    voucherNumber: "50-50-VOUC-2026-0003",
    serialRef: "50-50-VOUC-2026-0003",
    type: "Expense",
    date: "2026-10-01",
    category: "SBI Loan Interest",
    description: "Sbi લોન પર વ્યાજ",
    amount: 2878.00,
    payee: "Karan",
    paymentMethod: "UPI",
    status: "APPROVED",
    syncedToMasterLedger: true,
    receipt: null,
    receiptType: null,
    remarks: "લોન EMI વ્યાજ હિસ્સો"
  },
  {
    id: "4",
    voucherNumber: "50-50-VOUC-2026-0004",
    serialRef: "50-50-VOUC-2026-0004",
    type: "Expense",
    date: "2026-10-01",
    category: "Site Travel & Food",
    description: "ધોળકા 3 – ટ્રેન ટિકિટ + સ્ટેમ્પ",
    amount: 541.00,
    payee: "Karan",
    paymentMethod: "UPI",
    status: "APPROVED",
    syncedToMasterLedger: true,
    receipt: null,
    receiptType: null,
    remarks: "સાઇટ વિઝિટ ખર્ચ"
  }
];

const STANDARD_CATEGORIES = [
  { value: 'Machinery Maintenance & Spares', gu: 'મશીનરી મેન્ટેનન્સ અને પાર્ટ્સ', en: 'Machinery Maintenance & Spares' },
  { value: 'Machinery Rent & Hiring Income', gu: 'મશીનરી ભાડા આવક (Rent Income)', en: 'Machinery Rent & Hiring Income' },
  { value: 'SBI Loan Interest', gu: 'SBI લોન પર વ્યાજ / EMI', en: 'SBI Loan Interest & EMI' },
  { value: 'Machinery Purchase / Capital', gu: 'મશીન કિંમત / એસેટ ખરીદી', en: 'Machinery Purchase / Capital' },
  { value: 'Client Payment & Advance', gu: 'ગ્રાહક પેમેન્ટ અને એડવાન્સ આવક', en: 'Client Payment & Advance' },
  { value: 'Site Travel & Food', gu: 'સાઇટ ટિકિટ, સ્ટેમ્પ અને મુસાફરી', en: 'Site Travel, Rail Ticket & Food' },
  { value: 'Diesel & Bulk Fuel', gu: 'ડીઝલ અને બળતણ ખર્ચ', en: 'Diesel & Bulk Fuel' },
  { value: 'Transportation & Logistics', gu: 'ટ્રાન્સપોર્ટેશન અને ક્રેન ભાડું', en: 'Transportation & Crane Mobilization' },
  { value: 'Office & Yard Expenses', gu: 'ઓફિસ અને યાર્ડ મેન્ટેનન્સ', en: 'Office & Yard Expenses' },
  { value: 'RTO Taxes & Insurance', gu: 'RTO ટેક્સ અને ઇન્સ્યોરન્સ', en: 'RTO Taxes & Insurance' },
  { value: '50/50 Settlement Transfer', gu: '50/50 સરભર પતાવટ', en: '50/50 Settlement Transfer' },
  { value: 'Other Operations', gu: 'અન્ય સામાન્ય ખર્ચ / આવક', en: 'Other Operations' }
];

const dict = {
  names: {
    'Karan': 'કરણ',
    'Jayeshbhai': 'જયેશભાઈ'
  } as Record<string, string>,
  methods: {
    'UPI': 'UPI',
    'Cash': 'રોકડ',
    'Bank Transfer': 'બેંક ટ્રાન્સફર (NEFT/RTGS)',
    'Cheque': 'ચેક'
  } as Record<string, string>
};

function formatINR(number: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR'
  }).format(number);
}

function generateVoucherSerial(existingEntries: PartnershipLedgerEntry[]): string {
  const currentYear = new Date().getFullYear();
  const validSeqs = existingEntries
    .map((e) => {
      const match = (e.serialRef || e.voucherNumber || '').match(/(\d+)$/);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter((n) => !isNaN(n) && n > 0);
  const nextSeq = (validSeqs.length > 0 ? Math.max(...validSeqs) : existingEntries.length) + 1;
  return `50-50-VOUC-${currentYear}-${String(nextSeq).padStart(4, '0')}`;
}

export const PartnershipLedgerView: React.FC<Props> = ({ 
  entries: propEntries, 
  lang = 'gu', 
  onSaveEntries,
  partnerMaintenanceExpenses = [],
  partners = [],
  machines = [],
  settings,
  ledger = [],
  onAddPartnerMaintenanceExpense,
  onUpdatePartnerMaintenanceExpense,
  onDeletePartnerMaintenanceExpense,
  onSettlePartnerSplit,
  pendingAction,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'general' | 'maintenance'>('general');

  // Local state initialized from props or localStorage
  const [entries, setEntries] = useState<PartnershipLedgerEntry[]>(() => {
    if (propEntries !== undefined && propEntries.length > 0) return propEntries;
    try {
      const isCleared = localStorage.getItem('argo_erp_v2_all_cleared');
      if (isCleared) return [];
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('Error loading stored partnership entries:', e);
    }
    return DEFAULT_SEEDED_ENTRIES;
  });

  // Sync prop changes
  useEffect(() => {
    if (propEntries !== undefined) {
      setEntries(propEntries);
    }
  }, [propEntries]);

  // Persist entries & notify parent
  const updateEntries = (newEntries: PartnershipLedgerEntry[]) => {
    setEntries(newEntries);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newEntries));
    } catch (e) {
      console.error('Error saving partnership entries to localStorage:', e);
    }
    if (onSaveEntries) {
      onSaveEntries(newEntries);
    }
  };

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'APPROVED' | 'DRAFT'>('ALL');
  const [payeeFilter, setPayeeFilter] = useState<string>('ALL');
  const [machineFilter, setMachineFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  // Master Ledger Sync State & Toast
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  // Voucher Creation & Edit Modal
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [editingVoucherId, setEditingVoucherId] = useState<string | null>(null);
  const [voucherForm, setVoucherForm] = useState<{
    serialRef: string;
    date: string;
    type: 'Expense' | 'Income' | 'Settlement';
    category: string;
    description: string;
    amount: string;
    payee: 'Karan' | 'Jayeshbhai' | string;
    payer: 'Karan' | 'Jayeshbhai' | string;
    receiver: 'Karan' | 'Jayeshbhai' | string;
    paymentMethod: 'UPI' | 'Cash' | 'Bank Transfer' | 'Cheque' | string;
    referenceNo: string;
    machineId: string;
    narration: string;
    lineItems: Array<{ id: string; description: string; amount: number; type: 'DEBIT' | 'CREDIT' }>;
    receipt: string | null;
    receiptType: string | null;
    receiptName: string | null;
    receiptSize: number | null;
    status: 'APPROVED' | 'DRAFT';
    remarks: string;
    syncToMasterLedger: boolean;
  }>({
    serialRef: '',
    date: new Date().toISOString().split('T')[0],
    type: 'Expense',
    category: 'Machinery Maintenance & Spares',
    description: '',
    amount: '',
    payee: 'Karan',
    payer: 'Jayeshbhai',
    receiver: 'Karan',
    paymentMethod: 'UPI',
    referenceNo: '',
    machineId: '',
    narration: '',
    lineItems: [],
    receipt: null,
    receiptType: null,
    receiptName: null,
    receiptSize: null,
    status: 'APPROVED',
    remarks: '',
    syncToMasterLedger: true
  });

  // Voucher Print Modal
  const [isVoucherPrintModalOpen, setIsVoucherPrintModalOpen] = useState(false);
  const [selectedVoucherForPrint, setSelectedVoucherForPrint] = useState<PartnershipLedgerEntry | null>(null);
  const [isExportingVoucherPdf, setIsExportingVoucherPdf] = useState(false);

  // Settlement Modal State
  const [isSettlementModalOpen, setIsSettlementModalOpen] = useState(false);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [settlementForm, setSettlementForm] = useState<{
    date: string;
    payer: 'Karan' | 'Jayeshbhai';
    receiver: 'Karan' | 'Jayeshbhai';
    amount: string;
    paymentMethod: 'UPI' | 'Cash' | 'Bank Transfer' | 'Cheque';
    remarks: string;
    status: 'APPROVED' | 'DRAFT';
  }>({
    date: new Date().toISOString().split('T')[0],
    payer: 'Jayeshbhai',
    receiver: 'Karan',
    amount: '0',
    paymentMethod: 'UPI',
    remarks: '50/50 સરભર પતાવટ',
    status: 'APPROVED'
  });

  // Receipt Preview Modal
  const [viewingReceipt, setViewingReceipt] = useState<{
    url: string;
    type?: string | null;
    title?: string;
  } | null>(null);

  // Confirm Modal
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const importFileRef = useRef<HTMLInputElement | null>(null);

  // Sorted and Calculated Ledger Entries (Chronological for balance, Newest First for display)
  const { sortedEntries, stats, settlementStatus, draftCount, approvedCount } = useMemo(() => {
    const getEntryTimestamp = (item: any): number => {
      if (item?.createdAt) {
        const t = new Date(item.createdAt).getTime();
        if (!isNaN(t) && t > 0) return t;
      }
      const digits = String(item?.id || '').replace(/\D/g, '');
      if (digits.length >= 10) {
        const n = Number(digits.slice(0, 13));
        if (!isNaN(n) && n > 1000000000) return n;
      }
      return 0;
    };

    const sorted = [...entries].sort((a, b) => {
      const timeA = new Date(a.date).getTime() || 0;
      const timeB = new Date(b.date).getTime() || 0;
      if (timeA !== timeB) return timeA - timeB;
      const idA = getEntryTimestamp(a);
      const idB = getEntryTimestamp(b);
      if (idA !== idB) return idA - idB;
      return (a.id || '').localeCompare(b.id || '');
    });

    let runningKaran = 0;
    let runningJayesh = 0;
    let karanCount = 0;
    let jayeshCount = 0;
    let drafts = 0;
    let approved = 0;

    const computedList = sorted.map((item) => {
      const isDraft = item.status === 'DRAFT';
      if (isDraft) {
        drafts++;
      } else {
        approved++;
      }

      const isSettlement = item.type === 'Settlement';
      const isIncome = item.type === 'Income';
      // Only approved vouchers affect the balance
      if (!isDraft) {
        if (isSettlement) {
          if (item.payer === 'Karan') {
            runningKaran += item.amount;
            runningJayesh -= item.amount;
            karanCount++;
          } else {
            runningJayesh += item.amount;
            runningKaran -= item.amount;
            jayeshCount++;
          }
        } else if (isIncome) {
          const receiver = item.receiver || item.payee || item.payer || 'Karan';
          if (receiver === 'Karan') {
            runningKaran -= item.amount;
            karanCount++;
          } else {
            runningJayesh -= item.amount;
            jayeshCount++;
          }
        } else {
          const payer = item.payee || item.payer || 'Karan';
          if (payer === 'Karan') {
            runningKaran += item.amount;
            karanCount++;
          } else {
            runningJayesh += item.amount;
            jayeshCount++;
          }
        }
      }

      return {
        ...item,
        currentRunningKaran: runningKaran,
        currentRunningJayesh: runningJayesh,
      };
    });

    const totalJoint = runningKaran + runningJayesh;
    const target50 = totalJoint / 2;
    const diff = runningKaran - runningJayesh;
    const settlementDue = Math.abs(diff) / 2;

    // Display NEWEST VOUCHERS FIRST AT THE TOP, older vouchers down below
    const displayList = [...computedList].reverse();

    return {
      sortedEntries: displayList,
      stats: {
        totalJoint,
        target50,
        runningKaran,
        runningJayesh,
        karanCount,
        jayeshCount,
        totalEntries: entries.length,
      },
      settlementStatus: {
        diff,
        settlementDue,
        isEqual: Math.abs(diff) < 0.01,
        payer: (diff > 0 ? 'Jayeshbhai' : 'Karan') as 'Karan' | 'Jayeshbhai',
        receiver: (diff > 0 ? 'Karan' : 'Jayeshbhai') as 'Karan' | 'Jayeshbhai',
      },
      draftCount: drafts,
      approvedCount: approved
    };
  }, [entries]);

  // Filtered entries for table
  const filteredEntries = useMemo(() => {
    return sortedEntries.filter((item) => {
      // Status filter
      if (statusFilter === 'APPROVED' && item.status === 'DRAFT') return false;
      if (statusFilter === 'DRAFT' && item.status !== 'DRAFT') return false;

      // Payee filter
      if (payeeFilter !== 'ALL') {
        if (item.type === 'Settlement') {
          if (item.payer !== payeeFilter && item.receiver !== payeeFilter) return false;
        } else {
          if (item.payee !== payeeFilter) return false;
        }
      }

      // Machine filter
      if (machineFilter !== 'ALL' && item.machineId !== machineFilter) return false;

      // Category filter
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const ref = (item.serialRef || item.voucherNumber || '').toLowerCase();
        const desc = (item.description || '').toLowerCase();
        const payee = (item.payee || item.payer || item.receiver || '').toLowerCase();
        const remarks = (item.remarks || '').toLowerCase();
        const cat = (item.category || '').toLowerCase();
        const refNo = (item.referenceNo || '').toLowerCase();
        return (
          ref.includes(q) ||
          desc.includes(q) ||
          payee.includes(q) ||
          remarks.includes(q) ||
          cat.includes(q) ||
          refNo.includes(q)
        );
      }

      return true;
    });
  }, [sortedEntries, statusFilter, payeeFilter, machineFilter, categoryFilter, searchQuery]);

  // Open Create Voucher Modal (like Master Ledger)
  const handleOpenCreateVoucher = () => {
    setEditingVoucherId(null);
    const nextRef = generateVoucherSerial(entries);
    setVoucherForm({
      serialRef: nextRef,
      date: new Date().toISOString().split('T')[0],
      type: 'Expense',
      category: 'Machinery Maintenance & Spares',
      description: '',
      amount: '',
      payee: 'Karan',
      payer: 'Jayeshbhai',
      receiver: 'Karan',
      paymentMethod: 'UPI',
      referenceNo: '',
      machineId: '',
      narration: '',
      lineItems: [],
      receipt: null,
      receiptType: null,
      receiptName: null,
      receiptSize: null,
      status: 'APPROVED',
      remarks: '',
      syncToMasterLedger: true
    });
    setIsVoucherModalOpen(true);
  };

  // Trigger voucher creation when pendingAction matches
  useEffect(() => {
    if (pendingAction?.action === 'new_partnership_voucher') {
      handleOpenCreateVoucher();
    }
  }, [pendingAction]);

  // Open Edit Voucher Modal
  const handleEditVoucher = (entry: PartnershipLedgerEntry) => {
    setEditingVoucherId(entry.id);
    setVoucherForm({
      serialRef: entry.serialRef || entry.voucherNumber || `50-50-VOUC-${entry.id.slice(-4)}`,
      date: entry.date,
      type: entry.type || 'Expense',
      category: entry.category || 'Machinery Maintenance & Spares',
      description: entry.description || '',
      amount: entry.amount.toString(),
      payee: entry.payee || 'Karan',
      payer: entry.payer || 'Jayeshbhai',
      receiver: entry.receiver || 'Karan',
      paymentMethod: entry.paymentMethod || 'UPI',
      referenceNo: entry.referenceNo || '',
      machineId: entry.machineId || '',
      narration: entry.narration || '',
      lineItems: entry.lineItems || [],
      receipt: entry.receipt || null,
      receiptType: entry.receiptType || null,
      receiptName: entry.receiptName || null,
      receiptSize: entry.receiptSize || null,
      status: entry.status || 'APPROVED',
      remarks: entry.remarks || '',
      syncToMasterLedger: entry.syncedToMasterLedger !== false
    });
    setIsVoucherModalOpen(true);
  };

  // Submit Voucher Form (Draft vs Save/Approved)
  const handleSaveVoucher = (saveAsStatus: 'APPROVED' | 'DRAFT') => {
    const amt = parseFloat(voucherForm.amount);
    if (isNaN(amt) || amt <= 0) {
      alert(lang === 'gu' ? 'કૃપા કરીને માન્ય રકમ દાખલ કરો.' : 'Please enter a valid amount.');
      return;
    }

    const matchedMachine = machines.find((m) => m.id === voucherForm.machineId);

    if (editingVoucherId) {
      // Update existing
      const updated = entries.map((e) => {
        if (e.id !== editingVoucherId) return e;
        return {
          ...e,
          serialRef: voucherForm.serialRef,
          voucherNumber: voucherForm.serialRef,
          date: voucherForm.date,
          type: voucherForm.type,
          category: voucherForm.category,
          description: voucherForm.description.trim() || voucherForm.category,
          amount: amt,
          payee: voucherForm.type === 'Settlement' ? undefined : voucherForm.payee,
          payer: voucherForm.type === 'Settlement' ? voucherForm.payer : undefined,
          receiver: voucherForm.type === 'Settlement' ? voucherForm.receiver : undefined,
          paymentMethod: voucherForm.paymentMethod,
          referenceNo: voucherForm.referenceNo.trim(),
          machineId: voucherForm.machineId || undefined,
          machineCode: matchedMachine?.code,
          narration: voucherForm.narration.trim(),
          lineItems: voucherForm.lineItems,
          receipt: voucherForm.receipt,
          receiptType: voucherForm.receiptType,
          receiptName: voucherForm.receiptName,
          receiptSize: voucherForm.receiptSize,
          status: saveAsStatus,
          remarks: voucherForm.remarks.trim(),
          syncedToMasterLedger: voucherForm.syncToMasterLedger
        };
      });
      updateEntries(updated);
    } else {
      // Create new voucher
      const newEntry: PartnershipLedgerEntry = {
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
        serialRef: voucherForm.serialRef,
        voucherNumber: voucherForm.serialRef,
        type: voucherForm.type,
        date: voucherForm.date,
        category: voucherForm.category,
        description: voucherForm.description.trim() || voucherForm.category,
        amount: amt,
        payee: voucherForm.type === 'Settlement' ? undefined : voucherForm.payee,
        payer: voucherForm.type === 'Settlement' ? voucherForm.payer : undefined,
        receiver: voucherForm.type === 'Settlement' ? voucherForm.receiver : undefined,
        paymentMethod: voucherForm.paymentMethod,
        referenceNo: voucherForm.referenceNo.trim(),
        machineId: voucherForm.machineId || undefined,
        machineCode: matchedMachine?.code,
        narration: voucherForm.narration.trim(),
        lineItems: voucherForm.lineItems,
        receipt: voucherForm.receipt,
        receiptType: voucherForm.receiptType,
        receiptName: voucherForm.receiptName,
        receiptSize: voucherForm.receiptSize,
        status: saveAsStatus,
        remarks: voucherForm.remarks.trim(),
        syncedToMasterLedger: voucherForm.syncToMasterLedger
      };
      unmarkIdAsDeleted(newEntry.id);
      updateEntries([newEntry, ...entries]);
    }

    setIsVoucherModalOpen(false);
    setEditingVoucherId(null);
  };

  // 1-Click Approve Draft Voucher
  const handleApproveDraft = (entry: PartnershipLedgerEntry) => {
    const updated = entries.map((e) => {
      if (e.id !== entry.id) return e;
      return {
        ...e,
        status: 'APPROVED' as const,
        syncedToMasterLedger: true
      };
    });
    updateEntries(updated);
    setSyncFeedback(
      lang === 'gu'
        ? `વાઉચર #${entry.serialRef || entry.voucherNumber} મંજૂર થયું અને માસ્ટર ખાતાવહીમાં સેવ થયું.`
        : `Voucher #${entry.serialRef || entry.voucherNumber} approved and synchronized to Master Ledger.`
    );
    setTimeout(() => setSyncFeedback(null), 4000);
  };

  // Delete Voucher
  const promptDeleteEntry = (id: string) => {
    setConfirmDialog({
      isOpen: true,
      title: lang === 'gu' ? 'વાઉચર કાઢી નાખો' : 'Delete Voucher',
      message:
        lang === 'gu'
          ? 'શું તમે ખરેખર આ વાઉચર કાઢી નાખવા માંગો છો? આ વ્યવહાર રદ થઈ જશે.'
          : 'Are you sure you want to delete this voucher? This transaction will be removed.',
      onConfirm: () => {
        markIdAsDeleted(id);
        const filtered = entries.filter((e) => e.id !== id);
        updateEntries(filtered);
      }
    });
  };

  // Open Voucher Print Slip Modal
  const handleOpenPrintModal = (entry: PartnershipLedgerEntry) => {
    setSelectedVoucherForPrint(entry);
    setIsVoucherPrintModalOpen(true);
  };

  // Export Voucher Slip to PDF
  const handleSaveVoucherPdf = async () => {
    if (!selectedVoucherForPrint) return;
    setIsExportingVoucherPdf(true);
    try {
      const fileName = `Partnership_Voucher_${selectedVoucherForPrint.serialRef || selectedVoucherForPrint.id}.pdf`;
      await exportElementToPdf('partnership-voucher-print-area', fileName);
    } catch (err) {
      console.error('Failed to export partnership voucher PDF:', err);
      window.print();
    } finally {
      setIsExportingVoucherPdf(false);
    }
  };

  // Quick Settlement Modal
  const openSettlement = (payer: 'Karan' | 'Jayeshbhai', receiver: 'Karan' | 'Jayeshbhai', amount: number) => {
    setSettlementForm({
      date: new Date().toISOString().split('T')[0],
      payer,
      receiver,
      amount: amount.toFixed(2),
      paymentMethod: 'UPI',
      remarks: '50/50 સરભર પતાવટ',
      status: 'APPROVED'
    });
    setIsSettlementModalOpen(true);
  };

  const handleSettlementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(settlementForm.amount);
    if (isNaN(amt) || amt <= 0) {
      alert(lang === 'gu' ? 'કૃપા કરીને માન્ય રકમ દાખલ કરો.' : 'Please enter a valid amount.');
      return;
    }

    const nextRef = generateVoucherSerial(entries);
    const newSettlementEntry: PartnershipLedgerEntry = {
      id: Date.now().toString(),
      serialRef: nextRef,
      voucherNumber: nextRef,
      type: 'Settlement',
      date: settlementForm.date,
      category: '50/50 Settlement Transfer',
      amount: amt,
      payer: settlementForm.payer,
      receiver: settlementForm.receiver,
      paymentMethod: settlementForm.paymentMethod,
      remarks: settlementForm.remarks.trim(),
      status: settlementForm.status,
      syncedToMasterLedger: true
    };

    updateEntries([...entries, newSettlementEntry]);
    setIsSettlementModalOpen(false);
  };

  // Bi-directional Master Ledger Synchronization Engine (Zero-Duplicate Architecture)
  const handleSyncWithMasterLedger = () => {
    let importedCount = 0;
    let updatedExistingCount = 0;

    // Build comprehensive lookup of existing IDs, serial numbers, and fingerprints
    const knownIds = new Set<string>();
    const knownSerials = new Set<string>();
    const knownReceipts = new Set<string>();

    entries.forEach((e) => {
      if (e.id) {
        knownIds.add(e.id);
        knownIds.add(`tx-plv-${e.id}`);
        knownIds.add(`ml-imp-${e.id}`);
      }
      if (e.masterLedgerTxId) {
        knownIds.add(e.masterLedgerTxId);
        knownIds.add(`ml-imp-${e.masterLedgerTxId}`);
      }
      if (e.serialRef) knownSerials.add(e.serialRef.trim().toLowerCase());
      if (e.voucherNumber) knownSerials.add(e.voucherNumber.trim().toLowerCase());
      if (e.referenceNo) knownSerials.add(e.referenceNo.trim().toLowerCase());
      if (e.receipt) knownReceipts.add(e.receipt);
    });

    // Create a mutable copy of existing entries so we can update in place if master ledger has new details
    const currentEntriesMap = new Map<string, PartnershipLedgerEntry>();
    entries.forEach((e) => {
      const key = (e.serialRef || e.voucherNumber || e.id).trim().toLowerCase();
      currentEntriesMap.set(key, { ...e });
    });

    const candidateTxList = (ledger || []).filter((tx) => {
      // 1. Skip if transaction was generated by 50/50 partnership ledger
      if (tx.id && tx.id.startsWith('tx-plv-')) {
        const baseId = tx.id.replace('tx-plv-', '');
        if (entries.some((e) => e.id === baseId || e.masterLedgerTxId === tx.id)) {
          return false;
        }
      }

      // 2. Skip if transaction was generated by Partner Maintenance Split (already has its own bridge)
      if (tx.id && tx.id.startsWith('tx-pmx-')) {
        return false;
      }

      // 3. Skip if ID or serial reference already known
      if (tx.id && knownIds.has(tx.id)) return false;
      const serialLower = (tx.serialRef || '').trim().toLowerCase();
      if (serialLower && knownSerials.has(serialLower)) return false;

      // 4. Check if already matches an existing entry by fingerprint (same date, amount, and receipt)
      const exactMatch = entries.some((e) => {
        const sameDate = e.date === tx.date;
        const sameAmount = Math.abs(Number(e.amount) - Number(tx.amount)) < 0.01;
        const sameReceipt = e.receipt && tx.voucherUrl && e.receipt === tx.voucherUrl;
        return sameDate && sameAmount && sameReceipt;
      });
      if (exactMatch) return false;

      // 5. Look for transactions in Master Ledger tagged to partners or partner categories
      const isPartnerParty = tx.partyType === 'partner';
      const hasPartnerName =
        (tx.partyName || '').toLowerCase().includes('karan') ||
        (tx.partyName || '').toLowerCase().includes('jayesh') ||
        (tx.narration || '').toLowerCase().includes('50/50') ||
        (tx.narration || '').toLowerCase().includes('૫૦/૫૦');
      const isPartnerCat =
        tx.category === 'Partner Dividend' ||
        tx.category === 'Machinery Maintenance & Spares' ||
        tx.category === '50/50 Settlement Transfer' ||
        (tx.category || '').includes('Loan Interest');

      return isPartnerParty || (hasPartnerName && isPartnerCat);
    });

    const newlyImported: PartnershipLedgerEntry[] = [];

    candidateTxList.forEach((tx) => {
      // Check if this transaction corresponds to an existing entry with missing receipt or info
      const serialLower = (tx.serialRef || '').trim().toLowerCase();
      if (serialLower && currentEntriesMap.has(serialLower)) {
        const existing = currentEntriesMap.get(serialLower)!;
        if (!existing.receipt && tx.voucherUrl) {
          existing.receipt = tx.voucherUrl;
          existing.receiptType = tx.voucherType;
          existing.receiptName = tx.voucherName;
          existing.receiptSize = tx.voucherSize;
          existing.syncedToMasterLedger = true;
          currentEntriesMap.set(serialLower, existing);
          updatedExistingCount++;
        }
        return;
      }

      importedCount++;
      const isSettlement = tx.type === 'TRANSFER' || tx.category === 'Partner Dividend' || tx.category === '50/50 Settlement Transfer';
      const isIncome = tx.type === 'INCOME';
      const isKaran = (tx.partyName || '').toLowerCase().includes('karan');

      newlyImported.push({
        id: `ml-imp-${tx.id}`,
        masterLedgerTxId: tx.id,
        serialRef: tx.serialRef || `50-50-ML-${tx.id.slice(-4)}`,
        voucherNumber: tx.serialRef || `50-50-ML-${tx.id.slice(-4)}`,
        type: isSettlement ? 'Settlement' : isIncome ? 'Income' : 'Expense',
        date: tx.date || new Date().toISOString().split('T')[0],
        category: tx.category || (isIncome ? 'Machinery Rent & Hiring Income' : 'Machinery Maintenance & Spares'),
        description: tx.narration || tx.category || 'Master Ledger Sync Entry',
        amount: Number(tx.amount) || 0,
        payee: isSettlement ? undefined : isKaran ? 'Karan' : 'Jayeshbhai',
        payer: isSettlement ? (isKaran ? 'Karan' : 'Jayeshbhai') : undefined,
        receiver: isSettlement ? (isKaran ? 'Jayeshbhai' : 'Karan') : isIncome ? (isKaran ? 'Karan' : 'Jayeshbhai') : undefined,
        paymentMethod: tx.paymentMode || 'UPI',
        referenceNo: tx.referenceNo || tx.serialRef,
        machineId: tx.machineId,
        narration: tx.narration,
        lineItems: tx.lineItems,
        receipt: tx.voucherUrl,
        receiptType: tx.voucherType,
        receiptName: tx.voucherName,
        receiptSize: tx.voucherSize,
        status: 'APPROVED',
        remarks: 'માસ્ટર ખાતાવહી માંથી સિંક થયેલ',
        syncedToMasterLedger: true
      });
    });

    const merged = Array.from(currentEntriesMap.values()).concat(newlyImported);

    // Deduplicate merged list by unique voucher number/ID
    const uniqueEntries: PartnershipLedgerEntry[] = [];
    const seenKeys = new Set<string>();

    merged.forEach((item) => {
      const key = (item.serialRef || item.voucherNumber || item.id).trim().toLowerCase();
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        uniqueEntries.push(
          item.status !== 'DRAFT' ? { ...item, syncedToMasterLedger: true } : item
        );
      }
    });

    updateEntries(uniqueEntries);

    const msg =
      lang === 'gu'
        ? `માસ્ટર ખાતાવહી સાથે સિંક સફળ! કોઈ ડુપ્લિકેટ વાઉચર બન્યા નથી. (${uniqueEntries.length} વાઉચર ચકાસાયા${
            importedCount > 0 ? `, ${importedCount} નવા ઉમેરાયા` : ''
          }${updatedExistingCount > 0 ? `, ${updatedExistingCount} અપડેટ થયા` : ''})`
        : `Synchronized cleanly! Zero duplicate vouchers created. (${uniqueEntries.length} vouchers verified${
            importedCount > 0 ? `, ${importedCount} new imported` : ''
          }${updatedExistingCount > 0 ? `, ${updatedExistingCount} updated` : ''})`;

    setSyncFeedback(msg);
    setTimeout(() => setSyncFeedback(null), 5000);
  };

  // Export CSV
  const exportCSV = () => {
    let csv = '\uFEFFવાઉચર નં,તારીખ,ખાતું,વિગત,પ્રકાર,કોણે ચૂકવ્યા,પેમેન્ટ રીત,રકમ (₹),કરણ બેલેન્સ,જયેશ બેલેન્સ,સ્થિતિ,નોંધ\n';
    sortedEntries.forEach((e) => {
      const vNum = e.serialRef || e.voucherNumber || '-';
      const type = e.type === 'Settlement' ? 'પતાવટ' : 'ખર્ચ';
      const payee = e.type === 'Settlement' 
        ? `${dict.names[e.payer || ''] || e.payer} -> ${dict.names[e.receiver || ''] || e.receiver}` 
        : (dict.names[e.payee || ''] || e.payee);
      const method = dict.methods[e.paymentMethod] || e.paymentMethod;
      const cat = (e.category || '').replace(/,/g, ' ');
      const desc = (e.description || '').replace(/,/g, ' ');
      const remarks = (e.remarks || '').replace(/,/g, ' ');
      const status = e.status === 'DRAFT' ? 'ડ્રાફ્ટ' : 'મંજૂર';

      csv += `${vNum},${e.date},${cat},${desc},${type},${payee},${method},${e.amount},${e.currentRunningKaran},${e.currentRunningJayesh},${status},${remarks}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `50_50_ભાગીદારી_વાઉચર_ખાતાવહી_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  // Export JSON Backup
  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `partnership_vouchers_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  // Import JSON Backup
  const handleImportFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target?.result as string);
        if (Array.isArray(imported)) {
          updateEntries(imported);
          alert(lang === 'gu' ? 'બેકઅપ સફળતાપૂર્વક અપલોડ થઈ ગયું છે!' : 'Backup restored successfully!');
        } else {
          alert('ફાઇલનું ફોર્મેટ અમાન્ય છે.');
        }
      } catch (err) {
        alert('ખોટી ફાઇલ! કૃપા કરીને યોગ્ય .json બેકઅપ ફાઇલ પસંદ કરો.');
      }
      if (importFileRef.current) importFileRef.current.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 min-h-screen font-sans p-2 sm:p-4 md:p-6 rounded-3xl transition-colors">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Sync Toast Feedback Banner */}
        {syncFeedback && (
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between shadow-lg shadow-emerald-500/20 animate-in slide-in-from-top duration-200">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
              <p className="text-xs sm:text-sm font-bold">{syncFeedback}</p>
            </div>
            <button
              onClick={() => setSyncFeedback(null)}
              className="text-white/80 hover:text-white text-xs px-2 py-1 rounded bg-black/20"
            >
              ✕
            </button>
          </div>
        )}

        {/* Header & Main Actions */}
        <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between pb-4 border-b border-slate-200 dark:border-slate-800 gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="p-2 rounded-xl bg-orange-500 text-white shadow-md shadow-orange-500/20">
                <Scale className="w-5 h-5" />
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {settings?.customAliases?.partnershipLedger || '50/50 ભાગીદારી અને મેન્ટેનન્સ ખાતાવહી'}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 border border-orange-300 dark:border-orange-800">
                50 / 50 Partnership
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-300 dark:border-sky-800 flex items-center gap-1">
                <RefreshCw className="w-3 h-3 text-sky-500" />
                {lang === 'gu' ? 'માસ્ટર લેજર સિંક' : 'Master Ledger Sync'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              {lang === 'gu'
                ? '50/50 ખર્ચ અને મેન્ટેનન્સ વાઉચર્સ બનાવો, ડ્રાફ્ટ કરો, પ્રિન્ટ સ્લિપ કાઢો અને માસ્ટર ખાતાવહી સાથે સિંક કરો.'
                : 'Create, save, draft, edit & print 50/50 vouchers with real-time Master Ledger synchronization.'}
            </p>
          </div>

          {/* Quick Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 print:hidden justify-start lg:justify-end">
            {/* Primary: Create Voucher Button (Like Master Ledger) */}
            <button
              onClick={handleOpenCreateVoucher}
              className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-orange-500/25 transition flex items-center gap-1.5 active:scale-95"
            >
              <PlusCircle className="w-4 h-4 text-white" />
              <span>{lang === 'gu' ? '+ નવો વાઉચર બનાવો' : '+ Create Voucher'}</span>
            </button>

            {/* Quick Settle Button */}
            <button
              onClick={() =>
                openSettlement(
                  settlementStatus.payer,
                  settlementStatus.receiver,
                  settlementStatus.settlementDue
                )
              }
              className="px-3.5 py-2.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95"
            >
              <Wallet className="w-4 h-4 text-orange-400" />
              <span>{lang === 'gu' ? 'પતાવટ સરભર' : 'Record Settlement'}</span>
            </button>

            {/* Bidirectional Master Ledger Sync Button */}
            <button
              onClick={handleSyncWithMasterLedger}
              title={lang === 'gu' ? 'માસ્ટર ખાતાવહી અને 50/50 ભાગીદારી વચ્ચે ડેટા સિંક કરો' : 'Synchronize vouchers with Master Ledger'}
              className="px-3.5 py-2.5 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5 active:scale-95"
            >
              <RefreshCw className="w-4 h-4 text-sky-600" />
              <span>{lang === 'gu' ? 'માસ્ટર લેજર સિંક' : 'Sync Master Ledger'}</span>
            </button>

            {/* WhatsApp Share Button */}
            <button
              onClick={() => setIsWhatsAppModalOpen(true)}
              className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 transition flex items-center gap-1.5 active:scale-95"
            >
              <MessageCircle className="w-4 h-4 fill-white" />
              <span>WhatsApp</span>
            </button>

            {/* Excel Export */}
            <button
              onClick={exportCSV}
              className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 rounded-xl text-xs font-bold transition shadow-xs"
              title="Export CSV"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            </button>

            {/* Backup Download */}
            <button
              onClick={exportBackup}
              className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 rounded-xl text-xs font-bold transition shadow-xs"
              title="Backup JSON"
            >
              <Download className="w-4 h-4 text-amber-600" />
            </button>

            <button
              onClick={() => importFileRef.current?.click()}
              className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 rounded-xl text-xs font-bold transition shadow-xs"
              title="Restore Backup"
            >
              <Upload className="w-4 h-4 text-indigo-600" />
            </button>
            <input
              type="file"
              ref={importFileRef}
              accept=".json"
              className="hidden"
              onChange={handleImportFile}
            />

            {/* Print View */}
            <button
              onClick={() => window.print()}
              className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 rounded-xl text-xs font-bold transition shadow-xs"
              title="Print All"
            >
              <Printer className="w-4 h-4 text-slate-600 dark:text-slate-400" />
            </button>
          </div>
        </header>

        {/* Sub Tabs: 50/50 General Vouchers & Shared Maintenance Splits */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-200/80 dark:bg-slate-900 p-1.5 rounded-2xl w-full sm:w-fit print:hidden border border-slate-300 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveSubTab('general')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeSubTab === 'general'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{lang === 'gu' ? '50/50 સામાન્ય વાઉચર ખાતાવહી' : '50/50 General Voucher Ledger'} ({entries.length})</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white/20 text-white uppercase font-black">
              Priority
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('maintenance')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeSubTab === 'maintenance'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>{lang === 'gu' ? 'સંયુક્ત મશીનરી મેન્ટેનન્સ અને પાર્ટ્સ સ્પ્લિટ્સ' : 'Machinery Maintenance & Parts Splits'} ({partnerMaintenanceExpenses.length})</span>
          </button>
        </div>

        {activeSubTab === 'general' ? (
          <>
            {/* 4 Financial KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Total Joint Spend */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
                <span className="text-xs uppercase font-bold text-slate-400">
                  {lang === 'gu' ? 'કુલ સંયુક્ત વાઉચર ખર્ચ' : 'Total Joint Voucher Spend'}
                </span>
                <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 font-mono">
                  {formatINR(stats.totalJoint)}
                </p>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span>50% ટાર્ગેટ:</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300 font-mono">
                    {formatINR(stats.target50)}
                  </span>
                </div>
              </div>

              {/* Card 2: Karan Total Spend */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs border-l-4 border-l-sky-500 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase font-bold text-sky-600 dark:text-sky-400">
                    {lang === 'gu' ? 'કરણનો કુલ ખર્ચ' : "Karan's Spend"}
                  </span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300">
                    {stats.karanCount} વાઉચર્સ
                  </span>
                </div>
                <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 font-mono">
                  {formatINR(stats.runningKaran)}
                </p>
                <span className="text-xs text-slate-400 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  50% હિસ્સો: {formatINR(stats.runningKaran / 2)}
                </span>
              </div>

              {/* Card 3: Jayeshbhai Total Spend */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs border-l-4 border-l-teal-500 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase font-bold text-teal-600 dark:text-teal-400">
                    {lang === 'gu' ? 'જયેશભાઈનો કુલ ખર્ચ' : "Jayeshbhai's Spend"}
                  </span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300">
                    {stats.jayeshCount} વાઉચર્સ
                  </span>
                </div>
                <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 font-mono">
                  {formatINR(stats.runningJayesh)}
                </p>
                <span className="text-xs text-slate-400 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  50% હિસ્સો: {formatINR(stats.runningJayesh / 2)}
                </span>
              </div>

              {/* Card 4: Settlement Status & Action */}
              <div
                className={`p-5 rounded-2xl border shadow-xs transition flex flex-col justify-between ${
                  settlementStatus.isEqual
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                    : settlementStatus.diff > 0
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                    : 'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs uppercase font-bold ${
                        settlementStatus.isEqual
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : settlementStatus.diff > 0
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-indigo-700 dark:text-indigo-400'
                      }`}
                    >
                      {lang === 'gu' ? 'પતાવટ સરભર સ્થિતિ' : 'Settlement Status'}
                    </span>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-white dark:bg-black/40">
                      {settlementStatus.isEqual ? 'સરભર' : 'બાકી'}
                    </span>
                  </div>
                  <p
                    className={`text-base font-bold mt-2 leading-snug ${
                      settlementStatus.isEqual
                        ? 'text-emerald-900 dark:text-emerald-200'
                        : settlementStatus.diff > 0
                        ? 'text-amber-900 dark:text-amber-200'
                        : 'text-indigo-900 dark:text-indigo-200'
                    }`}
                  >
                    {settlementStatus.isEqual
                      ? '50/50 હિસાબ સરભર છે'
                      : settlementStatus.diff > 0
                      ? 'જયેશભાઈએ કરણને ચૂકવવાના'
                      : 'કરણે જયેશભાઈને ચૂકવવાના'}
                  </p>
                  <p className="text-xs font-semibold mt-1 font-mono text-slate-700 dark:text-slate-300">
                    {settlementStatus.isEqual
                      ? 'બંને પક્ષકારોનો હિસ્સો 100% સમાન છે.'
                      : `સરભર રકમ: ${formatINR(settlementStatus.settlementDue)}`}
                  </p>
                </div>

                {!settlementStatus.isEqual && (
                  <button
                    onClick={() =>
                      openSettlement(
                        settlementStatus.payer,
                        settlementStatus.receiver,
                        settlementStatus.settlementDue
                      )
                    }
                    className="mt-3 w-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold py-2 rounded-xl shadow-md transition active:scale-95"
                  >
                    {lang === 'gu' ? 'પતાવટ વાઉચર બનાવો' : 'Create Settlement Voucher'}
                  </button>
                )}
              </div>
            </div>

            {/* Filter, Search & Status Strip */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
              <div className="flex flex-col md:flex-row items-center justify-between gap-3">
                {/* Search Bar */}
                <div className="relative w-full md:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={lang === 'gu' ? 'વાઉચર નં., વિગત, ખર્ચ શોધ...' : 'Search voucher #, desc, party...'}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-orange-500"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Status Filter Pills */}
                <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto scrollbar-none">
                  <button
                    onClick={() => setStatusFilter('ALL')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                      statusFilter === 'ALL'
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                    }`}
                  >
                    {lang === 'gu' ? 'બધા વાઉચર્સ' : 'All'} ({entries.length})
                  </button>
                  <button
                    onClick={() => setStatusFilter('APPROVED')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                      statusFilter === 'APPROVED'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{lang === 'gu' ? 'મંજૂર / સેવ થયેલ' : 'Posted / Approved'} ({approvedCount})</span>
                  </button>
                  <button
                    onClick={() => setStatusFilter('DRAFT')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                      statusFilter === 'DRAFT'
                        ? 'bg-amber-500 text-white'
                        : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>{lang === 'gu' ? 'ડ્રાફ્ટ્સ' : 'Drafts'} ({draftCount})</span>
                  </button>
                </div>
              </div>

              {/* Sub Dropdown Filters */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                {/* Payee Filter */}
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                    {lang === 'gu' ? 'ભાગીદાર' : 'Partner / Payee'}
                  </label>
                  <select
                    value={payeeFilter}
                    onChange={(e) => setPayeeFilter(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="ALL">-- {lang === 'gu' ? 'તમામ ભાગીદારો' : 'All Partners'} --</option>
                    <option value="Karan">કરણ (Karan)</option>
                    <option value="Jayeshbhai">જયેશભાઈ (Jayeshbhai)</option>
                    {partners.filter(p => p.partnerName !== 'Karan' && p.partnerName !== 'Jayeshbhai').map(p => (
                      <option key={p.id} value={p.partnerName}>{p.partnerName}</option>
                    ))}
                  </select>
                </div>

                {/* Fleet Machine Tag Filter */}
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                    {lang === 'gu' ? 'મશીનરી ટેગ' : 'Fleet Machine Tag'}
                  </label>
                  <select
                    value={machineFilter}
                    onChange={(e) => setMachineFilter(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="ALL">-- {lang === 'gu' ? 'તમામ મશીનરી' : 'All Fleet Machines'} --</option>
                    {machines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.code} - {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Category Filter */}
                <div className="col-span-2 sm:col-span-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                    {lang === 'gu' ? 'ખાતું / કેટેગરી' : 'Category'}
                  </label>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="ALL">-- {lang === 'gu' ? 'તમામ કેટેગરી' : 'All Categories'} --</option>
                    {STANDARD_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {lang === 'gu' ? c.gu : c.en}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Master Voucher Table */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/40">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-orange-500" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    {lang === 'gu' ? '50/50 ભાગીદારી વાઉચર ખાતાવહી' : '50/50 Partnership Voucher Register'}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 font-bold bg-white dark:bg-slate-800 px-3 py-1 rounded-full border border-slate-200 dark:border-slate-700">
                    {filteredEntries.length} {lang === 'gu' ? 'વાઉચર્સ' : 'Vouchers'}
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[850px]">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-3.5">વાઉચર નં. / તારીખ</th>
                      <th className="py-3 px-3.5">ખાતું અને વિગત</th>
                      <th className="py-3 px-3.5">કોણે ચૂકવ્યા?</th>
                      <th className="py-3 px-3.5 text-right">રકમ (₹)</th>
                      <th className="py-3 px-3.5 text-right font-mono">કરણ બેલેન્સ</th>
                      <th className="py-3 px-3.5 text-right font-mono">જયેશ બેલેન્સ</th>
                      <th className="py-3 px-3.5 text-center">સ્થિતિ & સિંક</th>
                      <th className="py-3 px-3.5 text-center print:hidden">રસીદ</th>
                      <th className="py-3 px-3.5 text-center print:hidden">એક્શન</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredEntries.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-slate-400">
                          <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40 text-orange-400" />
                          <p className="font-semibold">{lang === 'gu' ? 'કોઈ વાઉચર મળ્યા નથી.' : 'No vouchers found.'}</p>
                          <button
                            onClick={handleOpenCreateVoucher}
                            className="mt-3 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold transition"
                          >
                            + {lang === 'gu' ? 'પહેલો વાઉચર બનાવો' : 'Create First Voucher'}
                          </button>
                        </td>
                      </tr>
                    ) : (
                      filteredEntries.map((item) => {
                        const isSettlement = item.type === 'Settlement';
                        const isDraft = item.status === 'DRAFT';
                        const vNum = item.serialRef || item.voucherNumber || `50-50-${item.id.slice(-4)}`;
                        const methodDisplay = dict.methods[item.paymentMethod] || item.paymentMethod;
                        const matchedMachine = machines.find((m) => m.id === item.machineId);

                        return (
                          <tr 
                            key={item.id} 
                            className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition border-b border-slate-100 dark:border-slate-800 ${
                              isDraft ? 'bg-amber-50/40 dark:bg-amber-950/20' : ''
                            }`}
                          >
                            {/* Voucher Serial & Date */}
                            <td className="py-3 px-3.5 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                                  {vNum}
                                </span>
                              </div>
                              <span className="text-[11px] text-slate-400 block mt-0.5 font-mono">
                                {formatDate(item.date)}
                              </span>
                            </td>

                            {/* Category & Description */}
                            <td className="py-3 px-3.5 max-w-[240px]">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold text-slate-900 dark:text-white truncate">
                                  {isSettlement ? '💸 સરભર પતાવટ ટ્રાન્સફર' : item.description || item.category}
                                </span>
                                {matchedMachine && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-400">
                                    {matchedMachine.code}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                <span className="text-slate-500 font-medium">{item.category}</span>
                                {item.remarks ? ` • ${item.remarks}` : ''}
                              </div>
                            </td>

                            {/* Paid By */}
                            <td className="py-3 px-3.5 whitespace-nowrap">
                              {isSettlement ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                                  {dict.names[item.payer || ''] || item.payer} → {dict.names[item.receiver || ''] || item.receiver}
                                </span>
                              ) : (
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-bold ${
                                    item.payee === 'Karan'
                                      ? 'bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300'
                                      : 'bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300'
                                  }`}
                                >
                                  {dict.names[item.payee || ''] || item.payee}
                                </span>
                              )}
                              <span className="text-[10px] text-slate-400 block mt-0.5">
                                {methodDisplay} {item.referenceNo ? `• ${item.referenceNo}` : ''}
                              </span>
                            </td>

                            {/* Amount */}
                            <td className="py-3 px-3.5 text-right font-mono">
                              <span className={`font-bold text-sm ${isSettlement ? 'text-emerald-600' : 'text-slate-900 dark:text-white'}`}>
                                {formatINR(item.amount)}
                              </span>
                              {!isSettlement && (
                                <span className="text-[10px] text-slate-400 block">
                                  50%: {formatINR(item.amount / 2)}
                                </span>
                              )}
                            </td>

                            {/* Karan Running Balance */}
                            <td className="py-3 px-3.5 text-right font-mono text-slate-600 dark:text-slate-400">
                              {formatINR(item.currentRunningKaran)}
                            </td>

                            {/* Jayesh Running Balance */}
                            <td className="py-3 px-3.5 text-right font-mono text-slate-600 dark:text-slate-400">
                              {formatINR(item.currentRunningJayesh)}
                            </td>

                            {/* Status & Sync Badges */}
                            <td className="py-3 px-3.5 text-center whitespace-nowrap">
                              <div className="flex flex-col items-center gap-1">
                                {isDraft ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-800">
                                    Draft • ડ્રાફ્ટ
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                    Posted • મંજૂર
                                  </span>
                                )}

                                {item.syncedToMasterLedger !== false && !isDraft && (
                                  <span className="text-[9px] text-sky-600 dark:text-sky-400 font-bold flex items-center gap-0.5">
                                    <Check className="w-2.5 h-2.5" /> માસ્ટર સિંક
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Receipt Proof Attachment */}
                            <td className="py-3 px-3.5 text-center print:hidden">
                              {item.receipt ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setViewingReceipt({
                                      url: item.receipt!,
                                      type: item.receiptType,
                                      title: `${vNum} - ${item.description || 'રસીદ'}`
                                    })
                                  }
                                  className="text-orange-500 hover:text-orange-600 text-xs font-bold underline inline-flex items-center gap-1 p-1 hover:bg-orange-50 dark:hover:bg-orange-950 rounded"
                                  title="રસીદ જુઓ"
                                >
                                  <Paperclip className="w-3.5 h-3.5" />
                                  <span>જુઓ</span>
                                </button>
                              ) : (
                                <span className="text-slate-300 dark:text-slate-700">—</span>
                              )}
                            </td>

                            {/* Actions: Approve / Print / Edit / Delete */}
                            <td className="py-3 px-3.5 text-center print:hidden">
                              <div className="flex items-center justify-center gap-1">
                                {isDraft && (
                                  <button
                                    type="button"
                                    onClick={() => handleApproveDraft(item)}
                                    className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold shadow-xs transition"
                                    title="વાઉચર મંજૂર અને સેવ કરો"
                                  >
                                    મંજૂર
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleOpenPrintModal(item)}
                                  className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-orange-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition"
                                  title="વાઉચર પ્રિન્ટ સ્લિપ"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleEditVoucher(item)}
                                  className="p-1.5 text-sky-600 dark:text-sky-400 hover:text-sky-700 hover:bg-sky-50 dark:hover:bg-sky-950 rounded transition"
                                  title="વાઉચરમાં ફેરફાર કરો"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => promptDeleteEntry(item.id)}
                                  className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950 rounded transition"
                                  title="વાઉચર કાઢી નાખો"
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
          </>
        ) : (
          <div className="mt-2">
            <PartnerMaintenanceSplitManager
              expenses={partnerMaintenanceExpenses}
              partners={partners}
              machines={machines}
              settings={settings || ({ companyName: 'Master Machinery' } as any)}
              lang={lang}
              onAddExpense={onAddPartnerMaintenanceExpense || (() => {})}
              onUpdateExpense={onUpdatePartnerMaintenanceExpense || (() => {})}
              onDeleteExpense={onDeletePartnerMaintenanceExpense || (() => {})}
              onSettleSplit={onSettlePartnerSplit}
            />
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* 1. RECORD / EDIT 50/50 PARTNERSHIP VOUCHER MODAL        */}
      {/* (Full parity with Master Ledger Voucher Modal:          */}
      {/*  Create, Save, Draft, Edit, Line Items, Upload, Sync)   */}
      {/* ======================================================== */}
      {isVoucherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-auto text-slate-800 dark:text-slate-100">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs bg-orange-500/20 text-orange-300 px-2.5 py-1 rounded border border-orange-500/30">
                  {voucherForm.serialRef}
                </span>
                <h3 className="text-sm font-bold uppercase tracking-wider">
                  {editingVoucherId ? (lang === 'gu' ? 'વાઉચર ફેરફાર કરો' : 'Edit 50/50 Voucher') : (lang === 'gu' ? 'નવો 50/50 ભાગીદારી વાઉચર બનાવો' : 'Record 50/50 Partnership Voucher')}
                </h3>
              </div>
              <button
                onClick={() => setIsVoucherModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveVoucher('APPROVED');
              }}
              className="p-6 space-y-4 max-h-[80vh] overflow-y-auto"
            >
              {/* Row 1: Date, Type, Category */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    {lang === 'gu' ? 'વાઉચર તારીખ *' : 'Voucher Date *'}
                  </label>
                  <input
                    type="date"
                    required
                    value={voucherForm.date}
                    onChange={(e) => setVoucherForm({ ...voucherForm, date: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    {lang === 'gu' ? 'વ્યવહાર પ્રકાર *' : 'Transaction Type *'}
                  </label>
                  <select
                    value={voucherForm.type}
                    onChange={(e) => setVoucherForm({ ...voucherForm, type: e.target.value as any })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-orange-600 dark:text-orange-400 focus:outline-none focus:border-orange-500"
                  >
                    <option value="Expense">{lang === 'gu' ? '૫૦/૫૦ સંયુક્ત ખર્ચ (50/50 Joint Expense)' : '50/50 Joint Expense'}</option>
                    <option value="Income">{lang === 'gu' ? '૫૦/૫૦ આવક / ભાડું (50/50 Income / Rent)' : '50/50 Income / Rent'}</option>
                    <option value="Settlement">{lang === 'gu' ? 'સરભર પતાવટ (Settlement Transfer)' : 'Settlement Transfer'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    {lang === 'gu' ? 'ખાતું / કેટેગરી *' : 'Account Category *'}
                  </label>
                  <select
                    value={voucherForm.category}
                    onChange={(e) => setVoucherForm({ ...voucherForm, category: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-orange-500"
                  >
                    {STANDARD_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {lang === 'gu' ? cat.gu : cat.en}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 2: Paid By / Received By & Fleet Machine Tag */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {voucherForm.type === 'Expense' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                      {lang === 'gu' ? 'કોણે ચૂકવ્યા? (Paid By) *' : 'Paid By (Partner) *'}
                    </label>
                    <select
                      value={voucherForm.payee}
                      onChange={(e) => setVoucherForm({ ...voucherForm, payee: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-orange-500"
                    >
                      <option value="Karan">કરણ (Karan) • 50% Share</option>
                      <option value="Jayeshbhai">જયેશભાઈ (Jayeshbhai) • 50% Share</option>
                      {partners.filter(p => p.partnerName !== 'Karan' && p.partnerName !== 'Jayeshbhai').map(p => (
                        <option key={p.id} value={p.partnerName}>{p.partnerName}</option>
                      ))}
                    </select>
                  </div>
                ) : voucherForm.type === 'Income' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                      {lang === 'gu' ? 'કોને મળ્યા? / જમા (Received By) *' : 'Received By (Partner) *'}
                    </label>
                    <select
                      value={voucherForm.payee}
                      onChange={(e) => setVoucherForm({ ...voucherForm, payee: e.target.value, receiver: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 focus:outline-none focus:border-emerald-500"
                    >
                      <option value="Karan">કરણ (Karan) • 50% Share</option>
                      <option value="Jayeshbhai">જયેશભાઈ (Jayeshbhai) • 50% Share</option>
                      {partners.filter(p => p.partnerName !== 'Karan' && p.partnerName !== 'Jayeshbhai').map(p => (
                        <option key={p.id} value={p.partnerName}>{p.partnerName}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                        ચૂકવનાર (Payer)
                      </label>
                      <select
                        value={voucherForm.payer}
                        onChange={(e) => setVoucherForm({ ...voucherForm, payer: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-2 text-xs font-bold"
                      >
                        <option value="Karan">કરણ</option>
                        <option value="Jayeshbhai">જયેશભાઈ</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                        મેળવનાર (Receiver)
                      </label>
                      <select
                        value={voucherForm.receiver}
                        onChange={(e) => setVoucherForm({ ...voucherForm, receiver: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-2 text-xs font-bold"
                      >
                        <option value="Jayeshbhai">જયેશભાઈ</option>
                        <option value="Karan">કરણ</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    {lang === 'gu' ? 'મશીનરી ટેગ (વૈકલ્પિક)' : 'Fleet Machinery Tag (Optional)'}
                  </label>
                  <select
                    value={voucherForm.machineId}
                    onChange={(e) => setVoucherForm({ ...voucherForm, machineId: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-orange-500"
                  >
                    <option value="">-- {lang === 'gu' ? 'કોઈ ખાસ મશીનરી નથી / જનરલ' : 'General / No Machine Tag'} --</option>
                    {machines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.code} - {m.name} ({m.registrationNumber || m.type})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 3: Amount & Dynamic 50/50 Split Preview */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    {lang === 'gu' ? 'વાઉચર રકમ (₹ INR) *' : 'Voucher Amount (₹ INR) *'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    placeholder="e.g. 50000"
                    value={voucherForm.amount}
                    onChange={(e) => setVoucherForm({ ...voucherForm, amount: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                  />
                </div>

                {/* 50/50 Split Live Indicator */}
                <div className="p-3 bg-orange-50/70 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-orange-700 dark:text-orange-400 block">
                      50/50 Equal Allocation
                    </span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      દરેકનો હિસ્સો:
                    </span>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-base font-black text-orange-600 dark:text-orange-400">
                      {formatINR((parseFloat(voucherForm.amount) || 0) / 2)}
                    </span>
                    <span className="block text-[10px] text-slate-400">50% હિસ્સો</span>
                  </div>
                </div>
              </div>

              {/* Row 4: Payment Mode & Reference UTR */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    {lang === 'gu' ? 'પેમેન્ટ મોડ' : 'Payment Mode'}
                  </label>
                  <select
                    value={voucherForm.paymentMethod}
                    onChange={(e) => setVoucherForm({ ...voucherForm, paymentMethod: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-orange-500"
                  >
                    <option value="UPI">UPI Digital Payment</option>
                    <option value="Cash">Cash (રોકડ)</option>
                    <option value="Bank Transfer">Bank Transfer (NEFT/RTGS)</option>
                    <option value="Cheque">Cheque Clearing</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    {lang === 'gu' ? 'રેફરન્સ / UTR / ચેક નં.' : 'Reference / UTR / Cheque No.'}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. UTR-98217312"
                    value={voucherForm.referenceNo}
                    onChange={(e) => setVoucherForm({ ...voucherForm, referenceNo: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Row 5: Description & Narration */}
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {lang === 'gu' ? 'વિગત / શોર્ટ ટાઈટલ *' : 'Description / Title *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={lang === 'gu' ? 'દા.ત. JCB JS205 બકેટ પિન રિપેરિંગ, ડીઝલ સ્લિપ, SBI હપ્તા...' : 'e.g. JCB JS205 Bucket Pin repair, SBI Loan interest...'}
                  value={voucherForm.description}
                  onChange={(e) => setVoucherForm({ ...voucherForm, description: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {lang === 'gu' ? 'વિગતવાર ઓડિટ નોંધ / વિગતો (Narration)' : 'Audit Narration & Particulars'}
                </label>
                <textarea
                  rows={2}
                  placeholder={lang === 'gu' ? 'ઓડિટ અને હિસાબી ખરાઈ માટે વિગતવાર નોંધ...' : 'Detailed description for audit trail and ledger verification...'}
                  value={voucherForm.narration}
                  onChange={(e) => setVoucherForm({ ...voucherForm, narration: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500"
                />
              </div>

              {/* Row 6: Multi-Item Details (Optional Line Items) */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-orange-500" />
                    {lang === 'gu' ? 'મલ્ટી-આઇટમ વિગતો (વૈકલ્પિક)' : 'Multi-Item Details (Optional)'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setVoucherForm({
                        ...voucherForm,
                        lineItems: [
                          ...voucherForm.lineItems,
                          {
                            id: `item-${Date.now()}`,
                            description: '',
                            amount: 0,
                            type: 'CREDIT'
                          }
                        ]
                      })
                    }
                    className="text-xs font-bold text-orange-500 hover:text-orange-600 flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> + આઇટમ ઉમેરો
                  </button>
                </div>

                {voucherForm.lineItems.map((item, idx) => (
                  <div key={item.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="આઇટમ વિગત (Item description)"
                      value={item.description}
                      onChange={(e) => {
                        const nextItems = [...voucherForm.lineItems];
                        nextItems[idx].description = e.target.value;
                        setVoucherForm({ ...voucherForm, lineItems: nextItems });
                      }}
                      className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1 text-xs"
                    />
                    <input
                      type="number"
                      placeholder="રકમ"
                      value={item.amount || ''}
                      onChange={(e) => {
                        const nextItems = [...voucherForm.lineItems];
                        nextItems[idx].amount = parseFloat(e.target.value) || 0;
                        setVoucherForm({ ...voucherForm, lineItems: nextItems });
                      }}
                      className="w-24 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1 text-xs font-mono font-bold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setVoucherForm({
                          ...voucherForm,
                          lineItems: voucherForm.lineItems.filter((_, i) => i !== idx)
                        })
                      }
                      className="p-1 text-slate-400 hover:text-rose-500"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Row 7: Voucher / Bill / Receipt Upload Zone */}
              <div className="pt-1">
                <VoucherUploadZone
                  voucherUrl={voucherForm.receipt || undefined}
                  voucherName={voucherForm.receiptName || undefined}
                  voucherType={voucherForm.receiptType || undefined}
                  voucherSize={voucherForm.receiptSize || undefined}
                  onVoucherChange={(data) =>
                    setVoucherForm((prev) => ({
                      ...prev,
                      receipt: data.voucherUrl || null,
                      receiptName: data.voucherName || null,
                      receiptType: data.voucherType || null,
                      receiptSize: data.voucherSize || null,
                    }))
                  }
                  label={lang === 'gu' ? 'વાઉચર / બિલ / રસીદ અપલોડ (ઓડિટ પુરાવો)' : 'Upload Voucher / Bill / Receipt Proof'}
                  subLabel="Attach parts invoice, diesel slip, UPI UTR screenshot or signed voucher (PNG, JPG, PDF)"
                />
              </div>

              {/* Row 8: Sync with Master Ledger Toggle */}
              <div className="p-3 bg-sky-50/60 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <div>
                    <span className="text-xs font-bold text-sky-900 dark:text-sky-200 block">
                      {lang === 'gu' ? 'માસ્ટર ખાતાવહીમાં ઓટો-સિંક કરો' : 'Auto-Sync to Master Ledger'}
                    </span>
                    <span className="text-[11px] text-sky-700 dark:text-sky-400">
                      {lang === 'gu' ? 'આ વાઉચર મુખ્ય કેશબુક અને કંપની લેજરમાં આપમેળે પ્રતિબિંબિત થશે.' : 'Reflects this entry directly into primary cashbook ledger.'}
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={voucherForm.syncToMasterLedger}
                  onChange={(e) => setVoucherForm({ ...voucherForm, syncToMasterLedger: e.target.checked })}
                  className="w-4 h-4 rounded text-orange-500 focus:ring-orange-400"
                />
              </div>

              {/* Action Buttons: Cancel, Save as Draft, Save & Post Voucher */}
              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsVoucherModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition"
                >
                  {lang === 'gu' ? 'રદ કરો' : 'Cancel'}
                </button>

                {/* Save as Draft Button */}
                <button
                  type="button"
                  onClick={() => handleSaveVoucher('DRAFT')}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-md shadow-amber-500/20 transition flex items-center gap-1.5"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{lang === 'gu' ? 'ડ્રાફ્ટ તરીકે સાચવો' : 'Save as Draft'}</span>
                </button>

                {/* Save & Post Voucher Button */}
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20 transition active:scale-95 flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{lang === 'gu' ? 'વાઉચર સેવ કરો (Post)' : 'Save & Post Voucher'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. OFFICIAL 50/50 PARTNERSHIP VOUCHER PRINT SLIP MODAL   */}
      {/* ======================================================== */}
      {isVoucherPrintModalOpen && selectedVoucherForPrint && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-300 rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl text-slate-900">
            <div className="flex items-center justify-between px-6 py-3.5 bg-slate-900 text-white">
              <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                <Printer className="w-4 h-4 text-orange-400" />
                <span>50/50 ભાગીદારી વાઉચર રસીદ (Official Voucher Slip)</span>
              </span>
              <button
                onClick={() => setIsVoucherPrintModalOpen(false)}
                className="text-slate-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {/* Printable Area with company header & 50/50 split */}
            <div className="p-8 space-y-6 bg-white" id="partnership-voucher-print-area">
              {/* Header */}
              <div className="border-b-2 border-slate-900 pb-4 flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <PrintableCompanyLogo
                    logoUrl={settings?.logoUrl}
                    alt="Company Logo"
                    className="w-16 h-16 rounded-xl border border-slate-200 p-1 bg-white shrink-0"
                    fallbackVariant="badge"
                  />
                  <div>
                    <h2 className="text-base font-black uppercase text-slate-900">
                      {settings?.companyName || 'Adrino Constructions & Master Machinery'}
                    </h2>
                    <p className="text-xs text-slate-600">{settings?.tagline || 'Heavy Earthmoving Machinery & Infrastructure'}</p>
                    <p className="text-[10px] text-slate-500 font-mono">
                      GSTIN: {settings?.gstin || '24AAACA0000A1Z5'} | PAN: {settings?.panNumber || 'AAACA0000A'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-block px-3 py-1 bg-slate-900 text-white text-xs font-mono font-bold rounded">
                    VOUCHER #{selectedVoucherForPrint.serialRef || selectedVoucherForPrint.voucherNumber || selectedVoucherForPrint.id}
                  </span>
                  <p className="text-xs text-slate-500 mt-1 font-mono">
                    Date: {formatDate(selectedVoucherForPrint.date)}
                  </p>
                </div>
              </div>

              {/* Voucher Meta Grid */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block uppercase text-[10px] font-bold">
                    Voucher Type
                  </span>
                  <span className="font-bold text-slate-900">
                    {selectedVoucherForPrint.type === 'Settlement' ? '૫૦/૫૦ પતાવટ ટ્રાન્સફર (Settlement)' : '૫૦/૫૦ સંયુક્ત ખર્ચ (50/50 Joint Expense)'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase text-[10px] font-bold">
                    Account Head / Category
                  </span>
                  <span className="font-bold text-slate-900">
                    {selectedVoucherForPrint.category || 'Machinery Maintenance & Spares'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase text-[10px] font-bold">
                    Paid By (ચૂકવનાર ભાગીદાર)
                  </span>
                  <span className="font-bold text-slate-900 text-sm">
                    {selectedVoucherForPrint.type === 'Settlement'
                      ? `${dict.names[selectedVoucherForPrint.payer || ''] || selectedVoucherForPrint.payer} → ${dict.names[selectedVoucherForPrint.receiver || ''] || selectedVoucherForPrint.receiver}`
                      : `${dict.names[selectedVoucherForPrint.payee || ''] || selectedVoucherForPrint.payee} (50% હિસ્સો)`}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase text-[10px] font-bold">
                    Payment Mode & Ref
                  </span>
                  <span className="font-bold text-slate-900">
                    {dict.methods[selectedVoucherForPrint.paymentMethod] || selectedVoucherForPrint.paymentMethod}{' '}
                    {selectedVoucherForPrint.referenceNo ? `(${selectedVoucherForPrint.referenceNo})` : ''}
                  </span>
                </div>
              </div>

              {/* Total Transacted Amount Card */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    કુલ વાઉચર રકમ (Total Transacted Amount)
                  </span>
                  <span className="text-2xl font-black font-mono text-slate-900">
                    {formatCurrency(selectedVoucherForPrint.amount)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="px-2.5 py-1 rounded bg-orange-100 text-orange-800 text-[11px] font-black uppercase">
                    50% / 50% ભાગીદારી
                  </span>
                </div>
              </div>

              {/* 50/50 Split Equal Share Summary Box */}
              {selectedVoucherForPrint.type !== 'Settlement' && (
                <div className="p-4 bg-orange-50/60 border border-orange-200 rounded-2xl grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 uppercase text-[10px] font-bold block">
                      કરણનો હિસ્સો (Karan 50%)
                    </span>
                    <span className="text-sm font-bold font-mono text-slate-900">
                      {formatCurrency(selectedVoucherForPrint.amount / 2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase text-[10px] font-bold block">
                      જયેશભાઈનો હિસ્સો (Jayeshbhai 50%)
                    </span>
                    <span className="text-sm font-bold font-mono text-slate-900">
                      {formatCurrency(selectedVoucherForPrint.amount / 2)}
                    </span>
                  </div>
                </div>
              )}

              {/* Line Items (if any) */}
              {selectedVoucherForPrint.lineItems && selectedVoucherForPrint.lineItems.length > 0 && (
                <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                  <div className="bg-slate-100 px-3 py-1.5 font-bold uppercase text-[10px] text-slate-600">
                    Line Item Details
                  </div>
                  <div className="divide-y divide-slate-100">
                    {selectedVoucherForPrint.lineItems.map((li) => (
                      <div key={li.id} className="p-2 flex justify-between items-center">
                        <span>{li.description}</span>
                        <span className="font-mono font-bold">{formatCurrency(li.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Narration */}
              <div className="text-xs">
                <span className="text-slate-500 block uppercase text-[10px] font-bold">
                  Particulars / Narration (ઓડિટ વિગત)
                </span>
                <p className="text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-100 mt-1 italic">
                  {selectedVoucherForPrint.narration || selectedVoucherForPrint.description || '50/50 Partnership expense voucher.'}
                </p>
              </div>

              {/* Signatures */}
              <div className="pt-8 border-t border-slate-200 grid grid-cols-3 gap-4 text-center text-xs">
                <div>
                  <div className="h-10 border-b border-slate-300"></div>
                  <span className="text-slate-500 mt-1 block text-[10px] uppercase font-bold">
                    Prepared By
                  </span>
                </div>
                <div>
                  <div className="h-10 border-b border-slate-300"></div>
                  <span className="text-slate-500 mt-1 block text-[10px] uppercase font-bold">
                    Partner (કરણ)
                  </span>
                </div>
                <div>
                  <div className="h-10 border-b border-slate-300"></div>
                  <span className="text-slate-500 mt-1 block text-[10px] uppercase font-bold">
                    Partner (જયેશભાઈ)
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Modal Actions */}
            <div className="p-4 bg-slate-100 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5">
              <button
                onClick={() => setIsVoucherPrintModalOpen(false)}
                className="px-4 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                Close
              </button>
              <button
                onClick={handleSaveVoucherPdf}
                disabled={isExportingVoucherPdf}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition"
              >
                {isExportingVoucherPdf ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating PDF...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Save PDF
                  </>
                )}
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
              >
                <Printer className="w-4 h-4" />
                Print Voucher
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. SETTLEMENT MODAL                                      */}
      {/* ======================================================== */}
      {isSettlementModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl relative border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm uppercase tracking-wide flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-500" />
                <span>૫૦/૫૦ પતાવટ વાઉચર નોંધો</span>
              </h3>
              <button
                onClick={() => setIsSettlementModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSettlementSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">તારીખ</label>
                <input
                  type="date"
                  required
                  value={settlementForm.date}
                  onChange={(e) => setSettlementForm({ ...settlementForm, date: e.target.value })}
                  className="w-full px-3 py-2 border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  <strong>ચૂકવનાર (Payer):</strong>{' '}
                  <span className="text-emerald-600 font-bold">{dict.names[settlementForm.payer]}</span>
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">
                  <strong>મેળવનાર (Receiver):</strong>{' '}
                  <span className="text-sky-600 font-bold">{dict.names[settlementForm.receiver]}</span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">
                  પતાવટની રકમ (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={settlementForm.amount}
                  onChange={(e) => setSettlementForm({ ...settlementForm, amount: e.target.value })}
                  className="w-full px-3 py-2 border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl text-sm font-bold font-mono text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    પેમેન્ટ રીત
                  </label>
                  <select
                    value={settlementForm.paymentMethod}
                    onChange={(e) => setSettlementForm({ ...settlementForm, paymentMethod: e.target.value as any })}
                    className="w-full px-3 py-2 border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs font-semibold"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash (રોકડ)</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    નોંધ / UTR
                  </label>
                  <input
                    type="text"
                    value={settlementForm.remarks}
                    onChange={(e) => setSettlementForm({ ...settlementForm, remarks: e.target.value })}
                    placeholder="ટ્રાન્ઝેક્શન આઈડી"
                    className="w-full px-3 py-2 border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="mt-4 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs shadow-md transition active:scale-98"
              >
                પતાવટ વાઉચર સેવ કરો (Confirm Settlement)
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 4. RECEIPT ATTACHMENT VIEWER MODAL                       */}
      {/* ======================================================== */}
      {viewingReceipt && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full p-6 shadow-2xl relative border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-2">
                <Paperclip className="w-4 h-4 text-orange-500" />
                <span>{viewingReceipt.title || 'વાઉચર રસીદ / બિલ પુરાવો'}</span>
              </h3>
              <button
                onClick={() => setViewingReceipt(null)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1"
              >
                &times;
              </button>
            </div>
            <div className="max-h-[75vh] flex justify-center items-center overflow-auto bg-slate-50 dark:bg-slate-800 rounded-2xl p-2">
              {viewingReceipt.type?.includes('pdf') || viewingReceipt.url.startsWith('data:application/pdf') ? (
                <iframe
                  src={viewingReceipt.url}
                  title="PDF Receipt"
                  className="w-full h-96 border-0 rounded-xl"
                />
              ) : (
                <img
                  src={viewingReceipt.url}
                  alt="Receipt Preview"
                  className="max-h-[70vh] rounded-xl shadow-sm object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 5. CONFIRM DELETE DIALOG                                 */}
      {/* ======================================================== */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60] animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-sm w-full p-6 shadow-2xl relative text-center border border-slate-200 dark:border-slate-800">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 mx-auto flex items-center justify-center mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">{confirmDialog.title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">{confirmDialog.message}</p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setConfirmDialog({ ...confirmDialog, isOpen: false })}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition"
              >
                રદ કરો
              </button>
              <button
                onClick={() => {
                  confirmDialog.onConfirm();
                  setConfirmDialog({ ...confirmDialog, isOpen: false });
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
              >
                કાઢી નાખો
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 6. WHATSAPP STATEMENT SUMMARY MODAL                      */}
      {/* ======================================================== */}
      <PartnershipWhatsAppVoucherModal
        isOpen={isWhatsAppModalOpen}
        onClose={() => setIsWhatsAppModalOpen(false)}
        entries={sortedEntries}
        stats={stats}
        settlementStatus={settlementStatus}
        settings={settings}
        lang={lang}
        partners={partners}
      />
    </div>
  );
};
