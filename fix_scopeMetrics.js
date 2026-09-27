import fs from 'fs';
let code = fs.readFileSync('src/components/MasterLedger.tsx', 'utf8');

const oldScopedMetrics = `  const scopeMetrics = useMemo(() => {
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
    });`;

const newScopedMetrics = `  const scopeMetrics = useMemo(() => {
    let totalDebit = 0; // Income / Receipts / Inflow
    let totalCredit = 0; // Expense / Outflow / Disbursements
    let totalDraws = 0;

    transactionsWithRunningBalance.forEach((tx) => {
      totalDebit += (tx as any).computedDebit || 0;
      totalCredit += (tx as any).computedCredit || 0;
      if (tx.type === 'PARTNER_DRAW') {
        totalDraws += tx.amount || 0;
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
    // Wait, ledger is the global ledger. But we don't have computedDebit globally unless we compute it.
    // For simplicity, let's just re-compute it inline for the global ledger, or assume we can approximate.
    // Actually, cash balances are a global concept, let's compute them properly.
    let cashBalance = 45000;
    let bankBalance = 850000;
    let upiBalance = 125000;

    ledger.forEach((tx) => {
      let netChange = 0;
      if (tx.lineItems && tx.lineItems.length > 0) {
        tx.lineItems.forEach((item) => {
          if (item.type === 'DEBIT') {
            netChange += item.amount;
          } else if (item.type === 'CREDIT') {
            netChange -= item.amount;
          }
        });
      } else {
        netChange = tx.type === 'INCOME' ? tx.amount : -tx.amount;
      }

      if (tx.paymentMode === 'Cash') {
        cashBalance += netChange;
      } else if (tx.paymentMode === 'UPI') {
        upiBalance += netChange;
      } else {
        bankBalance += netChange;
      }
    });`;

code = code.replace(oldScopedMetrics, newScopedMetrics);

fs.writeFileSync('src/components/MasterLedger.tsx', code);
console.log("Scope metrics fixed!");
