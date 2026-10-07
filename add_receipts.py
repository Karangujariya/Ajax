import json, urllib.parse

def make_svg_receipt(title, voucher_no, date, amount, party, narration, remarks):
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#f8fafc"/>
    </linearGradient>
  </defs>
  <rect width="600" height="800" fill="url(#bg)" stroke="#cbd5e1" stroke-width="2" rx="12"/>
  <rect x="24" y="24" width="552" height="100" fill="#0f172a" rx="8"/>
  <text x="300" y="65" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="20" font-weight="900" text-anchor="middle">ADRINO CONSTRUCTIONS</text>
  <text x="300" y="92" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11" font-weight="600" text-anchor="middle">50/50 JOINT VENTURE • CASHBOOK RECEIPT</text>
  
  <rect x="24" y="140" width="552" height="50" fill="#f1f5f9" rx="6"/>
  <text x="45" y="170" fill="#475569" font-family="system-ui, sans-serif" font-size="13" font-weight="700">VOUCHER: #{voucher_no}</text>
  <text x="555" y="170" fill="#475569" font-family="system-ui, sans-serif" font-size="13" font-weight="700" text-anchor="end">DATE: {date}</text>
  
  <rect x="24" y="210" width="552" height="100" fill="#fff7ed" stroke="#fdba74" rx="8"/>
  <text x="45" y="245" fill="#9a3412" font-family="system-ui, sans-serif" font-size="12" font-weight="800">TOTAL AMOUNT PAID</text>
  <text x="45" y="288" fill="#c2410c" font-family="monospace" font-size="32" font-weight="900">₹{amount:,}</text>
  
  <text x="45" y="340" fill="#64748b" font-family="system-ui, sans-serif" font-size="12" font-weight="700">CATEGORY / HEAD</text>
  <text x="45" y="365" fill="#0f172a" font-family="system-ui, sans-serif" font-size="15" font-weight="700">{title}</text>
  
  <text x="45" y="410" fill="#64748b" font-family="system-ui, sans-serif" font-size="12" font-weight="700">PARTY / PAYEE</text>
  <text x="45" y="435" fill="#0f172a" font-family="system-ui, sans-serif" font-size="15" font-weight="700">{party}</text>

  <text x="45" y="480" fill="#64748b" font-family="system-ui, sans-serif" font-size="12" font-weight="700">PARTICULARS / DESCRIPTION</text>
  <text x="45" y="505" fill="#1e293b" font-family="system-ui, sans-serif" font-size="14">{narration}</text>

  <text x="45" y="550" fill="#64748b" font-family="system-ui, sans-serif" font-size="12" font-weight="700">REMARKS / REFERENCE</text>
  <text x="45" y="575" fill="#1e293b" font-family="system-ui, sans-serif" font-size="14">{remarks or 'N/A'}</text>
  
  <circle cx="480" cy="670" r="45" fill="none" stroke="#059669" stroke-width="3" stroke-dasharray="4 2"/>
  <text x="480" y="665" fill="#059669" font-family="system-ui, sans-serif" font-size="11" font-weight="900" text-anchor="middle">VERIFIED</text>
  <text x="480" y="682" fill="#059669" font-family="system-ui, sans-serif" font-size="10" font-weight="800" text-anchor="middle">OFFICIAL</text>
  
  <line x1="45" y1="720" x2="200" y2="720" stroke="#94a3b8" stroke-width="1.5"/>
  <text x="122" y="740" fill="#64748b" font-family="system-ui, sans-serif" font-size="11" text-anchor="middle">Accounts Sign</text>
</svg>'''
    encoded = urllib.parse.quote(svg)
    return f"data:image/svg+xml;utf8,{encoded}"

with open("src/data/adrinoDataSeed.json", "r", encoding="utf-8") as f:
    d = json.load(f)

for item in d["data"]:
    amt = int(item["amount"])
    item["receiptType"] = "image/svg+xml"
    item["receiptName"] = f"receipt_{item['serialRef']}.svg"
    item["receipt"] = make_svg_receipt(
        item.get("category", "Expense"),
        item.get("serialRef", item["id"]),
        item.get("date", "2026-10-01"),
        amt,
        item.get("payee", "Partner"),
        item.get("description", ""),
        item.get("remarks", "")
    )
    if "maintenanceData" in item and item["maintenanceData"]:
        item["maintenanceData"]["partPhoto"] = item["receipt"]

with open("src/data/adrinoDataSeed.json", "w", encoding="utf-8") as f:
    json.dump(d, f, ensure_ascii=False, indent=2)

print("Receipts added to all 14 vouchers cleanly!")
