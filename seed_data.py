import json

raw_json = '''{
  "app": "ADRINO_ENTERPRISE_ERP",
  "version": "5.0",
  "exportedAt": "2026-10-06T12:10:55.507Z",
  "settings": {
    "companyName": "ADRINO CONSTRUCTIONS",
    "companyTagline": "CONCRETE BATCHING, SELF-LOADING MIXERS & EARTHMOVING EQUIPMENT",
    "companyMotto": "BUILT ON TRUST. ENGINEERED TO LAST.",
    "companyAddress": "Gandhi bagh, mahuva, Bhavnagar, gujarat 364290",
    "companyPhone": "+91 6354362336",
    "companyEmail": "adrinoconstruction@gmail.com",
    "gstin": "NA",
    "pan": "NA",
    "partner1": "કરણ (Karan)",
    "partner2": "જયેશભાઈ (Jayeshbhai)",
    "defaultMachine": "Ajax Fiori ARGO 4000 (GJ38CC0057)",
    "defaultReg": "ARGO-4000",
    "bankName": "NA",
    "bankAccount": "NA",
    "bankIfsc": "NA",
    "bankUpi": "NA"
  }
}'''

data_obj = json.loads(raw_json)

# We will read the full prompt json or append vouchers
with open("src/data/seed_raw.json", "w", encoding="utf-8") as f:
    f.write(raw_json)

print("Base written")
