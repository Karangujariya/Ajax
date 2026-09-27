#!/bin/bash
awk '
/\{tx\.narration \&\& \(/ {
  print "                        {tx.lineItems && tx.lineItems.length > 0 && ("
  print "                          <div className=\"mt-1 space-y-1\">"
  print "                            {tx.lineItems.map((item, i) => ("
  print "                              <div key={item.id} className=\"flex items-center gap-2 text-[10px] font-medium\">"
  print "                                <span className=\"text-slate-500\">{i+1}. {item.description}</span>"
  print "                                <span className={`font-mono font-bold ${item.type === \"CREDIT\" ? \"text-emerald-600\" : \"text-rose-600\"}`}>{item.type === \"CREDIT\" ? \"+\" : \"-\"}{formatCurrency(item.amount)}</span>"
  print "                              </div>"
  print "                            ))}"
  print "                          </div>"
  print "                        )}"
}
{ print }
' src/components/MasterLedger.tsx > tmp.tsx
mv tmp.tsx src/components/MasterLedger.tsx
