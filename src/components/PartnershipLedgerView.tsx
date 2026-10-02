import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  PartnershipLedgerEntry, 
  Language, 
  PartnerMaintenanceExpense, 
  PartnerEquity, 
  MachineAsset, 
  CompanySettings 
} from '../types/erp';
import { formatCurrency, formatDate } from '../utils/formatters';
import { 
  FileSpreadsheet, 
  Download, 
  Upload, 
  Printer, 
  Trash2, 
  Edit2, 
  Plus, 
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
  MessageCircle
} from 'lucide-react';
import { PartnerMaintenanceSplitManager } from './PartnerMaintenanceSplitManager';
import { PartnershipWhatsAppVoucherModal } from './PartnershipWhatsAppVoucherModal';

interface Props {
  entries?: PartnershipLedgerEntry[];
  lang?: Language;
  onSaveEntries?: (entries: PartnershipLedgerEntry[]) => void;
  // Combined Shared Maintenance & Machine Splits
  partnerMaintenanceExpenses?: PartnerMaintenanceExpense[];
  partners?: PartnerEquity[];
  machines?: MachineAsset[];
  settings?: CompanySettings;
  onAddPartnerMaintenanceExpense?: (expense: PartnerMaintenanceExpense) => void;
  onUpdatePartnerMaintenanceExpense?: (expense: PartnerMaintenanceExpense) => void;
  onDeletePartnerMaintenanceExpense?: (id: string) => void;
  onSettlePartnerSplit?: (
    expenseId: string,
    splitId: string,
    settlementData: any
  ) => void;
}

const STORAGE_KEY = 'partnership_ledger_v1';

const DEFAULT_SEEDED_ENTRIES: PartnershipLedgerEntry[] = [
  {
    id: "1",
    type: "Expense",
    date: "2026-10-01",
    description: "મશીન કિંમત",
    amount: 200000.00,
    payee: "Karan",
    paymentMethod: "Cash",
    receipt: null,
    receiptType: null,
    remarks: ""
  },
  {
    id: "2",
    type: "Expense",
    date: "2026-10-01",
    description: "મશીન કિંમત",
    amount: 100000.00,
    payee: "Jayeshbhai",
    paymentMethod: "Cash",
    receipt: null,
    receiptType: null,
    remarks: ""
  },
  {
    id: "3",
    type: "Expense",
    date: "2026-10-01",
    description: "Sbi લોન પર વ્યાજ",
    amount: 2878.00,
    payee: "Karan",
    paymentMethod: "UPI",
    receipt: null,
    receiptType: null,
    remarks: ""
  },
  {
    id: "4",
    type: "Expense",
    date: "2026-10-01",
    description: "ધોળકા 3 – ટ્રેન ટિકિટ + સ્ટેમ્પ",
    amount: 541.00,
    payee: "Karan",
    paymentMethod: "UPI",
    receipt: null,
    receiptType: null,
    remarks: ""
  }
];

// Gujarati Dictionaries
const dict = {
  names: {
    'Karan': 'કરણ',
    'Jayeshbhai': 'જયેશભાઈ'
  } as Record<string, string>,
  methods: {
    'UPI': 'UPI',
    'Cash': 'રોકડ',
    'Bank Transfer': 'બેંક ટ્રાન્સફર'
  } as Record<string, string>
};

function formatINR(number: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR'
  }).format(number);
}

// Compress Image using canvas
function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      // PDF or other document: read as raw data URL
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 1000;
        const MAX_HEIGHT = 1000;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.7));
        } else {
          resolve(event.target?.result as string);
        }
      };
      img.onerror = (e) => reject(e);
    };
  });
}

