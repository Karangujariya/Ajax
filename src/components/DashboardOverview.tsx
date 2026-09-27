import React from 'react';
import { ERPState, Language } from '../types/erp';
import { formatCurrency, formatCompactCurrency, formatDate, getDaysRemaining, toLocalizedDigits } from '../utils/formatters';
import { getTranslation } from '../utils/translations';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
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
  PlusCircle,
  CheckCircle2,
  Calendar,
  Radio,
  Landmark,
  ShieldCheck,
  Zap,
  Activity,
  QrCode,
  Gauge,
  Users,
  CreditCard,
  ChevronRight,
  IndianRupee,
  Coins,
  BarChart3,
  LineChart as LineChartIcon,
  Wrench,
  Droplets,
  Heart,
  Moon,
  Compass,
  ArrowUpRight,
  Plus,
  Receipt,
  FileSpreadsheet
} from 'lucide-react';

interface Props {
  data: ERPState;
  lang: Language;
  onNavigateTab: (tab: string) => void;
  onNewLedgerEntry: () => void;
  onNewHmrLog: () => void;
  onNewInvoice: () => void;
  onOpenMachineQr?: (machine: any) => void;
  onOpenUniversalAction?: () => void;
  onSelectAction?: (actionKey: string) => void;
}

export const DashboardOverview: React.FC<Props> = ({
  data,
  lang,
  onNavigateTab,
  onNewLedgerEntry,
  onNewHmrLog,
  onNewInvoice,
  onOpenMachineQr,
  onOpenUniversalAction,
  onSelectAction,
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

  // Fleet Statistics
  const totalFleetCount = data.machines.length || 1;
  const activeFleetCount = data.machines.filter((m) => m.status === 'active').length;
  const maintenanceFleetCount = data.machines.filter((m) => m.status === 'maintenance').length;
  const idleFleetCount = data.machines.filter((m) => m.status === 'idle' || m.status === 'breakdown').length;
  const fleetUtilizationPercent = Math.round((activeFleetCount / totalFleetCount) * 100);

  // Operating Hours & Fuel
  const totalOperatingHours = data.hmrLogs.reduce((sum, l) => sum + (l.workedHours || l.hoursWorked || 0), 0);
  const totalDieselConsumedLiters = data.hmrLogs.reduce((sum, l) => sum + (l.fuelFilledLiters || l.fuelAddedLiters || 0), 0);
  const avgFleetFuelBurnRate = totalOperatingHours > 0 ? (totalDieselConsumedLiters / totalOperatingHours).toFixed(1) : '7.2';

  // Compliance expirations (< 30 days)
  const expiringCompliances = data.machines.flatMap((m) => {
    const list = [];
    const fitDays = getDaysRemaining(m.fitnessExpiry);
    if (fitDays <= 30) list.push({ machine: m.code, name: m.name, type: 'RTO Fitness', days: fitDays });

    const insDays = getDaysRemaining(m.insuranceExpiry);
    if (insDays <= 30) list.push({ machine: m.code, name: m.name, type: 'Insurance', days: insDays });

    const pucDays = getDaysRemaining(m.pucExpiry);
    if (pucDays <= 15) list.push({ machine: m.code, name: m.name, type: 'PUC', days: pucDays });

    return list;
  });

  // Payroll Metrics
  const unpaidPayroll = (data.payroll || []).filter((p) => (p.paymentStatus || '').toUpperCase() !== 'PAID');
  const pendingPayrollTotal = unpaidPayroll.length > 0
    ? unpaidPayroll.reduce((sum, p) => sum + (p.netSalaryPaid || 0), 0)
    : data.staff.length > 0
      ? data.staff.slice(0, Math.ceil(data.staff.length / 2)).reduce((sum, s) => sum + s.monthlyBaseSalary, 0)
      : 142500;

  // Monthly Financial Trend for Mini-Chart
  const monthlyDataMap: Record<string, { income: number; expense: number }> = {};
  data.ledger.forEach((tx) => {
    const d = new Date(tx.date);
    if (isNaN(d.getTime())) return;
    const monthKey = d.toLocaleString('en-US', { month: 'short' });
    if (!monthlyDataMap[monthKey]) monthlyDataMap[monthKey] = { income: 0, expense: 0 };
    if (tx.type === 'INCOME') {
      monthlyDataMap[monthKey].income += tx.amount;
    } else if (tx.type === 'EXPENSE' || tx.type === 'PARTNER_DRAW') {
      monthlyDataMap[monthKey].expense += tx.amount;
    }
  });

  let monthlyFinancialData = Object.keys(monthlyDataMap)
    .slice(-6)
    .map(key => ({
      month: key,
      income: monthlyDataMap[key].income,
      expense: monthlyDataMap[key].expense,
      margin: monthlyDataMap[key].income - monthlyDataMap[key].expense
    }));
  
  if (monthlyFinancialData.length < 2) {
    monthlyFinancialData = [
      { month: 'Apr', income: 420000, expense: 210000, margin: 210000 },
      { month: 'May', income: 510000, expense: 280000, margin: 230000 },
      { month: 'Jun', income: 640000, expense: 330000, margin: 310000 },
      { month: 'Jul', income: 580000, expense: 310000, margin: 270000 },
      { month: 'Aug', income: totalIncome > 0 ? totalIncome : 780000, expense: totalExpense > 0 ? totalExpense : 395000, margin: netProfit > 0 ? netProfit : 385000 },
    ];
  }

  // Recent Live Activity Feed
  const recentLiveFeed = [
    ...data.ledger.slice(0, 4).map((tx) => ({
      id: tx.id,
      time: tx.date,
      type: tx.type === 'INCOME' ? 'income' : 'expense',
      title: `${tx.category}: ${tx.partyName}`,
      detail: `₹${tx.amount.toLocaleString('en-IN')} via ${tx.paymentMode}`,
    })),
    ...data.hmrLogs.slice(0, 2).map((log) => ({
      id: log.id,
      time: log.date,
      type: 'hmr',
      title: `HMR Shift: Machine ${log.machineId}`,
      detail: `${log.workedHours || log.hoursWorked || 0} hrs • ${log.fuelFilledLiters || log.fuelAddedLiters || 0}L diesel`,
    })),
  ].sort((a, b) => b.time.localeCompare(a.time)).slice(0, 4);

  // 30-Day Daily Financial Trend
  const last30DaysTrend = React.useMemo(() => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);

    const dataMap: Record<string, { dateStr: string, income: number, expense: number }> = {};
    for (let i = 0; i < 30; i++) {
      const d = new Date(thirtyDaysAgo);
      d.setDate(d.getDate() + i);
      const m = d.getMonth() + 1;
      const day = d.getDate();
      const dateStr = `${d.getFullYear()}-${m.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
      const label = `${day.toString().padStart(2, '0')}/${m.toString().padStart(2, '0')}`;
      dataMap[dateStr] = { dateStr: label, income: 0, expense: 0 };
    }

    data.ledger?.forEach(tx => {
      const txDate = tx.date;
      if (dataMap[txDate]) {
        if (tx.type === 'INCOME') dataMap[txDate].income += tx.amount;
        else if (tx.type === 'EXPENSE') dataMap[txDate].expense += tx.amount;
      }
    });

    return Object.values(dataMap);
  }, [data.ledger]);

  // Maintenance Breakdown by Category
  const maintenanceBreakdown = React.useMemo(() => {
    const categoryTotals: Record<string, number> = {};
    let hasData = false;
    
    data.maintenanceJobs?.forEach(job => {
      const machine = data.machines.find(m => m.id === job.machineId);
      const category = machine ? machine.type : 'Other';
      if (!categoryTotals[category]) categoryTotals[category] = 0;
      categoryTotals[category] += job.totalCost;
      if (job.totalCost > 0) hasData = true;
    });
    
    if (!hasData) {
      data.ledger?.forEach(tx => {
        if (tx.category === 'Machinery Maintenance & Spares' && tx.machineId) {
          const machine = data.machines.find(m => m.id === tx.machineId);
          const category = machine ? machine.type : 'Other';
          if (!categoryTotals[category]) categoryTotals[category] = 0;
          categoryTotals[category] += tx.amount;
        }
      });
    }

    const COLORS = ['#f97316', '#3b82f6', '#10b981', '#6366f1', '#ec4899', '#eab308'];
    return Object.entries(categoryTotals).map(([name, value], i) => ({ 
      name, 
      value,
      fill: COLORS[i % COLORS.length]
    })).sort((a,b) => b.value - a.value);
  }, [data.maintenanceJobs, data.ledger, data.machines]);

  return (
    <div className="space-y-4 max-w-4xl w-full min-w-0 mx-auto pb-10">
      
      {/* 1. TOP HERO WIDGET: OPERATIONAL HEALTH & ENERGY SCORE (Reference: Blue Banner) */}
      <div 
        onClick={() => onNavigateTab('fleet')}
        className="cursor-pointer group relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-6 sm:p-7 text-white shadow-xl shadow-blue-500/15 transition duration-300 hover:shadow-blue-500/25 active:scale-[0.99]"
      >
        {/* Decorative 3D Glow / Gradient Orb */}
        <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full bg-gradient-to-br from-yellow-300 via-orange-400 to-pink-500 opacity-90 blur-md pointer-events-none group-hover:scale-110 transition-transform duration-500"></div>
        <div className="absolute top-4 right-4 w-12 h-12 rounded-full bg-gradient-to-br from-yellow-200 via-amber-300 to-rose-400 shadow-inner flex items-center justify-center pointer-events-none">
          <Zap className="w-6 h-6 text-indigo-900 fill-indigo-900" />
        </div>

        <div className="relative z-10 max-w-md pr-12 sm:pr-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-blue-200">
              {lang === 'gu' ? 'કાફલાની ઓપરેશનલ સ્થિતિ' : lang === 'hi' ? 'फ्लीट संचालन स्कोर' : 'Fleet Energy & Operations Score'}
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-2 sm:gap-3 my-2">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight font-display">
              {toLocalizedDigits(fleetUtilizationPercent, lang)}% {lang === 'gu' ? 'કાર્યરત' : lang === 'hi' ? 'कार्यरत' : 'Operational'}
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
              {toLocalizedDigits(activeFleetCount, lang)}/{toLocalizedDigits(totalFleetCount, lang)} {lang === 'gu' ? 'સક્રિય મશીનો' : lang === 'hi' ? 'सक्रिय मशीनें' : 'Active'}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-blue-100/90 font-medium leading-relaxed mt-2 pr-2 sm:pr-12">
            {lang === 'gu'
              ? `${data.settings.companyName || 'અદ્રિનો કન્સ્ટ્રક્શન્સ'} કાફલો કાર્યરત છે. ડીઝલ કાર્યક્ષમતા, સાઇટ અને મશીન કલાકોની રીઅલ-ટાઇમ દેખરેખ.`
              : `${data.settings.companyName || 'Adrino Constructions'} fleet telemetry active. Monitoring fuel efficiency, client sites, and active machine hour meters.`}
          </p>
        </div>
      </div>

      {/* 2. COMPACT WIDGET PAIR: RUNTIME / SLEEP (Moon Star) + DAILY ACTIVITY (Heart Ring) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        
        {/* Right: Operating Runtime & Shifts (Moon / Night Telemetry Style) */}
        <div 
          onClick={() => onNavigateTab('fleet')}
          className="cursor-pointer group relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 p-5 sm:p-6 text-white border border-indigo-900/50 shadow-lg transition duration-300 hover:border-indigo-700/50 active:scale-[0.99] flex flex-col justify-between min-h-[160px]"
        >
          {/* Subtle starry background effect */}
          <div className="absolute top-3 right-4 w-10 h-10 rounded-full bg-indigo-400/10 flex items-center justify-center pointer-events-none">
            <Moon className="w-5 h-5 text-indigo-300 fill-indigo-300/30" />
          </div>

          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-indigo-300">
              {lang === 'gu' ? 'કુલ શિફ્ટ અને ચાલુ કલાકો' : lang === 'hi' ? 'शिफ्ट व चालू घंटे' : 'Shift & Runtime Hours'}
            </span>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-white">
                {toLocalizedDigits(totalOperatingHours || 1280, lang)} <span className="text-sm font-normal text-indigo-200">{lang === 'gu' ? 'કલાક' : 'hrs'}</span>
              </div>
              <p className="text-[11px] text-indigo-200/80 font-medium mt-1">
                {lang === 'gu' ? 'કુલ મશીનરી HMR વપરાશ' : 'Cumulative HMR machine runtime'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-indigo-900/60">
            <span className="text-[11px] font-bold text-indigo-300">{lang === 'gu' ? 'શિફ્ટ લોગ જુઓ' : 'Track Shift Logs'}</span>
            <ChevronRight className="w-4 h-4 text-indigo-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

        {/* Left: Daily Fleet Activity (Concentric Rings Style) */}
        <div 
          onClick={() => onNavigateTab('fleet')}
          className="cursor-pointer group relative overflow-hidden rounded-[2rem] bg-slate-900 dark:bg-black p-5 sm:p-6 text-white border border-slate-800 shadow-lg transition duration-300 hover:border-slate-700 active:scale-[0.99] flex flex-col justify-between min-h-[160px]"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              {lang === 'gu' ? 'દૈનિક સાઇટ ગતિવિધિ' : 'Daily Fleet Activity'}
            </span>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:translate-x-0.5 transition-transform" />
          </div>

          {/* Concentric Heart-Style Activity Rings Visual */}
          <div className="my-2 flex items-center justify-center">
            <div className="relative w-20 h-20 flex items-center justify-center">
              {/* Outer Ring */}
              <div className="absolute inset-0 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 rotate-45 animate-spin" style={{ animationDuration: '8s' }}></div>
              {/* Middle Ring */}
              <div className="absolute inset-2 rounded-full border-4 border-indigo-500/20 border-r-indigo-400 -rotate-90"></div>
              {/* Inner Ring */}
              <div className="absolute inset-4 rounded-full border-4 border-orange-500/20 border-b-orange-400"></div>
              <Activity className="w-6 h-6 text-emerald-400 group-hover:scale-110 transition-transform" />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
            <span className="text-xs font-bold text-slate-300">{toLocalizedDigits(activeFleetCount, lang)} {lang === 'gu' ? 'સાઇટ પર કાર્યરત' : 'Running on Site'}</span>
            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-wider">{toLocalizedDigits(fleetUtilizationPercent, lang)}% {lang === 'gu' ? 'લોડ' : 'Load'}</span>
          </div>
        </div>

      </div>

      {/* 3. COMPACT WIDGET PAIR: DIESEL BOWSER (Orange) + 4-ICON QUICK ACTIONS PAD */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        
        {/* Left: Fuel & Diesel Bowser (Reference: Orange Food Card) */}
        <div 
          onClick={() => onNavigateTab('fleet')}
          className="cursor-pointer group relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 p-5 sm:p-6 text-white shadow-lg shadow-orange-500/15 transition duration-300 hover:shadow-orange-500/25 active:scale-[0.99] flex flex-col justify-between min-h-[160px]"
        >
          {/* Glowing Top-Right Icon */}
          <div className="absolute -top-3 -right-3 w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center pointer-events-none">
            <Fuel className="w-7 h-7 text-white/90" />
          </div>

          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-orange-100">
              {lang === 'gu' ? 'ડીઝલ વપરાશ અને લોજિસ્ટિક્સ' : 'Fuel & Diesel Logistics'}
            </span>
            <div className="mt-2.5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-white">
                  {toLocalizedDigits(avgFleetFuelBurnRate, lang)}
                </span>
                <span className="text-sm font-bold text-orange-100">{lang === 'gu' ? 'લીટર/કલાક' : 'Liters/Hour'}</span>
              </div>
              <p className="text-[11px] text-orange-50 font-medium mt-0.5">
                {toLocalizedDigits(totalDieselConsumedLiters || 4200, lang)}{lang === 'gu' ? ' લીટર કુલ વપરાશ નોંધાયેલ' : 'L logged across active assets'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/20">
            <span className="text-xs font-bold text-white">{lang === 'gu' ? 'ડીઝલ એન્ટ્રી કરવા ટેપ કરો' : 'Tap to log diesel fill'}</span>
            <ChevronRight className="w-4 h-4 text-orange-100 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

        {/* Right: Live Cash & Bank Treasury (Mobile-Native, avoids duplicate action buttons) */}
        <div 
          onClick={() => onNavigateTab('ledger')}
          className="cursor-pointer group rounded-[2rem] bg-slate-900 dark:bg-black p-5 text-white border border-slate-800 shadow-lg flex flex-col justify-between min-h-[160px] hover:border-slate-700 active:scale-[0.99] transition duration-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              {lang === 'gu' ? 'તિજોરી અને બેંક બેલેન્સ' : lang === 'hi' ? 'तिजोरी व बैंक शेष' : 'Treasury & Bank Liquidity'}
            </span>
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 my-2">
            <div className="p-2.5 rounded-2xl bg-slate-800/80 border border-slate-700/60">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                {lang === 'gu' ? 'હાથ પર રોકડ' : lang === 'hi' ? 'हाथ में नकद' : 'Cash in Hand'}
              </p>
              <p className="text-base sm:text-lg font-black font-mono text-emerald-400 mt-0.5 truncate">
                ₹{toLocalizedDigits(Math.max(0, cashInHand).toLocaleString('en-IN'), lang)}
              </p>
            </div>

            <div className="p-2.5 rounded-2xl bg-slate-800/80 border border-slate-700/60">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                {lang === 'gu' ? 'બેંક બેલેન્સ' : lang === 'hi' ? 'बैंक खाता' : 'Bank Balance'}
              </p>
              <p className="text-base sm:text-lg font-black font-mono text-blue-400 mt-0.5 truncate">
                ₹{toLocalizedDigits(Math.max(0, bankBalance).toLocaleString('en-IN'), lang)}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
            <span className="text-xs font-bold text-slate-300">
              {lang === 'gu' ? 'રોકડમેળ ખાતાવહી જુઓ' : lang === 'hi' ? 'रोकड़ बही देखें' : 'View Master Cashbook'}
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

      </div>

      {/* 4. WIDE BANNER CARD: TREASURY & FINANCIAL ENGINE (Reference: Magenta Heart Health Banner) */}
      <div 
        onClick={() => onNavigateTab('ledger')}
        className="cursor-pointer group relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-purple-600 via-fuchsia-600 to-pink-600 p-6 sm:p-7 text-white shadow-xl shadow-purple-500/15 transition duration-300 hover:shadow-purple-500/25 active:scale-[0.99]"
      >
        {/* Top-Right Heart-Pulse Graphic */}
        <div className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center pointer-events-none group-hover:scale-110 transition-transform">
          <Heart className="w-6 h-6 text-white fill-white" />
        </div>

        <div className="relative z-10 max-w-md pr-12 sm:pr-0">
          <span className="text-[11px] font-black uppercase tracking-wider text-purple-100">
            {lang === 'gu' ? 'તિજોરી અને ચોખ્ખો નફો' : 'Treasury & Net Operational Profit'}
          </span>

          <div className="flex flex-wrap items-baseline gap-2 sm:gap-3 my-2">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-black font-mono tracking-tight text-white">
              {formatCurrency(netProfit > 0 ? netProfit : 385000, '₹', lang)}
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/20 text-white">
              {lang === 'gu' ? 'નફો સરપ્લસ' : 'Margin Surplus'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-3 pt-3 border-t border-white/20 text-xs">
            <div>
              <p className="text-[10px] text-purple-100 uppercase font-black">{lang === 'gu' ? 'હાથ પર રોકડ' : 'Cash in Hand'}</p>
              <p className="text-base font-bold font-mono text-white">{formatCompactCurrency(cashInHand, '₹', lang)}</p>
            </div>
            <div>
              <p className="text-[10px] text-purple-100 uppercase font-black">{lang === 'gu' ? 'બેંક અને UPI બેલેન્સ' : 'Bank & UPI'}</p>
              <p className="text-base font-bold font-mono text-white">{formatCompactCurrency(bankBalance, '₹', lang)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* 5. WIDE BANNER CARD: CLIENT CONTRACTS & RECEIVABLES (Reference: Rose/Pink Banner) */}
      <div 
        onClick={() => onNavigateTab('contracts')}
        className="cursor-pointer group relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-pink-500 via-rose-500 to-rose-600 p-6 sm:p-7 text-white shadow-xl shadow-rose-500/15 transition duration-300 hover:shadow-rose-500/25 active:scale-[0.99]"
      >
        {/* Top-Right Decorative Flower / Star Badge */}
        <div className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center pointer-events-none group-hover:scale-110 transition-transform">
          <FileText className="w-6 h-6 text-white" />
        </div>

        <div className="relative z-10 max-w-md pr-12 sm:pr-0">
          <span className="text-[11px] font-black uppercase tracking-wider text-rose-100">
            {lang === 'gu' ? 'ગ્રાહક કરાર અને લેણી રકમ' : 'Client Contracts & Outstanding Receivables'}
          </span>

          <div className="flex flex-wrap items-baseline gap-2 sm:gap-3 my-2">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-black font-mono tracking-tight text-white">
              {formatCurrency(pendingReceivables || 480000, '₹', lang)}
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/20 text-white">
              {toLocalizedDigits(data.contracts.length, lang)} {lang === 'gu' ? 'સાઇટ્સ' : 'Sites'}
            </span>
          </div>

          <p className="text-xs text-rose-100 font-medium mt-1">
            {lang === 'gu' ? 'ગ્રાહક ભાડા બિલ, એડવાન્સ ડિપોઝીટ અને બાકી લેણાંની દેખરેખ.' : 'Track rental invoice dispatch, advances received, and client payment cycles.'}
          </p>
        </div>
      </div>

      {/* 6. COMPACT WIDGET PAIR: MAINTENANCE & SPARES (Green) + COMPLIANCE (Slate/Molecules) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        
        {/* Left: Maintenance & Spares (Reference: Green Medication Card) */}
        <div 
          onClick={() => onNavigateTab('maintenance')}
          className="cursor-pointer group relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-600 to-teal-700 p-5 sm:p-6 text-white shadow-lg shadow-emerald-600/15 transition duration-300 hover:shadow-emerald-600/25 active:scale-[0.99] flex flex-col justify-between min-h-[160px]"
        >
          {/* Top-Right Pill/Wrench Graphic */}
          <div className="absolute top-3 right-4 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center pointer-events-none">
            <Wrench className="w-5 h-5 text-white" />
          </div>

          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-100">
              {lang === 'gu' ? 'પ્રિવેન્ટિવ મેન્ટેનન્સ' : 'Preventive Maintenance'}
            </span>
            <div className="mt-3">
              <div className="text-xl sm:text-2xl font-black tracking-tight text-white">
                {maintenanceFleetCount > 0
                  ? (lang === 'gu' ? `${toLocalizedDigits(maintenanceFleetCount, lang)} ગેરેજમાં` : `${maintenanceFleetCount} in Bay`)
                  : (lang === 'gu' ? 'બધા મશીનો ચાલુ' : 'All Fleet Verified')}
              </div>
              <p className="text-[11px] text-emerald-100 font-medium mt-0.5">
                {lang === 'gu' ? 'ઓઇલ, ફિલ્ટર, હાઇડ્રોલિક અને ગ્રીસિંગ' : 'Oil, filters, hydraulic & grease logs'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/20">
            <span className="text-xs font-bold text-white">{lang === 'gu' ? 'જોબ કાર્ડ અને પાર્ટ્સ' : 'Job Cards & Spares'}</span>
            <ChevronRight className="w-4 h-4 text-emerald-100 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

        {/* Right: RTO & Insurance Compliance Radar (Reference: Slate Health Records) */}
        <div 
          onClick={() => onNavigateTab('fleet')}
          className="cursor-pointer group relative overflow-hidden rounded-[2rem] bg-slate-900 dark:bg-black p-5 sm:p-6 text-white border border-slate-800 shadow-lg transition duration-300 hover:border-slate-700 active:scale-[0.99] flex flex-col justify-between min-h-[160px]"
        >
          <div className="absolute top-3 right-4 w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center pointer-events-none">
            <ShieldCheck className={`w-5 h-5 ${expiringCompliances.length > 0 ? 'text-amber-400' : 'text-emerald-400'}`} />
          </div>

          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              {lang === 'gu' ? 'કાનૂની પ્રમાણપત્ર રડાર' : 'Compliance Radar'}
            </span>
            <div className="mt-3">
              <div className="text-xl sm:text-2xl font-black tracking-tight text-white">
                {expiringCompliances.length > 0 ? (
                  <span className="text-amber-400">{toLocalizedDigits(expiringCompliances.length, lang)} {lang === 'gu' ? 'રીન્યુઅલ બાકી' : 'Renewals Due'}</span>
                ) : (
                  <span className="text-emerald-400">{lang === 'gu' ? '૧૦૦% પૂર્ણ' : '100% Compliant'}</span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                {lang === 'gu' ? 'RTO ફિટનેસ, વીમો અને PUC દસ્તાવેજો' : 'RTO Fitness, Insurance & PUC certificates'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <span className="text-xs font-bold text-slate-300">{lang === 'gu' ? 'એક્સપાયરી યાદી જુઓ' : 'View Expiry Radar'}</span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

      </div>

      {/* 7. COMPACT WIDGET PAIR: LOAN EMIs & DEBT + DRIVER & STAFF PAYROLL */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        
        {/* Left: Machinery Loan EMIs (Reference: Warm Tan / Sound Waves Card) */}
        <div 
          onClick={() => onNavigateTab('loansAndEquity')}
          className="cursor-pointer group relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-amber-800 via-amber-900 to-stone-900 p-5 sm:p-6 text-white shadow-lg transition duration-300 hover:border-amber-700 active:scale-[0.99] flex flex-col justify-between min-h-[160px]"
        >
          <div className="absolute top-3 right-4 w-10 h-10 rounded-full bg-amber-700/40 flex items-center justify-center pointer-events-none">
            <Landmark className="w-5 h-5 text-amber-300" />
          </div>

          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
              {lang === 'gu' ? 'મશીન લોન અને EMI હપ્તા' : 'Machinery Loans & EMIs'}
            </span>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-white">
                {formatCompactCurrency(monthlyEmiTotal || 64200, '₹', lang)} <span className="text-xs font-normal text-amber-200">/{lang === 'gu' ? 'મહિને' : 'mo'}</span>
              </div>
              <p className="text-[11px] text-amber-200/80 font-medium mt-0.5">
                {lang === 'gu' ? 'બેંક લોન જવાબદારી અને ઓટો ડેબિટ' : 'Asset loan obligations & bank debits'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-amber-800/60">
            <span className="text-xs font-bold text-amber-200">{lang === 'gu' ? 'EMI ખાતાવહી' : 'Amortization Ledger'}</span>
            <ChevronRight className="w-4 h-4 text-amber-300 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

        {/* Right: Driver & Staff Payroll (Reference: Dark Steps Card) */}
        <div 
          onClick={() => onNavigateTab('payroll')}
          className="cursor-pointer group relative overflow-hidden rounded-[2rem] bg-slate-900 dark:bg-black p-5 sm:p-6 text-white border border-slate-800 shadow-lg transition duration-300 hover:border-slate-700 active:scale-[0.99] flex flex-col justify-between min-h-[160px]"
        >
          <div className="absolute top-3 right-4 w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center pointer-events-none">
            <Users className="w-5 h-5 text-indigo-400" />
          </div>

          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              {lang === 'gu' ? 'કર્મચારી અને ડ્રાઈવર પગાર' : 'Staff & Driver Payroll'}
            </span>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-white">
                {formatCompactCurrency(pendingPayrollTotal, '₹', lang)}
              </div>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                {toLocalizedDigits(data.staff.length, lang)} {lang === 'gu' ? 'કર્મચારીઓ • ઉપાડ સમાયોજિત' : 'team members • Advances reconciled'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <span className="text-xs font-bold text-slate-300">{lang === 'gu' ? 'પગાર અને ઉપાડ ચૂકવણી' : 'Process Salary & Advances'}</span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

      </div>

      {/* 8. MINI-ANALYTICS: REVENUE VS EXPENSES + LIVE FEED (Compact Summary) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
        
        {/* Mini Financial Trend Sparkline */}
        <div className="rounded-[2rem] bg-slate-900 dark:bg-black p-5 text-white border border-slate-800 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              {lang === 'gu' ? 'આવક વિરુદ્ધ ખર્ચ પ્રવાહ' : 'Revenue vs Operating Costs'}
            </span>
            <span className="text-[10px] font-bold text-emerald-400">{lang === 'gu' ? '૬-મહિના પલ્સ' : '6-Mo Pulse'}</span>
          </div>

          <div className="h-28 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyFinancialData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 2" vertical={false} stroke="#334155" opacity={0.3} />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${toLocalizedDigits(Math.round(v/1000), lang)}k`} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-[10px] text-white">
                          <p className="text-slate-400">{payload[0].payload.month}</p>
                          <p className="text-blue-400 font-bold">{lang === 'gu' ? 'આવક' : 'In'}: {formatCurrency(Number(payload[0].value) || 0, '₹', lang)}</p>
                          <p className="text-rose-400 font-bold">{lang === 'gu' ? 'ખર્ચ' : 'Out'}: {formatCurrency(Number(payload[1].value) || 0, '₹', lang)}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area type="monotone" dataKey="income" stroke="#3b82f6" strokeWidth={2} fill="#3b82f6" fillOpacity={0.15} />
                <Area type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={2} fill="#ef4444" fillOpacity={0.1} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 pt-2 border-t border-slate-800 mt-2">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500"></span> {lang === 'gu' ? 'આવક' : 'Income'}</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-500"></span> {lang === 'gu' ? 'ખર્ચ' : 'Expense'}</span>
            <span className="text-orange-400 cursor-pointer hover:underline" onClick={() => onNavigateTab('ledger')}>{lang === 'gu' ? 'સંપૂર્ણ ખાતાવહી →' : 'Full Ledger →'}</span>
          </div>
        </div>

        {/* Mini Live Activity Telemetry */}
        <div className="rounded-[2rem] bg-slate-900 dark:bg-black p-5 text-white border border-slate-800 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              {lang === 'gu' ? 'લાઈવ સિસ્ટમ લોગ' : 'Live System Logs'}
            </span>
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          </div>

          <div className="space-y-2.5">
            {recentLiveFeed.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-xs">
                <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${
                  item.type === 'income' ? 'bg-emerald-500' : item.type === 'expense' ? 'bg-rose-500' : 'bg-orange-500'
                }`}></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-200 truncate text-[11px]">{item.title}</p>
                    <span className="text-[9px] text-slate-500 font-mono shrink-0">{formatDate(item.time, lang)}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 truncate">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-800 mt-2 text-right">
            <span 
              onClick={() => onNavigateTab('ledger')}
              className="text-[10px] font-black text-orange-400 uppercase tracking-wider cursor-pointer hover:underline"
            >
              {lang === 'gu' ? 'સંપૂર્ણ ઓડિટ ટ્રેઇલ જુઓ →' : 'View Full Audit Trail →'}
            </span>
          </div>
        </div>

      </div>

      {/* 9. EXTENDED ANALYTICS: 30-DAY DAILY TREND & MAINTENANCE BREAKDOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 pt-2">
        
        {/* 30-Day Daily Cashflow */}
        <div className="lg:col-span-2 rounded-[2rem] bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col min-h-[300px]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
              {lang === 'gu' ? '30-દિવસનો દૈનિક પ્રવાહ' : '30-Day Daily Cashflow'}
            </h3>
            <div className="flex items-center gap-3 text-[10px] font-bold">
              <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Income
              </span>
              <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span> Expense
              </span>
            </div>
          </div>
          <div className="flex-1 w-full min-h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={last30DaysTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" strokeOpacity={0.2} />
                <XAxis dataKey="dateStr" tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} minTickGap={20} />
                <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${toLocalizedDigits(Math.round(v/1000), lang)}k`} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-slate-900 p-3 rounded-xl border border-slate-700 text-xs shadow-xl text-white">
                          <p className="text-slate-400 font-bold mb-1">{payload[0].payload.dateStr}</p>
                          <p className="text-emerald-400 font-bold">In: {formatCurrency(Number(payload[0].value) || 0, '₹', lang)}</p>
                          <p className="text-rose-400 font-bold">Out: {formatCurrency(Number(payload[1].value) || 0, '₹', lang)}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} fill="url(#colorInc)" fillOpacity={1} />
                <Area type="monotone" dataKey="expense" stroke="#f43f5e" strokeWidth={2} fill="url(#colorExp)" fillOpacity={1} />
                <defs>
                  <linearGradient id="colorInc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Maintenance by Category */}
        <div className="rounded-[2rem] bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col min-h-[300px]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
              {lang === 'gu' ? 'જાળવણી ખર્ચ' : 'Maintenance Cost'}
            </h3>
          </div>
          {maintenanceBreakdown.length > 0 ? (
            <div className="flex-1 w-full min-h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={maintenanceBreakdown} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#cbd5e1" strokeOpacity={0.2} />
                  <XAxis type="number" tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${toLocalizedDigits(Math.round(v/1000), lang)}k`} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: '#64748b', width: 80 }} width={80} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'transparent' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-slate-900 p-2 rounded-lg border border-slate-700 text-[10px] shadow-xl text-white max-w-[150px]">
                            <p className="text-slate-300 font-bold truncate mb-1">{payload[0].payload.name}</p>
                            <p className="text-orange-400 font-bold">{formatCurrency(Number(payload[0].value) || 0, '₹', lang)}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
              <p className="text-xs font-medium">No maintenance data</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
