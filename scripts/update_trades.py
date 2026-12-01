#!/usr/bin/env python3
"""
CSV -> public/data/trades.json   (Trade Record page-এর ডেটা সোর্স)

ব্যবহার (প্রজেক্টের root ফোল্ডার থেকে):
    npm run trades                      # JSON আপডেট
    python scripts/update_trades.py --risk 10      # 1R = $10 ধরে হিসাব
    python scripts/update_trades.py --push         # JSON আপডেট + git commit + push

CSV ফোল্ডার : trade-data/*.csv   (একাধিক ফাইল রাখলে সব মার্জ হবে)
আউটপুট      : public/data/trades.json

সাপোর্টেড CSV:
  1) Myfxbook/MT5 এক্সপোর্ট (Close Date, Symbol, Action, Profit, Commission, Swap ...)
  2) নিজের বানানো সিম্পল CSV:  date, pair, direction, rr

RR (R multiple) কীভাবে বের হয়, অগ্রাধিকার অনুযায়ী:
  a) CSV-তে `rr` কলাম থাকলে সেটাই
  b) `profit` + `risk` (ডলার) কলাম থাকলে profit / risk
  c) না থাকলে: নেট প্রফিট (profit + commission + swap) / RISK_USD
     -> 1R = RISK_USD ডলার ধরা হয়  (নিচে RISK_USD বদলাও বা --risk 20 দাও)

⚠️ MT5 এক্সপোর্টে SL অনেক ট্রেডে 0 থাকে বা পরে সরানো থাকে, তাই SL থেকে আসল R বের করা যায় না।
   তাই (c) পদ্ধতিতে RR হলো আনুমানিক, তোমার "ট্রেডপ্রতি রিস্ক" ধরে হিসাব করা।
"""
import argparse
import csv
import json
import subprocess
import sys
from collections import Counter
from datetime import datetime
from pathlib import Path

RISK_USD = 10.0  # 1R = কত ডলার (তোমার সাধারণ ট্রেডপ্রতি রিস্ক বসাও)

ROOT = Path(__file__).resolve().parent.parent
CSV_DIR = ROOT / "trade-data"
OUT_FILE = ROOT / "public" / "data" / "trades.json"

ALIASES = {
    "date": ["date", "close date", "closedate", "close time", "closetime", "time", "datetime",
             "open date", "opendate", "open time", "opentime"],
    "pair": ["pair", "symbol", "instrument", "asset"],
    "direction": ["direction", "action", "type", "side"],
    "rr": ["rr", "r", "r multiple", "r_multiple", "r-multiple", "rmultiple"],
    "result": ["result", "outcome", "win/loss"],
    "profit": ["profit", "pnl", "p&l", "net profit", "netprofit"],
    "commission": ["commission", "fee", "fees"],
    "swap": ["swap"],
    "risk": ["risk", "risk $", "risk_usd", "risk usd"],
    "ticket": ["ticket", "order", "position", "id"],
}
TIME_PARTS = ["", " %H:%M", " %H:%M:%S"]
ISO_FORMATS = ["%Y-%m-%d", "%Y.%m.%d", "%Y/%m/%d"]


def find_col(headers, key):
    low = {h.strip().lower(): h for h in headers}
    for name in ALIASES[key]:
        if name in low:
            return low[name]
    return None


def detect_slash_order(values):
    """'11/30/2026' -> month-first, '30/11/2026' -> day-first. দুটোই সম্ভব হলে month-first (MT5/Myfxbook)।"""
    day_first = month_first = False
    for v in values:
        head = v.strip().split(" ")[0]
        parts = head.split("/")
        if len(parts) == 3 and parts[0].isdigit() and parts[1].isdigit() and len(parts[2]) == 4:
            a, b = int(parts[0]), int(parts[1])
            if a > 12:
                day_first = True
            if b > 12:
                month_first = True
    return "dmy" if day_first and not month_first else "mdy"


def parse_dt(s, slash_order):
    s = s.strip()
    fmts = [f + t for f in ISO_FORMATS for t in TIME_PARTS]
    base = "%d/%m/%Y" if slash_order == "dmy" else "%m/%d/%Y"
    fmts += [base + t for t in TIME_PARTS] + ["%d-%m-%Y" + t for t in TIME_PARTS]
    for fmt in fmts:
        try:
            return datetime.strptime(s, fmt)
        except ValueError:
            continue
    raise ValueError(f"তারিখ বুঝতে পারিনি: '{s}'")


def to_float(s):
    s = str(s).replace(",", "").replace("$", "").strip()
    if s[-1:] in ("R", "r"):
        s = s[:-1]
    return float(s) if s else 0.0


def pretty_pair(sym):
    sym = sym.strip().upper()
    if len(sym) == 6 and sym.isalpha():  # EURUSD -> EUR/USD, XAUUSD -> XAU/USD
        return f"{sym[:3]}/{sym[3:]}"
    return sym


