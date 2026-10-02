import React, { useState, useMemo, useEffect } from 'react';
import {
  StaffMember,
  PayrollRecord,
  SalaryAdvance,
  Language,
  CompanySettings,
  MachineAsset,
} from '../types/erp';
import {
  formatCurrency,
  formatDate,
} from '../utils/formatters';
import {
  Users,
  PlusCircle,
  Calendar,
  CreditCard,
  Share2,
  X,
  FileSpreadsheet,
  Building,
  Printer,
  Sparkles,
  TrendingUp,
  ArrowUpRight,
  Receipt,
  UserCheck,
  CheckCircle2,
  Trash2,
  Edit2,
  Phone,
  Search,
  Filter,
} from 'lucide-react';
import { PayslipModal } from './payroll/PayslipModal';
import { SalaryCalculatorModal } from './payroll/SalaryCalculatorModal';
import { AdvanceDisburseModal } from './payroll/AdvanceDisburseModal';
import { AdvanceLedgerView } from './payroll/AdvanceLedgerView';
import { SalaryLedgerView } from './payroll/SalaryLedgerView';
import { SalaryReportsView } from './payroll/SalaryReportsView';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface Props {
  staff: StaffMember[];
  payroll: PayrollRecord[];
  advances?: SalaryAdvance[];
  machines?: MachineAsset[];
  settings: CompanySettings;
  lang?: Language;
  onAddStaff: (staff: StaffMember) => void;
  onUpdateStaff?: (staff: StaffMember) => void;
  onDeleteStaff?: (id: string) => void;
  onRecordAdvance: (staffId: string, advanceAmount: number, advanceObj?: SalaryAdvance) => void;
  onDeleteAdvance?: (id: string) => void;
  onToggleAdvanceStatus?: (id: string) => void;
  onSavePayrollRecord?: (record: PayrollRecord, advanceDeductionAmount: number) => void;
  onBatchGeneratePayroll?: (month: string) => void;
  onTogglePayrollStatus?: (id: string) => void;
  onTogglePayrollApproval?: (id: string) => void;
  onDeletePayrollRecord?: (id: string) => void;
  pendingAction?: { action: string; timestamp: number } | null;
}

