import fs from 'fs';

let code = fs.readFileSync('src/components/DashboardOverview.tsx', 'utf8');

const useMemoRegex = /  const monthlyFinancialData = useMemo\(\(\) => \{/;

const newCalculations = `  // 30-Day Daily Financial Trend
  const last30DaysTrend = useMemo(() => {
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
      const dateStr = \`\${d.getFullYear()}-\${m.toString().padStart(2, '0')}-\${day.toString().padStart(2, '0')}\`;
      const label = \`\${day.toString().padStart(2, '0')}/\${m.toString().padStart(2, '0')}\`;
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
  const maintenanceBreakdown = useMemo(() => {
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

  const monthlyFinancialData = useMemo(() => {`;

code = code.replace(useMemoRegex, newCalculations);

const renderAdd = `      {/* 9. EXTENDED ANALYTICS: 30-DAY DAILY TREND & MAINTENANCE BREAKDOWN */}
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
                <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={(v) => \`\${toLocalizedDigits(Math.round(v/1000), lang)}k\`} />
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
                  <XAxis type="number" tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={(v) => \`\${toLocalizedDigits(Math.round(v/1000), lang)}k\`} />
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
};`;

code = code.replace(/    <\/div>\n  \);\n\};/, renderAdd);

// Need to check if PieChart is imported if we want to use it, but I used BarChart horizontally for maintenance costs, which looks better for long category names.
// Wait, I should make sure I import BarChart from recharts if it isn't.
// Let's check imports. I see BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid are all imported in the grep from earlier.

fs.writeFileSync('src/components/DashboardOverview.tsx', code);
console.log('Dashboard overview updated with charts');
