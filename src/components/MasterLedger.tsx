import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  LedgerTransaction,
  MachineAsset,
  Language,
  CompanySettings,
  RentalContract,
  Invoice,
  StaffMember,
  AssetLoan,
  PartnerEquity,
  HMRFuelLog,
  MaintenanceJobCard,
  SparePart,
  LedgerScope,
  PartnershipLedgerEntry,
  PartnerMaintenanceExpense,
} from '../types/erp';
import { PartnershipLedgerView } from './PartnershipLedgerView';
import { PrintableCompanyLogo } from './PrintableCompanyLogo';
import {
  formatCurrency,
  formatDate,
  generateSerialRef,
} from '../utils/formatters';
import { getTranslation, t } from '../utils/translations';
import {
  BookOpen,
  Truck,
  Building,
  Store,
  Fuel,
  Users,
  Landmark,
  Wallet,
  Receipt,
  Search,
  Download,
  PlusCircle,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Printer,
  Pencil,
  Share2,
  Filter,
  X,
  Calendar,
  FileText,
  Eye,
  Check,
  TrendingUp,
  TrendingDown,
  Scale,
  Sparkles,
  Paperclip,
  Image as ImageIcon,
  UploadCloud,
  ChevronDown,
  ChevronUp,
  Loader2,
  Tag,
  CalendarRange,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { exportElementToPdf } from '../utils/pdfExport';
import { VoucherUploadZone } from './VoucherUploadZone';
import { VoucherProofModal } from './VoucherProofModal';
import { UniversalShareModal, SharePayload } from './UniversalShareModal';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface Props {
  ledger: LedgerTransaction[];
  machines: MachineAsset[];
  settings: CompanySettings;
  contracts?: RentalContract[];
  invoices?: Invoice[];
  staff?: StaffMember[];
  loans?: AssetLoan[];
  partners?: PartnerEquity[];
  hmrLogs?: HMRFuelLog[];
  lang: Language;
  onAddTransaction: (tx: LedgerTransaction) => void;
  onUpdateTransaction?: (tx: LedgerTransaction) => void;
  onDeleteTransaction: (id: string) => void;
  onToggleVerify: (id: string) => void;
  onViewReceipt?: (tx: LedgerTransaction) => void;
  globalSearch: string;
  pendingAction?: { action: string; timestamp: number } | null;
  // 50/50 Partnership & Maintenance Cash Flow
  partnershipLedger?: PartnershipLedgerEntry[];
  onSavePartnershipLedger?: (entries: PartnershipLedgerEntry[]) => void;
  partnerMaintenanceExpenses?: PartnerMaintenanceExpense[];
  onAddPartnerMaintenanceExpense?: (expense: PartnerMaintenanceExpense) => void;
  onUpdatePartnerMaintenanceExpense?: (expense: PartnerMaintenanceExpense) => void;
  onDeletePartnerMaintenanceExpense?: (id: string) => void;
  onSettlePartnerSplit?: (
    expenseId: string,
    splitId: string,
    settlementData: any
  ) => void;
  initialScope?: LedgerScope;
}

export const MasterLedger: React.FC<Props> = ({
  ledger = [],
  machines = [],
  settings,
  contracts = [],
  invoices = [],
  staff = [],
  loans = [],
  partners = [],
  hmrLogs = [],
  lang,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onToggleVerify,
  onViewReceipt,
  globalSearch,
  pendingAction,
  partnershipLedger = [],
  onSavePartnershipLedger,
  partnerMaintenanceExpenses = [],
  onAddPartnerMaintenanceExpense,
  onUpdatePartnerMaintenanceExpense,
  onDeletePartnerMaintenanceExpense,
  onSettlePartnerSplit,
  initialScope,
}) => {
  // Active Ledger Mode
  const [activeScope, setActiveScope] = useState<LedgerScope>(initialScope || 'ALL');
  const [selectedEntityId, setSelectedEntityId] = useState<string>('ALL');

  useEffect(() => {
    if (initialScope) {
      setActiveScope(initialScope);
    }
  }, [initialScope]);

  // Modal & Print States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<LedgerTransaction | null>(null);
  const [isVoucherPrintModalOpen, setIsVoucherPrintModalOpen] = useState(false);
  const [selectedVoucherForPrint, setSelectedVoucherForPrint] = useState<LedgerTransaction | null>(null);
  const [isExportingVoucherPdf, setIsExportingVoucherPdf] = useState(false);

  // Voucher Proof Viewer Modal
  const [selectedVoucherForProof, setSelectedVoucherForProof] = useState<LedgerTransaction | null>(null);
  const [isProofModalOpen, setIsProofModalOpen] = useState(false);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);
  const [deleteTargetTx, setDeleteTargetTx] = useState<LedgerTransaction | null>(null);

  // Filters
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterMode, setFilterMode] = useState<string>('ALL');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [filterReconciliation, setFilterReconciliation] = useState<string>('ALL');

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const searchInputRef = useRef<HTMLDivElement>(null);

  const searchSuggestions = useMemo(() => {
    const suggestions = new Set<string>();
    ledger.forEach(tx => {
      if (tx.partyName) suggestions.add(tx.partyName);
      if (tx.category) suggestions.add(tx.category);
    });
    return Array.from(suggestions).filter(Boolean);
  }, [ledger]);

  const filteredSuggestions = useMemo(() => {
    if (!searchQuery) return searchSuggestions.slice(0, 10);
    const lowerQ = searchQuery.toLowerCase();
    return searchSuggestions.filter(s => s.toLowerCase().includes(lowerQ)).slice(0, 10);
  }, [searchQuery, searchSuggestions]);

  // Date Range Picker States
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: '',
    end: '',
  });
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [activeDatePreset, setActiveDatePreset] = useState<string>('ALL');
  const datePickerRef = useRef<HTMLDivElement>(null);

  // Category group filter type & matcher (Supports 50/50 Partnership, EMI, Salary, Rent, Transportation, Fuel, Partners)
  const [categoryGroup, setCategoryGroup] = useState<
    'ALL' | 'PARTNERSHIP' | 'EMI' | 'SALARY' | 'RENT' | 'TRANSPORTATION' | 'FUEL' | 'PARTNER'
  >('ALL');

  const matchesCategoryGroupFilter = (
    category: string | undefined,
    group: 'ALL' | 'PARTNERSHIP' | 'EMI' | 'SALARY' | 'RENT' | 'TRANSPORTATION' | 'FUEL' | 'PARTNER',
    tx?: LedgerTransaction
  ): boolean => {
    if (group === 'ALL') return true;
    if (group === 'PARTNERSHIP') {
      if (tx) {
        if (
          tx.partyType === 'partner' ||
          (tx.partyName && (tx.partyName.toLowerCase().includes('karan') || tx.partyName.toLowerCase().includes('jayesh') || tx.partyName.toLowerCase().includes('50/50'))) ||
          (tx.serialRef && (tx.serialRef.includes('50-50') || tx.serialRef.startsWith('PLV-'))) ||
          (tx.id && tx.id.startsWith('tx-plv-'))
        ) {
          return true;
        }
      }
      if (!category) return false;
      const c = category.toLowerCase().trim();
      return (
        c.includes('partner') ||
        c.includes('50/50') ||
        c.includes('ભાગીદારી') ||
        c.includes('split') ||
        c.includes('settlement')
      );
    }
    if (!category) return false;
    const c = category.toLowerCase().trim();
    switch (group) {
      case 'EMI':
        return c.includes('emi') || c.includes('loan');
      case 'SALARY':
        return c.includes('wage') || c.includes('salary') || c.includes('staff') || c.includes('driver') || c.includes('operator');
      case 'RENT':
        return c.includes('rental') || c.includes('rent') || c.includes('lease');
      case 'TRANSPORTATION':
        return c.includes('transport') || c.includes('logistics') || c.includes('freight') || c.includes('mobilization');
      case 'FUEL':
        return c.includes('fuel') || c.includes('diesel') || c.includes('lubricant');
      case 'PARTNER':
        return c.includes('partner') || c.includes('dividend') || c.includes('draw');
      default:
        return true;
    }
  };

  // Available Categories (predefined standard + dynamically discovered from transactions)
  const availableCategories = useMemo(() => {
    const defaultCategories = [
      'Client Rental Payment',
      'Yard & Equipment Rent',
      'Machinery Maintenance & Spares',
      'Operator & Driver Wages',
      'Asset Loan EMI',
      'Machinery Loan EMI',
      'Transportation & Logistics',
      'Equipment Mobilization & Freight',
      'Diesel & Bulk Fuel',
      'Lubricants & Consumables',
      'RTO Taxes & Insurance',
      'Site Travel & Food',
      'Partner Dividend',
      'Scrap / Asset Sale',
      'Other Operations',
    ];
    const catSet = new Set<string>(defaultCategories);
    ledger.forEach((tx) => {
      if (tx.category && typeof tx.category === 'string' && tx.category.trim()) {
        catSet.add(tx.category.trim());
      }
    });
    return Array.from(catSet).sort((a, b) => a.localeCompare(b));
  }, [ledger]);

  // Category counts across transactions
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: ledger.length };
    ledger.forEach((tx) => {
      if (tx.category && typeof tx.category === 'string') {
        const cat = tx.category.trim();
        counts[cat] = (counts[cat] || 0) + 1;
      }
    });
    return counts;
  }, [ledger]);

  // Group metrics for fast category tabs
  const categoryGroupMetrics = useMemo(() => {
    const groups: Array<'ALL' | 'PARTNERSHIP' | 'EMI' | 'SALARY' | 'RENT' | 'TRANSPORTATION' | 'FUEL' | 'PARTNER'> = [
      'ALL',
      'PARTNERSHIP',
      'EMI',
      'SALARY',
      'RENT',
      'TRANSPORTATION',
      'FUEL',
      'PARTNER',
    ];
    const metrics: Record<string, { count: number; totalAmount: number }> = {
      ALL: { count: ledger.length, totalAmount: ledger.reduce((sum, tx) => sum + (tx.amount || 0), 0) },
      PARTNERSHIP: { count: 0, totalAmount: 0 },
      EMI: { count: 0, totalAmount: 0 },
      MAINTENANCE: { count: 0, totalAmount: 0 },
      SALARY: { count: 0, totalAmount: 0 },
      RENT: { count: 0, totalAmount: 0 },
      TRANSPORTATION: { count: 0, totalAmount: 0 },
      FUEL: { count: 0, totalAmount: 0 },
      PARTNER: { count: 0, totalAmount: 0 },
    };

    ledger.forEach((tx) => {
      groups.forEach((g) => {
        if (g !== 'ALL' && matchesCategoryGroupFilter(tx.category, g, tx)) {
          metrics[g].count += 1;
          metrics[g].totalAmount += tx.amount || 0;
        }
      });
    });

    return metrics;
  }, [ledger]);

  // Date presets definitions
  const datePresets = useMemo(() => [
    { id: 'ALL', label: t(lang, 'All Dates') || 'All Dates' },
    { id: 'TODAY', label: t(lang, 'Today') || 'Today' },
    { id: 'YESTERDAY', label: t(lang, 'Yesterday') || 'Yesterday' },
    { id: 'THIS_WEEK', label: t(lang, 'This Week') || 'This Week' },
    { id: 'LAST_7_DAYS', label: t(lang, 'Last 7 Days') || 'Last 7 Days' },
    { id: 'THIS_MONTH', label: t(lang, 'This Month') || 'This Month' },
    { id: 'LAST_MONTH', label: t(lang, 'Last Month') || 'Last Month' },
    { id: 'THIS_QUARTER', label: t(lang, 'This Quarter') || 'This Quarter' },
    { id: 'THIS_FY', label: t(lang, 'Current FY') || 'Current FY (Apr-Mar)' },
  ], [lang]);

  // Handler for applying date presets
  const applyDatePreset = (presetId: string) => {
    setActiveDatePreset(presetId);
    if (presetId === 'ALL') {
      setDateRange({ start: '', end: '' });
      setIsDatePickerOpen(false);
      return;
    }

    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const toYMD = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    let start = '';
    let end = '';

    if (presetId === 'TODAY') {
      start = toYMD(now);
      end = toYMD(now);
    } else if (presetId === 'YESTERDAY') {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      start = toYMD(y);
      end = toYMD(y);
    } else if (presetId === 'THIS_WEEK') {
      const d = new Date(now);
      const day = d.getDay(); // 0 is Sunday
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(d.setDate(diff));
      start = toYMD(monday);
      end = toYMD(now);
    } else if (presetId === 'LAST_7_DAYS') {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      start = toYMD(d);
      end = toYMD(now);
    } else if (presetId === 'THIS_MONTH') {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      start = toYMD(first);
      end = toYMD(last);
    } else if (presetId === 'LAST_MONTH') {
      const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const last = new Date(now.getFullYear(), now.getMonth(), 0);
      start = toYMD(first);
      end = toYMD(last);
    } else if (presetId === 'THIS_QUARTER') {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      const first = new Date(now.getFullYear(), qMonth, 1);
      const last = new Date(now.getFullYear(), qMonth + 3, 0);
      start = toYMD(first);
      end = toYMD(last);
    } else if (presetId === 'THIS_FY') {
      const startYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
      const first = new Date(startYear, 3, 1); // 1 Apr
      const last = new Date(startYear + 1, 2, 31); // 31 Mar
      start = toYMD(first);
      end = toYMD(last);
    }

    setDateRange({ start, end });
  };

  const handleClearDateFilter = () => {
    setDateRange({ start: '', end: '' });
    setActiveDatePreset('ALL');
  };

  const handleClearAllFilters = () => {
    setDateRange({ start: '', end: '' });
    setActiveDatePreset('ALL');
    setFilterCategory('ALL');
    setCategoryGroup('ALL');
    setFilterType('ALL');
    setFilterMode('ALL');
    setFilterReconciliation('ALL');
    setSearchQuery('');
    setSelectedEntityId('ALL');
  };

  const hasActiveFilters = Boolean(
    dateRange.start ||
    dateRange.end ||
    filterCategory !== 'ALL' ||
    categoryGroup !== 'ALL' ||
    filterType !== 'ALL' ||
    filterMode !== 'ALL' ||
    filterReconciliation !== 'ALL' ||
    searchQuery ||
    selectedEntityId !== 'ALL'
  );

  const dateRangeLabel = useMemo(() => {
    if (!dateRange.start && !dateRange.end) {
      return lang === 'gu' ? 'તમામ તારીખો' : 'All Dates';
    }

    if (activeDatePreset !== 'CUSTOM' && activeDatePreset !== 'ALL') {
      const preset = datePresets.find((p) => p.id === activeDatePreset);
      if (preset) return preset.label;
    }

    if (dateRange.start && dateRange.end) {
      if (dateRange.start === dateRange.end) {
        return formatDate(dateRange.start, lang);
      }
      return `${formatDate(dateRange.start, lang)} - ${formatDate(dateRange.end, lang)}`;
    }
    if (dateRange.start) {
      return `From ${formatDate(dateRange.start, lang)}`;
    }
    if (dateRange.end) {
      return `Until ${formatDate(dateRange.end, lang)}`;
    }
    return 'Date Filter';
  }, [dateRange, activeDatePreset, datePresets, lang]);

  const matchingDateCount = useMemo(() => {
    if (!dateRange.start && !dateRange.end) return ledger.length;
    return ledger.filter((tx) => {
      const txDateStr = tx.date ? tx.date.slice(0, 10) : '';
      if (dateRange.start && txDateStr < dateRange.start) return false;
      if (dateRange.end && txDateStr > dateRange.end) return false;
      return true;
    }).length;
  }, [ledger, dateRange]);

  // Handle click outside to close suggestions and date picker
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchInputRef.current && !searchInputRef.current.contains(event.target as Node)) {
        setShowSearchSuggestions(false);
      }
      if (datePickerRef.current && !datePickerRef.current.contains(event.target as Node)) {
        setIsDatePickerOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsDatePickerOpen(false);
        setShowSearchSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Form state
  const [lineItems, setLineItems] = useState<{ id: string; description: string; amount: number; type: 'DEBIT' | 'CREDIT' }[]>([]);
  const [formData, setFormData] = useState<Partial<LedgerTransaction>>({
    date: new Date().toISOString().split('T')[0],
    type: 'INCOME',
    category: 'Client Rental Payment',
    partyName: '',
    partyType: 'client',
    amount: 0,
    paymentMode: 'Bank Transfer (NEFT/RTGS)',
    referenceNo: '',
    narration: '',
    isVerified: true,
    voucherUrl: undefined,
    voucherName: undefined,
    voucherType: undefined,
    voucherSize: undefined,
  });

  const [isScanning, setIsScanning] = useState(false);

  const handleAIReceiptScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = reader.result as string;
        const mimeType = file.type;

        try {
          const response = await fetch('/api/scan-receipt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageBase64: base64Data, mimeType })
          });
          const data = await response.json();
          if (data && !data.error) {
            setFormData(prev => ({
              ...prev,
              date: data.date || new Date().toISOString().split('T')[0],
              amount: data.amount || 0,
              partyName: data.partyName || '',
              referenceNo: data.referenceNo || '',
              category: data.category || 'Other Operations',
              narration: data.narration || '',
              type: 'EXPENSE',
              paymentMode: 'Cash'
            }));
            setLineItems([]);
    setIsModalOpen(true);
          } else {
            alert('Could not scan receipt: ' + (data.error || 'Unknown error'));
          }
        } catch (error) {
          console.error(error);
          alert('Failed to contact AI service');
        } finally {
          setIsScanning(false);
          e.target.value = ''; // Reset input
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      setIsScanning(false);
      e.target.value = '';
    }
  };

  const handleSaveVoucherPdf = async () => {
    if (!selectedVoucherForPrint || isExportingVoucherPdf) return;
    setIsExportingVoucherPdf(true);
    try {
      const fileName = `Voucher_${selectedVoucherForPrint.serialRef || selectedVoucherForPrint.id}_${selectedVoucherForPrint.date}.pdf`;
      await exportElementToPdf('voucher-print-area', fileName);
    } catch (err) {
      console.error('Failed to export voucher PDF:', err);
    } finally {
      setIsExportingVoucherPdf(false);
    }
  };

  const activeSearch = searchQuery || globalSearch;

  // Extract unique parties/vendors from ledger & existing modules for vendor ledger
  const uniqueVendors = useMemo(() => {
    const set = new Set<string>();
    ledger.forEach((tx) => {
      if (
        tx.category === 'Diesel & Bulk Fuel' ||
        tx.category === 'Machinery Maintenance & Spares' ||
        tx.category === 'Lubricants & Consumables'
      ) {
        if (tx.partyName) set.add(tx.partyName);
      }
    });
    // Add default common vendors if empty
    set.add('Bharat Petroleum Highway Depot');
    set.add('Indian Oil Corporation Ltd');
    set.add('Ajax Fiori Authorized Spare Parts');
    set.add('Patel Heavy Machine Works');
    set.add('Gabriel Hydraulics & Hose');
    return Array.from(set);
  }, [ledger]);

  // Unique clients
  const uniqueClients = useMemo(() => {
    const map = new Map<string, { id: string; name: string; phone: string; company: string }>();
    contracts.forEach((c) => {
      map.set(c.clientName, {
        id: c.id,
        name: c.clientName,
        phone: c.clientPhone,
        company: c.clientCompany,
      });
    });
    invoices.forEach((inv) => {
      if (!map.has(inv.clientName)) {
        map.set(inv.clientName, {
          id: inv.contractId || inv.id,
          name: inv.clientName,
          phone: '',
          company: inv.clientCompany,
        });
      }
    });
    // Add ledger party names that look like clients
    ledger.forEach((tx) => {
      if (tx.category === 'Client Rental Payment' && tx.partyName) {
        if (!map.has(tx.partyName)) {
          map.set(tx.partyName, {
            id: tx.id,
            name: tx.partyName,
            phone: '',
            company: tx.partyName,
          });
        }
      }
    });
    return Array.from(map.values());
  }, [contracts, invoices, ledger]);

  // Filter transactions based on Active Scope and Selected Entity
  const scopedLedger = useMemo(() => {
    return ledger.filter((tx) => {
      // Date range filter
      const txDateStr = tx.date ? tx.date.slice(0, 10) : '';
      if (dateRange.start && txDateStr < dateRange.start) return false;
      if (dateRange.end && txDateStr > dateRange.end) return false;

      // Scope filtering
      switch (activeScope) {
        case 'PARTNERSHIP_50_50':
          if (
            tx.partyType !== 'partner' &&
            !tx.partyName.toLowerCase().includes('karan') &&
            !tx.partyName.toLowerCase().includes('jayesh') &&
            !tx.category.toLowerCase().includes('partner') &&
            !tx.serialRef.includes('50-50')
          ) {
            return false;
          }
          break;

        case 'MACHINES':
          if (selectedEntityId !== 'ALL') {
            if (tx.machineId !== selectedEntityId) return false;
          } else {
            // Must have a machine assigned or category is machine-specific
            if (
              !tx.machineId &&
              tx.category !== 'Diesel & Bulk Fuel' &&
              tx.category !== 'Machinery Maintenance & Spares' &&
              tx.category !== 'Asset Loan EMI'
            ) {
              return false;
            }
          }
          break;

        case 'CLIENTS':
          if (selectedEntityId !== 'ALL') {
            if (
              tx.partyName.toLowerCase() !== selectedEntityId.toLowerCase() &&
              !tx.partyName.toLowerCase().includes(selectedEntityId.toLowerCase())
            ) {
              return false;
            }
          } else {
            if (tx.category !== 'Client Rental Payment') return false;
          }
          break;

        case 'FUEL':
          if (
            tx.category !== 'Diesel & Bulk Fuel' &&
            !tx.category.toLowerCase().includes('fuel') &&
            !tx.narration?.toLowerCase().includes('diesel') &&
            !tx.narration?.toLowerCase().includes('bowser')
          ) {
            return false;
          }
          if (selectedEntityId !== 'ALL' && tx.machineId !== selectedEntityId) {
            return false;
          }
          break;

        case 'VENDORS':
          if (
            tx.category !== 'Diesel & Bulk Fuel' &&
            tx.category !== 'Machinery Maintenance & Spares' &&
            tx.category !== 'Lubricants & Consumables' &&
            tx.category !== 'RTO Taxes & Insurance'
          ) {
            return false;
          }
          if (selectedEntityId !== 'ALL') {
            if (
              tx.partyName.toLowerCase() !== selectedEntityId.toLowerCase() &&
              !tx.partyName.toLowerCase().includes(selectedEntityId.toLowerCase())
            ) {
              return false;
            }
          }
          break;

        case 'STAFF':
          if (
            tx.category !== 'Operator & Driver Wages' &&
            !tx.narration?.toLowerCase().includes('advance') &&
            !tx.narration?.toLowerCase().includes('salary') &&
            !tx.narration?.toLowerCase().includes('wage')
          ) {
            return false;
          }
          if (selectedEntityId !== 'ALL') {
            const staffObj = staff.find((s) => s.id === selectedEntityId);
            if (staffObj) {
              const staffName = staffObj.name.toLowerCase();
              if (
                !tx.partyName.toLowerCase().includes(staffName) &&
                !tx.narration?.toLowerCase().includes(staffName)
              ) {
                return false;
              }
            }
          }
          break;

        case 'LOANS':
          if (tx.category !== 'Asset Loan EMI') return false;
          if (selectedEntityId !== 'ALL') {
            const loanObj = loans.find((l) => l.id === selectedEntityId);
            if (loanObj) {
              if (
                tx.machineId !== loanObj.machineId &&
                !tx.partyName.toLowerCase().includes((loanObj.financerName || '').toLowerCase())
              ) {
                return false;
              }
            }
          }
          break;

        case 'PARTNERS':
          if (tx.category !== 'Partner Dividend' && tx.type !== 'PARTNER_DRAW') return false;
          if (selectedEntityId !== 'ALL') {
            const partnerObj = partners.find((p) => p.id === selectedEntityId);
            if (partnerObj) {
              const pName = (partnerObj.partnerName || partnerObj.name || '').toLowerCase();
              if (
                !tx.partyName.toLowerCase().includes(pName) &&
                !tx.narration?.toLowerCase().includes(pName)
              ) {
                return false;
              }
            }
          }
          break;

        case 'CASH_BANK':
          if (selectedEntityId === 'CASH') {
            if (tx.paymentMode !== 'Cash') return false;
          } else if (selectedEntityId === 'BANK') {
            if (tx.paymentMode === 'Cash' || tx.paymentMode === 'UPI') return false;
          } else if (selectedEntityId === 'UPI') {
            if (tx.paymentMode !== 'UPI') return false;
          }
          break;

        case 'GST_TAX':
          // Invoices GST or items with GST
          if (
            tx.category !== 'Client Rental Payment' &&
            tx.category !== 'Machinery Maintenance & Spares' &&
            tx.category !== 'Diesel & Bulk Fuel'
          ) {
            return false;
          }
          break;

        case 'ALL':
        default:
          break;
      }

      // Dropdown & Category Group filters
      if (categoryGroup !== 'ALL' && !matchesCategoryGroupFilter(tx.category, categoryGroup, tx)) return false;
      if (filterType !== 'ALL' && tx.type !== filterType) return false;
      if (filterMode !== 'ALL' && tx.paymentMode !== filterMode) return false;
      if (filterCategory !== 'ALL' && tx.category?.trim().toLowerCase() !== filterCategory.trim().toLowerCase()) return false;
      if (filterReconciliation === 'RECONCILED' && !tx.bankReconciled) return false;
      if (filterReconciliation === 'UNRECONCILED' && tx.bankReconciled) return false;

      // Text search
      if (activeSearch) {
        const q = activeSearch.toLowerCase();
        const matchSerial = tx.serialRef?.toLowerCase().includes(q);
        const matchParty = tx.partyName?.toLowerCase().includes(q);
        const matchNarration = tx.narration?.toLowerCase().includes(q);
        const matchCategory = tx.category?.toLowerCase().includes(q);
        const matchRef = tx.referenceNo?.toLowerCase().includes(q);
        if (!matchSerial && !matchParty && !matchNarration && !matchCategory && !matchRef) return false;
      }

      return true;
    });
  }, [
    ledger,
    activeScope,
    selectedEntityId,
    filterType,
    filterMode,
    filterCategory,
    categoryGroup,
    filterReconciliation,
    activeSearch,
    dateRange,
    staff,
    loans,
    partners,
  ]);

  // Compute live scope metrics (Chronological for balance, Newest first for display)
  const transactionsWithRunningBalance = useMemo(() => {
    // Helper to safely extract timestamp for deterministic sort
    const getTxTimestamp = (tx: any): number => {
      if (tx?.createdAt) {
        const t = new Date(tx.createdAt).getTime();
        if (!isNaN(t) && t > 0) return t;
      }
      const digits = String(tx?.id || '').replace(/\D/g, '');
      if (digits.length >= 10) {
        const n = Number(digits.slice(0, 13));
        if (!isNaN(n) && n > 1000000000) return n;
      }
      return 0;
    };

    // Sort chronologically for running balance (older items first)
    const sorted = [...scopedLedger].sort((a, b) => {
      const timeA = new Date(a.date).getTime() || 0;
      const timeB = new Date(b.date).getTime() || 0;
      if (timeA !== timeB) return timeA - timeB;
      const subTimeA = getTxTimestamp(a);
      const subTimeB = getTxTimestamp(b);
      if (subTimeA !== subTimeB) return subTimeA - subTimeB;
      return (a.id || '').localeCompare(b.id || '');
    });
    let currentBalance = 0;
    const mapped = sorted.map((tx) => {
      let computedDebit = 0; // Outflow (Expense) in this dropdown terminology
      let computedCredit = 0; // Inflow (Income) in this dropdown terminology
      let netChange = 0;

      if (tx.lineItems && tx.lineItems.length > 0) {
        tx.lineItems.forEach((item) => {
          // Based on cashbook terminology: DEBIT = Income (+), CREDIT = Expense (-)
          if (item.type === 'DEBIT') {
            computedDebit += item.amount;
            netChange += item.amount;
          } else if (item.type === 'CREDIT') {
            computedCredit += item.amount;
            netChange -= item.amount;
          }
        });
      } else {
        if (tx.type === 'INCOME') {
          computedDebit = tx.amount;
          netChange = tx.amount;
        } else {
          computedCredit = tx.amount;
          netChange = -tx.amount;
        }
      }

      currentBalance += netChange;
      return { 
        ...tx, 
        runningBalance: currentBalance,
        computedDebit,
        computedCredit,
        netChange
      };
    });

    // Return reversed for latest on top
    return mapped.reverse();
  }, [scopedLedger]);

  const scopeMetrics = useMemo(() => {
    let totalDebit = 0; // Income / Receipts / Inflow
    let totalCredit = 0; // Expense / Outflow / Disbursements
    let totalDraws = 0;

    transactionsWithRunningBalance.forEach((tx) => {
      totalDebit += (tx as any).computedDebit || 0;
      totalCredit += (tx as any).computedCredit || 0;
      if (tx.type === 'PARTNER_DRAW') {
        totalDraws += tx.amount || 0;
      }
    });

    const netBalance = totalDebit - totalCredit;

    // Specific calculations for machine P&L
    let operatingHours = 0;
    if (activeScope === 'MACHINES' && selectedEntityId !== 'ALL') {
      const logs = hmrLogs.filter((l) => l.machineId === selectedEntityId);
      operatingHours = logs.reduce((sum, l) => sum + (l.workedHours || 0), 0);
    }

    // Specific calculations for Cash & Bank
    // Wait, ledger is the global ledger. But we don't have computedDebit globally unless we compute it.
    // For simplicity, let's just re-compute it inline for the global ledger, or assume we can approximate.
    // Actually, cash balances are a global concept, let's compute them properly.
    let cashBalance = 45000;
    let bankBalance = 850000;
    let upiBalance = 125000;

    ledger.forEach((tx) => {
      let netChange = 0;
      if (tx.lineItems && tx.lineItems.length > 0) {
        tx.lineItems.forEach((item) => {
          if (item.type === 'DEBIT') {
            netChange += item.amount;
          } else if (item.type === 'CREDIT') {
            netChange -= item.amount;
          }
        });
      } else {
        netChange = tx.type === 'INCOME' ? tx.amount : -tx.amount;
      }

      if (tx.paymentMode === 'Cash') {
        cashBalance += netChange;
      } else if (tx.paymentMode === 'UPI') {
        upiBalance += netChange;
      } else {
        bankBalance += netChange;
      }
    });

    return {
      totalDebit,
      totalCredit,
      totalDraws,
      netBalance,
      operatingHours,
      cashBalance,
      bankBalance,
      upiBalance,
      count: scopedLedger.length,
    };
  }, [scopedLedger, ledger, activeScope, selectedEntityId, hmrLogs]);

  // Running balance calculation helper


  // Scope labels & icons config
  const scopesList: {
    id: LedgerScope;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    desc: string;
  }[] = [
    { id: 'ALL', label: 'Master Cashbook', icon: BookOpen, desc: 'All Journal & Cash Entries' },
    {
      id: 'PARTNERSHIP_50_50',
      label: settings?.customAliases?.partnershipLedger || (lang === 'gu' ? '૫૦/૫૦ ભાગીદારી' : '50/50 Partnership'),
      icon: Scale,
      desc: lang === 'gu' ? '૫૦/૫૦ સંયુક્ત આવક, ખર્ચ અને સરભર પતાવટ' : '50/50 Joint Inflow, Expenses & Settlements',
    },
    { id: 'MACHINES', label: 'Machine P&L', icon: Truck, desc: 'Revenue, Fuel, Maintenance & ROI' },
    { id: 'CLIENTS', label: 'Client Statements', icon: Building, desc: 'Debtor Invoices & Receipts' },
    { id: 'FUEL', label: 'Fuel & Bowser', icon: Fuel, desc: 'Diesel Procurement & Dispensing' },
    { id: 'VENDORS', label: 'Vendor Suppliers', icon: Store, desc: 'Suppliers, Contractors & Services' },
    { id: 'STAFF', label: 'Staff & Wages', icon: Users, desc: 'Salaries, Advances & Food Allowances' },
    { id: 'LOANS', label: 'Bank Loans & EMIs', icon: Landmark, desc: 'Financier Amortization & Repayments' },
    { id: 'PARTNERS', label: 'Partner Accounts', icon: Scale, desc: 'Capital, Profit Shares & Draws' },
    { id: 'CASH_BANK', label: 'Cash & Bank A/c', icon: Wallet, desc: 'Petty Cash, Current A/c & UPI' },
    { id: 'GST_TAX', label: 'GST Tax Register', icon: Receipt, desc: 'Input Tax Credit vs Output GST' },
    { id: 'RECONCILIATION', label: 'Bank Reconciliation', icon: CheckCircle2, desc: 'Reconcile entries against statements' },
  ];

  // Handler for opening Add Voucher Modal with scope defaults
  const handleOpenAdd = () => {
    const nextSerial = generateSerialRef(ledger.length, new Date().toISOString());

    let defaultCategory: LedgerTransaction['category'] = 'Client Rental Payment';
    let defaultType: LedgerTransaction['type'] = 'INCOME';
    let defaultMachineId: string | undefined = undefined;
    let defaultParty = '';

    if (activeScope === 'MACHINES') {
      defaultCategory = 'Diesel & Bulk Fuel';
      defaultType = 'EXPENSE';
      if (selectedEntityId !== 'ALL') defaultMachineId = selectedEntityId;
    } else if (activeScope === 'CLIENTS') {
      defaultCategory = 'Client Rental Payment';
      defaultType = 'INCOME';
      if (selectedEntityId !== 'ALL') defaultParty = selectedEntityId;
    } else if (activeScope === 'FUEL') {
      defaultCategory = 'Diesel & Bulk Fuel';
      defaultType = 'EXPENSE';
      defaultParty = 'Bharat Petroleum Highway Depot';
    } else if (activeScope === 'VENDORS') {
      defaultCategory = 'Machinery Maintenance & Spares';
      defaultType = 'EXPENSE';
      if (selectedEntityId !== 'ALL') defaultParty = selectedEntityId;
    } else if (activeScope === 'STAFF') {
      defaultCategory = 'Operator & Driver Wages';
      defaultType = 'EXPENSE';
      if (selectedEntityId !== 'ALL') {
        const s = staff.find((st) => st.id === selectedEntityId);
        if (s) defaultParty = `${s.name} (Wages/Advance)`;
      }
    } else if (activeScope === 'LOANS') {
      defaultCategory = 'Asset Loan EMI';
      defaultType = 'EXPENSE';
      if (selectedEntityId !== 'ALL') {
        const l = loans.find((ln) => ln.id === selectedEntityId);
        if (l) {
          defaultParty = l.financerName || 'Financier Bank';
          defaultMachineId = l.machineId;
        }
      }
    } else if (activeScope === 'PARTNERS') {
      defaultCategory = 'Partner Dividend';
      defaultType = 'PARTNER_DRAW';
      if (selectedEntityId !== 'ALL') {
        const p = partners.find((pt) => pt.id === selectedEntityId);
        if (p) defaultParty = p.partnerName || p.name || 'Partner';
      }
    }

    setEditingTransaction(null);
    setFormData({
      serialRef: nextSerial,
      date: new Date().toISOString().split('T')[0],
      type: defaultType,
      category: defaultCategory,
      partyName: defaultParty,
      machineId: defaultMachineId,
      amount: 0,
      paymentMode: 'Bank Transfer (NEFT/RTGS)',
      referenceNo: '',
      narration: '',
      isVerified: true,
      voucherUrl: undefined,
      voucherName: undefined,
      voucherType: undefined,
      voucherSize: undefined,
    });
    setLineItems([]);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (tx: LedgerTransaction) => {
    setEditingTransaction(tx);
    setFormData({
      serialRef: tx.serialRef || '',
      date: tx.date || new Date().toISOString().split('T')[0],
      type: tx.type || 'EXPENSE',
      category: tx.category || 'Machinery Maintenance & Spares',
      partyName: tx.partyName || '',
      machineId: tx.machineId || '',
      amount: tx.amount || 0,
      paymentMode: tx.paymentMode || 'Bank Transfer (NEFT/RTGS)',
      referenceNo: tx.referenceNo || '',
      narration: tx.narration || '',
      isVerified: tx.isVerified ?? true,
      voucherUrl: tx.voucherUrl,
      voucherName: tx.voucherName,
      voucherType: tx.voucherType,
      voucherSize: tx.voucherSize,
    });
    setLineItems(tx.lineItems || []);
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (!pendingAction) return;
    if (pendingAction.action === 'new_voucher' || pendingAction.action === 'new_expense' || pendingAction.action === 'new_income') {
      handleOpenAdd();
    } else if (pendingAction.action === 'edit_transaction' && (pendingAction as any).transaction) {
      handleOpenEdit((pendingAction as any).transaction);
    }
  }, [pendingAction]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.partyName || !formData.amount) {
      alert('Please enter party name and amount.');
      return;
    }

    if (editingTransaction) {
      const updatedTx: LedgerTransaction = {
        ...editingTransaction,
        serialRef: formData.serialRef || editingTransaction.serialRef,
        date: formData.date || editingTransaction.date,
        type: (formData.type as any) || editingTransaction.type,
        category: (formData.category as any) || editingTransaction.category,
        partyName: formData.partyName || editingTransaction.partyName,
        machineId: formData.machineId || undefined,
        amount: Number(formData.amount),
        paymentMode: (formData.paymentMode as any) || editingTransaction.paymentMode,
        referenceNo: formData.referenceNo,
        narration: formData.narration || '',
        isVerified: formData.isVerified ?? true,
        lineItems: lineItems.length > 0 ? lineItems : undefined,
        voucherUrl: formData.voucherUrl,
        voucherName: formData.voucherName,
        voucherType: formData.voucherType,
        voucherSize: formData.voucherSize,
      };

      if (onUpdateTransaction) {
        onUpdateTransaction(updatedTx);
      }

      // If linked to 50/50 partnership ledger, synchronize changes
      if (onSavePartnershipLedger && partnershipLedger && partnershipLedger.length > 0) {
        const matchingIdx = partnershipLedger.findIndex(
          (p) =>
            p.id === updatedTx.id ||
            `tx-plv-${p.id}` === updatedTx.id ||
            p.masterLedgerTxId === updatedTx.id ||
            (p.serialRef && p.serialRef.toLowerCase() === (updatedTx.serialRef || '').toLowerCase())
        );
        if (matchingIdx >= 0) {
          const updatedPartnership = [...partnershipLedger];
          const matched = updatedPartnership[matchingIdx];
          updatedPartnership[matchingIdx] = {
            ...matched,
            amount: Number(formData.amount),
            date: formData.date,
            description: formData.narration || matched.description,
            category: formData.category,
            paymentMethod: formData.paymentMode,
            referenceNo: formData.referenceNo,
            receipt: formData.voucherUrl || matched.receipt,
            receiptName: formData.voucherName || matched.receiptName,
            receiptType: formData.voucherType || matched.receiptType,
            receiptSize: formData.voucherSize || matched.receiptSize,
          };
          onSavePartnershipLedger(updatedPartnership);
        }
      }

      setIsModalOpen(false);
      setEditingTransaction(null);
      return;
    }

    const newTx: LedgerTransaction = {
      id: `tx-${Date.now()}`,
      createdAt: new Date().toISOString(),
      serialRef:
        formData.serialRef ||
        generateSerialRef(ledger.length, formData.date || new Date().toISOString()),
      date: formData.date || new Date().toISOString().split('T')[0],
      type: (formData.type as any) || 'INCOME',
      category: (formData.category as any) || 'Client Rental Payment',
      partyName: formData.partyName || 'Unknown Party',
      machineId: formData.machineId || undefined,
      amount: Number(formData.amount),
      paymentMode: (formData.paymentMode as any) || 'Bank Transfer (NEFT/RTGS)',
      referenceNo: formData.referenceNo,
      narration: formData.narration || '',
      isVerified: formData.isVerified ?? true,
      lineItems: lineItems.length > 0 ? lineItems : undefined,
      voucherUrl: formData.voucherUrl,
      voucherName: formData.voucherName,
      voucherType: formData.voucherType,
      voucherSize: formData.voucherSize,
    };

    onAddTransaction(newTx);
    setIsModalOpen(false);
    setEditingTransaction(null);
    
    // Auto-open voucher print receipt after generating
    if (onViewReceipt) {
      onViewReceipt(newTx);
    } else {
      setSelectedVoucherForPrint(newTx);
      setIsVoucherPrintModalOpen(true);
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleBankStatementImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n');
      let matchCount = 0;

      ledger.forEach((tx) => {
        if (tx.bankReconciled) return;

        // Try to match amount (as is and fixed to 2 decimals)
        const txAmount = tx.amount.toString();
        const txAmountFixed = tx.amount.toFixed(2);
        
        // Try to match date in common formats
        const dateObj = new Date(tx.date);
        const d = dateObj.getDate().toString().padStart(2, '0');
        const m = (dateObj.getMonth() + 1).toString().padStart(2, '0');
        const y = dateObj.getFullYear().toString();
        
        const d1 = `${d}/${m}/${y}`; // DD/MM/YYYY
        const d2 = `${d}-${m}-${y}`; // DD-MM-YYYY
        const d3 = `${y}-${m}-${d}`; // YYYY-MM-DD
        const d4 = `${dateObj.getDate()}/${dateObj.getMonth() + 1}/${y}`; // D/M/YYYY
        const d5 = `${d} ${dateObj.toLocaleString('en-US', { month: 'short' })} ${y}`; // DD MMM YYYY

        const matchedLine = lines.find(line => 
          (line.includes(txAmount) || line.includes(txAmountFixed)) &&
          (line.includes(d1) || line.includes(d2) || line.includes(d3) || line.includes(d4) || line.includes(d5))
        );

        if (matchedLine) {
          if (onUpdateTransaction) {
            onUpdateTransaction({ ...tx, bankReconciled: true });
            matchCount++;
          }
        }
      });
      
      alert(`Auto-reconciled ${matchCount} transactions against the bank statement!`);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const handleExportCSV = () => {
    const headers = [
      'Serial Ref',
      'Date',
      'Type',
      'Category',
      'Party / Beneficiary',
      'Machine Code',
      'Debit (+ Inflow)',
      'Credit (- Outflow)',
      'Payment Mode',
      'Reference No',
      'Narration',
      'Verified',
    ];
    const rows = transactionsWithRunningBalance.map((tx) => {
      const machine = machines.find((m) => m.id === tx.machineId);
      const debit = (tx as any).computedDebit > 0 ? (tx as any).computedDebit : '';
      const credit = (tx as any).computedCredit > 0 ? (tx as any).computedCredit : '';
      return [
        tx.serialRef,
        tx.date,
        tx.type,
        tx.category,
        `"${tx.partyName.replace(/"/g, '""')}"`,
        machine ? machine.code : '',
        debit,
        credit,
        tx.paymentMode,
        `"${(tx.referenceNo || '').replace(/"/g, '""')}"`,
        `"${(tx.narration || '').replace(/"/g, '""')}"`,
        tx.isVerified ? 'YES' : 'NO',
      ];
    });

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const dateSuffix = dateRange.start || dateRange.end ? `_${dateRange.start || 'Start'}_to_${dateRange.end || 'End'}` : '';
    const catSuffix = filterCategory !== 'ALL' ? `_${filterCategory.replace(/[^a-zA-Z0-9]/g, '_')}` : '';
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `argo_${activeScope.toLowerCase()}_ledger${catSuffix}${dateSuffix}_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Share statement handler
  const handleShareStatement = () => {
    let partyName = 'All Entities / Consolidated';
    let phone = '9876543210';

    if (activeScope === 'CLIENTS' && selectedEntityId !== 'ALL') {
      partyName = selectedEntityId;
      const c = contracts.find((cn) => cn.clientName === selectedEntityId);
      if (c?.clientPhone) phone = c.clientPhone;
    } else if (activeScope === 'MACHINES' && selectedEntityId !== 'ALL') {
      const m = machines.find((mach) => mach.id === selectedEntityId);
      if (m) partyName = `${m.code} - ${m.name}`;
    } else if (activeScope === 'STAFF' && selectedEntityId !== 'ALL') {
      const s = staff.find((st) => st.id === selectedEntityId);
      if (s) {
        partyName = s.name;
        phone = s.phone;
      }
    }

    const scopeLabel = scopesList.find((s) => s.id === activeScope)?.label || 'Ledger';
    const text = `*OFFICIAL ACCOUNT STATEMENT - ${settings.companyName || 'ADRINO CONSTRUCTIONS'}*
━━━━━━━━━━━━━━━━━━━━━━━━━━
📁 *Ledger Scope:* ${scopeLabel}
👤 *Account / Entity:* ${partyName}
📅 *As on Date:* ${formatDate(new Date().toISOString())}
━━━━━━━━━━━━━━━━━━━━━━━━━━
🔴 *Total Debits (Disbursed):* ${formatCurrency(scopeMetrics.totalDebit)}
🟢 *Total Credits (Received):* ${formatCurrency(scopeMetrics.totalCredit)}
📊 *NET RUNNING BALANCE:* *${formatCurrency(scopeMetrics.netBalance)}* (${scopeMetrics.netBalance >= 0 ? 'Surplus / Inflow' : 'Deficit / Outflow'})
━━━━━━━━━━━━━━━━━━━━━━━━━━
_Adrino ERP Master Accounting Cashbook_`;

    setSharePayload({
      title: `Statement - ${partyName}`,
      subtitle: `${scopeLabel} • Net: ${formatCurrency(scopeMetrics.netBalance)}`,
      category: 'STATEMENT',
      referenceNo: `STMT-${new Date().toISOString().slice(0, 10)}`,
      amount: Math.abs(scopeMetrics.netBalance),
      partyName,
      partyPhone: phone,
      date: formatDate(new Date().toISOString()),
      formattedText: text,
      onPrint: () => window.print(),
    });
    setIsShareModalOpen(true);
  };

  const handleToggleReconcile = (tx: LedgerTransaction) => {
    if (onUpdateTransaction) {
      onUpdateTransaction({ ...tx, bankReconciled: !tx.bankReconciled });
    }
  };

  const renderCategoryBadge = (category: string) => {
    const c = (category || '').toLowerCase();
    if (c.includes('emi') || c.includes('loan')) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-lg border border-indigo-200 dark:border-indigo-800 shrink-0">
          <Landmark className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
          <span>{category}</span>
        </span>
      );
    }
    if (c.includes('wage') || c.includes('salary') || c.includes('staff') || c.includes('driver') || c.includes('operator')) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-lg border border-emerald-200 dark:border-emerald-800 shrink-0">
          <Users className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
          <span>{category}</span>
        </span>
      );
    }
    if (c.includes('rental') || c.includes('rent') || c.includes('lease')) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-lg border border-blue-200 dark:border-blue-800 shrink-0">
          <Building className="w-3 h-3 text-blue-600 dark:text-blue-400" />
          <span>{category}</span>
        </span>
      );
    }
    if (c.includes('transport') || c.includes('logistics') || c.includes('freight') || c.includes('mobilization')) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 px-2 py-0.5 rounded-lg border border-sky-200 dark:border-sky-800 shrink-0">
          <Truck className="w-3 h-3 text-sky-600 dark:text-sky-400" />
          <span>{category}</span>
        </span>
      );
    }
    if (c.includes('fuel') || c.includes('diesel') || c.includes('lubricant')) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-orange-700 dark:text-orange-300 bg-orange-50 dark:bg-orange-950/60 px-2 py-0.5 rounded-lg border border-orange-200 dark:border-orange-800 shrink-0">
          <Fuel className="w-3 h-3 text-orange-600 dark:text-orange-400" />
          <span>{category}</span>
        </span>
      );
    }
    if (c.includes('partner') || c.includes('dividend') || c.includes('draw')) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded-lg border border-purple-200 dark:border-purple-800 shrink-0">
          <Wallet className="w-3 h-3 text-purple-600 dark:text-purple-400" />
          <span>{category}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0">
        <Tag className="w-3 h-3 text-slate-400" />
        <span>{category}</span>
      </span>
    );
  };

  return (
    <div className="space-y-4 max-w-5xl w-full min-w-0 mx-auto pb-10 relative">
      {/* Background Watermark in Ledger if Enabled */}
      {settings.watermarkEnabled !== false && (
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden"
          style={{ opacity: settings.watermarkOpacity || 0.05 }}
        >
          <PrintableCompanyLogo
            logoUrl={settings.logoUrl}
            alt="Watermark"
            className="w-96 h-96 max-w-[450px] max-h-[450px] object-contain grayscale"
            fallbackVariant="badge"
          />
        </div>
      )}

      {/* 1. TOP HERO WIDGET: MASTER LEDGER OVERVIEW (Dashboard Blueprint) */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 p-6 sm:p-7 text-white shadow-xl shadow-blue-500/15">
        {/* Floating Orb Badge */}
        <div className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <BookOpen className="w-6 h-6 text-white" />
        </div>

        <div className="relative z-10 max-w-lg pr-12 sm:pr-0">
          <span className="text-[11px] font-black uppercase tracking-wider text-blue-100">
            {scopesList.find((s) => s.id === activeScope)?.label || 'Master Ledger'} • Double-Entry Financial Registry
          </span>

          <div className="flex flex-wrap items-baseline gap-2 sm:gap-3 my-2">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
              {formatCurrency(scopeMetrics.netBalance)}
            </span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
              {scopeMetrics.count} Vouchers Recorded
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-white/20 text-xs">
            <div>
              <p className="text-[10px] text-blue-100 uppercase font-black">Inflow / Receipts</p>
              <p className="text-base font-bold font-mono text-emerald-300">+{formatCurrency(scopeMetrics.totalDebit)}</p>
            </div>
            <div>
              <p className="text-[10px] text-blue-100 uppercase font-black">Outflow / Expenses</p>
              <p className="text-base font-bold font-mono text-rose-200">-{formatCurrency(scopeMetrics.totalCredit)}</p>
            </div>
            <div className="col-span-2 sm:col-span-1 flex items-center gap-2 justify-start sm:justify-end">
              <button
                onClick={handleOpenAdd}
                className="flex items-center justify-center min-h-[44px] gap-1.5 px-3.5 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition active:scale-95 shadow-md shadow-orange-900/20"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>+ New Voucher</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. SUB-LEDGER SCOPE NAVIGATION STRIP */}
      <div className="bg-slate-900 dark:bg-black border border-slate-800 rounded-[2rem] p-2.5 shadow-sm w-full max-w-full min-w-0 overflow-hidden">
        <div className="w-full max-w-full min-w-0 flex overflow-x-auto pb-1 scrollbar-none gap-1.5 sm:grid sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-12">
          {scopesList.map((scope) => {
            const Icon = scope.icon;
            const isActive = activeScope === scope.id;
            return (
              <button
                key={scope.id}
                onClick={() => {
                  setActiveScope(scope.id);
                  setSelectedEntityId('ALL');
                }}
                className={`flex sm:flex-col items-center justify-center gap-1.5 sm:gap-1 p-2 sm:p-2.5 rounded-xl text-center transition-all shrink-0 min-w-[110px] sm:min-w-0 ${
                  isActive
                    ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20 font-bold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 sm:mb-0.5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span className="text-[11px] font-bold leading-tight whitespace-nowrap sm:truncate w-full">
                  {scope.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2.5 Scope Body: If PARTNERSHIP_50_50, render PartnershipLedgerView directly; otherwise render general cashbook */}
      {activeScope === 'PARTNERSHIP_50_50' ? (
        <div className="space-y-4">
          <PartnershipLedgerView
            entries={partnershipLedger}
            lang={lang}
            onSaveEntries={onSavePartnershipLedger}
            partnerMaintenanceExpenses={partnerMaintenanceExpenses}
            partners={partners}
            machines={machines}
            settings={settings}
            ledger={ledger}
            onAddPartnerMaintenanceExpense={onAddPartnerMaintenanceExpense}
            onUpdatePartnerMaintenanceExpense={onUpdatePartnerMaintenanceExpense}
            onDeletePartnerMaintenanceExpense={onDeletePartnerMaintenanceExpense}
            onSettlePartnerSplit={onSettlePartnerSplit}
            pendingAction={pendingAction}
          />
        </div>
      ) : (
        <>
          {/* 2.5 CATEGORY QUICK-FILTER STRIP (Categorizes EMI, Maintenance, Salary, Rent, Transportation, Fuel, Partners) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-3.5 shadow-xs">
            <div className="flex items-center justify-between px-1 mb-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-orange-500" />
                Transaction Categories
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                {ledger.length} Total Classified Vouchers
              </span>
            </div>
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
          {[
            { id: 'ALL', label: 'All Transactions', icon: BookOpen, count: categoryGroupMetrics.ALL.count },
            { id: 'PARTNERSHIP', label: lang === 'gu' ? '૫૦/૫૦ ભાગીદારી' : '50/50 Partnership', icon: Scale, count: categoryGroupMetrics.PARTNERSHIP?.count || 0 },
            { id: 'EMI', label: 'EMI & Loans', icon: Landmark, count: categoryGroupMetrics.EMI.count },
            { id: 'SALARY', label: 'Salary & Driver Wages', icon: Users, count: categoryGroupMetrics.SALARY.count },
            { id: 'RENT', label: 'Rental & Yard Hire', icon: Building, count: categoryGroupMetrics.RENT.count },
            { id: 'TRANSPORTATION', label: 'Transportation & Freight', icon: Truck, count: categoryGroupMetrics.TRANSPORTATION.count },
            { id: 'FUEL', label: 'Fuel & Diesel', icon: Fuel, count: categoryGroupMetrics.FUEL.count },
            { id: 'PARTNER', label: 'Partner Dividends', icon: Wallet, count: categoryGroupMetrics.PARTNER.count },
          ].map((cat) => {
            const Icon = cat.icon;
            const isSelected = categoryGroup === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategoryGroup(cat.id as any);
                  setFilterCategory('ALL');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                  isSelected
                    ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                <span>{cat.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {categoryGroup === 'PARTNERSHIP' && (
          <div className="mt-2.5 p-2.5 px-3.5 rounded-xl bg-gradient-to-r from-orange-500/10 via-amber-500/5 to-transparent border border-orange-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-orange-500 shrink-0" />
              <span className="text-slate-700 dark:text-slate-300 font-medium">
                {lang === 'gu'
                  ? '૫૦/૫૦ ભાગીદારી અને મેન્ટેનન્સ વાઉચર્સ માસ્ટર કેશ ફ્લોમાં સિંક થયેલા છે.'
                  : '50/50 Partnership & Maintenance vouchers are consolidated directly into Master Cash Flow.'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveScope('PARTNERSHIP_50_50');
                setSelectedEntityId('ALL');
              }}
              className="px-3 py-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-bold text-xs transition shrink-0 flex items-center gap-1.5 shadow-sm"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>{lang === 'gu' ? '૫૦/૫૦ સંપૂર્ણ ખાતાવહી જુઓ →' : 'Open Full 50/50 Ledger →'}</span>
            </button>
          </div>
        )}
      </div>

      {/* 3. SUB-LEDGER ENTITY FILTER BAR & ACTION CONTROLS */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-4 shadow-sm space-y-3 w-full max-w-full min-w-0 transition-colors">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
          {/* Entity Selector */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            {activeScope === 'MACHINES' && (
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-orange-500"
                >
                  <option value="ALL">{t(lang, 'All Machinery Assets')} ({machines.length})</option>
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.code} - {m.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeScope === 'CLIENTS' && (
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-orange-500"
                >
                  <option value="ALL">{t(lang, 'All Client Debtors')} ({uniqueClients.length})</option>
                  {uniqueClients.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} {c.company ? `(${c.company})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeScope === 'VENDORS' && (
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-orange-500"
                >
                  <option value="ALL">{t(lang, 'All Suppliers & Garages')} ({uniqueVendors.length})</option>
                  {uniqueVendors.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeScope === 'STAFF' && (
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-orange-500"
                >
                  <option value="ALL">{t(lang, 'All Operators & Drivers')} ({staff.length})</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.role})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeScope === 'LOANS' && (
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-orange-500"
                >
                  <option value="ALL">{t(lang, 'All Active Loans')} ({loans.length})</option>
                  {loans.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.financerName || 'Bank'} ({l.machineCode || 'Asset'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeScope === 'PARTNERS' && (
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-orange-500"
                >
                  <option value="ALL">{t(lang, 'All Partners')} ({partners.length})</option>
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.partnerName || p.name} ({p.ownershipPercent ?? p.sharePercent ?? 0}%)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeScope === 'CASH_BANK' && (
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-orange-500"
                >
                  <option value="ALL">{t(lang, 'Combined Cash & Bank Registers')}</option>
                  <option value="CASH">{t(lang, 'Cash-in-Hand (Petty Cash)')}</option>
                  <option value="BANK">{settings.bankName || 'HDFC Bank Current A/c'}</option>
                  <option value="UPI">UPI Digital Collections</option>
                </select>
              </div>
            )}

            {/* Date-Range Picker Button & Popover */}
            <div className="relative" ref={datePickerRef}>
              <button
                type="button"
                onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition shadow-sm ${
                  dateRange.start || dateRange.end
                    ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-500 text-orange-600 dark:text-orange-400 font-bold'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
                title="Filter ledger by date range"
              >
                <Calendar className={`w-3.5 h-3.5 shrink-0 ${dateRange.start || dateRange.end ? 'text-orange-500' : 'text-slate-400'}`} />
                <span className="whitespace-nowrap">{dateRangeLabel}</span>
                {dateRange.start || dateRange.end ? (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClearDateFilter();
                    }}
                    className="p-0.5 rounded-full hover:bg-orange-200 dark:hover:bg-orange-900/60 ml-0.5 transition"
                    title="Clear date range"
                  >
                    <X className="w-3 h-3 text-orange-600 dark:text-orange-400" />
                  </span>
                ) : (
                  <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
                )}
              </button>

              {/* Date Picker Popover Panel */}
              {isDatePickerOpen && (
                <div className="absolute top-full left-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-32px)] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <CalendarRange className="w-4 h-4 text-orange-500" />
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white">
                        {t(lang, 'Date Range Filter')}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsDatePickerOpen(false)}
                      className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Preset Pills Grid */}
                  <div className="mb-3">
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-400 dark:text-slate-500 mb-1.5 block">
                      {t(lang, 'Quick Presets')}
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {datePresets.map((preset) => {
                        const isSelected = activeDatePreset === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => applyDatePreset(preset.id)}
                            className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold transition text-center truncate ${
                              isSelected
                                ? 'bg-orange-500 text-white font-bold shadow-sm shadow-orange-500/30'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom Date Inputs */}
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-400 dark:text-slate-500 block">
                      {t(lang, 'Custom Range')}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block mb-1">
                          {t(lang, 'From (Start)')}
                        </span>
                        <input
                          type="date"
                          value={dateRange.start}
                          onChange={(e) => {
                            setDateRange((prev) => ({ ...prev, start: e.target.value }));
                            setActiveDatePreset('CUSTOM');
                          }}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-orange-500 font-mono"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block mb-1">
                          {t(lang, 'To (End)')}
                        </span>
                        <input
                          type="date"
                          value={dateRange.end}
                          onChange={(e) => {
                            setDateRange((prev) => ({ ...prev, end: e.target.value }));
                            setActiveDatePreset('CUSTOM');
                          }}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-orange-500 font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Match Count Info */}
                  <div className="mt-3 px-3 py-2 bg-slate-50 dark:bg-slate-800/60 rounded-xl flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 text-[11px]">Matching Vouchers:</span>
                    <span className="font-bold text-orange-600 dark:text-orange-400 font-mono">
                      {matchingDateCount} / {ledger.length}
                    </span>
                  </div>

                  {/* Popover Footer Buttons */}
                  <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        handleClearDateFilter();
                        setIsDatePickerOpen(false);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
                    >
                      {t(lang, 'Clear')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsDatePickerOpen(false)}
                      className="px-4 py-1.5 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 rounded-xl transition shadow-sm"
                    >
                      {t(lang, 'Apply Filter')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Category Filter */}
            <div className="relative">
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className={`bg-slate-50 dark:bg-slate-800 border rounded-xl pl-7 pr-7 py-1.5 text-xs focus:outline-none focus:border-orange-500 transition max-w-[190px] sm:max-w-[220px] truncate ${
                  filterCategory !== 'ALL'
                    ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-bold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                }`}
                title="Filter ledger by category"
              >
                <option value="ALL">
                  {t(lang, 'All Categories')} ({categoryCounts.ALL || ledger.length})
                </option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat} ({categoryCounts[cat] || 0})
                  </option>
                ))}
              </select>
              <Tag className={`w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none ${filterCategory !== 'ALL' ? 'text-orange-500' : 'text-slate-400'}`} />
              {filterCategory !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setFilterCategory('ALL')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  title="Clear category filter"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Type Filter */}
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-orange-500"
            >
              <option value="ALL">{t(lang, 'All Types')}</option>
              <option value="INCOME">{t(lang, 'Income (+ Debit)')}</option>
              <option value="EXPENSE">{t(lang, 'Expense (- Credit)')}</option>
              <option value="PARTNER_DRAW">{t(lang, 'Partner Draw')}</option>
            </select>

            {/* Mode Filter */}
            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value)}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-orange-500"
            >
              <option value="ALL">{t(lang, 'All Payment Modes')}</option>
              <option value="Bank Transfer (NEFT/RTGS)">NEFT/RTGS</option>
              <option value="UPI">UPI</option>
              <option value="Cash">{t(lang, 'Cash')}</option>
              <option value="Cheque">Cheque</option>
            </select>

            {/* Search Input */}
            <div className="relative" ref={searchInputRef}>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setShowSearchSuggestions(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSearchSuggestions(true);
                }}
                placeholder={t(lang, 'Search ledger...')}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-orange-500 placeholder:text-slate-400 w-36 sm:w-44"
              />
              {showSearchSuggestions && filteredSuggestions.length > 0 && (
                <div className="absolute top-full left-0 mt-1 w-full sm:w-56 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 max-h-64 overflow-y-auto">
                  <div className="p-1">
                    {filteredSuggestions.map((suggestion, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          setSearchQuery(suggestion);
                          setShowSearchSuggestions(false);
                        }}
                        className="px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg cursor-pointer transition-colors"
                      >
                        {suggestion}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 w-full lg:w-auto justify-end">
            <button
              onClick={handleShareStatement}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-400 text-xs font-bold transition shadow-sm"
              title="Share Ledger Statement Options"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>

            <input 
              type="file" 
              accept=".csv,.txt" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleBankStatementImport} 
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 text-xs font-semibold shadow-sm transition"
              title="Upload bank statement CSV to auto-match and reconcile"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Auto-Reconcile</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold shadow-sm transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* Active Filters Pill Bar */}
        {hasActiveFilters && (
          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1 mr-1">
                <SlidersHorizontal className="w-3 h-3" />
                Active Filters:
              </span>

              {/* Date Filter Pill */}
              {(dateRange.start || dateRange.end) && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 border border-orange-300 dark:border-orange-800 text-[11px] font-semibold">
                  <Calendar className="w-3 h-3" />
                  <span>{dateRangeLabel}</span>
                  <button
                    type="button"
                    onClick={handleClearDateFilter}
                    className="hover:text-orange-900 dark:hover:text-orange-100 ml-0.5"
                    title="Remove date filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* Category Filter Pill */}
              {filterCategory !== 'ALL' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-800 text-[11px] font-semibold">
                  <Tag className="w-3 h-3" />
                  <span>Category: {filterCategory}</span>
                  <button
                    type="button"
                    onClick={() => setFilterCategory('ALL')}
                    className="hover:text-blue-900 dark:hover:text-blue-100 ml-0.5"
                    title="Remove category filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* Type Filter Pill */}
              {filterType !== 'ALL' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-800 text-[11px] font-semibold">
                  <span>Type: {filterType}</span>
                  <button
                    type="button"
                    onClick={() => setFilterType('ALL')}
                    className="hover:text-purple-900 dark:hover:text-purple-100 ml-0.5"
                    title="Remove type filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* Payment Mode Pill */}
              {filterMode !== 'ALL' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-300 dark:border-teal-800 text-[11px] font-semibold">
                  <span>Mode: {filterMode}</span>
                  <button
                    type="button"
                    onClick={() => setFilterMode('ALL')}
                    className="hover:text-teal-900 dark:hover:text-teal-100 ml-0.5"
                    title="Remove mode filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* Search Query Pill */}
              {searchQuery && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800 text-[11px] font-semibold">
                  <Search className="w-3 h-3" />
                  <span>"{searchQuery}"</span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="hover:text-amber-900 dark:hover:text-amber-100 ml-0.5"
                    title="Clear search query"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* Entity Pill if not ALL */}
              {selectedEntityId !== 'ALL' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-[11px] font-semibold">
                  <span>Entity: {selectedEntityId}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedEntityId('ALL')}
                    className="hover:text-emerald-900 dark:hover:text-emerald-100 ml-0.5"
                    title="Reset entity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>

            {/* Clear All Filters Button */}
            <button
              type="button"
              onClick={handleClearAllFilters}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:underline transition ml-auto"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset All ({scopedLedger.length} results)</span>
            </button>
          </div>
        )}
      </div>

      {/* 4. The Unified Double-Entry Ledger Table & Mobile Cards */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] overflow-hidden shadow-sm">
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse"></span>
            <h3 className="text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider">
              {scopesList.find((s) => s.id === activeScope)?.label || 'Master Ledger'} Register
            </h3>
            {selectedEntityId !== 'ALL' && (
              <span className="text-[11px] font-semibold bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-800 px-2 py-0.5 rounded-md truncate max-w-[150px]">
                {selectedEntityId}
              </span>
            )}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            {transactionsWithRunningBalance.length} vouchers recorded
          </span>
        </div>

        {/* Mobile Ledger Card View (Universal Mobile App) */}
        <div className="space-y-3 p-2.5">
          {transactionsWithRunningBalance.length === 0 ? (
            <div className="py-12 text-center text-slate-400 font-medium px-4">
              <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs">No transactions found for the selected ledger criteria.</p>
              <button
                onClick={handleOpenAdd}
                className="mt-3 min-h-[44px] px-4 py-2.5 bg-orange-500 text-white text-xs font-bold rounded-xl shadow active:scale-95 transition"
              >
                + New Voucher
              </button>
            </div>
          ) : (
            transactionsWithRunningBalance.map((tx) => {
              const machine = machines.find((m) => m.id === tx.machineId);
              const isDebit = tx.type === 'INCOME';
              const isExpanded = expandedTxId === tx.id;

              return (
                <div
                  key={tx.id}
                  className="bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-sm transition text-slate-800 dark:text-slate-200 w-full min-w-0"
                >
                  {/* Card Header Trigger (Min 44px touch target) */}
                  <div
                    onClick={() => setExpandedTxId(isExpanded ? null : tx.id)}
                    className="p-3.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition select-none min-h-[44px] flex flex-col gap-2"
                  >
                    {/* Top Row: Serial + High-Contrast Status + Expand Arrow */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                        <span className="font-mono font-black text-xs text-orange-700 dark:text-orange-300 bg-orange-100 dark:bg-orange-950/60 border border-orange-300 dark:border-orange-800 px-2 py-0.5 rounded-md">
                          {tx.serialRef}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {formatDate(tx.date)}
                        </span>
                      </div>

                      {/* HIGH-CONTRAST OUTDOOR SUNLIGHT BADGES */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        {tx.bankReconciled ? (
                          <span className="bg-emerald-600 text-white font-black text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-md shadow-sm border-0 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-white" />
                            RECONCILED
                          </span>
                        ) : (
                          <span className="bg-amber-500 text-slate-950 font-black text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-md shadow-sm border-0">
                            {lang === 'gu' ? 'બાકી' : lang === 'hi' ? 'लंबित' : 'PENDING'}
                          </span>
                        )}
                        <button
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white"
                          aria-label={isExpanded ? 'Collapse voucher details' : 'Expand voucher details'}
                        >
                          {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>

                    {/* Party & Category Row */}
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-slate-900 dark:text-white leading-snug truncate">
                        {tx.partyName}
                      </h4>
                      {renderCategoryBadge(tx.category)}
                    </div>

                    {/* Key Amount Row (High Contrast) */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-700/60">
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block">
                          {isDebit ? (lang === 'gu' ? 'આવક (+ ડેબિટ)' : lang === 'hi' ? 'आय (+ डेबिट)' : 'INFLOW (+ DEBIT)') : (lang === 'gu' ? 'જાવક (- ક્રેડિટ)' : lang === 'hi' ? 'जावक (- क्रेडिट)' : 'OUTFLOW (- CREDIT)')}
                        </span>
                        <span
                          className={`text-base font-black font-mono ${
                            isDebit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {isDebit ? '+' : '-'} {formatCurrency(tx.amount)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block">
                          {lang === 'gu' ? 'ચાલુ બેલેન્સ' : lang === 'hi' ? 'चालू बैलेंस' : 'RUNNING BAL'}
                        </span>
                        <span className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                          {formatCurrency(tx.runningBalance)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* EXPANDABLE MOBILE DRAWER (Shows details, UTR, Proof, & Touch-Friendly Action Buttons) */}
                  {isExpanded && (
                    <div className="bg-slate-50 dark:bg-slate-900/90 border-t-2 border-slate-200 dark:border-slate-700 p-3.5 space-y-3">
                      {tx.lineItems && tx.lineItems.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase text-slate-400 block mb-0.5">Detailed Line Items</span>
                          <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                            {tx.lineItems.map((item, i) => (
                              <div key={item.id} className="flex justify-between items-center text-xs font-medium border-b border-slate-100 dark:border-slate-700 pb-1 last:border-0 last:pb-0">
                                <span className="text-slate-700 dark:text-slate-300">{i+1}. {item.description}</span>
                                <span className={`font-mono font-bold ${item.type === 'DEBIT' ? 'text-emerald-600' : 'text-rose-600'}`}>{item.type === 'DEBIT' ? '+' : '-'} {formatCurrency(item.amount)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                        
                      {tx.lineItems && tx.lineItems.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase text-slate-400 block mb-0.5">Detailed Line Items</span>
                          <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                            {tx.lineItems.map((item, i) => (
                              <div key={item.id} className="flex justify-between items-center text-xs font-medium border-b border-slate-100 dark:border-slate-700 pb-1 last:border-0 last:pb-0">
                                <span className="text-slate-700 dark:text-slate-300">{i+1}. {item.description}</span>
                                <span className={`font-mono font-bold ${item.type === 'DEBIT' ? 'text-emerald-600' : 'text-rose-600'}`}>{item.type === 'DEBIT' ? '+' : '-'} {formatCurrency(item.amount)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {tx.narration && (
                        <div>
                          <span className="text-[10px] font-black uppercase text-slate-400 block mb-0.5">
                            {t(lang, 'Narration / Remark')}
                          </span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 leading-relaxed font-medium">
                            {tx.narration}
                          </p>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2 text-xs bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                        <div>
                          <span className="text-[10px] font-black uppercase text-slate-400 block">{t(lang, 'Payment Mode')}</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">{tx.paymentMode}</span>
                        </div>
                        {machine && (
                          <div>
                            <span className="text-[10px] font-black uppercase text-slate-400 block">Asset Code</span>
                            <span className="font-mono font-bold text-orange-600 dark:text-orange-400">{machine.code}</span>
                          </div>
                        )}
                        {tx.referenceNo && (
                          <div className="col-span-2 pt-1 border-t border-slate-100 dark:border-slate-700">
                            <span className="text-[10px] font-black uppercase text-slate-400 block">{t(lang, 'Bank Ref / UTR')}</span>
                            <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">{tx.referenceNo}</span>
                          </div>
                        )}
                      </div>

                      {/* Proof Button (Min 44px Touch Target) */}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        {tx.voucherUrl ? (
                          <button
                            onClick={() => {
                              setSelectedVoucherForProof(tx);
                              setIsProofModalOpen(true);
                            }}
                            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center justify-center gap-2 shadow active:scale-95 transition"
                          >
                            <Paperclip className="w-4 h-4" />
                            <span>View Official Voucher / Bill Proof</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setSelectedVoucherForProof(tx);
                              setIsProofModalOpen(true);
                            }}
                            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-2 hover:bg-orange-50 active:scale-95 transition"
                          >
                            <Paperclip className="w-4 h-4 text-orange-500" />
                            <span>{t(lang, '+ Attach Voucher / Bill Proof')}</span>
                          </button>
                        )}
                      </div>

                      {/* Touch-Friendly Action Button Bar (Min 44px Height Each) */}
                      <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                        <button
                          onClick={() => onToggleVerify(tx.id)}
                          className={`min-h-[44px] px-1 py-2 rounded-xl border text-[10px] font-extrabold flex flex-col items-center justify-center gap-1 transition ${
                            tx.isVerified
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{tx.isVerified ? t(lang, 'VERIFIED') : t(lang, 'VERIFY')}</span>
                        </button>

                        <button
                          onClick={() => {
                            if (onViewReceipt) {
                              onViewReceipt(tx);
                            } else {
                              setSelectedVoucherForPrint(tx);
                              setIsVoucherPrintModalOpen(true);
                            }
                          }}
                          className="min-h-[44px] px-1 py-2 rounded-xl bg-orange-500 text-white font-extrabold text-[10px] flex flex-col items-center justify-center gap-1 shadow transition active:scale-95"
                          title="Print Receipt Voucher"
                        >
                          <Printer className="w-4 h-4" />
                          <span>{t(lang, 'Print Receipt')}</span>
                        </button>

                        <button
                          onClick={() => handleOpenEdit(tx)}
                          className="min-h-[44px] px-1 py-2 rounded-xl bg-blue-600 text-white font-extrabold text-[10px] flex flex-col items-center justify-center gap-1 shadow transition active:scale-95"
                          title="Edit Voucher / Receipt"
                        >
                          <Pencil className="w-4 h-4" />
                          <span>{lang === 'gu' ? 'સુધારો' : 'Edit'}</span>
                        </button>

                        <button
                          onClick={() => {
                            setDeleteTargetTx(tx);
                          }}
                          className="min-h-[44px] px-1 py-2 rounded-xl bg-rose-600 text-white font-extrabold text-[10px] flex flex-col items-center justify-center gap-1 shadow transition active:scale-95"
                        >
                          <X className="w-4 h-4" />
                          <span>{t(lang, 'DELETE')}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Data Table (hidden in mobile layout) */}
        <div className="hidden overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/80 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Serial Voucher</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-4">Party / Beneficiary Account</th>
                <th className="py-3 px-3">Machine Tag</th>
                <th className="py-3 px-3">Payment Mode</th>
                <th className="py-3 px-3 text-right text-emerald-700">Debit (₹ Inflow)</th>
                <th className="py-3 px-3 text-right text-rose-700">Credit (₹ Outflow)</th>
                <th className="py-3 px-4 text-right text-slate-900">Running Balance</th>
                <th className="py-3 px-3 text-center">Receipt Proof</th>
                <th className="py-3 px-3 text-center">Verified</th>
                <th className="py-3 px-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {transactionsWithRunningBalance.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-400 font-medium">
                    <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    No transactions found for the selected ledger criteria. Click &quot;New Voucher&quot; to record an entry.
                  </td>
                </tr>
              ) : (
                transactionsWithRunningBalance.map((tx) => {
                  const machine = machines.find((m) => m.id === tx.machineId);
                  const isDebit = tx.type === 'INCOME';

                  return (
                    <tr key={tx.id} className="hover:bg-slate-50 transition">
                      {/* Serial */}
                      <td className="py-3.5 px-4 font-mono font-bold text-orange-600 whitespace-nowrap">
                        {tx.serialRef}
                      </td>

                      {/* Date */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <span className="text-slate-600">{formatDate(tx.date)}</span>
                          {tx.bankReconciled && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-200 w-max">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              Reconciled
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {renderCategoryBadge(tx.category)}
                      </td>

                      {/* Party */}
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900 truncate max-w-[200px]">
                          {tx.partyName}
                        </p>
                      {tx.lineItems && tx.lineItems.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase text-slate-400 block mb-0.5">Detailed Line Items</span>
                          <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                            {tx.lineItems.map((item, i) => (
                              <div key={item.id} className="flex justify-between items-center text-xs font-medium border-b border-slate-100 dark:border-slate-700 pb-1 last:border-0 last:pb-0">
                                <span className="text-slate-700 dark:text-slate-300">{i+1}. {item.description}</span>
                                <span className={`font-mono font-bold ${item.type === 'DEBIT' ? 'text-emerald-600' : 'text-rose-600'}`}>{item.type === 'DEBIT' ? '+' : '-'} {formatCurrency(item.amount)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                        
                        {tx.lineItems && tx.lineItems.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase text-slate-400 block mb-0.5">Detailed Line Items</span>
                          <div className="mt-1 space-y-1">
                            {tx.lineItems.map((item, i) => (
                              <div key={item.id} className="flex items-center justify-between text-[10px] font-medium">
                                <span className="text-slate-700 dark:text-slate-300">{i+1}. {item.description}</span>
                                <span className={`font-mono font-bold ${item.type === 'DEBIT' ? 'text-emerald-600' : 'text-rose-600'}`}>{item.type === 'DEBIT' ? '+' : '-'} {formatCurrency(item.amount)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                        {tx.narration && (
                          <p className="text-[10px] text-slate-500 truncate max-w-[220px]">
                            {tx.narration}
                          </p>
                        )}
                      </td>

                      {/* Machine */}
                      <td className="py-3.5 px-3 font-mono text-xs">
                        {machine ? (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-bold border border-slate-200">
                            {machine.code}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>

                      {/* Mode & Ref */}
                      <td className="py-3.5 px-3 text-[11px]">
                        <span className="block font-medium text-slate-800">{tx.paymentMode}</span>
                        {tx.referenceNo && (
                          <span className="font-mono text-[10px] text-slate-400 block truncate max-w-[100px]">
                            {tx.referenceNo}
                          </span>
                        )}
                      </td>

                      {/* Debit */}
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-xs text-emerald-700 whitespace-nowrap">
                        {(tx as any).computedDebit > 0 ? formatCurrency((tx as any).computedDebit) : '-'}
                      </td>

                      {/* Credit */}
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-xs text-rose-700 whitespace-nowrap">
                        {(tx as any).computedCredit > 0 ? formatCurrency((tx as any).computedCredit) : '-'}
                      </td>

                      {/* Running Balance */}
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-xs text-slate-900 whitespace-nowrap">
                        <span
                          className={
                            tx.runningBalance >= 0 ? 'text-slate-900' : 'text-rose-600'
                          }
                        >
                          {formatCurrency(tx.runningBalance)}
                        </span>
                      </td>

                      {/* Uploaded Voucher / Bill Proof */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        {tx.voucherUrl ? (
                          <button
                            onClick={() => {
                              setSelectedVoucherForProof(tx);
                              setIsProofModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 font-semibold text-[11px] shadow-2xs transition"
                            title="View Stored Voucher / Bill Proof"
                          >
                            <Paperclip className="w-3 h-3 text-emerald-600" />
                            <span>Proof</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setSelectedVoucherForProof(tx);
                              setIsProofModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-slate-400 hover:text-orange-500 hover:bg-orange-50 border border-dashed border-slate-200 text-[10px] transition"
                            title="Attach proof to this transaction"
                          >
                            <Paperclip className="w-2.5 h-2.5" />
                            <span>+ Attach</span>
                          </button>
                        )}
                      </td>

                      {/* Verified */}
                      <td className="py-3.5 px-3 text-center">
                        <button
                          onClick={() => onToggleVerify(tx.id)}
                          className={`p-1 rounded-lg transition ${
                            tx.isVerified
                              ? 'text-emerald-600 hover:text-emerald-700'
                              : 'text-slate-300 hover:text-slate-500'
                          }`}
                          title={tx.isVerified ? 'Verified by Auditor' : 'Click to Verify'}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      </td>

                      {/* Action / Print Voucher */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              if (onViewReceipt) {
                                onViewReceipt(tx);
                              } else {
                                setSelectedVoucherForPrint(tx);
                                setIsVoucherPrintModalOpen(true);
                              }
                            }}
                            className="px-2.5 py-1 rounded-xl bg-orange-500/10 hover:bg-orange-500 text-orange-600 hover:text-white transition font-bold text-xs flex items-center gap-1 shadow-2xs"
                            title="View & Auto-Print Voucher Receipt"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>{lang === 'gu' ? 'પ્રિન્ટ' : 'Print'}</span>
                          </button>
                          <button
                            onClick={() => handleOpenEdit(tx)}
                            className="px-2.5 py-1 rounded-xl bg-blue-500/10 hover:bg-blue-600 text-blue-600 hover:text-white transition font-bold text-xs flex items-center gap-1 shadow-2xs"
                            title={lang === 'gu' ? 'વાઉચર સુધારો (Edit)' : 'Edit Voucher / Receipt'}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>{lang === 'gu' ? 'સુધારો' : 'Edit'}</span>
                          </button>
                          {onUpdateTransaction && (
                            <button
                              onClick={() => handleToggleReconcile(tx)}
                              className={`p-1 rounded transition ${
                                tx.bankReconciled
                                  ? 'text-emerald-600 bg-emerald-50'
                                  : 'text-slate-400 hover:text-emerald-500 hover:bg-emerald-50'
                              }`}
                              title={tx.bankReconciled ? 'Mark Unreconciled' : 'Mark Bank Reconciled'}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setDeleteTargetTx(tx);
                            }}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 transition"
                            title="Delete Voucher"
                          >
                            ✕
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
      )}

      {/* 5. Add / Record Cashbook Voucher Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-auto">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs bg-orange-500/20 text-blue-300 px-2 py-0.5 rounded border border-blue-400/30">
                  {formData.serialRef}
                </span>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Record Ledger Voucher
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-slate-800">
              {/* AI Auto Fill */}
              <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2">
                  <span className="text-xl leading-none">✨</span>
                  <div>
                    <h4 className="text-xs font-bold text-indigo-900 uppercase">AI Receipt Scanner</h4>
                    <p className="text-[11px] text-indigo-700">Upload a diesel bill or invoice to auto-fill this voucher.</p>
                  </div>
                </div>
                <div>
                  <input
                    type="file"
                    id="ai-receipt-scan-modal"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAIReceiptScan}
                  />
                  <label
                    htmlFor="ai-receipt-scan-modal"
                    className="inline-flex items-center justify-center min-h-[36px] px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition active:scale-95 shadow-sm cursor-pointer whitespace-nowrap"
                  >
                    {isScanning ? (
                      <span className="animate-spin mr-1">⏳</span>
                    ) : (
                      <span className="mr-1">📷</span>
                    )}
                    {isScanning ? 'Scanning...' : 'Scan Receipt'}
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Voucher Date
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Transaction Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 font-bold"
                  >
                    <option value="INCOME">{lang === 'gu' ? 'આવક (+ ડેબિટ)' : lang === 'hi' ? 'आय (+ डेबिट इनफ्लो)' : 'INCOME (+ Debit Inflow)'}</option>
                    <option value="EXPENSE">{lang === 'gu' ? 'જાવક (- ક્રેડિટ)' : lang === 'hi' ? 'व्यय (- क्रेडिट आउटफ्लो)' : 'EXPENSE (- Credit Outflow)'}</option>
                    <option value="PARTNER_DRAW">{lang === 'gu' ? 'ભાગીદાર ઉપાડ (- ક્રેડિટ)' : lang === 'hi' ? 'भागीदार आहरण (- क्रेडिट)' : 'PARTNER DRAW (- Equity Outflow)'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Account Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 font-semibold"
                  >
                    <optgroup label="🏦 EMI & Equipment Loans">
                      <option value="Asset Loan EMI">Asset Loan EMI</option>
                      <option value="Machinery Loan EMI">Machinery Loan EMI</option>
                    </optgroup>
                    <optgroup label="🔧 Machinery & Maintenance">
                      <option value="Machinery Maintenance & Spares">Machinery Maintenance & Spares</option>
                    </optgroup>
                    <optgroup label="👷 Staff Salary & Driver Wages">
                      <option value="Operator & Driver Wages">Operator & Driver Wages</option>
                    </optgroup>
                    <optgroup label="🏢 Rental & Yard Facilities">
                      <option value="Client Rental Payment">Client Rental Payment</option>
                      <option value="Yard & Equipment Rent">Yard & Equipment Rent</option>
                    </optgroup>
                    <optgroup label="🚚 Transportation & Logistics">
                      <option value="Transportation & Logistics">Transportation & Logistics</option>
                      <option value="Equipment Mobilization & Freight">Equipment Mobilization & Freight</option>
                    </optgroup>
                    <optgroup label="⛽ Fuel & Bulk Petroleum">
                      <option value="Diesel & Bulk Fuel">Diesel & Bulk Fuel</option>
                      <option value="Lubricants & Consumables">Lubricants & Consumables</option>
                    </optgroup>
                    <optgroup label="🤝 Partner Equity & Drawings">
                      <option value="Partner Dividend">Partner Dividend</option>
                    </optgroup>
                    <optgroup label="📑 Taxes, Compliance & Operations">
                      <option value="RTO Taxes & Insurance">RTO Taxes & Insurance</option>
                      <option value="Site Travel & Food">Site Travel & Food</option>
                      <option value="Scrap / Asset Sale">Scrap / Asset Sale</option>
                      <option value="Other Operations">Other Operations</option>
                    </optgroup>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Party / Beneficiary Account Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., L&T Heavy Infra Ltd / BPCL / Ramesh Kumar"
                    value={formData.partyName}
                    onChange={(e) => setFormData({ ...formData, partyName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 placeholder:text-slate-400 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Voucher Amount (₹ INR)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g., 85000"
                    value={formData.amount || ''}
                    onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={formData.paymentMode}
                    onChange={(e) =>
                      setFormData({ ...formData, paymentMode: e.target.value as any })
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  >
                    <option value="Bank Transfer (NEFT/RTGS)">Bank Transfer (NEFT/RTGS)</option>
                    <option value="Cash">Cash (Petty Cash)</option>
                    <option value="UPI">UPI Digital Payment</option>
                    <option value="Cheque">Cheque Clearing</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Reference / UTR / Chq No
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., UTR-92837418"
                    value={formData.referenceNo || ''}
                    onChange={(e) => setFormData({ ...formData, referenceNo: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 placeholder:text-slate-400 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fleet Machine Tag (Optional)
                  </label>
                  <select
                    value={formData.machineId || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, machineId: e.target.value || undefined })
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  >
                    <option value="">-- General Operations / No Tag --</option>
                    {machines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.code} - {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Line Items Editor */}
              <div className="mb-4">
                <label className="block text-xs font-semibold text-slate-700 mb-2">Multi-Item Details (Optional)</label>
                <div className="space-y-2 mb-2">
                  {lineItems.map((item, index) => (
                    <div key={item.id} className="flex items-center gap-2">
                      <input type="text" placeholder="Item Description" value={item.description} onChange={(e) => { const newItems = [...lineItems]; newItems[index].description = e.target.value; setLineItems(newItems); }} className="flex-1 bg-white border border-slate-300 rounded px-2 py-1.5 text-xs focus:border-orange-500 outline-none" />
                      <select value={item.type} onChange={(e) => { const newItems = [...lineItems]; newItems[index].type = e.target.value as any; setLineItems(newItems); }} className={`border rounded px-2 py-1.5 text-xs outline-none font-bold ${item.type === 'DEBIT' ? 'text-emerald-700 border-emerald-300 bg-emerald-50' : 'text-rose-700 border-rose-300 bg-rose-50'}`}>
                        <option value="DEBIT">Debit (Income / Inflow)</option>
                        <option value="CREDIT">Credit (Expense / Outflow)</option>
                      </select>
                      <input type="number" placeholder="Amount" value={item.amount || ""} onChange={(e) => { const newItems = [...lineItems]; newItems[index].amount = Number(e.target.value); setLineItems(newItems); }} className="w-24 bg-white border border-slate-300 rounded px-2 py-1.5 text-xs focus:border-orange-500 outline-none" />
                      <button type="button" onClick={() => setLineItems(lineItems.filter((_, i) => i !== index))} className="p-1 text-slate-400 hover:text-red-500"><X className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => setLineItems([...lineItems, { id: `item-${Date.now()}`, description: "", amount: 0, type: formData.type === "INCOME" ? "CREDIT" : "DEBIT" }])} className="text-xs text-orange-600 font-semibold hover:text-orange-700 flex items-center gap-1">
                  <PlusCircle className="w-3.5 h-3.5" /> Add Line Item
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Narration & Particulars
                </label>
                <textarea
                  rows={2}
                  placeholder="Detailed description for audit trail and ledger verification..."
                  value={formData.narration || ''}
                  onChange={(e) => setFormData({ ...formData, narration: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 placeholder:text-slate-400"
                />
              </div>

              {/* Transaction Voucher / Bill / Receipt Upload */}
              <div className="pt-1">
                <VoucherUploadZone
                  voucherUrl={formData.voucherUrl}
                  voucherName={formData.voucherName}
                  voucherType={formData.voucherType}
                  voucherSize={formData.voucherSize}
                  onVoucherChange={(data) =>
                    setFormData((prev) => ({
                      ...prev,
                      voucherUrl: data.voucherUrl,
                      voucherName: data.voucherName,
                      voucherType: data.voucherType,
                      voucherSize: data.voucherSize,
                    }))
                  }
                  label="Upload Voucher / Bill / Receipt Proof (Official Audit Trail)"
                  subLabel="Attach vendor invoice, fuel pump receipt, bank NEFT/RTGS UTR screenshot, or signed voucher (PNG, JPG, PDF)"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-900/20 transition active:scale-95"
                >
                  Save Entry Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Single Voucher Print / Receipt Modal */}
      {isVoucherPrintModalOpen && selectedVoucherForPrint && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-300 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-3 bg-slate-900 text-white">
              <span className="text-xs font-bold uppercase tracking-wider">
                Official Cashbook Voucher Receipt
              </span>
              <button
                onClick={() => setIsVoucherPrintModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Printable Voucher Slip */}
            <div className="p-8 space-y-6 text-slate-900 bg-white" id="voucher-print-area" data-print-sheet="true">
              {/* Header */}
              <div className="border-b-2 border-slate-900 pb-4 flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <PrintableCompanyLogo
                    logoUrl={settings.logoUrl}
                    alt="Company Logo"
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg border border-slate-200 p-1 bg-white shrink-0"
                    fallbackVariant="badge"
                  />
                  <div>
                    <h2 className="text-lg font-black uppercase text-slate-900">
                      {settings.companyName || 'Adrino Constructions'}
                    </h2>
                    <p className="text-xs text-slate-600">{settings.tagline}</p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      GSTIN: {settings.gstin} | PAN: {settings.panNumber}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2.5 py-1 bg-slate-900 text-white text-xs font-mono font-bold rounded">
                    VOUCHER #{selectedVoucherForPrint.serialRef}
                  </span>
                  <p className="text-xs text-slate-500 mt-1">
                    Date: {formatDate(selectedVoucherForPrint.date)}
                  </p>
                </div>
              </div>

              {/* Voucher Content */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block uppercase text-[10px] font-bold">
                    Voucher Type
                  </span>
                  <span className="font-bold text-slate-900">
                    {selectedVoucherForPrint.type === 'INCOME'
                      ? 'Receipt / Inflow'
                      : 'Payment / Disbursement'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase text-[10px] font-bold">
                    Account Head
                  </span>
                  <span className="font-bold text-slate-900">
                    {selectedVoucherForPrint.category}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase text-[10px] font-bold">
                    Paid To / Received From
                  </span>
                  <span className="font-bold text-slate-900 text-sm">
                    {selectedVoucherForPrint.partyName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase text-[10px] font-bold">
                    Payment Mode & Ref
                  </span>
                  <span className="font-bold text-slate-900">
                    {selectedVoucherForPrint.paymentMode}{' '}
                    {selectedVoucherForPrint.referenceNo
                      ? `(${selectedVoucherForPrint.referenceNo})`
                      : ''}
                  </span>
                </div>
              </div>

              {/* Amount Box */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-600">
                  Total Transacted Amount
                </span>
                <span className="text-2xl font-black font-mono text-slate-900">
                  {formatCurrency(selectedVoucherForPrint.amount)}
                </span>
              </div>

              {/* Narration */}
              <div className="text-xs">
                <span className="text-slate-500 block uppercase text-[10px] font-bold">
                  Particulars / Narration
                </span>
                <p className="text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-100 mt-1 italic">
                  {selectedVoucherForPrint.narration || 'No additional narration provided.'}
                </p>
              </div>

              {/* Signature Footers */}
              <div className="pt-8 border-t border-slate-200 grid grid-cols-2 gap-8 text-center text-xs">
                <div>
                  <div className="h-10 border-b border-slate-300"></div>
                  <span className="text-slate-500 mt-1 block text-[10px] uppercase font-bold">
                    Prepared By / Accounts
                  </span>
                </div>
                <div>
                  <div className="h-10 border-b border-slate-300"></div>
                  <span className="text-slate-500 mt-1 block text-[10px] uppercase font-bold">
                    Authorized Signatory / Partner
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-100 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5">
              <button
                onClick={() => setIsVoucherPrintModalOpen(false)}
                className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const tx = selectedVoucherForPrint;
                  setIsVoucherPrintModalOpen(false);
                  handleOpenEdit(tx);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow transition"
                title="Edit this voucher"
              >
                <Pencil className="w-4 h-4" />
                <span>{lang === 'gu' ? 'વાઉચર સુધારો' : 'Edit Voucher'}</span>
              </button>
              <button
                onClick={handleSaveVoucherPdf}
                disabled={isExportingVoucherPdf}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow transition"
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
                className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow"
              >
                <Printer className="w-4 h-4" />
                Print Voucher
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Voucher & Receipt Proof Modal (View / Upload / Replace / Download) */}
      <VoucherProofModal
        isOpen={isProofModalOpen}
        onClose={() => {
          setIsProofModalOpen(false);
          setSelectedVoucherForProof(null);
        }}
        transaction={selectedVoucherForProof}
        settings={settings}
        lang={lang}
        onUpdateVoucher={(txId, proof) => {
          if (selectedVoucherForProof && onUpdateTransaction) {
            const updatedTx: LedgerTransaction = {
              ...selectedVoucherForProof,
              voucherUrl: proof.voucherUrl,
              voucherName: proof.voucherName,
              voucherType: proof.voucherType,
              voucherSize: proof.voucherSize,
            };
            onUpdateTransaction(updatedTx);
            setSelectedVoucherForProof(updatedTx);
          }
        }}
      />

      {/* 8. Universal Share Modal */}
      <UniversalShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        payload={sharePayload}
      />

      {/* 9. Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={!!deleteTargetTx}
        title={lang === 'gu' ? 'વાઉચર કાઢી નાખો' : lang === 'hi' ? 'वाउचर हटाएं' : 'Delete Voucher'}
        itemName={deleteTargetTx ? `${deleteTargetTx.serialRef} • ${formatCurrency(deleteTargetTx.amount, '₹', lang)} (${deleteTargetTx.partyName})` : ''}
        isPinLocked={settings.isPinLocked}
        masterPin={settings.masterPin}
        lang={lang}
        onConfirm={() => {
          if (deleteTargetTx) {
            onDeleteTransaction(deleteTargetTx.id);
            setDeleteTargetTx(null);
          }
        }}
        onClose={() => setDeleteTargetTx(null)}
      />
    </div>
  );
};
