import fs from 'fs';
let code = fs.readFileSync('src/components/MasterLedger.tsx', 'utf8');

const oldScopedMetrics = `  const scopedMetrics = useMemo(() => {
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
    });`;

const newScopedMetrics = `  const scopedMetrics = useMemo(() => {
    let totalDebit = 0; // Income / Receipts / Inflow
    let totalCredit = 0; // Expense / Outflow / Disbursements
    let totalDraws = 0;

    transactionsWithRunningBalance.forEach((tx) => {
      totalDebit += (tx as any).computedDebit || 0;
      totalCredit += (tx as any).computedCredit || 0;
      if (tx.type === 'PARTNER_DRAW') {
        totalDraws += tx.amount || 0;
      }
    });`;

code = code.replace(oldScopedMetrics, newScopedMetrics);

const oldTotalsByMode = `  const totalsByMode = useMemo(() => {
    let cashBalance = 45000;
    let bankBalance = 850000;
    let upiBalance = 15000;

    ledger.forEach((tx) => {
      if (tx.paymentMode === 'Cash') {
        cashBalance += tx.type === 'INCOME' ? tx.amount : -tx.amount;
      } else if (tx.paymentMode === 'UPI') {
        upiBalance += tx.type === 'INCOME' ? tx.amount : -tx.amount;
      } else {
        bankBalance += tx.type === 'INCOME' ? tx.amount : -tx.amount;
      }
    });`;

const newTotalsByMode = `  const totalsByMode = useMemo(() => {
    let cashBalance = 45000;
    let bankBalance = 850000;
    let upiBalance = 15000;

    transactionsWithRunningBalance.forEach((tx) => {
      if (tx.paymentMode === 'Cash') {
        cashBalance += (tx as any).netChange || 0;
      } else if (tx.paymentMode === 'UPI') {
        upiBalance += (tx as any).netChange || 0;
      } else {
        bankBalance += (tx as any).netChange || 0;
      }
    });`;

code = code.replace(oldTotalsByMode, newTotalsByMode);

fs.writeFileSync('src/components/MasterLedger.tsx', code);
console.log("Fixed metrics calculations");
