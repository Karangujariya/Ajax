#!/bin/bash
awk '
/Narration \& Particulars/ {
  print "              {/* Line Items Editor */}"
  print "              <div className=\"mt-4\">"
  print "                <label className=\"block text-xs font-semibold text-slate-700 mb-2\">Multi-Item Details (Optional)</label>"
  print "                <div className=\"space-y-2 mb-2\">"
  print "                  {lineItems.map((item, index) => ("
  print "                    <div key={item.id} className=\"flex items-center gap-2\">"
  print "                      <input type=\"text\" placeholder=\"Item Description\" value={item.description} onChange={(e) => { const newItems = [...lineItems]; newItems[index].description = e.target.value; setLineItems(newItems); }} className=\"flex-1 bg-white border border-slate-300 rounded px-2 py-1.5 text-xs focus:border-orange-500 outline-none\" />"
  print "                      <select value={item.type} onChange={(e) => { const newItems = [...lineItems]; newItems[index].type = e.target.value as any; setLineItems(newItems); }} className={`border rounded px-2 py-1.5 text-xs outline-none font-bold ${item.type === \"CREDIT\" ? \"text-emerald-700 border-emerald-300 bg-emerald-50\" : \"text-rose-700 border-rose-300 bg-rose-50\"}`}>"
  print "                        <option value=\"DEBIT\">Debit (Expense)</option>"
  print "                        <option value=\"CREDIT\">Credit (Income)</option>"
  print "                      </select>"
  print "                      <input type=\"number\" placeholder=\"Amount\" value={item.amount || \"\"} onChange={(e) => { const newItems = [...lineItems]; newItems[index].amount = Number(e.target.value); setLineItems(newItems); }} className=\"w-24 bg-white border border-slate-300 rounded px-2 py-1.5 text-xs focus:border-orange-500 outline-none\" />"
  print "                      <button type=\"button\" onClick={() => setLineItems(lineItems.filter((_, i) => i !== index))} className=\"p-1 text-slate-400 hover:text-red-500\"><X className=\"w-4 h-4\" /></button>"
  print "                    </div>"
  print "                  ))}"
  print "                </div>"
  print "                <button type=\"button\" onClick={() => setLineItems([...lineItems, { id: `item-${Date.now()}`, description: \"\", amount: 0, type: formData.type === \"INCOME\" ? \"CREDIT\" : \"DEBIT\" }])} className=\"text-xs text-orange-600 font-semibold hover:text-orange-700 flex items-center gap-1\">"
  print "                  <PlusCircle className=\"w-3.5 h-3.5\" /> Add Line Item"
  print "                </button>"
  print "              </div>"
  print ""
}
{ print }
' src/components/MasterLedger.tsx > tmp.tsx
mv tmp.tsx src/components/MasterLedger.tsx
