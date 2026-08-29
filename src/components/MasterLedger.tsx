import React, { useState, useMemo } from 'react';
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
} from '../types/erp';
import {
  formatCurrency,
  formatDate,
  generateSerialRef,
  createWhatsAppStatementLink,
} from '../utils/formatters';
import { getTranslation } from '../utils/translations';
import {
  BookOpen,
  Truck,
  Building,
  Fuel,
  Wrench,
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
} from 'lucide-react';
import { VoucherUploadZone } from './VoucherUploadZone';
import { VoucherProofModal } from './VoucherProofModal';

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
  maintenanceJobs?: MaintenanceJobCard[];
  spareParts?: SparePart[];
  lang: Language;
  onAddTransaction: (tx: LedgerTransaction) => void;
  onUpdateTransaction?: (tx: LedgerTransaction) => void;
  onDeleteTransaction: (id: string) => void;
  onToggleVerify: (id: string) => void;
  globalSearch: string;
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
  maintenanceJobs = [],
  spareParts = [],
  lang,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onToggleVerify,
  globalSearch,
}) => {
  // Active Ledger Mode
  const [activeScope, setActiveScope] = useState<LedgerScope>('ALL');
  const [selectedEntityId, setSelectedEntityId] = useState<string>('ALL');

  // Modal & Print States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isVoucherPrintModalOpen, setIsVoucherPrintModalOpen] = useState(false);
  const [selectedVoucherForPrint, setSelectedVoucherForPrint] = useState<LedgerTransaction | null>(null);
  const [isStatementModalOpen, setIsStatementModalOpen] = useState(false);

  // Voucher Proof Viewer Modal
  const [selectedVoucherForProof, setSelectedVoucherForProof] = useState<LedgerTransaction | null>(null);
  const [isProofModalOpen, setIsProofModalOpen] = useState(false);

  // Filters
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterMode, setFilterMode] = useState<string>('ALL');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: '',
    end: '',
  });

  // Form state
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
    maintenanceJobs.forEach((jc) => {
      if (jc.garageName) set.add(jc.garageName);
      if (jc.technicianName) set.add(jc.technicianName);
    });
    // Add default common vendors if empty
    set.add('Bharat Petroleum Highway Depot');
    set.add('Indian Oil Corporation Ltd');
    set.add('Ajax Fiori Authorized Spare Parts');
    set.add('Patel Heavy Machine Works');
    set.add('Gabriel Hydraulics & Hose');
    return Array.from(set);
  }, [ledger, maintenanceJobs]);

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
      if (dateRange.start && tx.date < dateRange.start) return false;
      if (dateRange.end && tx.date > dateRange.end) return false;

      // Scope filtering
      switch (activeScope) {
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

      // Dropdown filters
      if (filterType !== 'ALL' && tx.type !== filterType) return false;
      if (filterMode !== 'ALL' && tx.paymentMode !== filterMode) return false;
      if (filterCategory !== 'ALL' && tx.category !== filterCategory) return false;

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
    activeSearch,
    dateRange,
    staff,
    loans,
    partners,
  ]);

  // Compute live scope metrics
  const scopeMetrics = useMemo(() => {
    let totalDebit = 0; // Income / Receipts / Inflow
    let totalCredit = 0; // Expense / Outflow / Disbursements
    let totalDraws = 0;

    scopedLedger.forEach((tx) => {
      if (tx.type === 'INCOME') {
        totalDebit += tx.amount || 0;
      } else if (tx.type === 'EXPENSE') {
        totalCredit += tx.amount || 0;
      } else if (tx.type === 'PARTNER_DRAW') {
        totalDraws += tx.amount || 0;
        totalCredit += tx.amount || 0;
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
    let cashBalance = 45000;
    let bankBalance = 850000;
    let upiBalance = 125000;

    ledger.forEach((tx) => {
      if (tx.paymentMode === 'Cash') {
        cashBalance += tx.type === 'INCOME' ? tx.amount : -tx.amount;
      } else if (tx.paymentMode === 'UPI') {
        upiBalance += tx.type === 'INCOME' ? tx.amount : -tx.amount;
      } else {
        bankBalance += tx.type === 'INCOME' ? tx.amount : -tx.amount;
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
  const transactionsWithRunningBalance = useMemo(() => {
    // Sort chronologically for running balance
    const sorted = [...scopedLedger].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let currentBalance = 0;
    const mapped = sorted.map((tx) => {
      if (tx.type === 'INCOME') {
        currentBalance += tx.amount;
      } else {
        currentBalance -= tx.amount;
      }
      return { ...tx, runningBalance: currentBalance };
    });

    // Return reversed for latest on top
    return mapped.reverse();
  }, [scopedLedger]);

  // Scope labels & icons config
  const scopesList: {
    id: LedgerScope;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    desc: string;
  }[] = [
    { id: 'ALL', label: 'Master Cashbook', icon: BookOpen, desc: 'All Journal & Cash Entries' },
    { id: 'MACHINES', label: 'Machine P&L', icon: Truck, desc: 'Revenue, Fuel, Maintenance & ROI' },
    { id: 'CLIENTS', label: 'Client Statements', icon: Building, desc: 'Debtor Invoices & Receipts' },
    { id: 'FUEL', label: 'Fuel & Bowser', icon: Fuel, desc: 'Diesel Procurement & Dispensing' },
    { id: 'VENDORS', label: 'Vendor Suppliers', icon: Wrench, desc: 'Spares, Garages & Parts Bunk' },
    { id: 'STAFF', label: 'Staff & Wages', icon: Users, desc: 'Salaries, Advances & Food Allowances' },
    { id: 'LOANS', label: 'Bank Loans & EMIs', icon: Landmark, desc: 'Financier Amortization & Repayments' },
    { id: 'PARTNERS', label: 'Partner Accounts', icon: Scale, desc: 'Capital, Profit Shares & Draws' },
    { id: 'CASH_BANK', label: 'Cash & Bank A/c', icon: Wallet, desc: 'Petty Cash, Current A/c & UPI' },
    { id: 'GST_TAX', label: 'GST Tax Register', icon: Receipt, desc: 'Input Tax Credit vs Output GST' },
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
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.partyName || !formData.amount) {
      alert('Please enter party name and amount.');
      return;
    }

    const newTx: LedgerTransaction = {
      id: `tx-${Date.now()}`,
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
      voucherUrl: formData.voucherUrl,
      voucherName: formData.voucherName,
      voucherType: formData.voucherType,
      voucherSize: formData.voucherSize,
    };

    onAddTransaction(newTx);
    setIsModalOpen(false);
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
      const debit = tx.type === 'INCOME' ? tx.amount : '';
      const credit = tx.type !== 'INCOME' ? tx.amount : '';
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
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `argo_${activeScope.toLowerCase()}_ledger_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // WhatsApp share statement link
  const currentWhatsAppLink = useMemo(() => {
    let partyName = 'All Entities';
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

    return createWhatsAppStatementLink(
      phone,
      partyName,
      scopesList.find((s) => s.id === activeScope)?.label || 'Ledger',
      scopeMetrics.totalDebit,
      scopeMetrics.totalCredit,
      scopeMetrics.netBalance,
      settings.companyName || 'ARGO Heavy Fleet ERP'
    );
  }, [
    activeScope,
    selectedEntityId,
    contracts,
    machines,
    staff,
    scopeMetrics,
    settings.companyName,
    scopesList,
  ]);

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
            className="max-w-[450px] max-h-[450px] object-contain grayscale"
          />
        </div>
      )}

      <div className="relative z-10 space-y-6">
        {/* 1. Sub-Ledger Scope Navigation Strip */}
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-2.5 shadow-md">
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800 mb-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-white">
              Enterprise Multi-Ledger Suite
            </span>
            <span className="text-[10px] bg-blue-500/20 text-blue-300 font-mono px-2 py-0.5 rounded border border-blue-500/30">
              10 Specialized Ledgers
            </span>
          </div>
          <span className="text-[11px] text-slate-400 hidden sm:inline-block">
            Auto-synchronized with Fleet, Fuel, Jobs, Invoicing & Payroll
          </span>
        </div>

        <div className="flex overflow-x-auto pb-1 scrollbar-none gap-1.5 sm:grid sm:grid-cols-5 lg:grid-cols-10">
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
                className={`flex sm:flex-col items-center justify-center gap-1.5 sm:gap-0 p-2 sm:p-2 rounded-xl text-center transition-all shrink-0 min-w-[110px] sm:min-w-0 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40 font-bold scale-[1.02]'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 sm:mb-1 shrink-0 ${isActive ? 'text-white' : 'text-blue-400'}`} />
                <span className="text-[11px] font-bold leading-tight whitespace-nowrap sm:truncate w-full">
                  {scope.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Active Ledger Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Inflow / Debit / Revenue */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {activeScope === 'MACHINES'
                ? 'Machine Revenue (Debit)'
                : activeScope === 'CLIENTS'
                ? 'Total Client Billings'
                : activeScope === 'GST_TAX'
                ? 'Output GST Collected'
                : 'Total Debit / Inflow (+)'}
            </span>
            <div className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-xl font-bold font-mono text-emerald-600 mt-1.5">
            {formatCurrency(scopeMetrics.totalDebit)}
          </p>
          <span className="text-[10px] text-slate-500">
            {scopeMetrics.count} recorded vouchers
          </span>
        </div>

        {/* Card 2: Outflow / Credit / Expenses */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {activeScope === 'MACHINES'
                ? 'Operating Costs (Credit)'
                : activeScope === 'CLIENTS'
                ? 'Receipts & TDS Adjusted'
                : activeScope === 'FUEL'
                ? 'Total Diesel Spend'
                : activeScope === 'GST_TAX'
                ? 'Input Tax Credit (ITC)'
                : 'Total Credit / Outflow (-)'}
            </span>
            <div className="w-6 h-6 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
              <TrendingDown className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-xl font-bold font-mono text-rose-600 mt-1.5">
            {formatCurrency(scopeMetrics.totalCredit)}
          </p>
          <span className="text-[10px] text-slate-500">
            {activeScope === 'MACHINES' ? 'Fuel, repairs, parts & EMIs' : 'Disbursements & payments'}
          </span>
        </div>

        {/* Card 3: Net Margin / Balance / Outstanding */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {activeScope === 'MACHINES'
                ? 'Net Machine Margin'
                : activeScope === 'CLIENTS'
                ? 'Net Client Receivables'
                : activeScope === 'STAFF'
                ? 'Net Wage / Advance Due'
                : activeScope === 'PARTNERS'
                ? 'Net Capital Balance'
                : activeScope === 'GST_TAX'
                ? 'Net Tax Payable to Govt'
                : 'Net Ledger Balance'}
            </span>
            <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
              <Scale className="w-3.5 h-3.5" />
            </div>
          </div>
          <p
            className={`text-xl font-bold font-mono mt-1.5 ${
              scopeMetrics.netBalance >= 0 ? 'text-blue-600' : 'text-rose-600'
            }`}
          >
            {formatCurrency(scopeMetrics.netBalance)}
          </p>
          <span className="text-[10px] text-slate-500">
            {activeScope === 'MACHINES' && scopeMetrics.operatingHours > 0
              ? `₹ ${(scopeMetrics.netBalance / scopeMetrics.operatingHours).toFixed(1)}/hr profit`
              : 'Current calculated ledger position'}
          </span>
        </div>

        {/* Card 4: Quick Telemetry / Account Balance */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {activeScope === 'CASH_BANK'
                ? 'Live Cash vs Bank Ratio'
                : activeScope === 'MACHINES'
                ? 'Fleet Utilization'
                : 'Master Liquidity Position'}
            </span>
            <div className="w-6 h-6 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
              <Wallet className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-sm font-bold font-mono text-slate-900">
              Cash: {formatCurrency(scopeMetrics.cashBalance)}
            </span>
          </div>
          <span className="text-[10px] text-slate-500 block truncate">
            Bank: {formatCurrency(scopeMetrics.bankBalance)} | UPI: {formatCurrency(scopeMetrics.upiBalance)}
          </span>
        </div>
      </div>

      {/* 3. Sub-Ledger Entity Filter Bar & Action Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
          {/* Entity Selector (Changes dynamically based on active scope) */}
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            {activeScope === 'MACHINES' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Machine Asset:</span>
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-blue-500"
                >
                  <option value="ALL">All Machinery Assets ({machines.length})</option>
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.code} - {m.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeScope === 'CLIENTS' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Client Account:</span>
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-blue-500"
                >
                  <option value="ALL">All Client Debtors ({uniqueClients.length})</option>
                  {uniqueClients.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} {c.company ? `(${c.company})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeScope === 'VENDORS' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Supplier Vendor:</span>
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-blue-500"
                >
                  <option value="ALL">All Suppliers & Garages ({uniqueVendors.length})</option>
                  {uniqueVendors.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeScope === 'STAFF' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Employee Staff:</span>
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-blue-500"
                >
                  <option value="ALL">All Operators & Drivers ({staff.length})</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.role})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeScope === 'LOANS' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Financier Account:</span>
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-blue-500"
                >
                  <option value="ALL">All Active Loans ({loans.length})</option>
                  {loans.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.financerName || 'Bank'} ({l.machineCode || 'Asset'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeScope === 'PARTNERS' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Partner Equity:</span>
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-blue-500"
                >
                  <option value="ALL">All Partners ({partners.length})</option>
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.partnerName || p.name} ({p.ownershipPercent ?? p.sharePercent ?? 0}%)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeScope === 'CASH_BANK' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Account Register:</span>
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-blue-500"
                >
                  <option value="ALL">Combined Cash & Bank Registers</option>
                  <option value="CASH">Cash-in-Hand (Petty Cash)</option>
                  <option value="BANK">{settings.bankName || 'HDFC Bank Current A/c'}</option>
                  <option value="UPI">UPI Digital Collections</option>
                </select>
              </div>
            )}

            {/* Type Filter */}
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
            >
              <option value="ALL">All Types</option>
              <option value="INCOME">Income (+ Debit)</option>
              <option value="EXPENSE">Expense (- Credit)</option>
              <option value="PARTNER_DRAW">Partner Draw</option>
            </select>

            {/* Mode Filter */}
            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
            >
              <option value="ALL">All Payment Modes</option>
              <option value="Bank Transfer (NEFT/RTGS)">NEFT/RTGS</option>
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Cheque">Cheque</option>
            </select>

            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ledger..."
                className="bg-slate-50 border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 placeholder:text-slate-400 w-40 sm:w-48"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
            <a
              href={currentWhatsAppLink}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition shadow-sm"
              title="Share Statement on WhatsApp"
            >
              <Share2 className="w-3.5 h-3.5" />
              WhatsApp
            </a>

            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-sm transition"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>

            <button
              onClick={() => setIsStatementModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold shadow-sm transition"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Statement
            </button>

            <button
              onClick={handleOpenAdd}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-900/20 transition active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              New Voucher
            </button>
          </div>
        </div>
      </div>

      {/* 4. The Unified Double-Entry Ledger Table & Mobile Cards */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse"></span>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              {scopesList.find((s) => s.id === activeScope)?.label || 'Master Ledger'} Register
            </h3>
            {selectedEntityId !== 'ALL' && (
              <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-md truncate max-w-[150px]">
                {selectedEntityId}
              </span>
            )}
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {transactionsWithRunningBalance.length} vouchers recorded
          </span>
        </div>

        {/* Mobile Ledger Card View (< md) */}
        <div className="md:hidden divide-y divide-slate-100 p-2 space-y-2">
          {transactionsWithRunningBalance.length === 0 ? (
            <div className="py-12 text-center text-slate-400 font-medium px-4">
              <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs">No transactions found for the selected ledger criteria.</p>
              <button
                onClick={handleOpenAdd}
                className="mt-3 px-3 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-lg shadow"
              >
                + New Voucher
              </button>
            </div>
          ) : (
            transactionsWithRunningBalance.map((tx) => {
              const machine = machines.find((m) => m.id === tx.machineId);
              const isDebit = tx.type === 'INCOME';

              return (
                <div
                  key={tx.id}
                  className="bg-slate-50/70 border border-slate-200 rounded-xl p-3 space-y-2.5 shadow-sm"
                >
                  {/* Top Bar: Serial + Date + Category */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono font-bold text-xs text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                        {tx.serialRef}
                      </span>
                      <span className="text-[10px] text-slate-500">{formatDate(tx.date)}</span>
                    </div>
                    <span className="text-[10px] font-semibold bg-slate-200/80 text-slate-700 px-2 py-0.5 rounded-full truncate max-w-[140px]">
                      {tx.category}
                    </span>
                  </div>

                  {/* Party & Narration */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 leading-snug">
                      {tx.partyName}
                    </h4>
                    {tx.narration && (
                      <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                        {tx.narration}
                      </p>
                    )}
                  </div>

                  {/* Amount & Running Balance Row */}
                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                    <div>
                      <span className="text-[10px] text-slate-400 font-medium block">
                        {isDebit ? 'Inflow (+ Debit)' : 'Outflow (- Credit)'}
                      </span>
                      <span
                        className={`text-sm font-bold font-mono ${
                          isDebit ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {isDebit ? '+' : '-'} {formatCurrency(tx.amount)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 font-medium block">
                        Running Balance
                      </span>
                      <span
                        className={`text-xs font-mono font-bold ${
                          tx.runningBalance >= 0 ? 'text-slate-900' : 'text-rose-600'
                        }`}
                      >
                        {formatCurrency(tx.runningBalance)}
                      </span>
                    </div>
                  </div>

                  {/* Meta Details & Action Row */}
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60 text-[11px]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-medium text-[10px]">
                        {tx.paymentMode}
                      </span>
                      {machine && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 font-mono font-bold text-[10px]">
                          {machine.code}
                        </span>
                      )}

                      {/* Mobile Voucher Proof Button */}
                      {tx.voucherUrl ? (
                        <button
                          onClick={() => {
                            setSelectedVoucherForProof(tx);
                            setIsProofModalOpen(true);
                          }}
                          className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-[10px] active:scale-95 transition"
                          title="View Official Voucher / Receipt Proof"
                        >
                          <Paperclip className="w-3 h-3 text-emerald-600" />
                          <span>Proof Attached</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            setSelectedVoucherForProof(tx);
                            setIsProofModalOpen(true);
                          }}
                          className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300 text-[10px] transition"
                          title="Attach Voucher / Bill Proof"
                        >
                          <Paperclip className="w-2.5 h-2.5" />
                          <span>+ Proof</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onToggleVerify(tx.id)}
                        className={`p-1.5 rounded-lg border text-xs transition ${
                          tx.isVerified
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                            : 'bg-white border-slate-300 text-slate-400'
                        }`}
                        title={tx.isVerified ? 'Verified' : 'Unverified'}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => {
                          setSelectedVoucherForPrint(tx);
                          setIsVoucherPrintModalOpen(true);
                        }}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold"
                        title="Print Voucher Receipt"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Receipt</span>
                      </button>

                      <button
                        onClick={() => {
                          if (settings.isPinLocked) {
                            alert('Admin Lock active. Unlock in settings to delete ledger entries.');
                            return;
                          }
                          if (confirm(`Delete voucher ${tx.serialRef}?`)) {
                            onDeleteTransaction(tx.id);
                          }
                        }}
                        className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 transition"
                        title="Delete Voucher"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Data Table (hidden on mobile) */}
        <div className="hidden md:block overflow-x-auto">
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
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-700 whitespace-nowrap">
                        {tx.serialRef}
                      </td>

                      {/* Date */}
                      <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                        {formatDate(tx.date)}
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="font-semibold text-slate-800 text-[11px]">
                          {tx.category}
                        </span>
                      </td>

                      {/* Party */}
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900 truncate max-w-[200px]">
                          {tx.partyName}
                        </p>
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
                        {isDebit ? formatCurrency(tx.amount) : '-'}
                      </td>

                      {/* Credit */}
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-xs text-rose-700 whitespace-nowrap">
                        {!isDebit ? formatCurrency(tx.amount) : '-'}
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
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 border border-dashed border-slate-200 text-[10px] transition"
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
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => {
                              setSelectedVoucherForPrint(tx);
                              setIsVoucherPrintModalOpen(true);
                            }}
                            className="p-1 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
                            title="View / Print Voucher Receipt"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (settings.isPinLocked) {
                                alert('Admin Lock active. Unlock in settings to delete ledger entries.');
                                return;
                              }
                              if (confirm(`Delete voucher ${tx.serialRef}?`)) {
                                onDeleteTransaction(tx.id);
                              }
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

      {/* 5. Add / Record Cashbook Voucher Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded border border-blue-400/30">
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Transaction Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 font-bold"
                  >
                    <option value="INCOME">INCOME (+ Debit Inflow)</option>
                    <option value="EXPENSE">EXPENSE (- Credit Outflow)</option>
                    <option value="PARTNER_DRAW">PARTNER DRAW (- Equity Outflow)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Account Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                  >
                    <option value="Client Rental Payment">Client Rental Payment</option>
                    <option value="Diesel & Bulk Fuel">Diesel & Bulk Fuel</option>
                    <option value="Machinery Maintenance & Spares">
                      Machinery Maintenance & Spares
                    </option>
                    <option value="Operator & Driver Wages">Operator & Driver Wages</option>
                    <option value="Asset Loan EMI">Asset Loan EMI</option>
                    <option value="RTO Taxes & Insurance">RTO Taxes & Insurance</option>
                    <option value="Site Travel & Food">Site Travel & Food</option>
                    <option value="Lubricants & Consumables">Lubricants & Consumables</option>
                    <option value="Partner Dividend">Partner Dividend</option>
                    <option value="Scrap / Asset Sale">Scrap / Asset Sale</option>
                    <option value="Other Operations">Other Operations</option>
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 placeholder:text-slate-400 font-semibold"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-blue-500"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 placeholder:text-slate-400 font-mono"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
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

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Narration & Particulars
                </label>
                <textarea
                  rows={2}
                  placeholder="Detailed description for audit trail and ledger verification..."
                  value={formData.narration || ''}
                  onChange={(e) => setFormData({ ...formData, narration: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 placeholder:text-slate-400"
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
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-900/20 transition active:scale-95"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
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
            <div className="p-8 space-y-6 text-slate-900 bg-white" id="voucher-print-area">
              {/* Header */}
              <div className="border-b-2 border-slate-900 pb-4 flex justify-between items-start">
                <div>
                  <h2 className="text-lg font-black uppercase text-slate-900">
                    {settings.companyName || 'ARGO INFRA & FLEET'}
                  </h2>
                  <p className="text-xs text-slate-600">{settings.tagline}</p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    GSTIN: {settings.gstin} | PAN: {settings.panNumber}
                  </p>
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

            <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-end gap-3">
              <button
                onClick={() => setIsVoucherPrintModalOpen(false)}
                className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-700"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow"
              >
                <Printer className="w-4 h-4" />
                Print Voucher
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Comprehensive Statement of Account Print Modal */}
      {isStatementModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-300 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-3 bg-slate-900 text-white">
              <span className="text-xs font-bold uppercase tracking-wider">
                Print Statement of Account ({scopesList.find((s) => s.id === activeScope)?.label})
              </span>
              <button
                onClick={() => setIsStatementModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-8 space-y-6 text-slate-900 bg-white" id="statement-print-area">
              <div className="border-b-2 border-slate-900 pb-4 flex justify-between items-start">
                <div>
                  <h2 className="text-xl font-black uppercase text-slate-900">
                    {settings.companyName || 'ARGO INFRA & FLEET'}
                  </h2>
                  <p className="text-xs text-slate-600">{settings.address}</p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    GSTIN: {settings.gstin} | Phone: {settings.phone}
                  </p>
                </div>
                <div className="text-right">
                  <h3 className="text-sm font-bold uppercase text-blue-700">
                    STATEMENT OF ACCOUNT
                  </h3>
                  <p className="text-xs text-slate-600 font-bold mt-1">
                    Scope: {scopesList.find((s) => s.id === activeScope)?.label}
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Generated: {formatDate(new Date().toISOString())}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 block uppercase font-bold text-[10px]">
                    Total Debit
                  </span>
                  <span className="text-base font-bold font-mono text-emerald-700">
                    {formatCurrency(scopeMetrics.totalDebit)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase font-bold text-[10px]">
                    Total Credit
                  </span>
                  <span className="text-base font-bold font-mono text-rose-700">
                    {formatCurrency(scopeMetrics.totalCredit)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase font-bold text-[10px]">
                    Closing Net Balance
                  </span>
                  <span className="text-base font-bold font-mono text-slate-900">
                    {formatCurrency(scopeMetrics.netBalance)}
                  </span>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 font-bold text-[10px] text-slate-700 uppercase">
                    <tr>
                      <th className="p-2.5">Date</th>
                      <th className="p-2.5">Serial</th>
                      <th className="p-2.5">Party / Particulars</th>
                      <th className="p-2.5 text-right">Debit (₹)</th>
                      <th className="p-2.5 text-right">Credit (₹)</th>
                      <th className="p-2.5 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {transactionsWithRunningBalance.map((tx) => (
                      <tr key={tx.id}>
                        <td className="p-2 text-slate-600">{formatDate(tx.date)}</td>
                        <td className="p-2 font-mono font-bold text-blue-700">{tx.serialRef}</td>
                        <td className="p-2 font-medium">{tx.partyName}</td>
                        <td className="p-2 text-right font-mono font-bold text-emerald-700">
                          {tx.type === 'INCOME' ? formatCurrency(tx.amount) : '-'}
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-rose-700">
                          {tx.type !== 'INCOME' ? formatCurrency(tx.amount) : '-'}
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-slate-900">
                          {formatCurrency(tx.runningBalance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-6 flex justify-between items-end text-xs text-slate-500">
                <p>This is a system generated statement of account from ARGO Master Ledger.</p>
                <div className="text-right">
                  <p className="font-bold text-slate-800">For {settings.companyName}</p>
                  <p className="mt-8 font-semibold">Authorized Signatory</p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-end gap-3">
              <button
                onClick={() => setIsStatementModalOpen(false)}
                className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-700"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow"
              >
                <Printer className="w-4 h-4" />
                Print Statement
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
        title={`Voucher Proof • ${selectedVoucherForProof?.serialRef || 'Ledger Entry'}`}
        subtitle={`${selectedVoucherForProof?.partyName || ''} • ₹${(selectedVoucherForProof?.amount || 0).toLocaleString('en-IN')}`}
        voucherUrl={selectedVoucherForProof?.voucherUrl}
        voucherName={selectedVoucherForProof?.voucherName}
        voucherType={selectedVoucherForProof?.voucherType}
        voucherSize={selectedVoucherForProof?.voucherSize}
        date={selectedVoucherForProof?.date}
        amount={selectedVoucherForProof?.amount}
        partyName={selectedVoucherForProof?.partyName}
        paymentMode={selectedVoucherForProof?.paymentMode}
        referenceNo={selectedVoucherForProof?.referenceNo}
        onSaveProof={(proof) => {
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
      </div>
    </div>
  );
};
