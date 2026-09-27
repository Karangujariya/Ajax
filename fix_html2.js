import fs from 'fs';
let code = fs.readFileSync('src/components/MasterLedger.tsx', 'utf8');

const buggyStr = `              <div>
                {/* Line Items Editor */}
<label className="block text-xs font-semibold text-slate-700 mb-1">Narration & Particulars</label>
              <div className="mt-4">
                <label className="block text-xs font-semibold text-slate-700 mb-2">Multi-Item Details (Optional)</label>
                <div className="space-y-2 mb-2">
                  {lineItems.map((item, index) => (
                    <div key={item.id} className="flex items-center gap-2">
                      <input type="text" placeholder="Item Description" value={item.description} onChange={(e) => { const newItems = [...lineItems]; newItems[index].description = e.target.value; setLineItems(newItems); }} className="flex-1 bg-white border border-slate-300 rounded px-2 py-1.5 text-xs focus:border-orange-500 outline-none" />
                      <select value={item.type} onChange={(e) => { const newItems = [...lineItems]; newItems[index].type = e.target.value as any; setLineItems(newItems); }} className={\`border rounded px-2 py-1.5 text-xs outline-none font-bold \${item.type === "CREDIT" ? "text-emerald-700 border-emerald-300 bg-emerald-50" : "text-rose-700 border-rose-300 bg-rose-50"}\`}>
                        <option value="DEBIT">Debit (Expense)</option>
                        <option value="CREDIT">Credit (Income)</option>
                      </select>
                      <input type="number" placeholder="Amount" value={item.amount || ""} onChange={(e) => { const newItems = [...lineItems]; newItems[index].amount = Number(e.target.value); setLineItems(newItems); }} className="w-24 bg-white border border-slate-300 rounded px-2 py-1.5 text-xs focus:border-orange-500 outline-none" />
                      <button type="button" onClick={() => setLineItems(lineItems.filter((_, i) => i !== index))} className="p-1 text-slate-400 hover:text-red-500"><X className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => setLineItems([...lineItems, { id: \`item-\${Date.now()}\`, description: "", amount: 0, type: formData.type === "INCOME" ? "CREDIT" : "DEBIT" }])} className="text-xs text-orange-600 font-semibold hover:text-orange-700 flex items-center gap-1">
                  <PlusCircle className="w-3.5 h-3.5" /> Add Line Item
                </button>
              </div>

                  Narration & Particulars
                </label>
                <textarea
                  rows={2}`;

const fixedStr = `              {/* Line Items Editor */}
              <div className="mb-4">
                <label className="block text-xs font-semibold text-slate-700 mb-2">Multi-Item Details (Optional)</label>
                <div className="space-y-2 mb-2">
                  {lineItems.map((item, index) => (
                    <div key={item.id} className="flex items-center gap-2">
                      <input type="text" placeholder="Item Description" value={item.description} onChange={(e) => { const newItems = [...lineItems]; newItems[index].description = e.target.value; setLineItems(newItems); }} className="flex-1 bg-white border border-slate-300 rounded px-2 py-1.5 text-xs focus:border-orange-500 outline-none" />
                      <select value={item.type} onChange={(e) => { const newItems = [...lineItems]; newItems[index].type = e.target.value as any; setLineItems(newItems); }} className={\`border rounded px-2 py-1.5 text-xs outline-none font-bold \${item.type === "CREDIT" ? "text-emerald-700 border-emerald-300 bg-emerald-50" : "text-rose-700 border-rose-300 bg-rose-50"}\`}>
                        <option value="DEBIT">Debit (Expense)</option>
                        <option value="CREDIT">Credit (Income)</option>
                      </select>
                      <input type="number" placeholder="Amount" value={item.amount || ""} onChange={(e) => { const newItems = [...lineItems]; newItems[index].amount = Number(e.target.value); setLineItems(newItems); }} className="w-24 bg-white border border-slate-300 rounded px-2 py-1.5 text-xs focus:border-orange-500 outline-none" />
                      <button type="button" onClick={() => setLineItems(lineItems.filter((_, i) => i !== index))} className="p-1 text-slate-400 hover:text-red-500"><X className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => setLineItems([...lineItems, { id: \`item-\${Date.now()}\`, description: "", amount: 0, type: formData.type === "INCOME" ? "CREDIT" : "DEBIT" }])} className="text-xs text-orange-600 font-semibold hover:text-orange-700 flex items-center gap-1">
                  <PlusCircle className="w-3.5 h-3.5" /> Add Line Item
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Narration & Particulars
                </label>
                <textarea
                  rows={2}`;

if (code.includes(buggyStr)) {
  code = code.replace(buggyStr, fixedStr);
  fs.writeFileSync('src/components/MasterLedger.tsx', code);
  console.log("Fixed!");
} else {
  console.log("Could not find buggy string.");
}

