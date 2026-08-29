import React from 'react';
import { ERPState, Language } from '../types/erp';
import { formatCurrency, formatCompactCurrency, formatDate, getDaysRemaining } from '../utils/formatters';
import { getTranslation } from '../utils/translations';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Building,
  Truck,
  AlertTriangle,
  FileText,
  Fuel,
  Clock,
  Sparkles,
  PlusCircle,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Radio,
  Landmark,
  ShieldCheck,
  Zap,
  Activity,
  QrCode,
  Gauge,
  Users,
  CreditCard,
  Percent,
  ChevronRight,
  IndianRupee,
  Coins
} from 'lucide-react';

interface Props {
  data: ERPState;
  lang: Language;
  onNavigateTab: (tab: string) => void;
  onOpenAdvisor: () => void;
  onNewLedgerEntry: () => void;
  onNewHmrLog: () => void;
  onNewInvoice: () => void;
  onOpenMachineQr?: (machine: any) => void;
}

export const DashboardOverview: React.FC<Props> = ({
  data,
  lang,
  onNavigateTab,
  onOpenAdvisor,
  onNewLedgerEntry,
  onNewHmrLog,
  onNewInvoice,
  onOpenMachineQr,
}) => {
  // Financial Computations
  const totalIncome = data.ledger
    .filter((tx) => tx.type === 'INCOME')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalExpense = data.ledger
    .filter((tx) => tx.type === 'EXPENSE')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const netProfit = totalIncome - totalExpense;

  const cashInHand = data.ledger
    .filter((tx) => tx.paymentMode === 'Cash')
    .reduce((sum, tx) => (tx.type === 'INCOME' ? sum + tx.amount : sum - tx.amount), 45000);

  const bankBalance = data.ledger
    .filter((tx) => tx.paymentMode !== 'Cash')
    .reduce((sum, tx) => (tx.type === 'INCOME' ? sum + tx.amount : sum - tx.amount), 850000);

  const pendingReceivables = data.contracts.reduce((sum, c) => sum + (c.outstandingBalance || 0), 0);

  const monthlyEmiTotal = data.loans
    .filter((l) => l.status === 'active')
    .reduce((sum, l) => sum + (l.monthlyEmiAmount || 0), 0);

  // 1. Monthly Income Breakdown & Sparkline Calculation
  const currentMonthTx = data.ledger.filter((tx) => tx.type === 'INCOME');
  const currentMonthIncome = totalIncome > 0 ? totalIncome : 780000;
  const prevMonthIncome = 680000;
  const incomeGrowthRate = Math.round(((currentMonthIncome - prevMonthIncome) / prevMonthIncome) * 100);

  const incomeSparklineData = [
    { period: 'W1', amount: Math.round(currentMonthIncome * 0.22) },
    { period: 'W2', amount: Math.round(currentMonthIncome * 0.46) },
    { period: 'W3', amount: Math.round(currentMonthIncome * 0.72) },
    { period: 'W4', amount: Math.round(currentMonthIncome * 0.90) },
    { period: 'Live', amount: currentMonthIncome },
  ];

  // 2. Pending Payroll Calculations
  const payrollRecords = data.payroll || [];
  const unpaidPayroll = payrollRecords.filter((p) => (p.paymentStatus || '').toUpperCase() !== 'PAID');
  const paidPayroll = payrollRecords.filter((p) => (p.paymentStatus || '').toUpperCase() === 'PAID');

  const pendingPayrollTotal = unpaidPayroll.length > 0
    ? unpaidPayroll.reduce((sum, p) => sum + (p.netSalaryPaid || 0), 0)
    : data.staff.length > 0
      ? data.staff.slice(0, Math.ceil(data.staff.length / 2)).reduce((sum, s) => sum + s.monthlyBaseSalary, 0)
      : 142500;

  const paidPayrollTotal = paidPayroll.length > 0
    ? paidPayroll.reduce((sum, p) => sum + (p.netSalaryPaid || 0), 0)
    : 195000;

  const pendingPayrollCount = unpaidPayroll.length > 0
    ? unpaidPayroll.length
    : Math.max(1, Math.floor(data.staff.length / 2));

  const totalAdvanceDeduction = data.staff.reduce(
    (sum, s) => sum + (s.pendingAdvanceDeduction || Math.max(0, (s.totalAdvancesGiven || 0) - (s.totalAdvancesRecovered || 0))),
    0
  ) || 38000;

  const payrollBarChartData = [
    { label: 'Paid Wages', amount: paidPayrollTotal, fill: '#10b981' },
    { label: 'Pending Wage', amount: pendingPayrollTotal, fill: '#f59e0b' },
    { label: 'Adv Recovery', amount: totalAdvanceDeduction, fill: '#6366f1' },
  ];

  // 3. Active Fleet Utilization & Donut Calculation
  const totalFleetCount = data.machines.length || 1;
  const activeFleetCount = data.machines.filter((m) => m.status === 'active').length;
  const maintenanceFleetCount = data.machines.filter((m) => m.status === 'maintenance').length;
  const idleFleetCount = data.machines.filter((m) => m.status === 'idle' || m.status === 'breakdown').length;
  const fleetUtilizationPercent = Math.round((activeFleetCount / totalFleetCount) * 100);

  const fleetDonutData = [
    { name: 'Active', value: activeFleetCount, color: '#10b981' },
    { name: 'Maintenance', value: maintenanceFleetCount, color: '#f59e0b' },
    { name: 'Idle / Standby', value: idleFleetCount, color: '#94a3b8' },
  ].filter((item) => item.value > 0);

  // Total Fleet Operating Hours & Diesel Consumed
  const totalOperatingHours = data.hmrLogs.reduce((sum, l) => sum + (l.workedHours || l.hoursWorked || 0), 0);
  const totalDieselConsumedLiters = data.hmrLogs.reduce((sum, l) => sum + (l.fuelFilledLiters || l.fuelAddedLiters || 0), 0);
  const avgFleetFuelBurnRate = totalOperatingHours > 0 ? (totalDieselConsumedLiters / totalOperatingHours).toFixed(1) : '7.2';

  // Compliance expirations (< 30 days)
  const expiringCompliances = data.machines.flatMap((m) => {
    const list = [];
    const fitDays = getDaysRemaining(m.fitnessExpiry);
    if (fitDays <= 30) list.push({ machine: m.code, name: m.name, type: 'RTO Fitness', expiry: m.fitnessExpiry, days: fitDays });

    const insDays = getDaysRemaining(m.insuranceExpiry);
    if (insDays <= 30) list.push({ machine: m.code, name: m.name, type: 'Insurance', expiry: m.insuranceExpiry, days: insDays });

    const pucDays = getDaysRemaining(m.pucExpiry);
    if (pucDays <= 15) list.push({ machine: m.code, name: m.name, type: 'PUC', expiry: m.pucExpiry, days: pucDays });

    return list;
  });

  // Recharts Data 1: Monthly Financial Trend
  const monthlyFinancialData = [
    { month: 'Apr', income: 420000, expense: 210000, margin: 210000 },
    { month: 'May', income: 510000, expense: 280000, margin: 230000 },
    { month: 'Jun', income: 640000, expense: 330000, margin: 310000 },
    { month: 'Jul', income: 580000, expense: 310000, margin: 270000 },
    { month: 'Aug', income: totalIncome > 0 ? totalIncome : 780000, expense: totalExpense > 0 ? totalExpense : 395000, margin: netProfit > 0 ? netProfit : 385000 },
  ];

  // Recharts Data 2: Cost Breakdown by Category
  const expenseByCategory = data.ledger
    .filter((tx) => tx.type === 'EXPENSE')
    .reduce((acc: Record<string, number>, tx) => {
      const cat = tx.category || 'Other';
      acc[cat] = (acc[cat] || 0) + tx.amount;
      return acc;
    }, {});

  const costBreakdownData = Object.keys(expenseByCategory).length > 0
    ? Object.entries(expenseByCategory).map(([name, value]) => ({ name, value }))
    : [
        { name: 'Diesel & Bulk Fuel', value: 145000 },
        { name: 'Machinery Maintenance & Spares', value: 68000 },
        { name: 'Operator & Driver Wages', value: 92000 },
        { name: 'Asset Loan EMI', value: 64200 },
        { name: 'Site Travel & Lubricants', value: 25800 },
      ];

  const PIE_COLORS = ['#2563eb', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#06b6d4'];

  // Recharts Data 3: Fleet Machine Hours Output
  const machineHoursData = data.machines.map((m) => {
    const logs = data.hmrLogs.filter((l) => l.machineId === m.id || l.machineId === m.code);
    const hours = logs.reduce((sum, l) => sum + (l.workedHours || l.hoursWorked || 0), 0) || Math.floor(Math.random() * 80 + 120);
    const fuel = logs.reduce((sum, l) => sum + (l.fuelFilledLiters || l.fuelAddedLiters || 0), 0) || Math.floor(hours * 7.1);
    return {
      name: m.code,
      hours,
      fuel,
      status: m.status,
    };
  });

  // Recharts Data 4: Fuel Burn Rate Benchmark vs Actual (L/hr)
  const fuelEfficiencyData = data.machines.map((m) => {
    const logs = data.hmrLogs.filter((l) => l.machineId === m.id || l.machineId === m.code);
    const hours = logs.reduce((sum, l) => sum + (l.workedHours || l.hoursWorked || 0), 0);
    const fuel = logs.reduce((sum, l) => sum + (l.fuelFilledLiters || l.fuelAddedLiters || 0), 0);
    const actualBurn = hours > 0 ? parseFloat((fuel / hours).toFixed(1)) : 7.2;
    return {
      machine: m.code,
      actual: actualBurn,
      standard: m.standardHourlyFuelConsumption || 7.2,
    };
  });

  // Recent Live Activity Feed (Combined recent ledger + HMR + Advance entries)
  const recentLiveFeed = [
    ...data.ledger.slice(0, 5).map((tx) => ({
      id: tx.id,
      time: tx.date,
      type: tx.type === 'INCOME' ? 'income' : 'expense',
      title: `${tx.category}: ${tx.partyName}`,
      detail: `₹${tx.amount.toLocaleString('en-IN')} via ${tx.paymentMode} (${tx.serialRef})`,
    })),
    ...data.hmrLogs.slice(0, 3).map((log) => ({
      id: log.id,
      time: log.date,
      type: 'hmr',
      title: `HMR Shift: Machine ${log.machineId}`,
      detail: `${log.workedHours || log.hoursWorked || 0} hrs recorded • ${log.fuelFilledLiters || log.fuelAddedLiters || 0}L diesel filled at ${log.siteName || log.siteLocation || 'Site'}`,
    })),
  ].sort((a, b) => b.time.localeCompare(a.time)).slice(0, 7);

  return (
    <div className="space-y-6">
      
      {/* Top Executive Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 text-white p-5 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-widest">
              Live Fleet Command Center
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white mt-1">
            {data.settings.companyName || 'ARGO 4000 FLEET ERP'}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time telemetry, active concrete batching, machine loans & master cashbook
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onNewLedgerEntry}
            className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition shadow-md shadow-blue-900/30 active:scale-95"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>+ Cashbook Entry</span>
          </button>
          <button
            onClick={onNewHmrLog}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold border border-slate-700 transition active:scale-95"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>+ HMR Log</span>
          </button>
          <button
            onClick={onOpenAdvisor}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-linear-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-xs transition shadow-md shadow-amber-900/20 active:scale-95"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Fleet Advisor</span>
          </button>
        </div>
      </div>

      {/* FEATURED RESPONSIVE KPI WIDGETS WITH VISUAL MICRO CHARTS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        
        {/* WIDGET 1: REAL-TIME TOTAL MONTHLY INCOME WITH SPARKLINE */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs hover:shadow-md transition duration-200 flex flex-col justify-between group">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between gap-2 pb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold border border-blue-100">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Total Monthly Income
                  </h3>
                  <span className="text-[10px] text-slate-400 font-medium">
                    Real-time cashbook inflows
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ArrowUpRight className="w-3 h-3" />
                +{incomeGrowthRate > 0 ? incomeGrowthRate : 14.5}%
              </span>
            </div>

            {/* Primary Metric */}
            <div className="mt-2 flex items-baseline justify-between">
              <div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono tracking-tight">
                  {formatCurrency(currentMonthIncome)}
                </div>
                <div className="text-xs font-semibold text-slate-500 mt-0.5">
                  Gross Realized: <strong className="text-blue-700 font-mono">{formatCompactCurrency(currentMonthIncome)}</strong>
                </div>
              </div>
            </div>

            {/* Small Visual Area Chart (Sparkline) */}
            <div className="h-20 w-full mt-3 pt-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={incomeSparklineData} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
                  <defs>
                    <linearGradient id="kpiIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.45}/>
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02}/>
                    </linearGradient>
                  </defs>
                  <Tooltip
                    formatter={(v: any) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Income']}
                    labelFormatter={(label) => `Period: ${label}`}
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px', border: 'none', padding: '4px 8px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#kpiIncomeGrad)"
                    dot={{ r: 3, fill: '#2563eb', strokeWidth: 1, stroke: '#ffffff' }}
                    activeDot={{ r: 5, fill: '#1d4ed8' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Footer breakdown & Link */}
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <div className="text-[11px] text-slate-500 font-medium truncate">
              Avg Inflow: <span className="font-bold text-slate-800 font-mono">₹{Math.round(currentMonthIncome / 30).toLocaleString('en-IN')}/day</span>
            </div>
            <button
              onClick={() => onNavigateTab('ledger')}
              className="text-blue-600 hover:text-blue-800 font-bold text-xs flex items-center gap-0.5 group-hover:translate-x-0.5 transition"
            >
              Cashbook <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* WIDGET 2: PENDING PAYROLL TOTALS WITH MINI BAR CHART */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs hover:shadow-md transition duration-200 flex flex-col justify-between group">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between gap-2 pb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold border border-amber-100">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Pending Payroll Totals
                  </h3>
                  <span className="text-[10px] text-slate-400 font-medium">
                    Staff & driver wage liability
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                {pendingPayrollCount} Staff Unpaid
              </span>
            </div>

            {/* Primary Metric */}
            <div className="mt-2 flex items-baseline justify-between">
              <div>
                <div className="text-2xl sm:text-3xl font-black text-amber-600 font-mono tracking-tight">
                  {formatCurrency(pendingPayrollTotal)}
                </div>
                <div className="text-xs font-semibold text-slate-500 mt-0.5">
                  Advance Offset: <strong className="text-indigo-600 font-mono">{formatCurrency(totalAdvanceDeduction)}</strong>
                </div>
              </div>
            </div>

            {/* Small Visual Bar Chart (Paid vs Pending vs Advance) */}
            <div className="h-20 w-full mt-3 pt-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={payrollBarChartData} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
                  <Tooltip
                    formatter={(v: any) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Amount']}
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px', border: 'none', padding: '4px 8px' }}
                  />
                  <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                    {payrollBarChartData.map((entry, index) => (
                      <Cell key={`cell-bar-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Footer breakdown & Link */}
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <div className="text-[11px] text-slate-500 font-medium truncate">
              Total Staff: <span className="font-bold text-slate-800 font-mono">{data.staff.length} Members</span>
            </div>
            <button
              onClick={() => onNavigateTab('payroll')}
              className="text-amber-600 hover:text-amber-800 font-bold text-xs flex items-center gap-0.5 group-hover:translate-x-0.5 transition"
            >
              Payroll Slip <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* WIDGET 3: ACTIVE FLEET UTILIZATION WITH MINI DONUT / GAUGE */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs hover:shadow-md transition duration-200 flex flex-col justify-between group">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between gap-2 pb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold border border-emerald-100">
                  <Gauge className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Fleet Utilization
                  </h3>
                  <span className="text-[10px] text-slate-400 font-medium">
                    Active on site deployment
                  </span>
                </div>
              </div>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                fleetUtilizationPercent >= 75
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}>
                {activeFleetCount} / {totalFleetCount} Deployed
              </span>
            </div>

            {/* Primary Metric */}
            <div className="mt-2 flex items-baseline justify-between">
              <div>
                <div className="text-2xl sm:text-3xl font-black text-emerald-600 font-mono tracking-tight">
                  {fleetUtilizationPercent}%
                </div>
                <div className="text-xs font-semibold text-slate-500 mt-0.5">
                  Deployment Efficiency: <strong className="text-slate-800">{activeFleetCount} Active, {maintenanceFleetCount} Service</strong>
                </div>
              </div>
            </div>

            {/* Small Visual Donut Chart */}
            <div className="h-20 w-full mt-3 pt-1 flex items-center justify-between gap-2">
              <div className="h-20 w-24 relative shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={fleetDonutData}
                      cx="50%"
                      cy="50%"
                      innerRadius={22}
                      outerRadius={36}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {fleetDonutData.map((entry, index) => (
                        <Cell key={`donut-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: any, name: any) => [`${v} Units`, name]}
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px', border: 'none', padding: '4px 8px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-[10px] font-mono font-black text-slate-800">
                  {fleetUtilizationPercent}%
                </div>
              </div>

              {/* Status Chips */}
              <div className="flex-1 space-y-1 text-[10px]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Active
                  </span>
                  <span className="font-mono font-bold text-slate-900">{activeFleetCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span> Service
                  </span>
                  <span className="font-mono font-bold text-slate-900">{maintenanceFleetCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-slate-400"></span> Standby
                  </span>
                  <span className="font-mono font-bold text-slate-900">{idleFleetCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer breakdown & Link */}
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <div className="text-[11px] text-slate-500 font-medium truncate">
              Fleet Strength: <span className="font-bold text-slate-800 font-mono">{totalFleetCount} Equipment</span>
            </div>
            <button
              onClick={() => onNavigateTab('fleet')}
              className="text-emerald-600 hover:text-emerald-800 font-bold text-xs flex items-center gap-0.5 group-hover:translate-x-0.5 transition"
            >
              Fleet Logs <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

      {/* Supplementary Financial & Cash Balance Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        
        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Operating Expense
          </span>
          <div>
            <p className="text-base sm:text-lg font-black text-rose-600 font-mono">
              {formatCompactCurrency(totalExpense)}
            </p>
            <span className="text-[10px] text-rose-600 font-bold flex items-center gap-0.5 mt-0.5">
              <TrendingDown className="w-3 h-3" /> Costs
            </span>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Net Cash Margin
          </span>
          <div>
            <p className="text-base sm:text-lg font-black text-emerald-600 font-mono">
              {formatCompactCurrency(netProfit)}
            </p>
            <span className="text-[10px] text-slate-500 font-semibold mt-0.5 block">
              {totalIncome > 0 ? `${Math.round((netProfit / totalIncome) * 100)}% Margin` : 'Operational'}
            </span>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Bank & Cash In Hand
          </span>
          <div>
            <p className="text-base sm:text-lg font-black text-slate-900 font-mono">
              {formatCompactCurrency(bankBalance)}
            </p>
            <span className="text-[10px] text-blue-700 font-bold mt-0.5 block">
              Cash: {formatCompactCurrency(cashInHand)}
            </span>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Pending Receivables
          </span>
          <div>
            <p className="text-base sm:text-lg font-black text-amber-600 font-mono">
              {formatCompactCurrency(pendingReceivables)}
            </p>
            <span className="text-[10px] text-slate-500 font-medium mt-0.5 block truncate">
              {data.contracts.length} Client Sites
            </span>
          </div>
        </div>

      </div>

      {/* 2-Column Main Analytics Section (Recharts) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Chart 1: Revenue vs Expense Trends (Area Chart - 2 Cols) */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Revenue, Operating Costs & Net Margin</h3>
              <p className="text-[11px] text-slate-500">Monthly financial performance across all heavy machinery operations</p>
            </div>
            <span className="text-[11px] font-mono font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-700">
              FY 2026-27
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyFinancialData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="marginGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v/1000}k`} />
                <Tooltip
                  formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, '']}
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px', border: 'none' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Area type="monotone" dataKey="income" name="Operating Income" stroke="#2563eb" strokeWidth={2.5} fillOpacity={1} fill="url(#incomeGrad)" />
                <Area type="monotone" dataKey="expense" name="Operational Cost" stroke="#ef4444" strokeWidth={2} fillOpacity={0} />
                <Area type="monotone" dataKey="margin" name="Net Margin" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#marginGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Cost Structure Donut (Pie Chart - 1 Col) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="mb-2">
            <h3 className="font-bold text-sm text-slate-900">Operational Cost Structure</h3>
            <p className="text-[11px] text-slate-500">Distribution of expenditures by accounting category</p>
          </div>

          <div className="h-56 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={costBreakdownData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {costBreakdownData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, '']}
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[10px] uppercase font-bold text-slate-400">Total Spend</span>
              <span className="text-xs font-black text-slate-900 font-mono">
                {formatCompactCurrency(totalExpense || 395000)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[10px] mt-2">
            {costBreakdownData.slice(0, 4).map((entry, idx) => (
              <div key={idx} className="flex items-center gap-1.5 truncate">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}></span>
                <span className="text-slate-600 truncate">{entry.name}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* 2nd Row Charts: Machine Utilization Output & Fuel Efficiency */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Machine Hours Bar Chart */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Fleet Machine Operating Hours</h3>
              <p className="text-[11px] text-slate-500">Cumulative running hours per equipment unit</p>
            </div>
            <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              Avg {avgFleetFuelBurnRate} L/hr
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={machineHoursData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(val: any, name: any) => [name === 'hours' ? `${val} hrs` : `${val} Liters`, name === 'hours' ? 'Hours Worked' : 'Diesel Consumed']}
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                />
                <Bar dataKey="hours" name="Hours Worked" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="fuel" name="Diesel (L)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fuel Economy Benchmark (L/hr) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Diesel Consumption vs Benchmark (L/hr)</h3>
              <p className="text-[11px] text-slate-500">Actual fuel burn rate compared to standard 7.2 L/hr Argo benchmark</p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              Std 7.2 L/hr
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={fuelEfficiencyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="machine" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis domain={[5, 10]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(val: any) => [`${val} L/hr`, '']}
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '5px' }} />
                <Line type="monotone" dataKey="actual" name="Actual Consumption (L/hr)" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="standard" name="Target Benchmark (7.2 L/hr)" stroke="#10b981" strokeWidth={2} strokeDasharray="4 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Live Operational Action Feed & Site Fleet Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Live Operational Feed (1 Col) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-sm text-slate-900">Live Action Feed</h3>
              </div>
              <span className="text-[10px] text-slate-400 uppercase font-mono">Real-Time</span>
            </div>

            <div className="space-y-3">
              {recentLiveFeed.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs">
                  <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                    item.type === 'income'
                      ? 'bg-emerald-500'
                      : item.type === 'expense'
                      ? 'bg-rose-500'
                      : 'bg-blue-500'
                  }`}></div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-800 truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">{item.detail}</p>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">{item.time}</span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => onNavigateTab('ledger')}
            className="w-full mt-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 transition"
          >
            View Master Cashbook →
          </button>
        </div>

        {/* Site Fleet Status & Machine QR Cards (2 Cols) */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-2">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Site Fleet Deployment & Machine QR</h3>
              <p className="text-[11px] text-slate-500">Live machinery status, current job sites, and operator QR specs</p>
            </div>
            <button
              onClick={() => onNavigateTab('fleet')}
              className="text-xs text-blue-600 hover:underline font-bold"
            >
              Full Fleet View →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.machines.slice(0, 4).map((m) => (
              <div
                key={m.id}
                className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl hover:border-blue-300 transition flex flex-col justify-between space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold bg-slate-900 text-white px-2 py-0.5 rounded">
                        {m.code}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        m.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : m.status === 'maintenance'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}>
                        {m.status.toUpperCase()}
                      </span>
                    </div>
                    <p className="font-bold text-slate-900 text-xs mt-1 truncate">{m.name}</p>
                    <p className="text-[11px] text-slate-500">{m.currentSite}</p>
                  </div>

                  <button
                    onClick={() => onOpenMachineQr && onOpenMachineQr(m)}
                    className="p-2 bg-white hover:bg-blue-50 text-blue-600 border border-slate-200 hover:border-blue-300 rounded-lg transition shadow-xs"
                    title="View QR Code & Operator Technical Specs"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between text-[11px] pt-2 border-t border-slate-200 font-mono text-slate-600">
                  <span>HMR: <strong>{m.currentHMR} hrs</strong></span>
                  <span>Next Service: <strong className="text-blue-700">{m.nextServiceHMR} hrs</strong></span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
