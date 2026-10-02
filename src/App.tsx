import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, auth } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { performCloudBackup } from './lib/backupService';
import {
  ERPState,
  Language,
  LedgerTransaction,
  MachineAsset,
  HMRFuelLog,
  RentalContract,
  Invoice,
  StaffMember,
  AssetLoan,
  PartnerEquity,
  MaintenanceJobCard,
  SparePart,
  CompanySettings,
  EmiPaymentRecord,
  AssetCategoryBudget,
  PartnerMaintenanceExpense,
  PartnerSettlementPayment,
  PartnershipLedgerEntry,
  LedgerScope
} from './types/erp';
import { initialERPData } from './data/mockInitialData';
import { SplashAnimation } from './components/SplashAnimation';
import { getTranslation, t } from './utils/translations';
import { setActiveLanguage, getActiveLanguage } from './utils/formatters';
import { Settings } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DashboardOverview } from './components/DashboardOverview';
import { MasterLedger } from './components/MasterLedger';
import { LoginPage } from './components/LoginPage';
import { FleetAssets } from './components/FleetAssets';
import { ClientContracts } from './components/ClientContracts';
import { PayrollStaff } from './components/PayrollStaff';
import { LoansPartnerEquity } from './components/LoansPartnerEquity';
import { EMILedger } from './components/EMILedger';
import { DocumentVault } from './components/DocumentVault';
import { MachineQrModal } from './components/MachineQrModal';
import { PaymentReceiptModal } from './components/PaymentReceiptModal';
import { SecurityBrandingModal } from './components/SecurityBrandingModal';
import { InvoicePrintModal } from './components/InvoicePrintModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileQuickActionSheet } from './components/MobileQuickActionSheet';
import { MobileNavDrawer } from './components/MobileNavDrawer';
import {
  LayoutDashboard,
  BookOpen,
  Truck,
  Wrench,
  Building,
  Users,
  Landmark,
  Sparkles,
  Activity,
  ShieldCheck,
  CreditCard,
  QrCode,
  Target,
  Scale,
  FolderOpen
} from 'lucide-react';

function sanitizeERPData(raw: any): ERPState {
  if (!raw || typeof raw !== 'object') return initialERPData;
  return {
    settings: {
      ...initialERPData.settings,
      ...(raw.settings || {}),
    },
    machines: Array.isArray(raw.machines) ? raw.machines : initialERPData.machines,
    hmrLogs: Array.isArray(raw.hmrLogs) ? raw.hmrLogs : (initialERPData.hmrLogs || []),
    staff: Array.isArray(raw.staff) ? raw.staff : initialERPData.staff,
    payroll: Array.isArray(raw.payroll) ? raw.payroll : (initialERPData.payroll || []),
    advances: Array.isArray(raw.advances) ? raw.advances : (initialERPData.advances || []),
    contracts: Array.isArray(raw.contracts) ? raw.contracts : initialERPData.contracts,
    invoices: Array.isArray(raw.invoices) ? raw.invoices : initialERPData.invoices,
    loans: Array.isArray(raw.loans) ? raw.loans : initialERPData.loans,
    emiHistory: Array.isArray(raw.emiHistory) ? raw.emiHistory : (initialERPData.emiHistory || []),
    partners: Array.isArray(raw.partners) ? raw.partners : initialERPData.partners,
    partnerMaintenanceExpenses: Array.isArray(raw.partnerMaintenanceExpenses)
      ? raw.partnerMaintenanceExpenses
      : (initialERPData.partnerMaintenanceExpenses || []),
    partnershipLedger: Array.isArray(raw.partnershipLedger)
      ? raw.partnershipLedger
      : (initialERPData.partnershipLedger || []),
    ledger: Array.isArray(raw.ledger) ? raw.ledger : initialERPData.ledger,
  };
}