export const PayrollStaff: React.FC<Props> = ({
  staff,
  payroll = [],
  advances = [],
  machines = [],
  settings,
  lang,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
  onRecordAdvance,
  onDeleteAdvance,
  onToggleAdvanceStatus,
  onSavePayrollRecord,
  onBatchGeneratePayroll,
  onTogglePayrollStatus,
  onTogglePayrollApproval,
  onDeletePayrollRecord,
  pendingAction,
}) => {
  // Navigation sub-tabs
  const [activeTab, setActiveTab] = useState<
    'staff' | 'monthly_calculator' | 'advance_ledger' | 'salary_ledger' | 'reports'
  >('staff');

  // Modals state
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);

  const [isAdvanceModalOpen, setIsAdvanceModalOpen] = useState(false);
  const [selectedStaffIdForAdvance, setSelectedStaffIdForAdvance] = useState<string | undefined>();

  useEffect(() => {
    if (!pendingAction) return;
    if (pendingAction.action === 'new_advance') {
      setActiveTab('advance_ledger');
      setSelectedStaffIdForAdvance(staff[0]?.id);
      setIsAdvanceModalOpen(true);
    } else if (pendingAction.action === 'new_staff') {
      setActiveTab('staff');
      setEditingStaff(null);
      setIsStaffModalOpen(true);
    }
  }, [pendingAction]);

  const [isCalculatorModalOpen, setIsCalculatorModalOpen] = useState(false);
  const [calculatorStaffId, setCalculatorStaffId] = useState<string | undefined>();
  const [calculatorEditingRecord, setCalculatorEditingRecord] = useState<PayrollRecord | undefined>();

  const [selectedPayslipForPrint, setSelectedPayslipForPrint] = useState<PayrollRecord | null>(null);
  const [deleteStaffTarget, setDeleteStaffTarget] = useState<StaffMember | null>(null);

  // Staff Search & Filter
  const [staffSearch, setStaffSearch] = useState('');
  const [staffRoleFilter, setStaffRoleFilter] = useState('ALL');

  // New/Edit Staff Form State
  const [staffForm, setStaffForm] = useState<Partial<StaffMember>>({
    name: '',
    role: 'ARGO Operator',
    phone: '',
    monthlyBaseSalary: 28000,
    dailyOvertimeRate: 150,
    joiningDate: new Date().toISOString().split('T')[0],
    assignedMachineCode: 'ARGO-4001',
    pendingAdvanceDeduction: 0,
    status: 'active',
    bankName: 'State Bank of India',
    bankAccountNo: '',
    bankIfsc: 'SBIN0001234',
    panAadhar: '',
    siteLocation: 'NH-48 Expressway Package 3 Site',
  });

  // Selected Month for Batch Generation
  const currentMonth = new Date().toISOString().slice(0, 7); // e.g. "2026-08"
  const [batchMonth, setBatchMonth] = useState(currentMonth);

  // High-level KPI Metrics
  const kpiMetrics = useMemo(() => {
    const totalStaff = staff.length;
    const activeStaff = staff.filter((s) => s.status === 'active').length;
    const monthlyCommitment = staff
      .filter((s) => s.status === 'active')
      .reduce((sum, s) => sum + s.monthlyBaseSalary, 0);

    const totalOutstandingAdvances = staff.reduce(
      (sum, s) => sum + (s.pendingAdvanceDeduction || 0),
      0
    );

    const currentMonthPayroll = payroll.filter((p) => p.month === batchMonth);
    const monthDisbursedNet = currentMonthPayroll.reduce(
      (sum, p) => sum + p.netSalaryPaid,
      0
    );

    return {
      totalStaff,
      activeStaff,
      monthlyCommitment,
      totalOutstandingAdvances,
      monthDisbursedNet,
      monthPayrollCount: currentMonthPayroll.length,
    };
  }, [staff, payroll, batchMonth]);

  // Filtered staff list
  const filteredStaff = useMemo(() => {
    return staff.filter((s) => {
      const matchesSearch =
        s.name.toLowerCase().includes(staffSearch.toLowerCase()) ||
        (s.phone && s.phone.includes(staffSearch)) ||
        (s.assignedMachineCode && s.assignedMachineCode.toLowerCase().includes(staffSearch.toLowerCase()));

      const matchesRole = staffRoleFilter === 'ALL' || s.role === staffRoleFilter;
      return matchesSearch && matchesRole;
    });
  }, [staff, staffSearch, staffRoleFilter]);

  // Open Edit Staff
  const handleOpenEditStaff = (member: StaffMember) => {
    setEditingStaff(member);
    setStaffForm({ ...member });
    setIsStaffModalOpen(true);
  };

  // Open Add Staff
  const handleOpenAddStaff = () => {
    setEditingStaff(null);
    setStaffForm({
      name: '',
      role: 'ARGO Operator',
      phone: '',
      monthlyBaseSalary: 28000,
      dailyOvertimeRate: 150,
      joiningDate: new Date().toISOString().split('T')[0],
      assignedMachineCode: 'ARGO-4001',
      pendingAdvanceDeduction: 0,
      status: 'active',
      bankName: 'State Bank of India',
      bankAccountNo: '',
      bankIfsc: 'SBIN0001234',
      panAadhar: '',
      siteLocation: 'NH-48 Expressway Package 3 Site',
    });
    setIsStaffModalOpen(true);
  };

  // Save Staff (Add or Update)
  const handleSaveStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffForm.name || !staffForm.monthlyBaseSalary) {
      alert('Please fill staff name and base salary.');
      return;
    }

    if (editingStaff && onUpdateStaff) {
      const updated: StaffMember = {
        ...editingStaff,
        name: staffForm.name,
        role: staffForm.role || 'ARGO Operator',
        phone: staffForm.phone || '',
        monthlyBaseSalary: Number(staffForm.monthlyBaseSalary),
        dailyOvertimeRate: Number(staffForm.dailyOvertimeRate) || 150,
        overtimeHourlyRate: Number(staffForm.dailyOvertimeRate) || 150,
        joiningDate: staffForm.joiningDate || new Date().toISOString().split('T')[0],
        assignedMachineCode: staffForm.assignedMachineCode,
        pendingAdvanceDeduction: Number(staffForm.pendingAdvanceDeduction) || 0,
        status: staffForm.status || 'active',
        bankName: staffForm.bankName,
        bankAccountNo: staffForm.bankAccountNo,
        bankIfsc: staffForm.bankIfsc,
        panAadhar: staffForm.panAadhar,
        siteLocation: staffForm.siteLocation,
      };
      onUpdateStaff(updated);
    } else {
      const newStaff: StaffMember = {
        id: `staff-${Date.now().toString().slice(-4)}`,
        name: staffForm.name,
        role: staffForm.role || 'ARGO Operator',
        phone: staffForm.phone || '',
        monthlyBaseSalary: Number(staffForm.monthlyBaseSalary) || 25000,
        dailyWageRate: Math.round((Number(staffForm.monthlyBaseSalary) || 25000) / 30),
        dailyOvertimeRate: Number(staffForm.dailyOvertimeRate) || 150,
        overtimeHourlyRate: Number(staffForm.dailyOvertimeRate) || 150,
        joiningDate: staffForm.joiningDate || new Date().toISOString().split('T')[0],
        assignedMachineCode: staffForm.assignedMachineCode,
        pendingAdvanceDeduction: Number(staffForm.pendingAdvanceDeduction) || 0,
        status: staffForm.status || 'active',
        bankName: staffForm.bankName,
        bankAccountNo: staffForm.bankAccountNo,
        bankIfsc: staffForm.bankIfsc,
        panAadhar: staffForm.panAadhar,
        siteLocation: staffForm.siteLocation,
      };
      onAddStaff(newStaff);
    }

    setIsStaffModalOpen(false);
    setEditingStaff(null);
  };

  // Save Advance from Disburse Modal
  const handleSaveAdvanceFromModal = (advance: SalaryAdvance) => {
    onRecordAdvance(advance.staffId, advance.amount, advance);
  };

  // Save Record from Calculator Modal
  const handleSaveSalaryRecord = (record: PayrollRecord, advanceDeducted: number) => {
    if (onSavePayrollRecord) {
      onSavePayrollRecord(record, advanceDeducted);
    }
    // Auto-open payslip modal after generating/saving
    setSelectedPayslipForPrint(record);
  };

  // Batch Auto-Calculate Payroll for all active staff
  const handleBatchAutoCalculate = () => {
    if (onBatchGeneratePayroll) {
      onBatchGeneratePayroll(batchMonth);
    }
  };

  return (
    <div className="space-y-4 max-w-5xl w-full min-w-0 mx-auto pb-10">
      {/* 1. TOP HERO WIDGET: CREW & PAYROLL TELEMETRY (Dashboard Blueprint) */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 p-6 sm:p-7 text-white shadow-xl shadow-indigo-500/15">
        {/* Floating Orb Badge */}
        <div className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <Users className="w-6 h-6 text-white" />
        </div>

        <div className="relative z-10 max-w-lg pr-12 sm:pr-0">
          <span className="text-[11px] font-black uppercase tracking-wider text-indigo-100">
            {lang === 'gu' ? 'કાર્યબળ અને પેરોલ કામગીરી' : lang === 'hi' ? 'कार्यबल और पेरोल संचालन' : 'Workforce & Payroll Operations'}
          </span>

          <div className="flex flex-wrap items-baseline gap-2 sm:gap-3 my-2">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
              {kpiMetrics.activeStaff}{' '}
              <span className="text-lg font-normal text-indigo-100">/ {kpiMetrics.totalStaff} {lang === 'gu' ? 'ક્રૂ (ટીમ)' : lang === 'hi' ? 'क्रू' : 'Crew'}</span>
            </span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
              {lang === 'gu' ? 'સાઇટ્સ પર સક્રિય' : lang === 'hi' ? 'साइट्स पर सक्रिय' : 'Active on Sites'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-white/20 text-xs">
            <div>
              <p className="text-[10px] text-indigo-100 uppercase font-black">{lang === 'gu' ? 'માસિક મૂળ વેતન' : lang === 'hi' ? 'मासिक मूल वेतन' : 'Monthly Base Wage'}</p>
              <p className="text-base font-bold font-mono text-white">{formatCurrency(kpiMetrics.monthlyCommitment)}</p>
            </div>
            <div>
              <p className="text-[10px] text-indigo-100 uppercase font-black">{lang === 'gu' ? 'બાકી એડવાન્સ' : lang === 'hi' ? 'बकाया अग्रिम' : 'Outstanding Advance'}</p>
              <p className="text-base font-bold font-mono text-rose-200">{formatCurrency(kpiMetrics.totalOutstandingAdvances)}</p>
            </div>
            <div>
              <p className="text-[10px] text-indigo-100 uppercase font-black">{lang === 'gu' ? 'મહિનાની ચુકવણી' : lang === 'hi' ? 'महीने का भुगतान' : 'Month Payout'} ({batchMonth})</p>
              <p className="text-base font-bold font-mono text-emerald-300">{formatCurrency(kpiMetrics.monthDisbursedNet)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. MAIN SUB-NAVIGATION TABS & CONTROLS */}
      <div className="flex flex-col lg:flex-row items-center justify-between gap-3 bg-slate-900 dark:bg-black p-2 rounded-[2rem] border border-slate-800">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full lg:w-auto scrollbar-none">
          <button
            onClick={() => setActiveTab('staff')}
            className={`whitespace-nowrap flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              activeTab === 'staff'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{lang === 'gu' ? 'સ્ટાફની યાદી' : lang === 'hi' ? 'कर्मचारियों की सूची' : 'Staff Roster'} ({staff.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('advance_ledger')}
            className={`whitespace-nowrap flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              activeTab === 'advance_ledger'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>{lang === 'gu' ? 'એડવાન્સિસ' : lang === 'hi' ? 'अग्रिम' : 'Advances'} ({advances.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('salary_ledger')}
            className={`whitespace-nowrap flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              activeTab === 'salary_ledger'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{lang === 'gu' ? 'પગાર ખાતાવહી' : lang === 'hi' ? 'वेतन खाता' : 'Salary Ledger'} ({payroll.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`whitespace-nowrap flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
              activeTab === 'reports'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>NEFT Reports</span>
          </button>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex items-center gap-2 self-end lg:self-auto">
          <button
            onClick={() => {
              setSelectedStaffIdForAdvance(undefined);
              setIsAdvanceModalOpen(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold flex items-center gap-1.5 transition shrink-0"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>{lang === 'gu' ? '+ એડવાન્સ' : lang === 'hi' ? '+ अग्रिम' : '+ Advance'}</span>
          </button>

          <button
            onClick={() => {
              setCalculatorStaffId(undefined);
              setCalculatorEditingRecord(undefined);
              setIsCalculatorModalOpen(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-blue-300 text-xs font-semibold flex items-center gap-1.5 transition shrink-0"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{lang === 'gu' ? '+ ગણતરી કરો' : lang === 'hi' ? '+ गणना करें' : '+ Compute'}</span>
          </button>

          <button
            onClick={handleOpenAddStaff}
            className="px-3.5 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20 flex items-center gap-1.5 transition active:scale-95 shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>{lang === 'gu' ? 'સ્ટાફ ઉમેરો' : lang === 'hi' ? 'स्टाफ जोड़ें' : 'Add Staff'}</span>
          </button>
        </div>
      </div>

      {/* TAB 1: STAFF MASTER ROSTER */}
      {activeTab === 'staff' && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={lang === 'gu' ? 'સ્ટાફને નામ, ફોન અથવા ફાળવેલ એસેટ કોડ દ્વારા શોધો...' : lang === 'hi' ? 'नाम, फोन या असाइन किए गए एसेट कोड द्वारा स्टाफ खोजें...' : 'Search staff by name, phone, assigned asset code...'}
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={staffRoleFilter}
                onChange={(e) => setStaffRoleFilter(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-slate-200 font-medium focus:outline-none focus:border-orange-500"
              >
                <option value="ALL">{lang === 'gu' ? 'તમામ હોદ્દાઓ' : lang === 'hi' ? 'सभी पद' : 'All Designations'}</option>
                <option value="ARGO Operator">ARGO Operator</option>
                <option value="Machine Operator">Machine Operator</option>
                <option value="Heavy Equipment Driver">Heavy Equipment Driver</option>
                <option value="Fleet Mechanic / Fitter">Fleet Mechanic / Fitter</option>
                <option value="Batching Technician">Batching Technician</option>
                <option value="Yard Supervisor">Yard Supervisor</option>
              </select>

              <button
                onClick={handleBatchAutoCalculate}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{lang === 'gu' ? 'ઓટો-કમ્પ્યુટ' : lang === 'hi' ? 'स्वतः-गणना' : 'Auto-Compute'} {batchMonth}</span>
              </button>
            </div>
          </div>

          {/* Staff Roster Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStaff.map((member) => (
              <div
                key={member.id}
                className="rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition text-slate-800 dark:text-white"
              >
                <div className="space-y-3">
                  {/* Top Name & Role */}
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {lang === 'gu' && member.name === 'Karan' ? 'કરણ' : lang === 'hi' && member.name === 'Karan' ? 'करन' : member.name}
                      </h3>
                      <span className="text-xs font-semibold text-orange-500">
                        {lang === 'gu' && member.role === 'ARGO Operator' ? 'આર્ગો (ARGO) ઓપરેટર' : lang === 'hi' && member.role === 'ARGO Operator' ? 'आर्गो (ARGO) ऑपरेटर' : member.role}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase ${
                        member.status === 'active'
                          ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {lang === 'gu' ? (member.status === 'active' ? 'સક્રિય' : member.status) : lang === 'hi' ? (member.status === 'active' ? 'सक्रिय' : member.status) : member.status}
                    </span>
                  </div>

                  {/* Details Card */}
                  <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">{lang === 'gu' ? 'ફોન:' : lang === 'hi' ? 'फ़ोन:' : 'Phone:'}</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{member.phone || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">{lang === 'gu' ? 'ફાળવેલ એસેટ:' : lang === 'hi' ? 'निर्दिष्ट एसेट:' : 'Assigned Asset:'}</span>
                      <span className="font-mono font-bold text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/50 px-1.5 py-0.5 rounded-lg border border-orange-200 dark:border-orange-900/50 text-[11px]">
                        {member.assignedMachineCode || 'Floater'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">{lang === 'gu' ? 'માસિક મૂળ વેતન:' : lang === 'hi' ? 'मासिक मूल वेतन:' : 'Monthly Base Wage:'}</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {formatCurrency(member.monthlyBaseSalary)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">{lang === 'gu' ? 'ઓવરટાઇમ દર:' : lang === 'hi' ? 'ओवरटाइम दर:' : 'Overtime Rate:'}</span>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        ₹{member.overtimeHourlyRate || member.dailyOvertimeRate || 150}/hr
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-1.5 mt-1.5">
                      <span className="text-rose-600 dark:text-rose-400 font-bold">{lang === 'gu' ? 'બાકી એડવાન્સ:' : lang === 'hi' ? 'बकाया अग्रिम:' : 'Outstanding Advance:'}</span>
                      <span className="font-mono font-black text-rose-600 dark:text-rose-400">
                        {formatCurrency(member.pendingAdvanceDeduction || 0)}
                      </span>
                    </div>
                    {member.bankAccountNo && (
                      <div className="flex justify-between text-[11px] text-slate-400 dark:text-slate-500">
                        <span>Bank A/C:</span>
                        <span className="font-mono">
                          {member.bankName} (••{member.bankAccountNo.slice(-4)})
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      setSelectedStaffIdForAdvance(member.id);
                      setIsAdvanceModalOpen(true);
                    }}
                    className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs transition text-center active:scale-95 shadow-sm"
                  >
                    {lang === 'gu' ? '+ એડવાન્સ' : lang === 'hi' ? '+ अग्रिम' : '+ Advance'}
                  </button>

                  <button
                    onClick={() => {
                      setCalculatorStaffId(member.id);
                      setCalculatorEditingRecord(undefined);
                      setIsCalculatorModalOpen(true);
                    }}
                    className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-black text-xs transition text-center active:scale-95 shadow-sm"
                  >
                    {lang === 'gu' ? 'પગારની ગણતરી કરો' : lang === 'hi' ? 'वेतन की गणना करें' : 'Compute Pay'}
                  </button>

                  <button
                    onClick={() => handleOpenEditStaff(member)}
                    title="Edit Profile"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition border border-slate-200 dark:border-slate-700"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  {onDeleteStaff && (
                    <button
                      onClick={() => {
                        setDeleteStaffTarget(member);
                      }}
                      title="Delete Staff"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-800 transition border border-rose-200 dark:border-rose-900/50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: ADVANCE PAYMENT LEDGER */}
      {activeTab === 'advance_ledger' && (
        <AdvanceLedgerView
          staff={staff}
          advances={advances}
          settings={settings}
          lang={lang}
          onOpenDisburseModal={(staffId) => {
            setSelectedStaffIdForAdvance(staffId);
            setIsAdvanceModalOpen(true);
          }}
          onDeleteAdvance={(id) => {
            if (onDeleteAdvance) onDeleteAdvance(id);
          }}
          onToggleAdvanceStatus={(id) => {
            if (onToggleAdvanceStatus) onToggleAdvanceStatus(id);
          }}
        />
      )}

      {/* TAB 3: SALARY LEDGER */}
      {activeTab === 'salary_ledger' && (
        <SalaryLedgerView
          staff={staff}
          payroll={payroll}
          settings={settings}
          lang={lang}
          onOpenCalculator={(staffId, record) => {
            setCalculatorStaffId(staffId);
            setCalculatorEditingRecord(record);
            setIsCalculatorModalOpen(true);
          }}
          onSelectRecordForPrint={(rec) => setSelectedPayslipForPrint(rec)}
          onToggleStatus={(id) => {
            if (onTogglePayrollStatus) onTogglePayrollStatus(id);
          }}
          onDeleteRecord={(id) => {
            if (onDeletePayrollRecord) onDeletePayrollRecord(id);
          }}
        />
      )}

      {/* TAB 4: SALARY REPORTS & BANK NEFT */}
      {activeTab === 'reports' && (
        <SalaryReportsView
          staff={staff}
          payroll={payroll}
          advances={advances}
          settings={settings}
        />
      )}

      {/* MODAL 1: ADD / EDIT STAFF */}
      {isStaffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl my-2 sm:my-auto">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-400" />
                <h3 className="text-sm font-bold uppercase tracking-wider">
                  {editingStaff ? 'Edit Staff / Operator Profile' : 'Add Operator / Staff Member'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsStaffModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStaffSubmit} className="p-6 space-y-4 text-slate-800 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Patel"
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Designation Role</label>
                  <select
                    value={staffForm.role}
                    onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  >
                    <option value="ARGO Operator">ARGO 4000 Lead Operator</option>
                    <option value="Heavy Equipment Driver">Heavy Equipment Driver</option>
                    <option value="Site Helper / Mixer Chute">Site Helper</option>
                    <option value="Fleet Mechanic / Fitter">Fleet Mechanic / Fitter</option>
                    <option value="Batching Technician">Batching Technician</option>
                    <option value="Yard Supervisor">Yard Supervisor</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    placeholder="9825012345"
                    value={staffForm.phone}
                    onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Monthly Base Salary (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    value={staffForm.monthlyBaseSalary}
                    onChange={(e) =>
                      setStaffForm({ ...staffForm, monthlyBaseSalary: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 font-bold focus:outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Overtime Rate (₹/Hr)
                  </label>
                  <input
                    type="number"
                    value={staffForm.dailyOvertimeRate}
                    onChange={(e) =>
                      setStaffForm({ ...staffForm, dailyOvertimeRate: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 font-bold focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Machine</label>
                  <input
                    type="text"
                    placeholder="ARGO-4001"
                    value={staffForm.assignedMachineCode}
                    onChange={(e) => setStaffForm({ ...staffForm, assignedMachineCode: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Initial Advance Balance (₹)
                  </label>
                  <input
                    type="number"
                    value={staffForm.pendingAdvanceDeduction}
                    onChange={(e) =>
                      setStaffForm({ ...staffForm, pendingAdvanceDeduction: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-rose-700 font-bold focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Banking & Statutory Details */}
              <div className="border-t border-slate-200 pt-3 space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Bank Account & Payout Details
                </h4>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Bank Name</label>
                    <input
                      type="text"
                      placeholder="State Bank of India"
                      value={staffForm.bankName}
                      onChange={(e) => setStaffForm({ ...staffForm, bankName: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Account Number
                    </label>
                    <input
                      type="text"
                      placeholder="30987123456"
                      value={staffForm.bankAccountNo}
                      onChange={(e) => setStaffForm({ ...staffForm, bankAccountNo: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">IFSC Code</label>
                    <input
                      type="text"
                      placeholder="SBIN0001234"
                      value={staffForm.bankIfsc}
                      onChange={(e) => setStaffForm({ ...staffForm, bankIfsc: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Aadhar / PAN Ref
                    </label>
                    <input
                      type="text"
                      placeholder="XXXX-XXXX-1234"
                      value={staffForm.panAadhar}
                      onChange={(e) => setStaffForm({ ...staffForm, panAadhar: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsStaffModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-900/20"
                >
                  {editingStaff ? 'Update Profile' : 'Save Staff Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: DISBURSE ADVANCE */}
      {isAdvanceModalOpen && (
        <AdvanceDisburseModal
          staff={staff}
          initialStaffId={selectedStaffIdForAdvance}
          onSaveAdvance={handleSaveAdvanceFromModal}
          onClose={() => setIsAdvanceModalOpen(false)}
          settings={settings}
          lang={lang}
        />
      )}

      {/* MODAL 3: WAGE CALCULATOR */}
      {isCalculatorModalOpen && (
        <SalaryCalculatorModal
          staff={staff}
          initialStaffId={calculatorStaffId}
          initialMonth={batchMonth}
          existingRecord={calculatorEditingRecord}
          settings={settings}
          onSaveRecord={handleSaveSalaryRecord}
          onClose={() => setIsCalculatorModalOpen(false)}
        />
      )}

      {/* MODAL 4: OFFICIAL PRINTABLE PAYSLIP */}
      {selectedPayslipForPrint && (
        <PayslipModal
          record={selectedPayslipForPrint}
          staffMember={staff.find((s) => s.id === selectedPayslipForPrint.staffId)}
          settings={settings}
          lang={lang}
          onClose={() => setSelectedPayslipForPrint(null)}
          onToggleStatus={(id) => {
            if (onTogglePayrollStatus) onTogglePayrollStatus(id);
          }}
        />
      )}

      {/* MODAL 5: CONFIRM DELETE STAFF */}
      <ConfirmDeleteModal
        isOpen={!!deleteStaffTarget}
        title={lang === 'gu' ? 'કર્મચારી કાઢી નાખો' : lang === 'hi' ? 'कर्मचारी हटाएं' : 'Delete Staff Member'}
        itemName={deleteStaffTarget ? `${deleteStaffTarget.name} • ${deleteStaffTarget.role} (${deleteStaffTarget.phone || 'No Phone'})` : ''}
        isPinLocked={settings.isPinLocked}
        masterPin={settings.masterPin}
        lang={lang}
        onConfirm={() => {
          if (deleteStaffTarget && onDeleteStaff) {
            onDeleteStaff(deleteStaffTarget.id);
            setDeleteStaffTarget(null);
          }
        }}
        onClose={() => setDeleteStaffTarget(null)}
      />
    </div>
  );
};