export const PartnershipLedgerView: React.FC<Props> = ({ 
  entries: propEntries, 
  lang = 'gu', 
  onSaveEntries,
  partnerMaintenanceExpenses = [],
  partners = [],
  machines = [],
  settings,
  onAddPartnerMaintenanceExpense,
  onUpdatePartnerMaintenanceExpense,
  onDeletePartnerMaintenanceExpense,
  onSettlePartnerSplit,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'general' | 'maintenance'>('general');

  // Local state initialized from props or localStorage
  const [entries, setEntries] = useState<PartnershipLedgerEntry[]>(() => {
    if (propEntries && propEntries.length > 0) return propEntries;
    try {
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
    if (propEntries && propEntries.length > 0) {
      setEntries(propEntries);
    }
  }, [propEntries]);

  // Persist entries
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

  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<{
    date: string;
    description: string;
    amount: string;
    payee: 'Karan' | 'Jayeshbhai';
    paymentMethod: 'UPI' | 'Cash' | 'Bank Transfer';
    receipt: string | null;
    receiptType: string | null;
    remarks: string;
  }>({
    date: new Date().toISOString().split('T')[0],
    description: '',
    amount: '',
    payee: 'Karan',
    paymentMethod: 'Cash',
    receipt: null,
    receiptType: null,
    remarks: ''
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importFileRef = useRef<HTMLInputElement | null>(null);

  // Settlement Modal State
  const [isSettlementModalOpen, setIsSettlementModalOpen] = useState(false);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [settlementForm, setSettlementForm] = useState<{
    date: string;
    payer: 'Karan' | 'Jayeshbhai';
    receiver: 'Karan' | 'Jayeshbhai';
    amount: string;
    paymentMethod: 'UPI' | 'Cash' | 'Bank Transfer';
    remarks: string;
  }>({
    date: new Date().toISOString().split('T')[0],
    payer: 'Jayeshbhai',
    receiver: 'Karan',
    amount: '0',
    paymentMethod: 'UPI',
    remarks: ''
  });

  // Receipt Modal State
  const [viewingReceipt, setViewingReceipt] = useState<{
    url: string;
    type?: string | null;
    title?: string;
  } | null>(null);

  // Confirm Modal State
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

  // Sorted and Calculated Ledger Entries
  const { sortedEntries, stats, settlementStatus } = useMemo(() => {
    // Clone and sort chronologically
    const sorted = [...entries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let runningKaran = 0;
    let runningJayesh = 0;
    let karanCount = 0;
    let jayeshCount = 0;

    const computedList = sorted.map((item) => {
      const isSettlement = item.type === 'Settlement';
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
      } else {
        if (item.payee === 'Karan') {
          runningKaran += item.amount;
          karanCount++;
        } else {
          runningJayesh += item.amount;
          jayeshCount++;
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

    return {
      sortedEntries: computedList,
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
      }
    };
  }, [entries]);

  // Form Submission
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(formData.amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      alert('કૃપા કરીને માન્ય રકમ દાખલ કરો.');
      return;
    }

    let receiptUrl = formData.receipt;
    let receiptType = formData.receiptType;

    if (fileInputRef.current?.files && fileInputRef.current.files[0]) {
      const file = fileInputRef.current.files[0];
      receiptType = file.type;
      try {
        receiptUrl = await compressImage(file);
      } catch (err) {
        console.error('Error compressing receipt:', err);
      }
    }

    if (editingId) {
      // Update existing
      const updated = entries.map((item) => {
        if (item.id !== editingId) return item;
        return {
          ...item,
          date: formData.date,
          description: formData.description.trim(),
          amount: parsedAmount,
          payee: formData.payee,
          paymentMethod: formData.paymentMethod,
          receipt: receiptUrl,
          receiptType: receiptType,
          remarks: formData.remarks.trim()
        };
      });
      updateEntries(updated);
      setEditingId(null);
    } else {
      // Create new
      const newEntry: PartnershipLedgerEntry = {
        id: Date.now().toString(),
        type: 'Expense',
        date: formData.date,
        description: formData.description.trim(),
        amount: parsedAmount,
        payee: formData.payee,
        paymentMethod: formData.paymentMethod,
        receipt: receiptUrl,
        receiptType: receiptType,
        remarks: formData.remarks.trim()
      };
      updateEntries([...entries, newEntry]);
    }

    // Reset Form
    setFormData({
      date: new Date().toISOString().split('T')[0],
      description: '',
      amount: '',
      payee: 'Karan',
      paymentMethod: 'Cash',
      receipt: null,
      receiptType: null,
      remarks: ''
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleEditEntry = (item: PartnershipLedgerEntry) => {
    setEditingId(item.id);
    setFormData({
      date: item.date,
      description: item.description || '',
      amount: item.amount.toString(),
      payee: (item.payee === 'Jayeshbhai' ? 'Jayeshbhai' : 'Karan'),
      paymentMethod: (item.paymentMethod === 'UPI' ? 'UPI' : item.paymentMethod === 'Bank Transfer' ? 'Bank Transfer' : 'Cash'),
      receipt: item.receipt || null,
      receiptType: item.receiptType || null,
      remarks: item.remarks || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setFormData({
      date: new Date().toISOString().split('T')[0],
      description: '',
      amount: '',
      payee: 'Karan',
      paymentMethod: 'Cash',
      receipt: null,
      receiptType: null,
      remarks: ''
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const promptDeleteEntry = (id: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'વ્યવહાર કાઢી નાખો',
      message: 'શું તમે ખરેખર આ ખર્ચ કાઢી નાખવા માંગો છો? આ ક્રિયા રદ કરી શકાતી નથી.',
      onConfirm: () => {
        const filtered = entries.filter((e) => e.id !== id);
        updateEntries(filtered);
      }
    });
  };

  const promptResetLedger = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'બધો ડેટા સાફ કરો',
      message: 'શું તમે ખરેખર બધા રેકોર્ડ સાફ કરવા માંગો છો? તમામ ખર્ચ કાયમી ધોરણે કાઢી નાખવામાં આવશે.',
      onConfirm: () => {
        updateEntries([]);
      }
    });
  };

  // Open Settlement Modal
  const openSettlement = (payer: 'Karan' | 'Jayeshbhai', receiver: 'Karan' | 'Jayeshbhai', amount: number) => {
    setSettlementForm({
      date: new Date().toISOString().split('T')[0],
      payer,
      receiver,
      amount: amount.toFixed(2),
      paymentMethod: 'UPI',
      remarks: '50/50 સરભર પતાવટ'
    });
    setIsSettlementModalOpen(true);
  };

  const handleSettlementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(settlementForm.amount);
    if (isNaN(amt) || amt <= 0) {
      alert('કૃપા કરીને માન્ય રકમ દાખલ કરો.');
      return;
    }

    const newSettlementEntry: PartnershipLedgerEntry = {
      id: Date.now().toString(),
      type: 'Settlement',
      date: settlementForm.date,
      amount: amt,
      payer: settlementForm.payer,
      receiver: settlementForm.receiver,
      paymentMethod: settlementForm.paymentMethod,
      remarks: settlementForm.remarks.trim()
    };

    updateEntries([...entries, newSettlementEntry]);
    setIsSettlementModalOpen(false);
  };

  // Export CSV with UTF-8 BOM for Gujarati character display in Excel
  const exportCSV = () => {
    let csv = '\uFEFFતારીખ,વિગત,પ્રકાર,કોણે ચૂકવ્યા,પેમેન્ટની રીત,રકમ,નોંધ\n';
    const sorted = [...entries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    sorted.forEach((e) => {
      const type = e.type === 'Settlement' ? 'પતાવટ' : 'ખર્ચ';
      const payee = e.type === 'Settlement' 
        ? `${dict.names[e.payer || ''] || e.payer} -> ${dict.names[e.receiver || ''] || e.receiver}` 
        : (dict.names[e.payee || ''] || e.payee);
      const method = dict.methods[e.paymentMethod] || e.paymentMethod;
      const desc = e.type === 'Settlement' ? 'પતાવટ ટ્રાન્સફર' : (e.description || '').replace(/,/g, ' ');
      const remarks = (e.remarks || '').replace(/,/g, ' ');

      csv += `${e.date},${desc},${type},${payee},${method},${e.amount},${remarks}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `ભાગીદારી_ખાતાવહી_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  // Export JSON Backup
  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `partnership_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  // Import JSON Backup
  const triggerImport = () => {
    if (importFileRef.current) {
      importFileRef.current.click();
    }
  };

  const handleImportFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target?.result as string);
        if (Array.isArray(imported)) {
          updateEntries(imported);
          alert('બેકઅપ સફળતાપૂર્વક અપલોડ થઈ ગયું છે!');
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
    <div className="bg-slate-50 text-slate-800 min-h-screen font-sans p-2 sm:p-4 md:p-6 rounded-2xl">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 pb-4 border-b border-slate-200 gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <span>ભાગીદારી ખાતાવહી (Partnership Ledger)</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase bg-indigo-100 text-indigo-800">
                50 / 50
              </span>
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              50/50 ખર્ચની ફાળવણી અને પતાવટ: <span className="font-semibold text-slate-800">કરણ અને જયેશભાઈ</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden justify-start md:justify-end">
            <button
              onClick={() => setIsWhatsAppModalOpen(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-md shadow-emerald-600/20 transition flex items-center gap-1.5 active:scale-95"
            >
              <MessageCircle className="w-4 h-4 fill-white" />
              <span>WhatsApp પર હિસાબ મોકલો</span>
            </button>

            <button
              onClick={exportCSV}
              className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>એક્સેલ (CSV)</span>
            </button>

            <button
              onClick={exportBackup}
              className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-4 h-4 text-amber-600" />
              <span>બેકઅપ ડાઉનલોડ</span>
            </button>

            <button
              onClick={triggerImport}
              className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
            >
              <Upload className="w-4 h-4 text-amber-600" />
              <span>બેકઅપ અપલોડ</span>
            </button>
            <input
              type="file"
              ref={importFileRef}
              accept=".json"
              className="hidden"
              onChange={handleImportFile}
            />

            <button
              onClick={() => window.print()}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-md transition flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>પ્રિન્ટ / PDF</span>
            </button>

            <button
              onClick={promptResetLedger}
              className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold transition flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4 text-rose-600" />
              <span>બધું ભૂંસી નાખો</span>
            </button>
          </div>
        </header>

        {/* Unified Sub-Tabs: 50/50 General (Priority) & Machine Maintenance Splits */}
        <div className="flex flex-wrap items-center gap-2 mb-6 bg-slate-200/80 dark:bg-slate-800/80 p-1.5 rounded-2xl w-full sm:w-fit print:hidden">
          <button
            type="button"
            onClick={() => setActiveSubTab('general')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeSubTab === 'general'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>50/50 સામાન્ય ખાતાવહી ({entries.length})</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white/20 text-white uppercase font-black">
              Priority
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('maintenance')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeSubTab === 'maintenance'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>સંયુક્ત મશીનરી મેન્ટેનન્સ અને પાર્ટ્સ સ્પ્લિટ્સ ({partnerMaintenanceExpenses.length})</span>
          </button>
        </div>

        {activeSubTab === 'general' ? (
          <>
            {/* Top 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {/* Card 1: Total Joint Spend */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
            <span className="text-xs uppercase font-semibold text-slate-400">કુલ સંયુક્ત ખર્ચ</span>
            <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">
              {formatINR(stats.totalJoint)}
            </p>
            <span className="text-xs text-slate-400 mt-1">
              દરેકનો 50% ટાર્ગેટ: <span className="font-semibold text-slate-700 font-mono">{formatINR(stats.target50)}</span>
            </span>
          </div>

          {/* Card 2: Karan Total Spend */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs border-l-4 border-l-sky-500 flex flex-col justify-between">
            <span className="text-xs uppercase font-semibold text-sky-600">કરણનો કુલ ખર્ચ</span>
            <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">
              {formatINR(stats.runningKaran)}
            </p>
            <span className="text-xs text-slate-400 mt-1">{stats.karanCount} વ્યવહારો</span>
          </div>

          {/* Card 3: Jayeshbhai Total Spend */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs border-l-4 border-l-teal-500 flex flex-col justify-between">
            <span className="text-xs uppercase font-semibold text-teal-600">જયેશભાઈનો કુલ ખર્ચ</span>
            <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">
              {formatINR(stats.runningJayesh)}
            </p>
            <span className="text-xs text-slate-400 mt-1">{stats.jayeshCount} વ્યવહારો</span>
          </div>

          {/* Card 4: Settlement Status */}
          <div
            className={`p-5 rounded-xl border shadow-xs transition flex flex-col justify-between ${
              settlementStatus.isEqual
                ? 'bg-emerald-50 border-emerald-200'
                : settlementStatus.diff > 0
                ? 'bg-amber-50 border-amber-200'
                : 'bg-indigo-50 border-indigo-200'
            }`}
          >
            <div>
              <span
                className={`text-xs uppercase font-bold ${
                  settlementStatus.isEqual
                    ? 'text-emerald-700'
                    : settlementStatus.diff > 0
                    ? 'text-amber-700'
                    : 'text-indigo-700'
                }`}
              >
                પતાવટની સ્થિતિ
              </span>
              <p
                className={`text-lg font-bold mt-2 ${
                  settlementStatus.isEqual
                    ? 'text-emerald-900'
                    : settlementStatus.diff > 0
                    ? 'text-amber-900'
                    : 'text-indigo-900'
                }`}
              >
                {settlementStatus.isEqual
                  ? 'હિસાબ સરભર'
                  : settlementStatus.diff > 0
                  ? 'જયેશભાઈએ કરણને ચૂકવવાના છે'
                  : 'કરણે જયેશભાઈને ચૂકવવાના છે'}
              </p>
              <span
                className={`text-xs block mt-1 ${
                  settlementStatus.isEqual
                    ? 'text-emerald-700'
                    : settlementStatus.diff > 0
                    ? 'text-amber-800 font-medium'
                    : 'text-indigo-800 font-medium'
                }`}
              >
                {settlementStatus.isEqual
                  ? 'બંનેનો હિસ્સો સમાન છે (50/50).'
                  : `સરભર કરવા માટે ${formatINR(settlementStatus.settlementDue)} ચૂકવો`}
              </span>
            </div>

            {!settlementStatus.isEqual ? (
              <div className="flex items-center gap-2 mt-3 print:hidden">
                <button
                  onClick={() =>
                    openSettlement(
                      settlementStatus.payer,
                      settlementStatus.receiver,
                      settlementStatus.settlementDue
                    )
                  }
                  className={`flex-1 text-white text-xs font-bold py-2 rounded-lg shadow-sm transition ${
                    settlementStatus.diff > 0
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  હિસાબ સરભર કરો
                </button>
                <button
                  onClick={() => setIsWhatsAppModalOpen(true)}
                  className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition flex items-center gap-1.5 active:scale-95"
                  title="WhatsApp પર હિસાબ મોકલો"
                >
                  <MessageCircle className="w-3.5 h-3.5 fill-white" />
                  <span>WhatsApp</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsWhatsAppModalOpen(true)}
                className="mt-3 w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 rounded-lg shadow-sm transition flex items-center justify-center gap-1.5 active:scale-95 print:hidden"
              >
                <MessageCircle className="w-3.5 h-3.5 fill-white" />
                <span>WhatsApp હિસાબ મોકલો</span>
              </button>
            )}
          </div>
        </div>

        {/* Main Content Area: Form & Ledger Table */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Entry Input Form (Left Column) */}
          <div className="lg:col-span-1 print:hidden">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
              <h2 className="text-lg font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100 flex items-center justify-between">
                <span>{editingId ? 'ખર્ચમાં ફેરફાર કરો' : 'નવો ખર્ચ ઉમેરો'}</span>
                {editingId && (
                  <span className="text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                    એડિટિંગ મોડ
                  </span>
                )}
              </h2>

              <form onSubmit={handleFormSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">તારીખ</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    વિગત (Description)
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="દા.ત. ઓફિસ ભાડાનું એડવાન્સ, મશીનરી રિપેરિંગ..."
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">રકમ (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      placeholder="0.00"
                      className="w-full px-3 py-2 border rounded-lg text-sm font-bold text-slate-900 font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">કોણે ચૂકવ્યા?</label>
                    <select
                      value={formData.payee}
                      onChange={(e) => setFormData({ ...formData, payee: e.target.value as any })}
                      className="w-full px-3 py-2 border rounded-lg text-sm bg-white font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                    >
                      <option value="Karan">કરણ</option>
                      <option value="Jayeshbhai">જયેશભાઈ</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      પેમેન્ટની રીત
                    </label>
                    <select
                      value={formData.paymentMethod}
                      onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value as any })}
                      className="w-full px-3 py-2 border rounded-lg text-sm bg-white font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                    >
                      <option value="UPI">UPI</option>
                      <option value="Cash">રોકડ (Cash)</option>
                      <option value="Bank Transfer">બેંક ટ્રાન્સફર</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      રસીદ જોડો
                    </label>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/*,application/pdf"
                      className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-slate-100 hover:file:bg-slate-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    નોંધ (વૈકલ્પિક)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.remarks}
                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    placeholder="ટ્રાન્ઝેક્શન આઈડી અથવા અન્ય વિગત"
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-lg text-sm shadow-md transition active:scale-98"
                  >
                    {editingId ? 'ફેરફાર સેવ કરો' : 'વ્યવહાર સેવ કરો'}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-2.5 rounded-lg text-sm shadow-xs transition"
                    >
                      રદ કરો
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>

          {/* Ledger Table (Right Column) */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <h2 className="text-lg font-bold text-slate-900">ખાતાવહી (Ledger) અને હિસાબ</h2>
                <span className="text-xs text-slate-500 font-bold bg-white px-2.5 py-1 rounded-full border border-slate-200">
                  {stats.totalEntries} એન્ટ્રીઓ
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[700px]">
                  <thead className="bg-slate-50 border-b text-xs text-slate-500">
                    <tr>
                      <th className="py-3 px-4">તારીખ</th>
                      <th className="py-3 px-4">વિગત</th>
                      <th className="py-3 px-4">કોણે ચૂકવ્યા?</th>
                      <th className="py-3 px-4 text-right">રકમ</th>
                      <th className="py-3 px-4 text-right">કરણ બેલેન્સ</th>
                      <th className="py-3 px-4 text-right">જયેશ બેલેન્સ</th>
                      <th className="py-3 px-4 text-center print:hidden">રસીદ</th>
                      <th className="py-3 px-4 text-center print:hidden">એક્શન</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedEntries.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-slate-400">
                          <p>હજુ સુધી કોઈ નોંધ નથી. તમારો પહેલો વ્યવહાર ઉપર ઉમેરો.</p>
                        </td>
                      </tr>
                    ) : (
                      sortedEntries.map((item) => {
                        const isSettlement = item.type === 'Settlement';
                        const methodDisplay = dict.methods[item.paymentMethod] || item.paymentMethod;

                        return (
                          <tr key={item.id} className="hover:bg-slate-50 transition border-b border-slate-100">
                            {/* Date */}
                            <td className="py-3 px-4 whitespace-nowrap text-slate-600 font-mono text-xs">
                              {item.date}
                            </td>

                            {/* Description */}
                            <td className="py-3 px-4 max-w-[200px]">
                              {isSettlement ? (
                                <div className="font-semibold text-emerald-700 truncate" title="પતાવટ ટ્રાન્સફર">
                                  💸 પતાવટ ટ્રાન્સફર
                                </div>
                              ) : (
                                <div className="font-semibold text-slate-800 truncate" title={item.description}>
                                  {item.description}
                                </div>
                              )}
                              <div
                                className="text-xs text-slate-400 truncate mt-0.5"
                                title={`${methodDisplay} ${item.remarks ? '• ' + item.remarks : ''}`}
                              >
                                {methodDisplay} {item.remarks ? `• ${item.remarks}` : ''}
                              </div>
                            </td>

                            {/* Payee / Settlement Badge */}
                            <td className="py-3 px-4">
                              {isSettlement ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800">
                                  {dict.names[item.payer || ''] || item.payer} → {dict.names[item.receiver || ''] || item.receiver}
                                </span>
                              ) : (
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                                    item.payee === 'Karan'
                                      ? 'bg-sky-100 text-sky-800'
                                      : 'bg-teal-100 text-teal-800'
                                  }`}
                                >
                                  {dict.names[item.payee || ''] || item.payee}
                                </span>
                              )}
                            </td>

                            {/* Amount */}
                            <td
                              className={`py-3 px-4 text-right font-semibold font-mono ${
                                isSettlement ? 'text-emerald-600' : 'text-slate-800'
                              }`}
                            >
                              {formatINR(item.amount)}
                            </td>

                            {/* Karan Running Balance */}
                            <td className="py-3 px-4 text-right font-mono text-xs text-slate-600">
                              {formatINR(item.currentRunningKaran)}
                            </td>

                            {/* Jayeshbhai Running Balance */}
                            <td className="py-3 px-4 text-right font-mono text-xs text-slate-600">
                              {formatINR(item.currentRunningJayesh)}
                            </td>

                            {/* Receipt */}
                            <td className="py-3 px-4 text-center print:hidden">
                              {item.receipt ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setViewingReceipt({
                                      url: item.receipt!,
                                      type: item.receiptType,
                                      title: item.description || 'રસીદ'
                                    })
                                  }
                                  className="text-indigo-600 hover:text-indigo-800 text-xs font-bold underline inline-flex items-center gap-1"
                                >
                                  <Paperclip className="w-3.5 h-3.5" />
                                  <span>જુઓ</span>
                                </button>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>

                            {/* Actions */}
                            <td className="py-3 px-4 text-center print:hidden">
                              <div className="flex items-center justify-center gap-2">
                                {!isSettlement && (
                                  <button
                                    type="button"
                                    onClick={() => handleEditEntry(item)}
                                    className="text-sky-600 hover:text-sky-800 text-xs font-semibold"
                                  >
                                    ફેરફાર
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => promptDeleteEntry(item.id)}
                                  className="text-rose-500 hover:text-rose-700 text-xs font-semibold"
                                >
                                  કાઢી નાખો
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

      {/* Settlement Modal */}
      {isSettlementModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative border border-slate-200">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">પતાવટની ચૂકવણી નોંધો</h3>
              <button
                onClick={() => setIsSettlementModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSettlementSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">તારીખ</label>
                <input
                  type="date"
                  required
                  value={settlementForm.date}
                  onChange={(e) => setSettlementForm({ ...settlementForm, date: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                <p className="text-sm text-slate-700">
                  <strong>ચૂકવનાર (Payer):</strong>{' '}
                  <span className="text-emerald-700 font-bold">{dict.names[settlementForm.payer]}</span>
                </p>
                <p className="text-sm text-slate-700 mt-1">
                  <strong>મેળવનાર (Receiver):</strong>{' '}
                  <span className="text-sky-700 font-bold">{dict.names[settlementForm.receiver]}</span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  પતાવટની રકમ (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={settlementForm.amount}
                  onChange={(e) => setSettlementForm({ ...settlementForm, amount: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm font-bold text-slate-900 font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    પેમેન્ટની રીત
                  </label>
                  <select
                    value={settlementForm.paymentMethod}
                    onChange={(e) => setSettlementForm({ ...settlementForm, paymentMethod: e.target.value as any })}
                    className="w-full px-3 py-2 border rounded-lg text-sm bg-white font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Cash">રોકડ (Cash)</option>
                    <option value="Bank Transfer">બેંક ટ્રાન્સફર</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    નોંધ (વૈકલ્પિક)
                  </label>
                  <input
                    type="text"
                    value={settlementForm.remarks}
                    onChange={(e) => setSettlementForm({ ...settlementForm, remarks: e.target.value })}
                    placeholder="ટ્રાન્ઝેક્શન આઈડી"
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="mt-4 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-lg text-sm shadow-md transition active:scale-98"
              >
                પતાવટ કન્ફર્મ કરો
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {viewingReceipt && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative border border-slate-200">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {viewingReceipt.title || 'રસીદ જુઓ'}
              </h3>
              <button
                onClick={() => setViewingReceipt(null)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1"
              >
                &times;
              </button>
            </div>
            <div className="max-h-[75vh] flex justify-center items-center overflow-auto bg-slate-50 rounded-xl p-2">
              {viewingReceipt.type?.includes('pdf') || viewingReceipt.url.startsWith('data:application/pdf') ? (
                <iframe
                  src={viewingReceipt.url}
                  title="PDF Receipt"
                  className="w-full h-96 border-0 rounded-lg"
                />
              ) : (
                <img
                  src={viewingReceipt.url}
                  alt="Receipt Preview"
                  className="max-h-[70vh] rounded-lg shadow-sm object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Action Modal */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60] animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl relative text-center border border-slate-200">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 mx-auto flex items-center justify-center mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">{confirmDialog.title}</h3>
            <p className="text-xs text-slate-500 mb-5">{confirmDialog.message}</p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setConfirmDialog({ ...confirmDialog, isOpen: false })}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition"
              >
                રદ કરો
              </button>
              <button
                onClick={() => {
                  confirmDialog.onConfirm();
                  setConfirmDialog({ ...confirmDialog, isOpen: false });
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition shadow-sm"
              >
                કન્ફર્મ કરો
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1-Tap WhatsApp "Hisaab" Summary & Digital Voucher Modal */}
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
