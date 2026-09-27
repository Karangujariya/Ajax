import fs from 'fs';

let code = fs.readFileSync('src/components/DashboardOverview.tsx', 'utf8');

const injectionPointRegex = /  return \(/;

const newCalculations = `  // 30-Day Daily Financial Trend
  const last30DaysTrend = React.useMemo(() => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);

    const dataMap = {};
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
  const maintenanceBreakdown = React.useMemo(() => {
    const categoryTotals = {};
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

  return (`;

code = code.replace(injectionPointRegex, newCalculations);
fs.writeFileSync('src/components/DashboardOverview.tsx', code);
console.log('Variables added.');
