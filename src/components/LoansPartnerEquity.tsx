import React, { useState } from 'react';
import { AssetLoan, PartnerEquity, Language, MachineAsset } from '../types/erp';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  Landmark,
  PieChart,
  PlusCircle,
  X,
  Trash2
} from 'lucide-react';

interface Props {
  loans: AssetLoan[];
  partners: PartnerEquity[];
  machines?: MachineAsset[];
  netProfit: number;
  lang: Language;
  onAddLoan: (loan: AssetLoan) => void;
  onDeleteLoan?: (loanId: string) => void;
  onAddPartner: (partner: PartnerEquity) => void;
  onDeletePartner?: (partnerId: string) => void;
  onRecordEmiPayment: (loanId: string) => void;
  onRecordPartnerDraw: (partnerId: string, amount: number) => void;
}

export const LoansPartnerEquity: React.FC<Props> = ({
  loans = [],
  partners = [],
  machines = [],
  netProfit = 0,
  lang,
  onAddLoan,
  onDeleteLoan,
  onAddPartner,
  onDeletePartner,
  onRecordEmiPayment,
  onRecordPartnerDraw,
}) => {
  const [activeTab, setActiveTab] = useState<'loans' | 'equity'>('loans');
  const [isLoanModalOpen, setIsLoanModalOpen] = useState(false);
  const [isPartnerModalOpen, setIsPartnerModalOpen] = useState(false);
  const [isDrawModalOpen, setIsDrawModalOpen] = useState(false);
  const [selectedPartnerForDraw, setSelectedPartnerForDraw] = useState<PartnerEquity | null>(null);
  const [drawAmount, setDrawAmount] = useState<number>(50000);

  // Loan form
  const [loanForm, setLoanForm] = useState<Partial<AssetLoan>>({
    machineName: 'Ajax Fiori ARGO 4000 Self-Loading Mixer',
    machineCode: 'ARGO-4001',
    financerName: 'HDFC Bank Commercial Vehicle Finance',
    loanAccountNo: '',
    principalAmount: 2600000,
    interestRatePercent: 8.5,
    tenureMonths: 48,
    monthlyEmiAmount: 64200,
    paidEmisCount: 12,
    nextEmiDueDate: '2026-09-05',
    status: 'active',
  });

  // Partner form
  const [partnerForm, setPartnerForm] = useState<Partial<PartnerEquity>>({
    partnerName: '',
    phone: '',
    ownershipPercent: 20,
    initialCapitalInvested: 1000000,
    totalDrawsTaken: 0,
  });

  const totalMonthlyEmi = loans
    .filter((l) => l.status === 'active')
    .reduce((sum, l) => sum + (l.monthlyEmiAmount || 0), 0);

  const totalFinancedPrincipal = loans.reduce(
    (sum, l) => sum + (l.principalAmount ?? l.totalPrincipal ?? 0),
    0
  );

  const totalCapitalInvested = partners.reduce(
    (sum, p) => sum + (p.initialCapitalInvested ?? p.capitalInvested ?? 0),
    0
  );

  const handleSaveLoan = (e: React.FormEvent) => {
    e.preventDefault();
    const principal = Number(loanForm.principalAmount) || 0;
    const emi = Number(loanForm.monthlyEmiAmount) || 0;
    const tenure = Number(loanForm.tenureMonths) || 48;
    const paid = Number(loanForm.paidEmisCount) || 0;
    const totalLoanCost = emi * tenure;
    const balance = Math.max(0, totalLoanCost - emi * paid);

    const newLoan: AssetLoan = {
      id: `ln-${Date.now()}`,
      machineName: loanForm.machineName || 'Equipment Asset',
      machineCode: loanForm.machineCode || 'ARGO-4000',
      financerName: loanForm.financerName || 'Commercial Bank',
      loanAccountNo: loanForm.loanAccountNo || `LA-${Date.now()}`,
      principalAmount: principal,
      interestRatePercent: Number(loanForm.interestRatePercent) || 8.5,
      tenureMonths: tenure,
      monthlyEmiAmount: emi,
      paidEmisCount: paid,
      remainingBalance: balance,
      nextEmiDueDate: loanForm.nextEmiDueDate || '2026-09-05',
      status: 'active',
    };

    onAddLoan(newLoan);
    setIsLoanModalOpen(false);
  };

  const handleSavePartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerForm.partnerName || !partnerForm.ownershipPercent) return;

    const newPart: PartnerEquity = {
      id: `pt-${Date.now()}`,
      partnerName: partnerForm.partnerName,
      phone: partnerForm.phone,
      ownershipPercent: Number(partnerForm.ownershipPercent) || 0,
      initialCapitalInvested: Number(partnerForm.initialCapitalInvested) || 0,
      totalDrawsTaken: 0,
      netDividendShare: (netProfit * (Number(partnerForm.ownershipPercent) || 0)) / 100,
    };

    onAddPartner(newPart);
    setIsPartnerModalOpen(false);
  };

  const handleSaveDraw = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartnerForDraw || drawAmount <= 0) return;
    onRecordPartnerDraw(selectedPartnerForDraw.id, drawAmount);
    setIsDrawModalOpen(false);
    setSelectedPartnerForDraw(null);
  };

  return (
    <div className="space-y-6">
      {/* Sub Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex overflow-x-auto pb-1 sm:pb-0 items-center gap-2 no-scrollbar">
          <button
            onClick={() => setActiveTab('loans')}
            className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-bold rounded-lg transition whitespace-nowrap ${
              activeTab === 'loans'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-300'
            }`}
          >
            <Landmark className="w-4 h-4" />
            Asset Loans & EMIs ({loans.length})
          </button>
          <button
            onClick={() => setActiveTab('equity')}
            className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-bold rounded-lg transition whitespace-nowrap ${
              activeTab === 'equity'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-300'
            }`}
          >
            <PieChart className="w-4 h-4" />
            Partner Equity & Dividends ({partners.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'loans' ? (
            <button
              onClick={() => setIsLoanModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-900/20 transition active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              Add Financed Loan
            </button>
          ) : (
            <button
              onClick={() => setIsPartnerModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-900/20 transition active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              Add Partner
            </button>
          )}
        </div>
      </div>

      {/* Loans View */}
      {activeTab === 'loans' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Total Monthly EMI Burden
              </span>
              <p className="text-xl font-bold font-mono text-slate-900 mt-1">
                {formatCurrency(totalMonthlyEmi)}
              </p>
              <span className="text-[11px] text-slate-500">Auto-debit from current account</span>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Total Capital Financed
              </span>
              <p className="text-xl font-bold font-mono text-slate-900 mt-1">
                {formatCurrency(totalFinancedPrincipal)}
              </p>
              <span className="text-[11px] text-slate-500">Across all fleet loans</span>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Active Loan Facilities
              </span>
              <p className="text-xl font-bold font-mono text-blue-600 mt-1">
                {loans.filter((l) => l.status === 'active').length} Active
              </p>
              <span className="text-[11px] text-slate-500">Commercial equipment finance</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {loans.map((loan) => {
              const machineName =
                loan.machineName ||
                machines.find((m) => m.id === loan.machineId || m.code === loan.machineCode)?.name ||
                loan.machineCode ||
                'Fleet Machine';
              const financer = loan.financerName || loan.financierBank || 'Commercial Bank';
              const interestRate = loan.interestRatePercent ?? loan.annualInterestRate ?? 8.5;
              const paidCount = loan.paidEmisCount ?? loan.totalPaidEmis ?? 0;
              const tenure = loan.tenureMonths || 48;
              const progressPct = tenure > 0 ? Math.min(100, Math.round((paidCount / tenure) * 100)) : 0;
              const balance = loan.remainingBalance ?? loan.outstandingPrincipalEstimate ?? 0;

              return (
                <div
                  key={loan.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {loan.machineCode || 'ASSET'}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 mt-1.5">{machineName}</h3>
                      <p className="text-xs text-slate-500">{financer}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-blue-700">
                        {interestRate}% p.a.
                      </span>
                      {onDeleteLoan && (
                        <button
                          onClick={() => {
                            if (confirm(`Delete loan record for ${machineName}?`)) {
                              onDeleteLoan(loan.id);
                            }
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                          title="Delete Loan Facility"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Repaid: {paidCount} of {tenure} EMIs</span>
                      <span className="font-bold text-slate-900">{progressPct}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                      <div
                        className="bg-blue-600 h-full rounded-full transition-all"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block font-semibold">Monthly EMI</span>
                      <span className="font-mono font-bold text-slate-900 text-sm">
                        {formatCurrency(loan.monthlyEmiAmount || 0)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block font-semibold">Next Due Date</span>
                      <span className="font-mono font-bold text-slate-800">
                        {formatDate(loan.nextEmiDueDate || loan.endDate || '2026-09-05')}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-600">
                      Balance: <strong className="text-rose-600 font-mono">{formatCurrency(balance)}</strong>
                    </span>
                    <button
                      onClick={() => onRecordEmiPayment(loan.id)}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-200 transition"
                    >
                      ✓ Record EMI Debit
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Partner Equity View */}
      {activeTab === 'equity' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block">
                Net Operating Profit for Dividend Pool
              </span>
              <p className="text-3xl font-black font-mono text-slate-900 mt-1">
                {formatCurrency(netProfit)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Automated pro-rata equity split calculated in real-time from master cashbook revenues & expenses.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="text-slate-600">Total Capital Base: <strong className="text-slate-900 font-mono">{formatCurrency(totalCapitalInvested)}</strong></p>
              <p className="text-slate-600">Total Partners: <strong className="text-slate-900 font-semibold">{partners.length} Shareholders</strong></p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {partners.map((p) => {
              const partnerName = p.partnerName || p.name || 'Partner';
              const ownership = p.ownershipPercent ?? p.sharePercent ?? 0;
              const capital = p.initialCapitalInvested ?? p.capitalInvested ?? 0;
              const draws = p.totalDrawsTaken ?? p.totalDrawingsWithdrawn ?? 0;
              const phone = p.phone || p.contactNumber || '';

              const profitShare = (netProfit * ownership) / 100;
              const netReceivableDividend = Math.max(0, profitShare - draws);

              return (
                <div
                  key={p.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">{partnerName}</h3>
                        <span className="text-xs text-slate-500">{phone || 'Partner'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-xs font-mono font-bold">
                          {ownership}% Equity
                        </span>
                        {onDeletePartner && (
                          <button
                            onClick={() => {
                              if (confirm(`Delete partner record for ${partnerName}?`)) {
                                onDeletePartner(p.id);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                            title="Delete Partner Account"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Capital Invested:</span>
                        <span className="font-mono font-semibold text-slate-800">{formatCurrency(capital)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Calculated Profit Share:</span>
                        <span className="font-mono font-bold text-emerald-600">{formatCurrency(profitShare)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Draws / Withdrawals:</span>
                        <span className="font-mono text-rose-600">-{formatCurrency(draws)}</span>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center text-xs">
                      <span className="text-slate-700 font-semibold">Net Dividend Due:</span>
                      <span className="font-mono font-black text-sm text-slate-900">{formatCurrency(netReceivableDividend)}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <button
                      onClick={() => {
                        setSelectedPartnerForDraw(p);
                        setIsDrawModalOpen(true);
                      }}
                      className="w-full py-2 px-3 rounded-lg bg-blue-50 hover:bg-blue-100 text-xs font-bold text-blue-700 border border-blue-200 transition"
                    >
                      + Record Partner Drawing
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Record Partner Draw Modal */}
      {isDrawModalOpen && selectedPartnerForDraw && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <h3 className="text-sm font-bold uppercase tracking-wider">Record Partner Profit Drawing</h3>
              <button onClick={() => setIsDrawModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDraw} className="p-6 space-y-4 text-slate-800">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <p className="text-slate-900 font-bold">{selectedPartnerForDraw.partnerName || selectedPartnerForDraw.name || 'Partner'}</p>
                <p className="text-slate-500">Equity Share: {selectedPartnerForDraw.ownershipPercent ?? selectedPartnerForDraw.sharePercent ?? 0}%</p>
                <p className="text-slate-500">Total Drawn Till Date: <strong className="text-slate-800 font-mono">{formatCurrency(selectedPartnerForDraw.totalDrawsTaken ?? selectedPartnerForDraw.totalDrawingsWithdrawn ?? 0)}</strong></p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Drawing Amount (₹)</label>
                <input
                  type="number"
                  required
                  min="1000"
                  step="1000"
                  value={drawAmount}
                  onChange={(e) => setDrawAmount(parseFloat(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsDrawModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-900/20"
                >
                  Save Partner Draw
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Loan Modal */}
      {isLoanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                <Landmark className="w-4 h-4 text-blue-400" />
                Add Commercial Asset Loan Facility
              </h3>
              <button onClick={() => setIsLoanModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLoan} className="p-6 space-y-4 text-slate-800">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Equipment Name</label>
                <input
                  type="text"
                  required
                  value={loanForm.machineName}
                  onChange={(e) => setLoanForm({ ...loanForm, machineName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Financer / Bank</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. HDFC Commercial Finance"
                    value={loanForm.financerName}
                    onChange={(e) => setLoanForm({ ...loanForm, financerName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Loan Account No.</label>
                  <input
                    type="text"
                    placeholder="e.g. LN-9988112"
                    value={loanForm.loanAccountNo}
                    onChange={(e) => setLoanForm({ ...loanForm, loanAccountNo: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Principal (₹)</label>
                  <input
                    type="number"
                    required
                    value={loanForm.principalAmount}
                    onChange={(e) => setLoanForm({ ...loanForm, principalAmount: parseFloat(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Interest (% p.a.)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={loanForm.interestRatePercent}
                    onChange={(e) => setLoanForm({ ...loanForm, interestRatePercent: parseFloat(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly EMI (₹)</label>
                  <input
                    type="number"
                    required
                    value={loanForm.monthlyEmiAmount}
                    onChange={(e) => setLoanForm({ ...loanForm, monthlyEmiAmount: parseFloat(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tenure (Months)</label>
                  <input
                    type="number"
                    value={loanForm.tenureMonths}
                    onChange={(e) => setLoanForm({ ...loanForm, tenureMonths: parseInt(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Next EMI Due Date</label>
                  <input
                    type="date"
                    value={loanForm.nextEmiDueDate}
                    onChange={(e) => setLoanForm({ ...loanForm, nextEmiDueDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsLoanModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-900/20"
                >
                  Save Loan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Partner Modal */}
      {isPartnerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                <PieChart className="w-4 h-4 text-blue-400" />
                Add Business Partner / Shareholder
              </h3>
              <button onClick={() => setIsPartnerModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePartner} className="p-6 space-y-4 text-slate-800">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Partner Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Vikramaditya Solanki"
                  value={partnerForm.partnerName}
                  onChange={(e) => setPartnerForm({ ...partnerForm, partnerName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ownership Percent (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={partnerForm.ownershipPercent}
                    onChange={(e) => setPartnerForm({ ...partnerForm, ownershipPercent: parseFloat(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Capital (₹)</label>
                  <input
                    type="number"
                    value={partnerForm.initialCapitalInvested}
                    onChange={(e) => setPartnerForm({ ...partnerForm, initialCapitalInvested: parseFloat(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsPartnerModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-900/20"
                >
                  Save Partner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
