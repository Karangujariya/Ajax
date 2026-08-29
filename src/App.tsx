import React, { useState, useEffect } from 'react';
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
} from './types/erp';
import { initialERPData } from './data/mockInitialData';
import { getTranslation } from './utils/translations';
import { Navbar } from './components/Navbar';
import { DashboardOverview } from './components/DashboardOverview';
import { MasterLedger } from './components/MasterLedger';
import { FleetAssets } from './components/FleetAssets';
import { MaintenanceParts } from './components/MaintenanceParts';
import { ClientContracts } from './components/ClientContracts';
import { PayrollStaff } from './components/PayrollStaff';
import { LoansPartnerEquity } from './components/LoansPartnerEquity';
import { EMILedger } from './components/EMILedger';
import { MachineQrModal } from './components/MachineQrModal';
import { PaymentReceiptModal } from './components/PaymentReceiptModal';
import { SecurityBrandingModal } from './components/SecurityBrandingModal';
import { InvoicePrintModal } from './components/InvoicePrintModal';
import { FleetAdvisorModal } from './components/FleetAdvisorModal';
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
  QrCode
} from 'lucide-react';

function sanitizeERPData(raw: any): ERPState {
  if (!raw || typeof raw !== 'object') return initialERPData;
  return {
    settings: {
      ...initialERPData.settings,
      ...(raw.settings || {}),
    },
    machines: Array.isArray(raw.machines) && raw.machines.length > 0 ? raw.machines : initialERPData.machines,
    hmrLogs: Array.isArray(raw.hmrLogs) ? raw.hmrLogs : (initialERPData.hmrLogs || []),
    spareParts: Array.isArray(raw.spareParts) && raw.spareParts.length > 0 ? raw.spareParts : initialERPData.spareParts,
    maintenanceJobs: Array.isArray(raw.maintenanceJobs) && raw.maintenanceJobs.length > 0
      ? raw.maintenanceJobs
      : Array.isArray(raw.jobCards) && raw.jobCards.length > 0
      ? raw.jobCards
      : (initialERPData.jobCards || initialERPData.maintenanceJobs || []),
    jobCards: Array.isArray(raw.jobCards) && raw.jobCards.length > 0
      ? raw.jobCards
      : Array.isArray(raw.maintenanceJobs) && raw.maintenanceJobs.length > 0
      ? raw.maintenanceJobs
      : (initialERPData.jobCards || initialERPData.maintenanceJobs || []),
    staff: Array.isArray(raw.staff) && raw.staff.length > 0 ? raw.staff : initialERPData.staff,
    payroll: Array.isArray(raw.payroll) && raw.payroll.length > 0 ? raw.payroll : (initialERPData.payroll || []),
    advances: Array.isArray(raw.advances) && raw.advances.length > 0 ? raw.advances : (initialERPData.advances || []),
    contracts: Array.isArray(raw.contracts) && raw.contracts.length > 0 ? raw.contracts : initialERPData.contracts,
    invoices: Array.isArray(raw.invoices) && raw.invoices.length > 0 ? raw.invoices : initialERPData.invoices,
    loans: Array.isArray(raw.loans) && raw.loans.length > 0 ? raw.loans : initialERPData.loans,
    partners: Array.isArray(raw.partners) && raw.partners.length > 0 ? raw.partners : initialERPData.partners,
    ledger: Array.isArray(raw.ledger) && raw.ledger.length > 0 ? raw.ledger : initialERPData.ledger,
  };
}