def read_csv(path, risk_usd):
    with open(path, newline="", encoding="utf-8-sig") as f:
        first = f.readline()
        f.seek(0)
        delim = max(",;\t", key=first.count)
        reader = csv.DictReader(f, delimiter=delim)
        headers = reader.fieldnames or []
        data = list(reader)

    c = {k: find_col(headers, k) for k in ALIASES}
    have_rr = bool(c["rr"] or (c["profit"] and c["risk"]))
    if not (c["date"] and c["pair"] and c["direction"]) or not (have_rr or c["profit"]):
        sys.exit(f"❌ {path.name}: দরকারি কলাম পাইনি. পেয়েছি: {headers}\n"
                 f"   লাগবে: date, pair, direction এবং (rr অথবা profit)")

    slash_order = detect_slash_order([r[c["date"]] or "" for r in data])
    used_fixed_risk = False
    rows, seen_in_file = [], Counter()

    for n, r in enumerate(data, start=2):
        if not any((v or "").strip() for v in r.values()):
            continue
        d = (r[c["direction"]] or "").strip().lower()
        if d not in ("buy", "long", "sell", "short"):
            continue  # Deposit/Balance ইত্যাদি লাইন বাদ
        try:
            dt = parse_dt(r[c["date"]], slash_order)
            if c["rr"] and (r[c["rr"]] or "").strip():
                rr = to_float(r[c["rr"]])
            else:
                net = to_float(r[c["profit"]])
                if c["commission"]:
                    net += to_float(r[c["commission"]])
                if c["swap"]:
                    net += to_float(r[c["swap"]])
                if c["risk"] and (r[c["risk"]] or "").strip() and to_float(r[c["risk"]]) > 0:
                    rr = net / to_float(r[c["risk"]])
                else:
                    rr = net / risk_usd
                    used_fixed_risk = True
            direction = "Buy" if d in ("buy", "long") else "Sell"
            if c["result"] and (r[c["result"]] or "").strip():
                result = "Win" if r[c["result"]].strip().lower().startswith("w") else "Loss"
            else:
                result = "Win" if rr > 0 else "Loss"  # breakeven (0) = Loss ধরা হয়
            pair = pretty_pair(r[c["pair"]])
            if c["ticket"] and (r[c["ticket"]] or "").strip():
                key = ("ticket", r[c["ticket"]].strip())
            else:
                base = (dt.isoformat(), pair, direction, round(rr, 2))
                seen_in_file[base] += 1
                key = base + (seen_in_file[base],)
            rows.append((key, dt, {
                "date": dt.strftime("%Y-%m-%d"),
                "pair": pair,
                "direction": direction,
                "result": result,
                "rr": round(rr, 2),
            }))
        except Exception as e:
            print(f"⚠️  {path.name} লাইন {n} বাদ দিলাম: {e}")
    return rows, used_fixed_risk


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--risk", type=float, default=RISK_USD, help="1R = কত ডলার (ডিফল্ট %(default)s)")
    ap.add_argument("--push", action="store_true", help="আপডেটের পর git commit + push")
    args = ap.parse_args()
    if args.risk <= 0:
        sys.exit("❌ --risk অবশ্যই 0-র বেশি হতে হবে")

    files = sorted(CSV_DIR.glob("*.csv"))
    if not files:
        sys.exit(f"❌ {CSV_DIR} ফোল্ডারে কোনো .csv ফাইল নেই")

    merged, seen, fixed = [], set(), False
    for p in files:
        rows, used = read_csv(p, args.risk)
        fixed = fixed or used
        for key, dt, t in rows:
            if key in seen:  # একই ট্রেড একাধিক ফাইলে থাকলে ডুপ্লিকেট বাদ
                continue
            seen.add(key)
            merged.append((dt, t))

    if not merged:
        sys.exit("❌ কোনো ট্রেড পাইনি")

    merged.sort(key=lambda x: x[0])  # সময় অনুযায়ী (একই দিনের ট্রেডের ক্রমও ঠিক থাকে)
    trades = []
    for i, (_, t) in enumerate(merged, start=1):
        trades.append({"id": i, **t})

    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUT_FILE.write_text(
        json.dumps({"updatedAt": datetime.now().isoformat(timespec="seconds"), "trades": trades},
                   indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    wins = sum(t["result"] == "Win" for t in trades)
    total_rr = sum(t["rr"] for t in trades)
    print(f"✅ {len(trades)}টা ট্রেড -> {OUT_FILE.relative_to(ROOT)}")
    print(f"   Win rate: {wins / len(trades) * 100:.0f}%  |  Total: {total_rr:+.1f}RR  "
          f"|  {trades[0]['date']} থেকে {trades[-1]['date']}")
    if fixed:
        print(f"   ℹ️  RR = নেট প্রফিট ÷ ${args.risk:g}  (1R = ${args.risk:g} ধরা হয়েছে; বদলাতে --risk দাও)")

    if args.push:
        msg = f"update trades ({datetime.now():%Y-%m-%d})"
        subprocess.run(["git", "add", str(OUT_FILE), str(CSV_DIR)], cwd=ROOT, check=True)
        subprocess.run(["git", "commit", "-m", msg], cwd=ROOT)
        subprocess.run(["git", "push"], cwd=ROOT, check=True)
        print("🚀 push হয়ে গেছে, কিছুক্ষণের মধ্যে সাইটে আপডেট দেখা যাবে")


if __name__ == "__main__":
    main()