export const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Authentication State tracking inside App to conditionally bypass Firestore when unauthenticated (Demo Bypass Mode)
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthLoaded, setIsAuthLoaded] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (usr) => {
      setCurrentUser(usr);
      setIsAuthLoaded(true);
    });
    return () => unsubscribe();
  }, []);

  // Cloud Sync State
  const [data, setData] = useState<ERPState>(() => {
    try {
      // One-time migration: wipe any cached browser entries to start completely fresh
      const clearedFlag = localStorage.getItem('argo_erp_v2_all_cleared');
      if (clearedFlag !== 'true') {
        localStorage.removeItem('argo_erp_master_v1');
        localStorage.setItem('argo_erp_v2_all_cleared', 'true');
        return sanitizeERPData(initialERPData);
      }

      const saved = localStorage.getItem('argo_erp_master_v1');
      if (saved) return sanitizeERPData(JSON.parse(saved));
    } catch (e) { console.error('Error loading local state:', e); }
    return sanitizeERPData(initialERPData);
  });
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const isInitialMount = useRef(true);

  // Firestore Live Real-time Auto-Sync Listener (only runs for authenticated Google Accounts)
  useEffect(() => {
    if (!isAuthLoaded) return;

    const isRealAuth = !!currentUser;
    const isDemoBypass = !!sessionStorage.getItem('demo_bypass_user');

    if (!isRealAuth || isDemoBypass) {
      console.log('[AI Studio] Local Demo/Offline Mode detected. Bypassing Firestore database listener.');
      setIsDataLoaded(true);
      return;
    }

    const docRef = doc(db, 'erp', 'master_v1');
    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const remoteData = snapshot.data() as ERPState;
          // Ignore snapshot if it was triggered by local pending write
          if (!snapshot.metadata.hasPendingWrites) {
            setData(sanitizeERPData(remoteData));
            try {
              localStorage.setItem('argo_erp_master_v1', JSON.stringify(remoteData));
            } catch (e) {}
          }
        } else {
          // Initialize remote database on first connect
          const cleanInitial = JSON.parse(JSON.stringify(sanitizeERPData(initialERPData)));
          setDoc(docRef, cleanInitial, { merge: true }).catch((err) => {
            console.error('Failed to initialize remote schema:', err);
          });
        }
        setIsDataLoaded(true);
        setIsSyncing(false);
      },
      (error) => {
        console.warn('Firestore real-time sync listener error (running offline-capable):', error);
        setIsDataLoaded(true);
        setIsSyncing(false);
      }
    );
    return () => unsubscribe();
  }, [isAuthLoaded, currentUser]);

  // Auto-synchronous: automatically syncs every state change to Firestore and localStorage
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    try {
      localStorage.setItem('argo_erp_master_v1', JSON.stringify(data));
    } catch (e) {
      console.error('Error persisting state to localStorage:', e);
    }

    // Check if real authentication is loaded and active
    const isRealAuth = !!currentUser;
    const isDemoBypass = !!sessionStorage.getItem('demo_bypass_user');

    if (!isAuthLoaded || !isRealAuth || isDemoBypass) {
      // In Demo Bypass or unauthenticated state, skip remote writing to prevent write-permission errors
      return;
    }

    setIsSyncing(true);
    const syncTimeout = setTimeout(() => {
      try {
        const cleanData = JSON.parse(JSON.stringify(data));
        setDoc(doc(db, 'erp', 'master_v1'), cleanData, { merge: true })
          .then(() => {
            setIsSyncing(false);
          })
          .catch((err) => {
            console.error('Auto synchronous cloud sync error:', err);
            setIsSyncing(false);
          });
      } catch (err) {
        console.error('Auto sync serialization error:', err);
        setIsSyncing(false);
      }
    }, 400);

    return () => clearTimeout(syncTimeout);
  }, [data, isAuthLoaded, currentUser]);

  // Automated Daily Cloud Backup
  useEffect(() => {
    if (!isDataLoaded || !data.settings.firebaseBackupEnabled) return;

    const checkAndRunBackup = async () => {
      try {
        const lastBackupStr = data.settings.lastBackupDate;
        let shouldBackup = false;

        if (!lastBackupStr) {
          shouldBackup = true;
        } else {
          const lastBackup = new Date(lastBackupStr);
          const now = new Date();
          const diffHours = (now.getTime() - lastBackup.getTime()) / (1000 * 60 * 60);
          if (diffHours >= 24) {
            shouldBackup = true;
          }
        }

        if (shouldBackup) {
          console.log('Initiating automated ERP cloud backup...');
          const newDateStr = await performCloudBackup(data);
          console.log('Backup successful:', newDateStr);
          setData((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              lastBackupDate: newDateStr,
            },
          }));
        }
      } catch (err) {
        console.error('Automated backup failed:', err);
      }
    };

    checkAndRunBackup();
  }, [data.settings.firebaseBackupEnabled, data.settings.lastBackupDate, isDataLoaded, data]);

  // Apply Theme
  useEffect(() => {
    const theme = data.settings.syncThemeToCloud 
      ? (data.settings.theme || 'light') 
      : (localStorage.getItem('argo_local_theme') || data.settings.theme || 'light');
    const root = window.document.documentElement;
    
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'light') {
      root.classList.remove('dark');
    } else if (theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      if (systemTheme === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
  }, [data.settings.theme, data.settings.syncThemeToCloud]);

  const [activeTab, setActiveTab] = useState<string>('overview');
  const [ledgerInitialScope, setLedgerInitialScope] = useState<LedgerScope | undefined>(undefined);
  const [lang, setLangState] = useState<Language>(() => data.settings.language || getActiveLanguage() || 'gu');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [isBottomNavVisible, setIsBottomNavVisible] = useState<boolean>(true);
  const lastScrollTopRef = useRef<number>(0);

  const setLang = (newLang: Language) => {
    setLangState(newLang);
    setActiveLanguage(newLang);
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        language: newLang,
      },
    }));
  };

  useEffect(() => {
    if (data.settings.language && data.settings.language !== lang) {
      setLangState(data.settings.language);
      setActiveLanguage(data.settings.language);
    }
  }, [data.settings.language]);

  useEffect(() => {
    setActiveLanguage(lang);
  }, [lang]);

  // Reset navigation visibility on tab change
  useEffect(() => {
    setIsBottomNavVisible(true);
    lastScrollTopRef.current = 0;
  }, [activeTab]);

  const handleMainScroll = (e: React.UIEvent<HTMLElement>) => {
    const currentScrollTop = e.currentTarget.scrollTop;
    const delta = currentScrollTop - lastScrollTopRef.current;

    // When near top (first 40px), keep nav visible
    if (currentScrollTop < 40) {
      setIsBottomNavVisible(true);
    } else if (delta > 8) {
      // User scrolling DOWN -> hide nav to maximize view area
      setIsBottomNavVisible(false);
    } else if (delta < -8) {
      // User scrolling UP -> show nav for quick access
      setIsBottomNavVisible(true);
    }

    lastScrollTopRef.current = currentScrollTop;
  };

  // Modals state
  const [isBrandingModalOpen, setIsBrandingModalOpen] = useState<boolean>(false);
  const [isInvoicePrintOpen, setIsInvoicePrintOpen] = useState<boolean>(false);
  const [selectedInvoiceForPrint, setSelectedInvoiceForPrint] = useState<Invoice | null>(null);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);
  const [isQuickActionSheetOpen, setIsQuickActionSheetOpen] = useState<boolean>(false);
  const [pendingAction, setPendingAction] = useState<{ action: string; timestamp: number } | null>(null);

  const handleUniversalAction = (actionKey: string) => {
    setPendingAction({ action: actionKey, timestamp: Date.now() });
    if (
      actionKey === 'new_partnership_voucher' ||
      actionKey === '50_50_partnership' ||
      actionKey === 'partnership' ||
      actionKey === 'partnership_ledger'
    ) {
      setActiveTab('50_50_partnership');
    } else if (
      actionKey === 'new_voucher' ||
      actionKey === 'new_expense' ||
      actionKey === 'new_income'
    ) {
      setActiveTab('ledger');
    } else if (
      actionKey === 'new_hmr' ||
      actionKey === 'new_asset' ||
      actionKey === 'new_machine'
    ) {
      setActiveTab('fleet');
    } else if (actionKey === 'new_invoice' || actionKey === 'new_contract') {
      setActiveTab('contracts');
    } else if (actionKey === 'new_advance' || actionKey === 'new_staff') {
      setActiveTab('payroll');
    } else if (actionKey === 'vault') {
      setActiveTab('vault');
    } else {
      setActiveTab(actionKey);
    }
  };
   
  // Requirement 1 & 4 Modals
  const [selectedMachineForQr, setSelectedMachineForQr] = useState<MachineAsset | null>(null);
  const [selectedVoucherForReceipt, setSelectedVoucherForReceipt] = useState<LedgerTransaction | null>(null);

  // Compute live net profit for partner distribution with safe fallbacks
  const ledgerList = data.ledger || [];
  const totalIncome = ledgerList
    .filter((tx) => tx.type === 'INCOME')
    .reduce((sum, tx) => sum + (tx.amount || 0), 0);

  const totalExpense = ledgerList
    .filter((tx) => tx.type === 'EXPENSE')
    .reduce((sum, tx) => sum + (tx.amount || 0), 0);

  const netProfit = totalIncome - totalExpense;

  // Handlers for Ledger
  const handleAddTransaction = (newTx: LedgerTransaction) => {
    setData((prev) => ({
      ...prev,
      ledger: [newTx, ...prev.ledger],
    }));
  };

  const handleUpdateTransaction = (updatedTx: LedgerTransaction) => {
    setData((prev) => ({
      ...prev,
      ledger: prev.ledger.map((tx) => (tx.id === updatedTx.id ? updatedTx : tx)),
    }));
  };

  const handleDeleteTransaction = (id: string) => {
    setData((prev) => ({
      ...prev,
      ledger: prev.ledger.filter((tx) => tx.id !== id),
    }));
  };

  const handleToggleVerifyTransaction = (id: string) => {
    setData((prev) => ({
      ...prev,
      ledger: prev.ledger.map((tx) =>
        tx.id === id ? { ...tx, isVerified: !tx.isVerified } : tx
      ),
    }));
  };

  // Handlers for Fleet & HMR (Requirement 3 & 6: Universal Editable/Deletable)
  const handleAddMachine = (newMachine: MachineAsset) => {
    setData((prev) => ({
      ...prev,
      machines: [newMachine, ...prev.machines],
    }));
  };

  const handleUpdateMachine = (updatedMachine: MachineAsset) => {
    setData((prev) => ({
      ...prev,
      machines: prev.machines.map((m) => (m.id === updatedMachine.id ? updatedMachine : m)),
    }));
  };

  const handleDeleteMachine = (id: string) => {
    setData((prev) => ({
      ...prev,
      machines: prev.machines.filter((m) => m.id !== id),
    }));
  };

  const handleAddHmrLog = (newLog: HMRFuelLog) => {
    setData((prev) => {
      const updatedLogs = [newLog, ...prev.hmrLogs];
      let updatedLedger = prev.ledger;

      // Auto-post fuel cost to Ledger if fuel was pumped
      if (newLog.fuelTotalCost && newLog.fuelTotalCost > 0) {
        const targetMachine = prev.machines.find((m) => m.id === newLog.machineId);
        const fuelTx: LedgerTransaction = {
          id: `tx-fuel-${Date.now()}`,
          serialRef: `FUEL-${Date.now().toString().slice(-4)}`,
          date: newLog.date || new Date().toISOString().split('T')[0],
          type: 'EXPENSE',
          category: 'Diesel & Bulk Fuel',
          partyName: 'Highway Fuel Station / Bowser',
          machineId: newLog.machineId,
          amount: newLog.fuelTotalCost,
          paymentMode: 'Bank Transfer (NEFT/RTGS)',
          narration: `Diesel ${newLog.fuelFilledLiters}L filled for ${targetMachine?.code || 'Machine'} at ${newLog.siteName || 'Site'}. HMR: ${newLog.startHMR}-${newLog.endHMR}`,
          isVerified: true,
        };
        updatedLedger = [fuelTx, ...prev.ledger];
      }

      return {
        ...prev,
        hmrLogs: updatedLogs,
        ledger: updatedLedger,
      };
    });
  };

  const handleUpdateHmrLog = (updatedLog: HMRFuelLog) => {
    setData((prev) => ({
      ...prev,
      hmrLogs: prev.hmrLogs.map((l) => (l.id === updatedLog.id ? updatedLog : l)),
    }));
  };

  const handleDeleteHmrLog = (id: string) => {
    setData((prev) => ({
      ...prev,
      hmrLogs: prev.hmrLogs.filter((l) => l.id !== id),
    }));
  };

  // Handlers for Contracts & Invoices
  const handleAddContract = (newContract: RentalContract) => {
    setData((prev) => ({
      ...prev,
      contracts: [newContract, ...prev.contracts],
    }));
  };

  const handleUpdateContract = (updatedContract: RentalContract) => {
    setData((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) =>
        c.id === updatedContract.id ? updatedContract : c
      ),
    }));
  };

  const handleDeleteContract = (id: string) => {
    setData((prev) => ({
      ...prev,
      contracts: prev.contracts.filter((c) => c.id !== id),
    }));
  };

  const handleAddInvoice = (newInvoice: Invoice) => {
    setData((prev) => {
      const updatedInvoices = [newInvoice, ...prev.invoices];
      let updatedLedger = prev.ledger;

      const isPaid = newInvoice.status === 'paid' || newInvoice.status === 'PAID';
      const incAmount = isPaid ? newInvoice.totalAmount : (newInvoice.advanceAdjusted || 0);

      if (incAmount > 0) {
        const invTx: LedgerTransaction = {
          id: `tx-inv-${Date.now()}`,
          serialRef: `INV-${Date.now().toString().slice(-4)}`,
          date: newInvoice.date || new Date().toISOString().split('T')[0],
          type: 'INCOME',
          category: 'Client Rental Payment',
          partyName: newInvoice.clientName || 'Client Debtor',
          contractId: newInvoice.contractId,
          amount: incAmount,
          paymentMode: 'Bank Transfer (NEFT/RTGS)',
          referenceNo: newInvoice.invoiceNumber,
          narration: `Client rental receipt for Invoice #${newInvoice.invoiceNumber} (${newInvoice.machineCode || 'Asset'}).`,
          isVerified: true,
        };
        updatedLedger = [invTx, ...prev.ledger];
      }

      return {
        ...prev,
        invoices: updatedInvoices,
        ledger: updatedLedger,
      };
    });
  };

  const handleDeleteInvoice = (id: string) => {
    setData((prev) => ({
      ...prev,
      invoices: prev.invoices.filter((inv) => inv.id !== id),
    }));
  };

  const handleToggleInvoiceStatus = (id: string) => {
    setData((prev) => {
      let updatedLedger = prev.ledger;
      const updatedInvoices = prev.invoices.map((inv) => {
        if (inv.id === id) {
          const currentIsPaid = (inv.status || '').toUpperCase() === 'PAID';
          const newStatus: 'PAID' | 'UNPAID' = currentIsPaid ? 'UNPAID' : 'PAID';

          if (newStatus === 'PAID') {
            const receiptTx: LedgerTransaction = {
              id: `tx-inv-rcpt-${Date.now()}`,
              serialRef: `RCP-${Date.now().toString().slice(-4)}`,
              date: new Date().toISOString().split('T')[0],
              type: 'INCOME',
              category: 'Client Rental Payment',
              partyName: inv.clientName || inv.clientCompany || 'Client Debtor',
              contractId: inv.contractId,
              amount: inv.netPayable || inv.totalAmount,
              paymentMode: 'Bank Transfer (NEFT/RTGS)',
              referenceNo: inv.invoiceNumber,
              narration: `Full settlement receipt for Tax Invoice #${inv.invoiceNumber}.`,
              isVerified: true,
            };
            updatedLedger = [receiptTx, ...updatedLedger];
          }

          return { ...inv, status: newStatus };
        }
        return inv;
      });

      return {
        ...prev,
        invoices: updatedInvoices,
        ledger: updatedLedger,
      };
    });
  };

  // Handlers for Staff, Advances & Systematic Payroll
  const handleAddStaff = (newStaff: StaffMember) => {
    setData((prev) => ({
      ...prev,
      staff: [newStaff, ...prev.staff],
    }));
  };

  const handleUpdateStaff = (updatedStaff: StaffMember) => {
    setData((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === updatedStaff.id ? updatedStaff : s)),
    }));
  };

  const handleDeleteStaff = (id: string) => {
    setData((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== id),
    }));
  };

  const handleRecordAdvance = (
    staffId: string,
    advanceAmount: number,
    advanceObj?: any
  ) => {
    setData((prev) => {
      const target = prev.staff.find((s) => s.id === staffId);
      const staffName = target?.name || 'Staff Member';
      const nextVoucher = advanceObj?.voucherNumber || `ADV-${Date.now().toString().slice(-4)}`;

      const newAdvanceItem = advanceObj || {
        id: `adv-${Date.now()}`,
        voucherNumber: nextVoucher,
        staffId,
        staffName,
        date: new Date().toISOString().split('T')[0],
        amount: advanceAmount,
        paymentMode: 'Cash',
        reason: 'Staff cash advance loan',
        isDeducted: false,
        status: 'PENDING',
        recoveredAmount: 0,
        notes: `Cash advance disbursed to ${staffName}.`,
      };

      const updatedStaff = prev.staff.map((s) =>
        s.id === staffId
          ? {
              ...s,
              pendingAdvanceDeduction: (s.pendingAdvanceDeduction || 0) + advanceAmount,
              totalAdvancesGiven: (s.totalAdvancesGiven || 0) + advanceAmount,
            }
          : s
      );

      const advTx: LedgerTransaction = {
        id: `tx-adv-${Date.now()}`,
        serialRef: nextVoucher,
        date: newAdvanceItem.date || new Date().toISOString().split('T')[0],
        type: 'EXPENSE',
        category: 'Operator & Driver Wages',
        partyName: `${staffName} (Advance Cash)`,
        partyType: 'staff',
        partyId: staffId,
        amount: advanceAmount,
        paymentMode: (newAdvanceItem.paymentMode as any) || 'Cash',
        narration: `Advance cash loan disbursed to ${staffName} (${newAdvanceItem.reason || 'Personal loan'}).`,
        isVerified: true,
      };

      return {
        ...prev,
        advances: [newAdvanceItem, ...(prev.advances || [])],
        staff: updatedStaff,
        ledger: [advTx, ...prev.ledger],
      };
    });
  };

  const handleDeleteAdvance = (id: string) => {
    setData((prev) => {
      const targetAdv = (prev.advances || []).find((a) => a.id === id);
      if (!targetAdv) return prev;

      const updatedStaff = prev.staff.map((s) => {
        if (s.id === targetAdv.staffId && !targetAdv.isDeducted && targetAdv.status !== 'RECOVERED') {
          return {
            ...s,
            pendingAdvanceDeduction: Math.max(0, (s.pendingAdvanceDeduction || 0) - targetAdv.amount),
          };
        }
        return s;
      });

      return {
        ...prev,
        advances: (prev.advances || []).filter((a) => a.id !== id),
        staff: updatedStaff,
      };
    });
  };

  const handleToggleAdvanceStatus = (id: string) => {
    setData((prev) => {
      const updatedAdvances = (prev.advances || []).map((a) => {
        if (a.id === id) {
          const isCurrentlyRecovered = a.isDeducted || a.status === 'RECOVERED';
          return {
            ...a,
            isDeducted: !isCurrentlyRecovered,
            status: (!isCurrentlyRecovered ? 'RECOVERED' : 'PENDING') as 'RECOVERED' | 'PENDING',
            recoveredAmount: !isCurrentlyRecovered ? a.amount : 0,
          };
        }
        return a;
      });

      return {
        ...prev,
        advances: updatedAdvances,
      };
    });
  };

  const handleSavePayrollRecord = (record: any, advanceDeductionAmount: number) => {
    setData((prev) => {
      const existingIdx = (prev.payroll || []).findIndex((p) => p.id === record.id);
      let updatedPayroll = [...(prev.payroll || [])];

      if (existingIdx >= 0) {
        updatedPayroll[existingIdx] = record;
      } else {
        updatedPayroll = [record, ...updatedPayroll];
      }

      let updatedStaff = prev.staff;
      let updatedAdvances = prev.advances || [];

      if (advanceDeductionAmount > 0) {
        updatedStaff = prev.staff.map((s) => {
          if (s.id === record.staffId) {
            return {
              ...s,
              pendingAdvanceDeduction: Math.max(
                0,
                (s.pendingAdvanceDeduction || 0) - advanceDeductionAmount
              ),
              totalAdvancesRecovered: (s.totalAdvancesRecovered || 0) + advanceDeductionAmount,
            };
          }
          return s;
        });

        let remainingToDeduct = advanceDeductionAmount;
        updatedAdvances = updatedAdvances.map((adv) => {
          if (adv.staffId === record.staffId && !adv.isDeducted && adv.status !== 'RECOVERED' && remainingToDeduct > 0) {
            const deductionHere = Math.min(adv.amount, remainingToDeduct);
            remainingToDeduct -= deductionHere;
            return {
              ...adv,
              isDeducted: true,
              status: 'RECOVERED' as const,
              recoveredAmount: (adv.recoveredAmount || 0) + deductionHere,
              deductedInMonth: record.month,
            };
          }
          return adv;
        });
      }

      let updatedLedger = prev.ledger;
      const txId = `tx-pay-${record.id}`;
      const existingTxIdx = updatedLedger.findIndex((tx) => tx.id === txId);

      if (record.approvalStatus === 'APPROVED' && record.paymentStatus === 'PAID') {
        const payTx: LedgerTransaction = {
          id: txId,
          serialRef: record.slipNumber || `PAY-${Date.now().toString().slice(-4)}`,
          date: record.paymentDate || new Date().toISOString().split('T')[0],
          type: 'EXPENSE',
          category: 'Operator & Driver Wages',
          partyName: `${record.staffName} (Salary ${record.salaryPeriod || record.month})`,
          partyType: 'staff',
          partyId: record.staffId,
          amount: record.netSalaryPaid,
          paymentMode: (record.paymentMode as any) || 'Bank Transfer (NEFT/RTGS)',
          referenceNo: record.paymentRef || record.slipNumber,
          narration: `Monthly net wage settlement for ${record.staffName} (${record.salaryPeriod || record.month}). Gross: ₹${(record.grossSalary || record.baseSalary).toLocaleString()}, Advance Deducted: ₹${(record.advanceDeducted || 0).toLocaleString()}.`,
          isVerified: true,
          voucherUrl: record.voucherUrl,
          voucherName: record.voucherName,
          voucherType: record.voucherType,
          voucherSize: record.voucherSize,
        };
        
        if (existingTxIdx >= 0) {
          updatedLedger[existingTxIdx] = payTx;
        } else {
          updatedLedger = [payTx, ...updatedLedger];
        }
      } else {
        if (existingTxIdx >= 0) {
          updatedLedger.splice(existingTxIdx, 1);
        }
      }

      return {
        ...prev,
        payroll: updatedPayroll,
        staff: updatedStaff,
        advances: updatedAdvances,
        ledger: updatedLedger,
      };
    });
  };

  const handleBatchGeneratePayroll = (month: string) => {
    setData((prev) => {
      const activeStaffList = prev.staff.filter((s) => s.status === 'active');
      const monthDate = new Date(`${month}-01`);
      const periodLabel = isNaN(monthDate.getTime())
        ? month
        : monthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

      let currentPayroll = [...(prev.payroll || [])];
      let currentStaff = [...prev.staff];
      let currentAdvances = [...(prev.advances || [])];
      let currentLedger = [...prev.ledger];

      activeStaffList.forEach((st) => {
        const alreadyExists = currentPayroll.some(
          (p) => p.staffId === st.id && p.month === month
        );
        if (alreadyExists) return;

        const totalDays = 30;
        const presentDays = 28;
        const dailyRate = Math.round((st.monthlyBaseSalary / totalDays) * 100) / 100;
        const earnedBasicWage = Math.round(dailyRate * presentDays);
        const overtimeHours = st.role === 'ARGO Operator' ? 24 : 16;
        const otRate = st.overtimeHourlyRate || st.dailyOvertimeRate || 150;
        const overtimePay = overtimeHours * otRate;
        const foodBatta = presentDays * 50;
        const bonus = 500;
        const grossSalary = earnedBasicWage + overtimePay + foodBatta + bonus;

        const advanceDeduct = Math.min(st.pendingAdvanceDeduction || 0, 4000);
        const netSalaryPaid = Math.max(0, grossSalary - advanceDeduct);

        const slipNumber = `SLIP-${month.replace('-', '')}-${st.id.slice(-3)}`;

        const newRecord: any = {
          id: `pay-${month}-${st.id}-${Date.now().toString().slice(-4)}`,
          slipNumber,
          staffId: st.id,
          staffName: st.name,
          staffRole: st.role,
          month,
          salaryPeriod: periodLabel,
          baseSalary: st.monthlyBaseSalary,
          dailyRate,
          totalDaysInMonth: totalDays,
          presentDays,
          absentDays: totalDays - presentDays,
          earnedBasicWage,
          overtimeHours,
          overtimeHourlyRate: otRate,
          overtimePay,
          foodBattaAllowance: foodBatta,
          specialAllowance: 0,
          bonusAmount: bonus,
          grossSalary,
          advanceDeducted: advanceDeduct,
          otherDeductions: 0,
          totalDeductions: advanceDeduct,
          netSalaryPaid,
          approvalStatus: 'DRAFT',
          paymentStatus: 'PENDING',
          paymentDate: new Date().toISOString().split('T')[0],
          paymentMode: 'Bank Transfer (NEFT/RTGS)',
          paymentRef: `NEFT-BATCH-${st.id.slice(-3)}`,
          bankAccountNo: st.bankAccountNo,
          bankIfsc: st.bankIfsc,
          bankName: st.bankName,
          remarks: `Systematic batch payroll computed for ${periodLabel}.`,
        };

        currentPayroll.unshift(newRecord);

        if (advanceDeduct > 0) {
          const staffIdx = currentStaff.findIndex((s) => s.id === st.id);
          if (staffIdx >= 0) {
            currentStaff[staffIdx] = {
              ...currentStaff[staffIdx],
              pendingAdvanceDeduction: Math.max(
                0,
                (currentStaff[staffIdx].pendingAdvanceDeduction || 0) - advanceDeduct
              ),
              totalAdvancesRecovered:
                (currentStaff[staffIdx].totalAdvancesRecovered || 0) + advanceDeduct,
            };
          }

          let remToDeduct = advanceDeduct;
          currentAdvances = currentAdvances.map((adv) => {
            if (adv.staffId === st.id && !adv.isDeducted && adv.status !== 'RECOVERED' && remToDeduct > 0) {
              const ded = Math.min(adv.amount, remToDeduct);
              remToDeduct -= ded;
              return {
                ...adv,
                isDeducted: true,
                status: 'RECOVERED' as const,
                recoveredAmount: (adv.recoveredAmount || 0) + ded,
                deductedInMonth: month,
              };
            }
            return adv;
          });
        }

      });

      return {
        ...prev,
        payroll: currentPayroll,
        staff: currentStaff,
        advances: currentAdvances,
        ledger: currentLedger,
      };
    });
  };

  const handleTogglePayrollStatus = (id: string) => {
    setData((prev) => {
      const payroll = [...(prev.payroll || [])];
      let updatedLedger = [...prev.ledger];
      
      const recordIdx = payroll.findIndex(p => p.id === id);
      if (recordIdx >= 0) {
        const p = payroll[recordIdx];
        const newStatus = p.paymentStatus === 'PAID' ? 'PENDING' : 'PAID';
        const updatedRecord = {
          ...p,
          paymentStatus: newStatus as 'PAID' | 'PENDING',
          paymentDate: newStatus === 'PAID' ? new Date().toISOString().split('T')[0] : undefined,
        };
        payroll[recordIdx] = updatedRecord;

        const txId = `tx-pay-${p.id}`;
        const existingTxIdx = updatedLedger.findIndex((tx) => tx.id === txId);

        if (updatedRecord.approvalStatus === 'APPROVED' && updatedRecord.paymentStatus === 'PAID') {
          const payTx: LedgerTransaction = {
            id: txId,
            serialRef: updatedRecord.slipNumber || `PAY-${Date.now().toString().slice(-4)}`,
            date: updatedRecord.paymentDate || new Date().toISOString().split('T')[0],
            type: 'EXPENSE',
            category: 'Operator & Driver Wages',
            partyName: `${updatedRecord.staffName} (Salary ${updatedRecord.salaryPeriod || updatedRecord.month})`,
            partyType: 'staff',
            partyId: updatedRecord.staffId,
            amount: updatedRecord.netSalaryPaid,
            paymentMode: (updatedRecord.paymentMode as any) || 'Bank Transfer (NEFT/RTGS)',
            referenceNo: updatedRecord.paymentRef || updatedRecord.slipNumber,
            narration: `Monthly net wage settlement for ${updatedRecord.staffName} (${updatedRecord.salaryPeriod || updatedRecord.month}).`,
            isVerified: true,
          };
          if (existingTxIdx >= 0) {
            updatedLedger[existingTxIdx] = { ...updatedLedger[existingTxIdx], ...payTx };
          } else {
            updatedLedger = [payTx, ...updatedLedger];
          }
        } else {
          if (existingTxIdx >= 0) {
            updatedLedger.splice(existingTxIdx, 1);
          }
        }
      }

      return {
        ...prev,
        payroll,
        ledger: updatedLedger
      };
    });
  };

  const handleTogglePayrollApproval = (id: string) => {
    setData((prev) => {
      const payroll = [...(prev.payroll || [])];
      let updatedLedger = [...prev.ledger];
      
      const recordIdx = payroll.findIndex(p => p.id === id);
      if (recordIdx >= 0) {
        const p = payroll[recordIdx];
        const newApprovalStatus = p.approvalStatus === 'APPROVED' ? 'DRAFT' : 'APPROVED';
        const updatedRecord = {
          ...p,
          approvalStatus: newApprovalStatus as 'DRAFT' | 'APPROVED',
        };
        payroll[recordIdx] = updatedRecord;

        const txId = `tx-pay-${p.id}`;
        const existingTxIdx = updatedLedger.findIndex((tx) => tx.id === txId);

        if (updatedRecord.approvalStatus === 'APPROVED' && updatedRecord.paymentStatus === 'PAID') {
          const payTx: LedgerTransaction = {
            id: txId,
            serialRef: updatedRecord.slipNumber || `PAY-${Date.now().toString().slice(-4)}`,
            date: updatedRecord.paymentDate || new Date().toISOString().split('T')[0],
            type: 'EXPENSE',
            category: 'Operator & Driver Wages',
            partyName: `${updatedRecord.staffName} (Salary ${updatedRecord.salaryPeriod || updatedRecord.month})`,
            partyType: 'staff',
            partyId: updatedRecord.staffId,
            amount: updatedRecord.netSalaryPaid,
            paymentMode: (updatedRecord.paymentMode as any) || 'Bank Transfer (NEFT/RTGS)',
            referenceNo: updatedRecord.paymentRef || updatedRecord.slipNumber,
            narration: `Monthly net wage settlement for ${updatedRecord.staffName} (${updatedRecord.salaryPeriod || updatedRecord.month}).`,
            isVerified: true,
          };
          if (existingTxIdx >= 0) {
            updatedLedger[existingTxIdx] = { ...updatedLedger[existingTxIdx], ...payTx };
          } else {
            updatedLedger = [payTx, ...updatedLedger];
          }
        } else {
          if (existingTxIdx >= 0) {
            updatedLedger.splice(existingTxIdx, 1);
          }
        }
      }

      return {
        ...prev,
        payroll,
        ledger: updatedLedger
      };
    });
  };

  const handleDeletePayrollRecord = (id: string) => {
    setData((prev) => ({
      ...prev,
      payroll: (prev.payroll || []).filter((p) => p.id !== id),
    }));
  };

  // Handlers for Loans, EMIs & Equity
  const handleAddLoan = (newLoan: AssetLoan) => {
    setData((prev) => ({
      ...prev,
      loans: [newLoan, ...prev.loans],
    }));
  };

  const handleUpdateLoan = (updatedLoan: AssetLoan) => {
    setData((prev) => ({
      ...prev,
      loans: prev.loans.map((l) => (l.id === updatedLoan.id ? updatedLoan : l)),
    }));
  };

  const handleDeleteLoan = (id: string) => {
    setData((prev) => ({
      ...prev,
      loans: prev.loans.filter((l) => l.id !== id),
    }));
  };

  const handleAddPartner = (newPartner: PartnerEquity) => {
    setData((prev) => ({
      ...prev,
      partners: [newPartner, ...prev.partners],
    }));
  };

  const handleDeletePartner = (id: string) => {
    setData((prev) => ({
      ...prev,
      partners: prev.partners.filter((p) => p.id !== id),
    }));
  };

  // Record an EMI Payment (can be DRAFT or APPROVED)
  const handleRecordEmiPayment = (payment: EmiPaymentRecord, loanId: string) => {
    setData((prev) => {
      const targetLoan = prev.loans.find((l) => l.id === loanId);
      const isDraft = payment.status === 'DRAFT';

      let updatedLoans = prev.loans;
      let updatedLedger = prev.ledger;

      if (!isDraft) {
        // If approved/posted directly:
        const emiAmt = Number(payment.amount) || 0;
        const currentPaid = targetLoan?.paidEmisCount || targetLoan?.totalPaidEmis || 0;
        const updatedPaidCount = currentPaid + 1;
        const currentBal = targetLoan?.remainingBalance ?? (targetLoan?.principalAmount || 0);
        const updatedBalance = Math.max(0, currentBal - emiAmt);

        const nextDue = new Date(targetLoan?.nextEmiDueDate || '2026-09-05');
        nextDue.setMonth(nextDue.getMonth() + 1);

        updatedLoans = prev.loans.map((l) =>
          l.id === loanId
            ? {
                ...l,
                paidEmisCount: updatedPaidCount,
                remainingBalance: updatedBalance,
                nextEmiDueDate: nextDue.toISOString().split('T')[0],
                status: updatedBalance <= 0 ? ('closed' as const) : ('active' as const),
              }
            : l
        );

        const emiTx: LedgerTransaction = {
          id: `tx-emi-${payment.id}`,
          serialRef: payment.voucherNo || payment.voucherNumber || `EMI-${Date.now().toString().slice(-4)}`,
          date: payment.date || payment.paymentDate || new Date().toISOString().split('T')[0],
          type: 'EXPENSE',
          category: 'Asset Loan EMI',
          partyName: `${targetLoan?.financerName || 'Financier'} (Loan A/c ${targetLoan?.loanAccountNo})`,
          machineId: targetLoan?.machineId,
          amount: emiAmt,
          paymentMode: (payment.paymentMode as any) || 'Bank Transfer (NEFT/RTGS)',
          referenceNo: payment.bankRef || payment.referenceNo,
          narration: `Asset EMI installment (#${updatedPaidCount}) paid for ${targetLoan?.machineCode || 'Asset'}. Principal: ₹${(payment.principalComponent || payment.principalPortion || 0).toLocaleString()}, Interest: ₹${(payment.interestComponent || payment.interestPortion || 0).toLocaleString()}.${payment.remarks ? ' ' + payment.remarks : ''}`,
          isVerified: true,
          voucherUrl: payment.voucherUrl,
          voucherName: payment.voucherName,
          voucherType: payment.voucherType,
          voucherSize: payment.voucherSize,
        };

        updatedLedger = [emiTx, ...prev.ledger];
      }

      return {
        ...prev,
        loans: updatedLoans,
        emiHistory: [payment, ...(prev.emiHistory || [])],
        ledger: updatedLedger,
      };
    });
  };

  // Update a Draft EMI Payment (or edit existing payment details and attached receipts)
  const handleUpdateEmiPayment = (updatedPayment: EmiPaymentRecord) => {
    setData((prev) => {
      const updatedHistory = (prev.emiHistory || []).map((p) =>
        p.id === updatedPayment.id ? updatedPayment : p
      );

      let updatedLedger = prev.ledger;
      const txId = `tx-emi-${updatedPayment.id}`;
      const existingTxIdx = updatedLedger.findIndex(
        (tx) => tx.id === txId || tx.serialRef === updatedPayment.voucherNumber
      );

      if (existingTxIdx >= 0) {
        updatedLedger = [...prev.ledger];
        updatedLedger[existingTxIdx] = {
          ...updatedLedger[existingTxIdx],
          amount: updatedPayment.amount,
          date: updatedPayment.paymentDate || updatedPayment.date || updatedLedger[existingTxIdx].date,
          paymentMode: (updatedPayment.paymentMode as any) || updatedLedger[existingTxIdx].paymentMode,
          referenceNo: updatedPayment.referenceNo || updatedPayment.bankRef,
          narration: updatedPayment.remarks || updatedLedger[existingTxIdx].narration,
          voucherUrl: updatedPayment.voucherUrl || updatedLedger[existingTxIdx].voucherUrl,
          voucherName: updatedPayment.voucherName || updatedLedger[existingTxIdx].voucherName,
          voucherType: updatedPayment.voucherType || updatedLedger[existingTxIdx].voucherType,
          voucherSize: updatedPayment.voucherSize || updatedLedger[existingTxIdx].voucherSize,
        };
      }

      return {
        ...prev,
        emiHistory: updatedHistory,
        ledger: updatedLedger,
      };
    });
  };

  // Approve a Draft EMI Payment: updates loan balance, increments paid count, and posts to ledger
  const handleApproveEmiPayment = (paymentId: string) => {
    setData((prev) => {
      const targetPayment = (prev.emiHistory || []).find((p) => p.id === paymentId);
      if (!targetPayment) return prev;

      const targetLoan = prev.loans.find((l) => l.id === targetPayment.loanId);
      const emiAmt = Number(targetPayment.amount) || 0;
      const currentPaid = targetLoan?.paidEmisCount || targetLoan?.totalPaidEmis || 0;
      const updatedPaidCount = currentPaid + 1;
      const currentBal = targetLoan?.remainingBalance ?? (targetLoan?.principalAmount || 0);
      const updatedBalance = Math.max(0, currentBal - emiAmt);

      const nextDue = new Date(targetLoan?.nextEmiDueDate || '2026-09-05');
      nextDue.setMonth(nextDue.getMonth() + 1);

      const approvedPayment: EmiPaymentRecord = {
        ...targetPayment,
        status: 'APPROVED',
        installmentNo: updatedPaidCount,
        remainingLoanBalance: updatedBalance,
      };

      const updatedLoans = prev.loans.map((l) =>
        l.id === targetPayment.loanId
          ? {
              ...l,
              paidEmisCount: updatedPaidCount,
              remainingBalance: updatedBalance,
              nextEmiDueDate: nextDue.toISOString().split('T')[0],
              status: updatedBalance <= 0 ? ('closed' as const) : ('active' as const),
            }
          : l
      );

      const updatedHistory = (prev.emiHistory || []).map((p) =>
        p.id === paymentId ? approvedPayment : p
      );

      const emiTx: LedgerTransaction = {
        id: `tx-emi-${approvedPayment.id}`,
        serialRef: approvedPayment.voucherNo || approvedPayment.voucherNumber || `EMI-${Date.now().toString().slice(-4)}`,
        date: approvedPayment.date || approvedPayment.paymentDate || new Date().toISOString().split('T')[0],
        type: 'EXPENSE',
        category: 'Asset Loan EMI',
        partyName: `${targetLoan?.financerName || 'Financier'} (Loan A/c ${targetLoan?.loanAccountNo})`,
        machineId: targetLoan?.machineId,
        amount: emiAmt,
        paymentMode: (approvedPayment.paymentMode as any) || 'Bank Transfer (NEFT/RTGS)',
        referenceNo: approvedPayment.bankRef || approvedPayment.referenceNo,
        narration: `Asset EMI installment (#${updatedPaidCount}) approved for ${targetLoan?.machineCode || 'Asset'}. Principal: ₹${(approvedPayment.principalComponent || approvedPayment.principalPortion || 0).toLocaleString()}, Interest: ₹${(approvedPayment.interestComponent || approvedPayment.interestPortion || 0).toLocaleString()}.${approvedPayment.remarks ? ' ' + approvedPayment.remarks : ''}`,
        isVerified: true,
        voucherUrl: approvedPayment.voucherUrl,
        voucherName: approvedPayment.voucherName,
        voucherType: approvedPayment.voucherType,
        voucherSize: approvedPayment.voucherSize,
      };

      return {
        ...prev,
        loans: updatedLoans,
        emiHistory: updatedHistory,
        ledger: [emiTx, ...prev.ledger],
      };
    });
  };

  // Delete an EMI entry: AUTOMATICALLY reverts outstanding balance to previous status and updates ledger
  const handleDeleteEmiPayment = (paymentId: string) => {
    setData((prev) => {
      const targetPayment = (prev.emiHistory || []).find((p) => p.id === paymentId);
      if (!targetPayment) return prev;

      let updatedLoans = prev.loans;
      let updatedLedger = prev.ledger;

      // If the payment was approved, it had reduced the loan balance and posted to ledger. Revert both!
      if (targetPayment.status !== 'DRAFT') {
        const emiAmt = Number(targetPayment.amount) || 0;

        updatedLoans = prev.loans.map((l) => {
          if (l.id === targetPayment.loanId) {
            const currentBal = l.remainingBalance ?? 0;
            const revertedBalance = currentBal + emiAmt;
            const currentPaid = l.paidEmisCount || l.totalPaidEmis || 0;
            const revertedPaid = Math.max(0, currentPaid - 1);

            return {
              ...l,
              paidEmisCount: revertedPaid,
              remainingBalance: revertedBalance,
              status: 'active' as const, // Revert status back to active
            };
          }
          return l;
        });

        // Revert ledger: remove the corresponding transaction
        const txId = `tx-emi-${targetPayment.id}`;
        const voucherNum = targetPayment.voucherNumber || targetPayment.voucherNo;

        updatedLedger = prev.ledger.filter((tx) => {
          if (tx.id === txId) return false;
          if (voucherNum && tx.serialRef === voucherNum) return false;
          return true;
        });
      }

      const updatedHistory = (prev.emiHistory || []).filter((p) => p.id !== paymentId);

      return {
        ...prev,
        loans: updatedLoans,
        emiHistory: updatedHistory,
        ledger: updatedLedger,
      };
    });
  };

  const handleRecordPartnerDraw = (partnerId: string, amount: number) => {
    setData((prev) => {
      const targetPartner = prev.partners.find((p) => p.id === partnerId);
      if (!targetPartner) return prev;

      const updatedPartners = prev.partners.map((p) =>
        p.id === partnerId
          ? {
              ...p,
              totalDrawsTaken: (p.totalDrawsTaken || 0) + amount,
            }
          : p
      );

      const drawTx: LedgerTransaction = {
        id: `tx-draw-${Date.now()}`,
        serialRef: `DRW-${Date.now().toString().slice(-4)}`,
        date: new Date().toISOString().split('T')[0],
        type: 'PARTNER_DRAW',
        category: 'Partner Dividend',
        partyName: targetPartner.partnerName || targetPartner.name || 'Partner',
        amount: amount,
        paymentMode: 'Bank Transfer (NEFT/RTGS)',
        narration: `Partner capital/profit drawing withdrawal`,
        isVerified: true,
      };

      return {
        ...prev,
        partners: updatedPartners,
        ledger: [drawTx, ...prev.ledger],
      };
    });
  };

  // Handlers for Partner Maintenance & Itemized Split-Payment Settlements
  const handleAddPartnerMaintenanceExpense = (expense: PartnerMaintenanceExpense) => {
    setData((prev) => {
      const updatedExpenses = [expense, ...(prev.partnerMaintenanceExpenses || [])];

      const maintenanceTx: LedgerTransaction = {
        id: `tx-pmx-${expense.id}`,
        serialRef: expense.voucherNumber,
        date: expense.date,
        type: 'EXPENSE',
        category: 'Machinery Maintenance & Spares',
        partyName: `${expense.vendorName || 'Central Workshop'} (${expense.machineCode})`,
        machineId: expense.machineId,
        amount: expense.grandTotal,
        paymentMode: (expense.vendorPaymentMethod as any) || 'Bank Transfer (NEFT/RTGS)',
        referenceNo: expense.vendorPaymentRef,
        narration: `Partner Shared Maintenance (${expense.category}): ${expense.description}. Total Parts: ₹${expense.totalPartsCost.toLocaleString()}, Labor: ₹${expense.totalLaborCost.toLocaleString()}. Partner splits: ${expense.splits.map((s) => `${s.partnerName}: ₹${s.allocatedAmount.toLocaleString()}`).join(', ')}`,
        isVerified: true,
        voucherUrl: expense.voucherUrl,
        voucherName: expense.voucherName,
        voucherType: expense.voucherType,
        voucherSize: expense.voucherSize,
      };

      return {
        ...prev,
        partnerMaintenanceExpenses: updatedExpenses,
        ledger: [maintenanceTx, ...prev.ledger],
      };
    });
  };

  const handleUpdatePartnerMaintenanceExpense = (updatedExpense: PartnerMaintenanceExpense) => {
    setData((prev) => {
      const updatedExpenses = (prev.partnerMaintenanceExpenses || []).map((exp) =>
        exp.id === updatedExpense.id ? updatedExpense : exp
      );

      const txId = `tx-pmx-${updatedExpense.id}`;
      let updatedLedger = prev.ledger;
      const txIdx = updatedLedger.findIndex(
        (t) => t.id === txId || t.serialRef === updatedExpense.voucherNumber
      );
      if (txIdx >= 0) {
        updatedLedger = [...prev.ledger];
        updatedLedger[txIdx] = {
          ...updatedLedger[txIdx],
          date: updatedExpense.date,
          amount: updatedExpense.grandTotal,
          partyName: `${updatedExpense.vendorName || 'Central Workshop'} (${updatedExpense.machineCode})`,
          machineId: updatedExpense.machineId,
          paymentMode: (updatedExpense.vendorPaymentMethod as any) || updatedLedger[txIdx].paymentMode,
          referenceNo: updatedExpense.vendorPaymentRef || updatedLedger[txIdx].referenceNo,
          narration: `Partner Shared Maintenance (${updatedExpense.category}): ${updatedExpense.description}. Total Parts: ₹${updatedExpense.totalPartsCost.toLocaleString()}, Labor: ₹${updatedExpense.totalLaborCost.toLocaleString()}. Partner splits: ${updatedExpense.splits.map((s) => `${s.partnerName}: ₹${s.allocatedAmount.toLocaleString()}`).join(', ')}`,
          voucherUrl: updatedExpense.voucherUrl || updatedLedger[txIdx].voucherUrl,
          voucherName: updatedExpense.voucherName || updatedLedger[txIdx].voucherName,
          voucherType: updatedExpense.voucherType || updatedLedger[txIdx].voucherType,
          voucherSize: updatedExpense.voucherSize || updatedLedger[txIdx].voucherSize,
        };
      }

      return {
        ...prev,
        partnerMaintenanceExpenses: updatedExpenses,
        ledger: updatedLedger,
      };
    });
  };

  const handleDeletePartnerMaintenanceExpense = (id: string) => {
    setData((prev) => {
      const target = (prev.partnerMaintenanceExpenses || []).find((e) => e.id === id);
      const updatedExpenses = (prev.partnerMaintenanceExpenses || []).filter((e) => e.id !== id);
      const txId = `tx-pmx-${id}`;
      const voucherNum = target?.voucherNumber;

      const updatedLedger = prev.ledger.filter((t) => {
        if (t.id === txId) return false;
        if (voucherNum && t.serialRef === voucherNum) return false;
        return true;
      });

      return {
        ...prev,
        partnerMaintenanceExpenses: updatedExpenses,
        ledger: updatedLedger,
      };
    });
  };

  const handleSettlePartnerSplit = (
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
  ) => {
    setData((prev) => {
      const targetExp = (prev.partnerMaintenanceExpenses || []).find((e) => e.id === expenseId);
      const targetSplit = (targetExp?.splits || []).find((s) => s.id === splitId);
      const prevSettled = targetSplit?.settledAmount || 0;
      const incrementalPayment =
        settlementData.paymentAmount && settlementData.paymentAmount > 0
          ? settlementData.paymentAmount
          : Math.max(0, settlementData.settledAmount - prevSettled) || settlementData.settledAmount;

      const newSettlementLog: PartnerSettlementPayment = {
        id: `settle-pay-${Date.now()}`,
        expenseId,
        splitId,
        date: settlementData.settlementDate,
        amount: incrementalPayment,
        paidByPartnerId: targetSplit?.partnerId || targetExp?.dueFromPartnerId || '',
        paidByPartnerName: targetSplit?.partnerName || targetExp?.dueFromPartnerName || 'Partner B',
        receivedByPartnerId: targetExp?.fundedByPartnerId || '',
        receivedByPartnerName: targetExp?.fundedByPartnerName || 'Partner A',
        paymentMethod: (settlementData.paymentMethod as any) || 'UPI',
        referenceNo: settlementData.referenceNo,
        receiptUrl: settlementData.receiptUrl,
        receiptName: settlementData.receiptName,
        receiptType: settlementData.receiptType,
        receiptSize: settlementData.receiptSize,
        notes: settlementData.notes,
        createdAt: new Date().toISOString(),
      };

      const updatedExpenses = (prev.partnerMaintenanceExpenses || []).map((exp) => {
        if (exp.id !== expenseId) return exp;
        const updatedSplits = (exp.splits || []).map((split) => {
          if (split.id !== splitId) return split;
          const newSettled = settlementData.settledAmount;
          let newStatus: 'PENDING' | 'PARTIAL' | 'SETTLED' = 'PENDING';
          if (newSettled >= (split.allocatedAmount || 0)) newStatus = 'SETTLED';
          else if (newSettled > 0) newStatus = 'PARTIAL';

          return {
            ...split,
            settledAmount: newSettled,
            settlementDate: settlementData.settlementDate,
            paymentMethod: settlementData.paymentMethod as any,
            referenceNo: settlementData.referenceNo,
            receiptUrl: settlementData.receiptUrl,
            receiptName: settlementData.receiptName,
            receiptType: settlementData.receiptType,
            receiptSize: settlementData.receiptSize,
            notes: settlementData.notes,
            settlementStatus: newStatus,
          };
        });

        const totalSettled = updatedSplits.reduce((sum, s) => sum + (s.settledAmount || 0), 0);
        const remaining = Math.max(0, exp.grandTotal - totalSettled);
        let overallStatus: 'PENDING' | 'PARTIAL' | 'SETTLED' = 'PENDING';
        if (totalSettled >= exp.grandTotal && exp.grandTotal > 0) overallStatus = 'SETTLED';
        else if (totalSettled > 0) overallStatus = 'PARTIAL';

        const otherSplit = updatedSplits.find((s) => s.partnerId !== exp.fundedByPartnerId);
        const amountOwed = otherSplit ? Math.max(0, otherSplit.allocatedAmount - otherSplit.settledAmount) : 0;
        const existingHistory = exp.settlementHistory || [];

        return {
          ...exp,
          splits: updatedSplits,
          totalSettledAmount: totalSettled,
          remainingPendingAmount: remaining,
          overallSettlementStatus: overallStatus,
          amountOwed,
          settlementHistory: [newSettlementLog, ...existingHistory],
        };
      });

      // Record a Ledger Transaction for the settlement payment (Inflow/Contribution)
      const settlementTx: LedgerTransaction = {
        id: `tx-psettle-${splitId}-${Date.now()}`,
        serialRef: `SETTLE-${targetExp?.voucherNumber || '00'}`,
        date: settlementData.settlementDate,
        type: 'INCOME',
        category: 'Partner Dividend',
        partyName: `${targetSplit?.partnerName || 'Partner B'} → ${targetExp?.fundedByPartnerName || 'Partner A'}`,
        partyType: 'partner',
        partyId: targetSplit?.partnerId,
        amount: incrementalPayment,
        paymentMode: (settlementData.paymentMethod as any) || 'UPI',
        referenceNo: settlementData.referenceNo,
        narration: `Partner Settlement: ${targetSplit?.partnerName || 'Partner B'} paid ${targetExp?.fundedByPartnerName || 'Partner A'} for ${targetExp?.voucherNumber || ''} (${targetExp?.description || ''}). Ref: ${settlementData.referenceNo || 'Direct'}`,
        isVerified: true,
        voucherUrl: settlementData.receiptUrl,
        voucherName: settlementData.receiptName,
        voucherType: settlementData.receiptType,
        voucherSize: settlementData.receiptSize,
      };

      return {
        ...prev,
        partnerMaintenanceExpenses: updatedExpenses,
        ledger: [settlementTx, ...prev.ledger],
      };
    });
  };

  const handleSavePartnershipLedger = (entries: PartnershipLedgerEntry[]) => {
    setData((prev) => {
      let updatedLedger = [...prev.ledger];

      // Set of approved entry IDs and their potential tx-plv IDs
      const approvedIds = new Set(
        entries.filter((e) => e.status !== 'DRAFT').map((e) => e.id)
      );

      // Clean up transactions for deleted or draft partnership vouchers
      updatedLedger = updatedLedger.filter((tx) => {
        if (tx.id.startsWith('tx-plv-')) {
          const entryId = tx.id.replace('tx-plv-', '');
          return approvedIds.has(entryId);
        }
        return true;
      });

      // Synchronize all approved partnership entries into master ledger with ZERO duplicates
      entries.forEach((entry) => {
        if (entry.status === 'DRAFT' || entry.syncedToMasterLedger === false) return;

        const txId = entry.masterLedgerTxId || `tx-plv-${entry.id}`;
        const voucherNum = entry.voucherNumber || entry.serialRef || `50-50-VOUC-${entry.id.slice(-4)}`;
        const serialLower = (entry.serialRef || voucherNum).trim().toLowerCase();

        // Find existing transaction index in master ledger
        const existingIdx = updatedLedger.findIndex((tx) => {
          if (tx.id === txId) return true;
          if (entry.masterLedgerTxId && tx.id === entry.masterLedgerTxId) return true;
          if (tx.id === `tx-plv-${entry.id}` || tx.id === entry.id) return true;
          const txSerialLower = (tx.serialRef || '').trim().toLowerCase();
          const txRefLower = (tx.referenceNo || '').trim().toLowerCase();
          if (txSerialLower && (txSerialLower === serialLower || txSerialLower === voucherNum.toLowerCase())) return true;
          if (txRefLower && (txRefLower === serialLower || txRefLower === voucherNum.toLowerCase())) return true;
          // Fingerprint matching: same date, exact amount, and same receipt/voucherUrl
          if (
            tx.date === entry.date &&
            Math.abs(Number(tx.amount) - Number(entry.amount)) < 0.01 &&
            entry.receipt &&
            tx.voucherUrl === entry.receipt
          ) {
            return true;
          }
          return false;
        });

        const isSettlement = entry.type === 'Settlement';
        const isIncome = entry.type === 'Income';

        const category =
          entry.category ||
          (isSettlement
            ? '50/50 Settlement Transfer'
            : isIncome
            ? 'Machinery Rent & Hiring Income'
            : 'Machinery Maintenance & Spares');

        const party = isSettlement
          ? `${entry.payer || 'Karan'} → ${entry.receiver || 'Jayeshbhai'} (50/50 Settlement)`
          : isIncome
          ? `${entry.payee || entry.receiver || 'Partner'} (50/50 Partner Share)`
          : `${entry.payee || entry.payer || 'Partner'} (50/50 Partner Share)`;

        const txType: 'INCOME' | 'EXPENSE' | 'TRANSFER' = isSettlement
          ? 'TRANSFER'
          : isIncome
          ? 'INCOME'
          : 'EXPENSE';

        const syncTx: LedgerTransaction = {
          id: existingIdx >= 0 ? updatedLedger[existingIdx].id : txId,
          serialRef: voucherNum,
          date: entry.date || new Date().toISOString().split('T')[0],
          type: txType,
          category,
          partyName: party,
          partyType: 'partner',
          machineId: entry.machineId,
          amount: Number(entry.amount) || 0,
          paymentMode: (entry.paymentMethod as any) || 'UPI',
          referenceNo: entry.referenceNo || voucherNum,
          narration:
            entry.narration ||
            `50/50 Partnership: ${entry.description || ''}${entry.remarks ? ` (${entry.remarks})` : ''}`,
          lineItems: entry.lineItems,
          isVerified: true,
          voucherUrl: entry.receipt || undefined,
          voucherType: entry.receiptType || undefined,
          voucherName: entry.receiptName || undefined,
          voucherSize: entry.receiptSize || undefined,
        };

        if (existingIdx >= 0) {
          updatedLedger[existingIdx] = {
            ...updatedLedger[existingIdx],
            ...syncTx,
            id: updatedLedger[existingIdx].id, // Keep established primary key
          };
        } else {
          updatedLedger = [syncTx, ...updatedLedger];
        }
      });

      // Global Master Ledger Deduplication Pass to scrub any accidental duplicate copies
      const cleanLedger: LedgerTransaction[] = [];
      const seenTxIds = new Set<string>();
      const seenVoucherSerials = new Set<string>();

      updatedLedger.forEach((tx) => {
        if (!tx.id || seenTxIds.has(tx.id)) return;

        // If it is a 50/50 partnership voucher, guarantee only one instance per voucher serial
        const serial = (tx.serialRef || '').trim().toLowerCase();
        const isPartnershipVoucher =
          tx.id.startsWith('tx-plv-') ||
          tx.id.startsWith('ml-imp-') ||
          serial.startsWith('50-50-') ||
          serial.startsWith('plv-');

        if (isPartnershipVoucher && serial) {
          if (seenVoucherSerials.has(serial)) return;
          seenVoucherSerials.add(serial);
        }

        seenTxIds.add(tx.id);
        cleanLedger.push(tx);
      });

      return {
        ...prev,
        partnershipLedger: entries,
        ledger: cleanLedger,
      };
    });
  };

  // Company Settings & Security Update
  const handleUpdateSettings = (newSettings: CompanySettings) => {
    if (!newSettings.syncThemeToCloud) {
      localStorage.setItem('argo_local_theme', newSettings.theme || 'light');
    }
    setData((prev) => ({
      ...prev,
      settings: newSettings,
    }));
  };

  const handleUpdateBudgets = (newBudgets: AssetCategoryBudget[]) => {
    setData((prev) => ({
      ...prev,
      budgets: newBudgets,
    }));
  };

  // Export / Import Backup JSON
  const handleExportJSON = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(data, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `argo_4000_erp_backup_${new Date().toISOString().split('T')[0]}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportJSON = (importedState: ERPState) => {
    setData(importedState);
  };

  const handleFactoryReset = () => {
    if (window.confirm(lang === 'gu' ? 'શું તમે ખરેખર બધો ડેટા ડિલીટ કરવા માંગો છો?' : 'Are you sure you want to clear all data? This cannot be undone.')) {
      setData(prev => ({
        settings: prev.settings,
        machines: [],
        hmrLogs: [],
        staff: [],
        payroll: [],
        advances: [],
        contracts: [],
        invoices: [],
        loans: [],
        partners: [],
        ledger: []
      }));
    }
  };

  // Dynamic Aliases for Operations & Sections (Requirement 2.4)
  const customOps = data.settings.customAliases?.operations || 'Main Operations';
  const customMaint = data.settings.customAliases?.maintenance || 'Maintenance & HR';
  const customFin = data.settings.customAliases?.finance || 'Finance & Equity';
  const customFleet = data.settings.customAliases?.fleet || getTranslation(lang, 'fleet');

  // Navigation Items
  const navSections = [
    {
      category: t(lang, customOps),
      items: [
        {
          id: 'overview',
          label: getTranslation(lang, 'overview'),
          icon: LayoutDashboard,
        },
        {
          id: 'fleet',
          label: customFleet,
          icon: Truck,
        },
        {
          id: 'ledger',
          label: getTranslation(lang, 'ledger'),
          icon: BookOpen,
        },
        {
          id: '50_50_partnership',
          label: lang === 'gu' ? '૫૦/૫૦ ભાગીદારી ખાતાવહી (કેશ ફ્લો)' : lang === 'hi' ? '50/50 साझेदारी बही (कैश फ्लो)' : '50/50 Partnership (Cash Flow)',
          icon: Scale,
        },
        {
          id: 'contracts',
          label: getTranslation(lang, 'contracts'),
          icon: Building,
        },
        {
          id: 'vault',
          label: getTranslation(lang, 'vault'),
          icon: FolderOpen,
        },
      ],
    },
    {
      category: t(lang, customMaint),
      items: [
        {
          id: 'payroll',
          label: getTranslation(lang, 'payroll'),
          icon: Users,
        },
      ],
    },
    {
      category: t(lang, customFin),
      items: [
        {
          id: 'loans_equity',
          label: lang === 'gu' ? 'મશીનરી લોન, EMI અને મૂડી હબ' : lang === 'hi' ? 'मशीनरी ऋण, EMI व पूंजी' : 'Machinery Loans, EMI & Capital Hub',
          icon: Landmark,
        },
      ],
    },
  ];

  const currentTheme = data.settings.syncThemeToCloud 
    ? (data.settings.theme || 'light') 
    : (localStorage.getItem('argo_local_theme') || data.settings.theme || 'light');
  const isDark = currentTheme === 'dark';

  const handleToggleTheme = () => {
    const nextTheme = isDark ? 'light' : 'dark';
    handleUpdateSettings({
      ...data.settings,
      theme: nextTheme,
    });
  };

  if (!isAuthenticated && !showSplash) {
    return <LoginPage onLogin={() => setIsAuthenticated(true)} />;
  }

  const handleNavigateTab = (tab: string) => {
    if (tab === 'settings') {
      setIsBrandingModalOpen(true);
      return;
    }
    setActiveTab(tab);
  };

  return (
    <>
      {showSplash && <SplashAnimation onComplete={() => setShowSplash(false)} />}
      <div className="flex h-[100dvh] w-full bg-slate-900/95 dark:bg-black font-sans text-slate-800 dark:text-slate-200 overflow-hidden selection:bg-orange-500 selection:text-white transition-colors justify-center">
        {/* Mobile-Native Application Shell Frame */}
        <div className="flex flex-col w-full max-w-xl h-full bg-slate-50 dark:bg-slate-950 overflow-hidden relative shadow-2xl border-x border-slate-200/80 dark:border-slate-800/80">
          <OfflineIndicator lang={lang} />
          {/* Top Header Mobile App Bar */}
          <Navbar
            settings={data.settings}
            lang={lang}
            onLanguageChange={setLang}
            onOpenBranding={() => setIsBrandingModalOpen(true)}
            onExportJSON={handleExportJSON}
            onImportJSON={handleImportJSON}
            searchQuery={globalSearch}
            onSearchChange={setGlobalSearch}
            onOpenDrawer={() => setIsMobileDrawerOpen(true)}
            isSyncing={isSyncing}
            data={data}
            onNavigateTab={handleNavigateTab}
            activeTab={activeTab}
          />

          {/* Main Mobile Workspace Scrollable Area */}
          <main
            onScroll={handleMainScroll}
            className="flex-1 w-full max-w-full bg-slate-50 dark:bg-slate-950 overflow-y-auto overflow-x-hidden transition-colors pb-24 pb-safe min-w-0"
          >
            <div className="w-full mx-auto p-3.5 sm:p-4 text-slate-800 dark:text-slate-200 min-w-0">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="w-full space-y-4"
                >
          {activeTab === 'overview' && (
            <DashboardOverview
              data={data}
              lang={lang}
              onNavigateTab={setActiveTab}
              onNewLedgerEntry={() => handleUniversalAction('new_voucher')}
              onNewHmrLog={() => handleUniversalAction('new_hmr')}
              onNewInvoice={() => handleUniversalAction('new_invoice')}
              onOpenUniversalAction={() => setIsQuickActionSheetOpen(true)}
              onSelectAction={handleUniversalAction}
              onOpenMachineQr={(mach) => setSelectedMachineForQr(mach)}
            />
          )}

          {(activeTab === 'ledger' || activeTab === '50_50_partnership' || activeTab === 'partnership' || activeTab === 'partnership_ledger') && (
            <MasterLedger
              ledger={data.ledger}
              machines={data.machines}
              settings={data.settings}
              contracts={data.contracts}
              invoices={data.invoices}
              staff={data.staff}
              loans={data.loans}
              partners={data.partners}
              hmrLogs={data.hmrLogs}
              lang={lang}
              onAddTransaction={handleAddTransaction}
              onUpdateTransaction={handleUpdateTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onToggleVerify={handleToggleVerifyTransaction}
              onViewReceipt={(tx) => setSelectedVoucherForReceipt(tx)}
              globalSearch={globalSearch}
              pendingAction={pendingAction}
              partnershipLedger={data.partnershipLedger || []}
              onSavePartnershipLedger={handleSavePartnershipLedger}
              partnerMaintenanceExpenses={data.partnerMaintenanceExpenses || []}
              onAddPartnerMaintenanceExpense={handleAddPartnerMaintenanceExpense}
              onUpdatePartnerMaintenanceExpense={handleUpdatePartnerMaintenanceExpense}
              onDeletePartnerMaintenanceExpense={handleDeletePartnerMaintenanceExpense}
              onSettlePartnerSplit={handleSettlePartnerSplit}
              initialScope={
                activeTab === '50_50_partnership' || activeTab === 'partnership' || activeTab === 'partnership_ledger'
                  ? 'PARTNERSHIP_50_50'
                  : ledgerInitialScope
              }
            />
          )}

          {activeTab === 'fleet' && (
            <FleetAssets
              machines={data.machines}
              hmrLogs={data.hmrLogs}
              staff={data.staff}
              settings={data.settings}
              lang={lang}
              onAddMachine={handleAddMachine}
              onUpdateMachine={handleUpdateMachine}
              onDeleteMachine={handleDeleteMachine}
              onAddHmrLog={handleAddHmrLog}
              onUpdateHmrLog={handleUpdateHmrLog}
              onDeleteHmrLog={handleDeleteHmrLog}
              onOpenQrModal={(mach) => setSelectedMachineForQr(mach)}
              globalSearch={globalSearch}
              pendingAction={pendingAction}
            />
          )}

          {activeTab === 'vault' && (
            <DocumentVault
              ledger={data.ledger}
              settings={data.settings}
              lang={lang}
              onUpdateTransaction={(updated) => {
                setData((prev) => ({
                  ...prev,
                  ledger: prev.ledger.map((l) => (l.id === updated.id ? updated : l)),
                }));
              }}
              onDeleteTransaction={handleDeleteTransaction}
            />
          )}

          {activeTab === 'contracts' && (
            <ClientContracts
              contracts={data.contracts}
              invoices={data.invoices}
              machines={data.machines}
              settings={data.settings}
              lang={lang}
              onAddContract={handleAddContract}
              onUpdateContract={handleUpdateContract}
              onDeleteContract={handleDeleteContract}
              onAddInvoice={handleAddInvoice}
              onDeleteInvoice={handleDeleteInvoice}
              onToggleInvoiceStatus={handleToggleInvoiceStatus}
              onSelectInvoiceForPrint={(inv) => {
                setSelectedInvoiceForPrint(inv);
                setIsInvoicePrintOpen(true);
              }}
              onViewReceipt={(tx) => setSelectedVoucherForReceipt(tx)}
              onAddTransaction={handleAddTransaction}
              globalSearch={globalSearch}
              pendingAction={pendingAction}
            />
          )}

          {activeTab === 'payroll' && (
            <PayrollStaff
              staff={data.staff}
              payroll={data.payroll || []}
              advances={data.advances || []}
              machines={data.machines}
              settings={data.settings}
              lang={lang}
              onAddStaff={handleAddStaff}
              onUpdateStaff={handleUpdateStaff}
              onDeleteStaff={handleDeleteStaff}
              onRecordAdvance={handleRecordAdvance}
              onDeleteAdvance={handleDeleteAdvance}
              onToggleAdvanceStatus={handleToggleAdvanceStatus}
              onSavePayrollRecord={handleSavePayrollRecord}
              onBatchGeneratePayroll={handleBatchGeneratePayroll}
              onTogglePayrollStatus={handleTogglePayrollStatus}
              onTogglePayrollApproval={handleTogglePayrollApproval}
              onDeletePayrollRecord={handleDeletePayrollRecord}
              pendingAction={pendingAction}
            />
          )}

          {(activeTab === 'loans_equity' || activeTab === 'emi_ledger') && (
            <LoansPartnerEquity
              initialSubTab={activeTab === 'emi_ledger' ? 'loans_emi' : undefined}
              loans={data.loans}
              partners={data.partners}
              machines={data.machines}
              netProfit={netProfit}
              lang={lang}
              onAddLoan={handleAddLoan}
              onUpdateLoan={handleUpdateLoan}
              onDeleteLoan={handleDeleteLoan}
              onAddPartner={handleAddPartner}
              onDeletePartner={handleDeletePartner}
              onRecordEmiPayment={handleRecordEmiPayment}
              onUpdateEmiPayment={handleUpdateEmiPayment}
              onApproveEmiPayment={handleApproveEmiPayment}
              onDeleteEmiPayment={handleDeleteEmiPayment}
              onViewReceipt={(tx) => setSelectedVoucherForReceipt(tx)}
              emiHistory={data.emiHistory || []}
              onRecordPartnerDraw={handleRecordPartnerDraw}
              partnerMaintenanceExpenses={data.partnerMaintenanceExpenses || []}
              settings={data.settings}
              onAddPartnerMaintenanceExpense={handleAddPartnerMaintenanceExpense}
              onUpdatePartnerMaintenanceExpense={handleUpdatePartnerMaintenanceExpense}
              onDeletePartnerMaintenanceExpense={handleDeletePartnerMaintenanceExpense}
              onSettlePartnerSplit={handleSettlePartnerSplit}
              partnershipLedger={data.partnershipLedger || []}
              onSavePartnershipLedger={handleSavePartnershipLedger}
              onNavigateToMasterCashFlow={() => {
                setLedgerInitialScope('PARTNERSHIP_50_50');
                setActiveTab('50_50_partnership');
              }}
              contracts={data.contracts || []}
              ledger={data.ledger || []}
              hmrLogs={data.hmrLogs || []}
            />
          )}

          {activeTab === 'settings' && (
            <div className="py-12 px-6 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl mx-auto space-y-4 shadow-sm my-6">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-orange-500/10 flex items-center justify-center text-orange-500 border border-orange-500/20 shadow-inner">
                <Settings className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {lang === 'gu' ? 'કંપની સેટિંગ્સ અને નિયંત્રણો' : lang === 'hi' ? 'कंपनी सेटिंग्स व नियंत्रण' : 'Enterprise Settings & Profile'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                {lang === 'gu' ? 'કંપની લોગો, બેંકિંગ ખાતું, કરવેરા સ્લેબ, થીમ અને ભાષા સેટિંગ્સ બદલવા માટે નીચે ક્લિક કરો.' : 'Configure company branding, digital signatures, bank accounts, tax slabs, and mobile preferences.'}
              </p>
              <button
                type="button"
                onClick={() => setIsBrandingModalOpen(true)}
                className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl text-xs sm:text-sm transition shadow-lg shadow-orange-500/20 active:scale-95 inline-flex items-center gap-2"
              >
                <Settings className="w-4 h-4" />
                <span>{lang === 'gu' ? 'સેટિંગ્સ ખોલો' : lang === 'hi' ? 'સેટિંગ્સ ખોલો' : 'Open Full Settings'}</span>
              </button>
            </div>
          )}
              </motion.div>
            </AnimatePresence>
        </div></main>

      </div>

      {/* Modals Suite */}
      <SecurityBrandingModal
        settings={data.settings}
        isOpen={isBrandingModalOpen}
        onClose={() => setIsBrandingModalOpen(false)}
        onSave={handleUpdateSettings}
        lang={lang}
        onLanguageChange={(newLang) => setLang(newLang)}
        onExportJSON={handleExportJSON}
        onImportJSON={handleImportJSON}
        onFactoryReset={handleFactoryReset}
        fullERPState={data}
      />

      <MachineQrModal
        machine={selectedMachineForQr}
        isOpen={!!selectedMachineForQr}
        onClose={() => setSelectedMachineForQr(null)}
        settings={data.settings}
        lang={lang}
      />

      <PaymentReceiptModal
        transaction={selectedVoucherForReceipt}
        isOpen={!!selectedVoucherForReceipt}
        onClose={() => setSelectedVoucherForReceipt(null)}
        settings={data.settings}
        lang={lang}
        contracts={data.contracts}
        machines={data.machines}
      />

      <InvoicePrintModal
        invoice={selectedInvoiceForPrint}
        isOpen={isInvoicePrintOpen}
        onClose={() => setIsInvoicePrintOpen(false)}
        settings={data.settings}
        lang={lang}
      />

      {/* Mobile-Native Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={handleNavigateTab}
        onOpenQuickActions={() => setIsQuickActionSheetOpen(true)}
        onOpenDrawer={() => setIsMobileDrawerOpen(true)}
        isVisible={isBottomNavVisible}
      />

      {/* Mobile Quick Action Hub Floating Sheet */}
      <MobileQuickActionSheet
        isOpen={isQuickActionSheetOpen}
        onClose={() => setIsQuickActionSheetOpen(false)}
        onSelectAction={handleUniversalAction}
        lang={lang}
      />

      {/* Mobile Comprehensive Side Navigation Drawer */}
      <MobileNavDrawer
        isOpen={isMobileDrawerOpen}
        onClose={() => setIsMobileDrawerOpen(false)}
        activeTab={activeTab}
        onSelectTab={handleNavigateTab}
        onOpenBranding={() => setIsBrandingModalOpen(true)}
        onOpenSettings={() => setIsBrandingModalOpen(true)}
        onExportJSON={handleExportJSON}
        onImportJSON={handleImportJSON}
        machinesCount={data.machines.length}
        ledgerCount={data.ledger.length}
        contractsCount={data.contracts.length}
        staffCount={data.staff.length}
        settings={data.settings}
        lang={lang}
        onLanguageChange={setLang}
      />
    </div>
    </>
  );
};

export default App;
