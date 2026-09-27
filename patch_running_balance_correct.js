import fs from 'fs';
let code = fs.readFileSync('src/components/MasterLedger.tsx', 'utf8');

const buggyLogic = `  const transactionsWithRunningBalance = useMemo(() => {
    // Sort chronologically for running balance
    const sorted = [...scopedLedger].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let currentBalance = 0;
    const mapped = sorted.map((tx) => {
      let computedDebit = 0;
      let computedCredit = 0;
      let netChange = 0;

      if (tx.lineItems && tx.lineItems.length > 0) {
        tx.lineItems.forEach((item) => {
          // Inflow = DEBIT, Outflow = CREDIT based on UI labels
          if (item.type === 'DEBIT') {
            computedDebit += item.amount;
            netChange += item.amount;
          } else if (item.type === 'CREDIT') {
            computedCredit += item.amount;
            netChange -= item.amount;
          }
        });
      } else {
        if (tx.type === 'INCOME') {
          computedDebit = tx.amount;
          netChange = tx.amount;
        } else {
          computedCredit = tx.amount;
          netChange = -tx.amount;
        }
      }

      currentBalance += netChange;
      return { 
        ...tx, 
        runningBalance: currentBalance,
        computedDebit,
        computedCredit,
        netChange
      };
    });

    // Return reversed for latest on top
    return mapped.reverse();
  }, [scopedLedger]);`;

const correctLogic = `  const transactionsWithRunningBalance = useMemo(() => {
    // Sort chronologically for running balance
    const sorted = [...scopedLedger].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let currentBalance = 0;
    const mapped = sorted.map((tx) => {
      let computedDebit = 0; // Outflow (Expense) in this dropdown terminology
      let computedCredit = 0; // Inflow (Income) in this dropdown terminology
      let netChange = 0;

      if (tx.lineItems && tx.lineItems.length > 0) {
        tx.lineItems.forEach((item) => {
          // Based on line items dropdown: CREDIT = Income (+), DEBIT = Expense (-)
          if (item.type === 'CREDIT') {
            computedCredit += item.amount;
            netChange += item.amount;
          } else if (item.type === 'DEBIT') {
            computedDebit += item.amount;
            netChange -= item.amount;
          }
        });
      } else {
        if (tx.type === 'INCOME') {
          computedCredit = tx.amount;
          netChange = tx.amount;
        } else {
          computedDebit = tx.amount;
          netChange = -tx.amount;
        }
      }

      currentBalance += netChange;
      return { 
        ...tx, 
        runningBalance: currentBalance,
        computedDebit,
        computedCredit,
        netChange
      };
    });

    // Return reversed for latest on top
    return mapped.reverse();
  }, [scopedLedger]);`;

if (code.includes(buggyLogic)) {
  code = code.replace(buggyLogic, correctLogic);
  fs.writeFileSync('src/components/MasterLedger.tsx', code);
  console.log("Successfully patched transactionsWithRunningBalance with CORRECT logic");
} else {
  console.log("Could not find the logic to patch");
}
