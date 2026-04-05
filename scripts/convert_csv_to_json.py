from pathlib import Path
import csv
import json

root = Path(__file__).resolve().parents[1]
source = root / "data" / "us_census_data_both.csv"
out = root / "data" / "census-data.json"

with source.open(newline="", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))

# convert numerics when possible
cleaned = []
for row in rows:
    item = {}
    for key, value in row.items():
        value = value.strip()
        if value == "":
            item[key] = value
            continue
        try:
            num = float(value)
            item[key] = int(num) if num.is_integer() else num
        except ValueError:
            item[key] = value
    cleaned.append(item)

out.write_text(json.dumps(cleaned, indent=2), encoding="utf-8")
print(f"Wrote {out} with {len(cleaned)} rows")
