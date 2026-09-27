#!/bin/bash
awk '
/tx\.narration \&\& \(/ {
  print "                      {tx.lineItems && tx.lineItems.length > 0 && ("
  print "                        <div>"
  print "                          <span className=\"text-[10px] font-black uppercase text-slate-400 block mb-0.5\">Detailed Line Items</span>"
  print "                          <div className=\"bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2\">"
  print "                            {tx.lineItems.map((item, i) => ("
  print "                              <div key={item.id} className=\"flex justify-between items-center text-xs font-medium border-b border-slate-100 dark:border-slate-700 pb-1 last:border-0 last:pb-0\">"
  print "                                <span className=\"text-slate-700 dark:text-slate-300\">{i+1}. {item.description}</span>"
  print "                                <span className={`font-mono font-bold ${item.type === \"CREDIT\" ? \"text-emerald-600\" : \"text-rose-600\"}`}>{item.type === \"CREDIT\" ? \"+\" : \"-\"} {formatCurrency(item.amount)}</span>"
  print "                              </div>"
  print "                            ))}"
  print "                          </div>"
  print "                        </div>"
  print "                      )}"
}
{ print }
' src/components/MasterLedger.tsx > tmp.tsx
mv tmp.tsx src/components/MasterLedger.tsx
