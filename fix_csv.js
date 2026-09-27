import fs from 'fs';
let code = fs.readFileSync('src/components/MasterLedger.tsx', 'utf8');

const oldCSV = `    const rows = transactionsWithRunningBalance.map((tx) => {
      const machine = machines.find((m) => m.id === tx.machineId);
      const debit = tx.type === 'INCOME' ? tx.amount : '';
      const credit = tx.type !== 'INCOME' ? tx.amount : '';`;

const newCSV = `    const rows = transactionsWithRunningBalance.map((tx) => {
      const machine = machines.find((m) => m.id === tx.machineId);
      const debit = (tx as any).computedDebit > 0 ? (tx as any).computedDebit : '';
      const credit = (tx as any).computedCredit > 0 ? (tx as any).computedCredit : '';`;

code = code.replace(oldCSV, newCSV);
fs.writeFileSync('src/components/MasterLedger.tsx', code);
console.log("CSV export logic fixed");
