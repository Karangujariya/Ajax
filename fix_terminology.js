import fs from 'fs';
let code = fs.readFileSync('src/components/MasterLedger.tsx', 'utf8');

// Fix dropdown logic
code = code.replace(
  /\$\{item\.type === "CREDIT" \? "text-emerald-700 border-emerald-300 bg-emerald-50" : "text-rose-700 border-rose-300 bg-rose-50"\}/g,
  "${item.type === 'DEBIT' ? 'text-emerald-700 border-emerald-300 bg-emerald-50' : 'text-rose-700 border-rose-300 bg-rose-50'}"
);

code = code.replace(
  /<option value="DEBIT">Debit \(Expense\)<\/option>\s*<option value="CREDIT">Credit \(Income\)<\/option>/g,
  '<option value="DEBIT">Debit (Income / Inflow)</option>\n                        <option value="CREDIT">Credit (Expense / Outflow)</option>'
);

// Fix mapped items in the small receipt (there are 2 places)
code = code.replace(
  /\$\{item\.type === 'CREDIT' \? 'text-emerald-600' : 'text-rose-600'\}/g,
  "${item.type === 'DEBIT' ? 'text-emerald-600' : 'text-rose-600'}"
);
code = code.replace(
  /\{item\.type === 'CREDIT' \? '\+' : '-'\}/g,
  "{item.type === 'DEBIT' ? '+' : '-'}"
);

// Fix mapped items in the small receipt using double quotes (there might be some from previous patches)
code = code.replace(
  /\$\{item\.type === "CREDIT" \? "text-emerald-600" : "text-rose-600"\}/g,
  "${item.type === 'DEBIT' ? 'text-emerald-600' : 'text-rose-600'}"
);
code = code.replace(
  /\{item\.type === "CREDIT" \? "\+" : "-"\}/g,
  "{item.type === 'DEBIT' ? '+' : '-'}"
);

// Fix running balance logic
const oldLogic = `// Based on line items dropdown: CREDIT = Income (+), DEBIT = Expense (-)
          if (item.type === 'CREDIT') {
            computedCredit += item.amount;
            netChange += item.amount;
          } else if (item.type === 'DEBIT') {
            computedDebit += item.amount;
            netChange -= item.amount;
          }`;
const newLogic = `// Based on cashbook terminology: DEBIT = Income (+), CREDIT = Expense (-)
          if (item.type === 'DEBIT') {
            computedDebit += item.amount;
            netChange += item.amount;
          } else if (item.type === 'CREDIT') {
            computedCredit += item.amount;
            netChange -= item.amount;
          }`;
code = code.replace(oldLogic, newLogic);

// Fix the "else" branch of running balance logic
const oldElse = `if (tx.type === 'INCOME') {
          computedCredit = tx.amount;
          netChange = tx.amount;
        } else {
          computedDebit = tx.amount;
          netChange = -tx.amount;
        }`;
const newElse = `if (tx.type === 'INCOME') {
          computedDebit = tx.amount;
          netChange = tx.amount;
        } else {
          computedCredit = tx.amount;
          netChange = -tx.amount;
        }`;
code = code.replace(oldElse, newElse);

fs.writeFileSync('src/components/MasterLedger.tsx', code);
console.log("Terminology fixed");
