import React, { useState, useMemo } from 'react';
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
  createWhatsAppPayslipLink,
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
  onDeletePayrollRecord?: (id: string) => void;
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
  onDeletePayrollRecord,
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

  const [isCalculatorModalOpen, setIsCalculatorModalOpen] = useState(false);
  const [calculatorStaffId, setCalculatorStaffId] = useState<string | undefined>();
  const [calculatorEditingRecord, setCalculatorEditingRecord] = useState<PayrollRecord | undefined>();

  const [selectedPayslipForPrint, setSelectedPayslipForPrint] = useState<PayrollRecord | null>(null);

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
  };

  // Batch Auto-Calculate Payroll for all active staff
  const handleBatchAutoCalculate = () => {
    if (onBatchGeneratePayroll) {
      onBatchGeneratePayroll(batchMonth);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Global KPI Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Active Operators & Crew
            </span>
            <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
              {kpiMetrics.activeStaff}{' '}
              <span className="text-xs font-normal text-slate-500">/ {kpiMetrics.totalStaff} staff</span>
            </div>
            <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">Deployed across active sites</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Monthly Base Wage Commitment
            </span>
            <div className="text-xl font-extrabold font-mono text-slate-900 mt-1">
              {formatCurrency(kpiMetrics.monthlyCommitment)}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">Monthly base salary liability</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Outstanding Advances (Loan)
            </span>
            <div className="text-xl font-extrabold font-mono text-rose-600 mt-1">
              {formatCurrency(kpiMetrics.totalOutstandingAdvances)}
            </div>
            <p className="text-[11px] text-rose-700 mt-0.5">Recoverable in upcoming wages</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <CreditCard className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Month Payout ({batchMonth})
            </span>
            <div className="text-xl font-extrabold font-mono text-emerald-600 mt-1">
              {formatCurrency(kpiMetrics.monthDisbursedNet)}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {kpiMetrics.monthPayrollCount} calculated payslips
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Systematic Sub-Navigation Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-none flex-nowrap sm:flex-wrap">
          <button
            onClick={() => setActiveTab('staff')}
            className={`whitespace-nowrap flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition shrink-0 ${
              activeTab === 'staff'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-300'
            }`}
          >
            <Users className="w-4 h-4" />
            Staff Master Roster ({staff.length})
          </button>

          <button
            onClick={() => setActiveTab('advance_ledger')}
            className={`whitespace-nowrap flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition shrink-0 ${
              activeTab === 'advance_ledger'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-300'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            Advance Payment Ledger ({advances.length})
          </button>

          <button
            onClick={() => setActiveTab('salary_ledger')}
            className={`whitespace-nowrap flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition shrink-0 ${
              activeTab === 'salary_ledger'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-300'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Salary Ledger ({payroll.length})
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`whitespace-nowrap flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition shrink-0 ${
              activeTab === 'reports'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-300'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            Salary Reports & Bank NEFT
          </button>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setSelectedStaffIdForAdvance(undefined);
              setIsAdvanceModalOpen(true);
            }}
            className="px-3 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shrink-0"
          >
            <CreditCard className="w-3.5 h-3.5 text-amber-700" />
            + Disburse Advance
          </button>

          <button
            onClick={() => {
              setCalculatorStaffId(undefined);
              setCalculatorEditingRecord(undefined);
              setIsCalculatorModalOpen(true);
            }}
            className="px-3 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-300 text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shrink-0"
          >
            <Calendar className="w-3.5 h-3.5 text-blue-700" />
            + Calculate Salary
          </button>

          <button
            onClick={handleOpenAddStaff}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-900/20 flex items-center gap-1.5 transition active:scale-95 shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            Add Staff
          </button>
        </div>
      </div>

      {/* TAB 1: STAFF MASTER ROSTER */}
      {activeTab === 'staff' && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search staff by name, phone, assigned asset code..."
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={staffRoleFilter}
                onChange={(e) => setStaffRoleFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 font-medium"
              >
                <option value="ALL">All Designations</option>
                <option value="ARGO Operator">ARGO Operator</option>
                <option value="Machine Operator">Machine Operator</option>
                <option value="Heavy Equipment Driver">Heavy Equipment Driver</option>
                <option value="Fleet Mechanic / Fitter">Fleet Mechanic / Fitter</option>
                <option value="Batching Technician">Batching Technician</option>
                <option value="Yard Supervisor">Yard Supervisor</option>
              </select>

              <button
                onClick={handleBatchAutoCalculate}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Auto-Compute {batchMonth} Payroll
              </button>
            </div>
          </div>

          {/* Staff Roster Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStaff.map((member) => (
              <div
                key={member.id}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 transition"
              >
                <div className="space-y-3">
                  {/* Top Name & Role */}
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{member.name}</h3>
                      <span className="text-xs font-semibold text-blue-600">{member.role}</span>
                    </div>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase ${
                        member.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {member.status}
                    </span>
                  </div>

                  {/* Details Card */}
                  <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50/70 p-3 rounded-lg border border-slate-100">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Phone:</span>
                      <span className="font-semibold text-slate-800">{member.phone || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Assigned Asset:</span>
                      <span className="font-mono font-bold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                        {member.assignedMachineCode || 'Floater'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Monthly Base Wage:</span>
                      <span className="font-mono font-bold text-slate-900">
                        {formatCurrency(member.monthlyBaseSalary)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Overtime Rate:</span>
                      <span className="font-mono font-bold text-emerald-700">
                        ₹{member.overtimeHourlyRate || member.dailyOvertimeRate || 150}/hr
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-1.5 mt-1.5">
                      <span className="text-rose-700 font-bold">Outstanding Advance:</span>
                      <span className="font-mono font-black text-rose-600">
                        {formatCurrency(member.pendingAdvanceDeduction || 0)}
                      </span>
                    </div>
                    {member.bankAccountNo && (
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Bank A/C:</span>
                        <span className="font-mono">
                          {member.bankName} (••{member.bankAccountNo.slice(-4)})
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      setSelectedStaffIdForAdvance(member.id);
                      setIsAdvanceModalOpen(true);
                    }}
                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold transition text-center"
                  >
                    + Advance
                  </button>

                  <button
                    onClick={() => {
                      setCalculatorStaffId(member.id);
                      setCalculatorEditingRecord(undefined);
                      setIsCalculatorModalOpen(true);
                    }}
                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-300 text-xs font-bold transition text-center"
                  >
                    Compute Pay
                  </button>

                  <button
                    onClick={() => handleOpenEditStaff(member)}
                    title="Edit Profile"
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition border border-slate-200"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  {onDeleteStaff && (
                    <button
                      onClick={() => {
                        if (window.confirm(`Remove staff member ${member.name}?`)) {
                          onDeleteStaff(member.id);
                        }
                      }}
                      title="Delete Staff"
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition border border-rose-200"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl my-auto">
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
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Designation Role</label>
                  <select
                    value={staffForm.role}
                    onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 font-bold focus:outline-none focus:border-blue-500"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 font-bold focus:outline-none focus:border-blue-500"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-rose-700 font-bold focus:outline-none focus:border-blue-500"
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
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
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
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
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
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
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
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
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
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-900/20"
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
          onClose={() => setSelectedPayslipForPrint(null)}
          onToggleStatus={(id) => {
            if (onTogglePayrollStatus) onTogglePayrollStatus(id);
          }}
        />
      )}
    </div>
  );
};