export const App: React.FC = () => {
  // Initialize state from localStorage or initialERPData with sanitization
  const [data, setData] = useState<ERPState>(() => {
    try {
      const saved = localStorage.getItem('argo_erp_master_v1');
      if (saved) {
        return sanitizeERPData(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Error loading local state:', e);
    }
    return sanitizeERPData(initialERPData);
  });

  const [activeTab, setActiveTab] = useState<string>('overview');
  const [lang, setLang] = useState<Language>('en');
  const [globalSearch, setGlobalSearch] = useState<string>('');

  // Modals state
  const [isBrandingModalOpen, setIsBrandingModalOpen] = useState<boolean>(false);
  const [isAdvisorModalOpen, setIsAdvisorModalOpen] = useState<boolean>(false);
  const [isInvoicePrintOpen, setIsInvoicePrintOpen] = useState<boolean>(false);
  const [selectedInvoiceForPrint, setSelectedInvoiceForPrint] = useState<Invoice | null>(null);
  
  // Requirement 1 & 4 Modals
  const [selectedMachineForQr, setSelectedMachineForQr] = useState<MachineAsset | null>(null);
  const [selectedVoucherForReceipt, setSelectedVoucherForReceipt] = useState<LedgerTransaction | null>(null);

  // Sync to local storage
  useEffect(() => {
    try {
      localStorage.setItem('argo_erp_master_v1', JSON.stringify(data));
    } catch (e) {
      console.error('Error persisting state to localStorage:', e);
    }
  }, [data]);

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

  // Handlers for Maintenance & Spare Parts
  const handleAddJobCard = (newJc: MaintenanceJobCard) => {
    setData((prev) => {
      const updatedJobs = [newJc, ...(prev.maintenanceJobs || [])];
      let updatedLedger = prev.ledger;

      if (newJc.totalCost && newJc.totalCost > 0) {
        const targetMachine = prev.machines.find((m) => m.id === newJc.machineId);
        const maintTx: LedgerTransaction = {
          id: `tx-jc-${Date.now()}`,
          serialRef: `JC-${Date.now().toString().slice(-4)}`,
          date: newJc.date || new Date().toISOString().split('T')[0],
          type: 'EXPENSE',
          category: 'Machinery Maintenance & Spares',
          partyName: newJc.garageName || newJc.technicianName || 'Garage / Workshop',
          machineId: newJc.machineId,
          amount: newJc.totalCost,
          paymentMode: 'Bank Transfer (NEFT/RTGS)',
          narration: `Job Card #${newJc.jobCardNumber}: ${newJc.serviceType} for ${targetMachine?.code || 'Machine'}. Issue: ${newJc.reportedIssue}`,
          isVerified: true,
        };
        updatedLedger = [maintTx, ...prev.ledger];
      }

      return {
        ...prev,
        maintenanceJobs: updatedJobs,
        ledger: updatedLedger,
      };
    });
  };

  const handleDeleteJobCard = (id: string) => {
    setData((prev) => ({
      ...prev,
      maintenanceJobs: (prev.maintenanceJobs || []).filter((j) => j.id !== id),
    }));
  };

  const handleAddSparePart = (newPart: SparePart) => {
    setData((prev) => ({
      ...prev,
      spareParts: [newPart, ...prev.spareParts],
    }));
  };

  const handleDeleteSparePart = (id: string) => {
    setData((prev) => ({
      ...prev,
      spareParts: prev.spareParts.filter((sp) => sp.id !== id),
    }));
  };

  const handleUpdateSpareStock = (partId: string, delta: number) => {
    setData((prev) => ({
      ...prev,
      spareParts: prev.spareParts.map((sp) =>
        sp.id === partId
          ? { ...sp, stockQuantity: Math.max(0, sp.stockQuantity + delta) }
          : sp
      ),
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
      if (record.paymentStatus === 'PAID') {
        const payTx: LedgerTransaction = {
          id: `tx-pay-${record.id}`,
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
        };

        const existingTxIdx = updatedLedger.findIndex((tx) => tx.id === `tx-pay-${record.id}`);
        if (existingTxIdx >= 0) {
          updatedLedger[existingTxIdx] = payTx;
        } else {
          updatedLedger = [payTx, ...updatedLedger];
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
          paymentStatus: 'PAID',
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

        const payTx: LedgerTransaction = {
          id: `tx-pay-${newRecord.id}`,
          serialRef: slipNumber,
          date: new Date().toISOString().split('T')[0],
          type: 'EXPENSE',
          category: 'Operator & Driver Wages',
          partyName: `${st.name} (Salary ${periodLabel})`,
          partyType: 'staff',
          partyId: st.id,
          amount: netSalaryPaid,
          paymentMode: 'Bank Transfer (NEFT/RTGS)',
          referenceNo: newRecord.paymentRef,
          narration: `Automated batch wage run for ${st.name} (${periodLabel}). Gross: ₹${grossSalary.toLocaleString()}, Adv Ded: ₹${advanceDeduct.toLocaleString()}.`,
          isVerified: true,
        };
        currentLedger.unshift(payTx);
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
    setData((prev) => ({
      ...prev,
      payroll: (prev.payroll || []).map((p) => {
        if (p.id === id) {
          const newStatus = p.paymentStatus === 'PAID' ? 'PENDING' : 'PAID';
          return {
            ...p,
            paymentStatus: newStatus as 'PAID' | 'PENDING',
            paymentDate: newStatus === 'PAID' ? new Date().toISOString().split('T')[0] : undefined,
          };
        }
        return p;
      }),
    }));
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

  const handleRecordEmiPayment = (loanId: string) => {
    setData((prev) => {
      const targetLoan = prev.loans.find((l) => l.id === loanId);
      if (!targetLoan) return prev;

      const emiAmt = targetLoan.monthlyEmiAmount || 0;
      const updatedPaidCount = (targetLoan.paidEmisCount || 0) + 1;
      const updatedBalance = Math.max(0, (targetLoan.remainingBalance || 0) - emiAmt);

      const nextDue = new Date(targetLoan.nextEmiDueDate || '2026-09-05');
      nextDue.setMonth(nextDue.getMonth() + 1);

      const updatedLoans = prev.loans.map((l) =>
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
        id: `tx-emi-${Date.now()}`,
        serialRef: `EMI-${Date.now().toString().slice(-4)}`,
        date: new Date().toISOString().split('T')[0],
        type: 'EXPENSE',
        category: 'Machinery Loan EMI',
        partyName: `${targetLoan.financerName || 'Financier'} (Loan A/c ${targetLoan.loanAccountNo})`,
        amount: emiAmt,
        paymentMode: 'Bank Transfer (NEFT/RTGS)',
        narration: `Monthly EMI installment (#${updatedPaidCount}) for ${targetLoan.machineCode || 'Asset'}.`,
        isVerified: true,
      };

      return {
        ...prev,
        loans: updatedLoans,
        ledger: [emiTx, ...prev.ledger],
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

  // Company Settings & Security Update
  const handleUpdateSettings = (newSettings: CompanySettings) => {
    setData((prev) => ({
      ...prev,
      settings: newSettings,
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
    if (confirm('Replace current ERP database with this backup file?')) {
      setData(importedState);
      alert('ERP database successfully restored from backup.');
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
      category: customOps,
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
          id: 'contracts',
          label: getTranslation(lang, 'contracts'),
          icon: Building,
        },
      ],
    },
    {
      category: customMaint,
      items: [
        {
          id: 'maintenance',
          label: getTranslation(lang, 'maintenance'),
          icon: Wrench,
        },
        {
          id: 'payroll',
          label: getTranslation(lang, 'payroll'),
          icon: Users,
        },
      ],
    },
    {
      category: customFin,
      items: [
        {
          id: 'emi_ledger',
          label: 'EMI Ledger',
          icon: CreditCard,
        },
        {
          id: 'loans_equity',
          label: getTranslation(lang, 'loansAndEquity'),
          icon: Landmark,
        },
      ],
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-slate-100 font-sans text-slate-800">
      {/* Top Header Navbar */}
      <Navbar
        settings={data.settings}
        lang={lang}
        onLanguageChange={setLang}
        onOpenBranding={() => setIsBrandingModalOpen(true)}
        onExportJSON={handleExportJSON}
        onImportJSON={handleImportJSON}
        searchQuery={globalSearch}
        onSearchChange={setGlobalSearch}
        onOpenAdvisor={() => setIsAdvisorModalOpen(true)}
      />

      {/* Mobile Horizontal Navigation Tab Strip */}
      <div className="md:hidden bg-slate-900 border-b border-slate-800 w-full overflow-x-auto py-2.5 px-3 flex items-center gap-2 shrink-0 no-scrollbar z-30 shadow-xs">
        {navSections
          .flatMap((s) => s.items)
          .map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition shrink-0 active:scale-95 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm ring-1 ring-blue-400/40'
                    : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
      </div>

      {/* Main App Layout: Sidebar + Canvas */}
      <div className="flex flex-1 overflow-hidden min-h-0 min-w-0 relative">
        {/* Left Professional Dark Sidebar (Desktop) */}
        <aside className="w-60 bg-slate-900 border-r border-slate-700/90 hidden md:flex flex-col shrink-0 text-slate-300">
          <nav className="flex-1 py-4 px-2 space-y-4 overflow-y-auto">
            {navSections.map((section, idx) => (
              <div key={idx}>
                <div className="px-3 mb-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  {section.category}
                </div>
                <div className="space-y-0.5">
                  {section.items.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-colors text-left ${
                          isActive
                            ? 'bg-slate-800 text-blue-400 border-l-2 border-blue-500 shadow-inner'
                            : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded flex items-center justify-center ${
                            isActive
                              ? 'bg-blue-500/20 text-blue-400'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <span className="truncate">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Real-time Stream Widget at Sidebar Bottom */}
          <div className="p-3.5 bg-slate-950/80 border-t border-slate-800">
            <div className="flex items-center gap-2 mb-1.5">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              <span className="text-[10px] text-slate-300 font-bold uppercase tracking-wider">
                Real-Time Operations
              </span>
            </div>
            <p className="text-[10px] text-slate-400 leading-relaxed font-mono">
              Fleet: {data.machines.length} Machines Active<br />
              Ledger: {data.ledger.length} Vouchers Synchronized
            </p>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 w-full min-w-0 bg-slate-100 p-3 sm:p-6 lg:p-8 overflow-y-auto space-y-6 text-slate-800">
          {activeTab === 'overview' && (
            <DashboardOverview
              data={data}
              lang={lang}
              onNavigateTab={setActiveTab}
              onOpenAdvisor={() => setIsAdvisorModalOpen(true)}
              onNewLedgerEntry={() => setActiveTab('ledger')}
              onNewHmrLog={() => setActiveTab('fleet')}
              onNewInvoice={() => setActiveTab('contracts')}
            />
          )}

          {activeTab === 'ledger' && (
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
              maintenanceJobs={data.maintenanceJobs || []}
              spareParts={data.spareParts}
              lang={lang}
              onAddTransaction={handleAddTransaction}
              onUpdateTransaction={handleUpdateTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onToggleVerify={handleToggleVerifyTransaction}
              globalSearch={globalSearch}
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
            />
          )}

          {activeTab === 'maintenance' && (
            <MaintenanceParts
              jobCards={data.maintenanceJobs || []}
              spareParts={data.spareParts}
              machines={data.machines}
              lang={lang}
              onAddJobCard={handleAddJobCard}
              onDeleteJobCard={handleDeleteJobCard}
              onAddSparePart={handleAddSparePart}
              onDeleteSparePart={handleDeleteSparePart}
              onUpdateSpareStock={handleUpdateSpareStock}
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
              globalSearch={globalSearch}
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
              onDeletePayrollRecord={handleDeletePayrollRecord}
            />
          )}

          {activeTab === 'emi_ledger' && (
            <EMILedger
              loans={data.loans}
              emiHistory={data.emiHistory || []}
              machines={data.machines}
              settings={data.settings}
              lang={lang}
              onAddLoan={handleAddLoan}
              onUpdateLoan={(updated) => {
                setData((prev) => ({
                  ...prev,
                  loans: prev.loans.map((l) => (l.id === updated.id ? updated : l)),
                }));
              }}
              onDeleteLoan={handleDeleteLoan}
              onRecordEmiPayment={(payment, loanId) => {
                const targetLoan = data.loans.find((l) => l.id === loanId);
                const updatedBalance = Math.max(0, (targetLoan?.remainingBalance || targetLoan?.principalAmount || 0) - payment.amount);
                const updatedPaidCount = (targetLoan?.paidEmisCount || 0) + 1;

                const emiTx: LedgerTransaction = {
                  id: `tx-emi-${Date.now()}`,
                  serialRef: payment.voucherNo || payment.voucherNumber || `EMI-${Date.now().toString().slice(-4)}`,
                  date: payment.date || payment.paymentDate || new Date().toISOString().split('T')[0],
                  type: 'EXPENSE',
                  category: 'Asset Loan EMI',
                  partyName: `${targetLoan?.financerName || 'Financier'} (Loan A/c ${targetLoan?.loanAccountNo})`,
                  machineId: targetLoan?.machineId,
                  amount: payment.amount,
                  paymentMode: payment.paymentMode || 'Bank Transfer (NEFT/RTGS)',
                  referenceNo: payment.bankRef || payment.referenceNo,
                  narration: `Asset EMI installment paid for ${targetLoan?.machineCode || 'Asset'}. Principal: ₹${(payment.principalComponent || payment.principalPortion || 0).toLocaleString()}, Interest: ₹${(payment.interestComponent || payment.interestPortion || 0).toLocaleString()}.`,
                  isVerified: true,
                };

                setData((prev) => {
                  const updatedLoans = prev.loans.map((l) =>
                    l.id === loanId
                      ? {
                          ...l,
                          paidEmisCount: updatedPaidCount,
                          remainingBalance: updatedBalance,
                          status: updatedBalance <= 0 ? ('closed' as const) : ('active' as const),
                        }
                      : l
                  );

                  return {
                    ...prev,
                    loans: updatedLoans,
                    emiHistory: [payment, ...(prev.emiHistory || [])],
                    ledger: [emiTx, ...prev.ledger],
                  };
                });
              }}
              onViewReceipt={(tx) => setSelectedVoucherForReceipt(tx)}
            />
          )}

          {activeTab === 'loans_equity' && (
            <LoansPartnerEquity
              loans={data.loans}
              partners={data.partners}
              machines={data.machines}
              netProfit={netProfit}
              lang={lang}
              onAddLoan={handleAddLoan}
              onDeleteLoan={handleDeleteLoan}
              onAddPartner={handleAddPartner}
              onDeletePartner={handleDeletePartner}
              onRecordEmiPayment={handleRecordEmiPayment}
              onRecordPartnerDraw={handleRecordPartnerDraw}
            />
          )}
        </main>
      </div>

      {/* Professional Slate-900 Status Footer */}
      <footer className="h-9 bg-slate-900 border-t border-slate-700/90 flex items-center justify-between px-4 sm:px-6 shrink-0 text-[10px] text-slate-400 font-mono print:hidden">
        <div className="flex items-center gap-3">
          <span className="text-slate-300 font-bold">BUILD 4.5.0-ENTERPRISE</span>
          <span className="hidden sm:inline text-slate-500 uppercase tracking-wider">
            Real-time Telemetry & Multi-Ledger Engine
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-slate-400 hidden md:inline">
            Node: India (IST)
          </span>
          <span className="text-blue-400 uppercase font-bold tracking-wider">
            Owner: {data.settings.ownerName || 'Karankumar@2004'}
          </span>
        </div>
      </footer>

      {/* Modals Suite */}
      <SecurityBrandingModal
        settings={data.settings}
        isOpen={isBrandingModalOpen}
        onClose={() => setIsBrandingModalOpen(false)}
        onSave={handleUpdateSettings}
        lang={lang}
        onLanguageChange={(newLang) => setLang(newLang)}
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
      />

      <InvoicePrintModal
        invoice={selectedInvoiceForPrint}
        isOpen={isInvoicePrintOpen}
        onClose={() => setIsInvoicePrintOpen(false)}
        settings={data.settings}
        lang={lang}
      />

      <FleetAdvisorModal
        data={data}
        isOpen={isAdvisorModalOpen}
        onClose={() => setIsAdvisorModalOpen(false)}
        lang={lang}
      />
    </div>
  );
};

export default App;
