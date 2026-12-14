#!/usr/bin/env python3
"""
Fetches weekly official Russian consumer food prices from Rosstat via roschart.ru API
and generates live-prices-ru.json for Sytyi Bag.
"""
import json
import sys
import time
import urllib.request
from pathlib import Path

ROSCHART_GROUP_KEY = "d1c7734ab9f0a9c2"
ROSCHART_CATALOG_URL = f"https://roschart.ru/api/catalog?group={ROSCHART_GROUP_KEY}&limit=1"
ROSCHART_FALLBACK_DS = "nedel-sred-cen-ezhenedelnye-srednie-potrebitelskie-ceny-na-o"

# (ingredient_id, rosstat_label_substring, divisor, cut_multiplier, base_ref_price, category)
# divisor: 10 for kg->100g or l->100ml or 10pcs->1pc
ROSSTAT_RULES = [
    ("chicken_breast", "куры охлажденные и мороженые", 10.0, 1.48, 42.0, "meat"),
    ("chicken_thigh", "куры охлажденные и мороженые", 10.0, 1.27, 36.0, "meat"),
    ("chicken_drumstick", "куры охлажденные и мороженые", 10.0, 1.02, 29.0, "meat"),
    ("chicken_liver", "куры охлажденные и мороженые", 10.0, 1.12, 32.0, "meat"),
    ("chicken_mince", "куры охлажденные и мороженые", 10.0, 1.38, 39.0, "meat"),
    ("beef", "говядина (кроме бескостного мяса)", 10.0, 1.05, 76.0, "meat"),
    ("beef_mince", "говядина (кроме бескостного мяса)", 10.0, 0.90, 68.0, "meat"),
    ("pork_mince", "свинина (кроме бескостного мяса)", 10.0, 1.25, 52.0, "meat"),
    ("pork_loin", "свинина (кроме бескостного мяса)", 10.0, 1.18, 48.0, "meat"),
    ("pork_neck", "свинина (кроме бескостного мяса)", 10.0, 1.08, 45.0, "meat"),
    ("sausages", "сосиски, сардельки", 10.0, 1.00, 52.0, "meat"),
    ("mackerel", "рыба мороженая неразделанная", 10.0, 0.96, 38.0, "meat"),
    ("pollock", "рыба мороженая неразделанная", 10.0, 0.88, 34.0, "meat"),
    ("cod", "рыба мороженая неразделанная", 10.0, 1.38, 56.0, "meat"),

    ("eggs", "яйца куриные, 10 шт", 10.0, 1.00, 11.0, "dairy"),
    ("cottage_cheese", "творог, кг", 10.0, 1.00, 49.0, "dairy"),
    ("cottage_cheese_05", "творог, кг", 10.0, 0.94, 46.0, "dairy"),
    ("cottage_cheese_9", "творог, кг", 10.0, 1.10, 54.0, "dairy"),
    ("milk", "молоко питьевое цельное пастеризованное 2,5-3,2%", 10.0, 1.00, 9.5, "dairy"),
    ("milk_05", "молоко питьевое цельное пастеризованное 2,5-3,2%", 10.0, 0.95, 9.0, "dairy"),
    ("kefir", "кефир, кг", 10.0, 1.00, 10.0, "dairy"),
    ("sour_cream", "сметана, кг", 10.0, 1.00, 28.0, "dairy"),
    ("sour_cream_10", "сметана, кг", 10.0, 0.90, 25.0, "dairy"),
    ("cheese", "сыры твердые, полутвердые и мягкие", 10.0, 1.00, 88.0, "dairy"),
    ("cheese_light", "сыры твердые, полутвердые и мягкие", 10.0, 1.08, 96.0, "dairy"),
    ("feta", "сыры твердые, полутвердые и мягкие", 10.0, 0.84, 75.0, "dairy"),
    ("mozzarella", "сыры твердые, полутвердые и мягкие", 10.0, 0.92, 82.0, "dairy"),
    ("butter", "масло сливочное, кг", 10.0, 1.00, 105.0, "dairy"),

    ("buckwheat", "крупа гречневая-ядрица", 10.0, 1.00, 9.0, "grocery"),
    ("millet", "пшено, кг", 10.0, 1.00, 9.0, "grocery"),
    ("rice", "рис шлифованный", 10.0, 1.00, 16.0, "grocery"),
    ("pasta", "макаронные изделия из пшеничной муки", 10.0, 1.25, 19.0, "grocery"),
    ("flour", "мука пшеничная, кг", 10.0, 1.00, 8.0, "grocery"),
    ("bread", "хлеб и булочные изделия из пшеничной муки", 10.0, 1.45, 22.0, "grocery"),
    ("rye_bread", "хлеб из ржаной муки", 10.0, 1.45, 19.0, "grocery"),

    ("potato", "картофель, кг", 10.0, 1.00, 6.5, "produce"),
    ("carrot", "морковь, кг", 10.0, 1.00, 6.0, "produce"),
    ("onion", "лук репчатый, кг", 10.0, 1.00, 5.5, "produce"),
    ("cabbage", "капуста белокочанная свежая", 10.0, 1.00, 6.0, "produce"),
    ("beet", "свёкла столовая, кг", 10.0, 1.00, 6.5, "produce"),
    ("tomato", "помидоры свежие, кг", 10.0, 1.00, 24.0, "produce"),
    ("cucumber", "огурцы свежие, кг", 10.0, 1.00, 21.0, "produce"),
    ("banana", "бананы, кг", 10.0, 1.00, 15.0, "produce"),
    ("apple", "яблоки, кг", 10.0, 1.00, 14.0, "produce"),

    ("sunflower_oil", "масло подсолнечное, л", 10.0, 1.00, 16.0, "oil"),
    ("olive_oil", "масло подсолнечное, л", 10.0, 2.60, 45.0, "oil"),
]


def fetch_rosstat():
    headers = {"User-Agent": "SytyiBagPriceSync/1.1"}
    ds_id = ROSCHART_FALLBACK_DS
    try:
        cat_req = urllib.request.Request(ROSCHART_CATALOG_URL, headers=headers)
        with urllib.request.urlopen(cat_req, timeout=15) as c_resp:
            cat_data = json.loads(c_resp.read().decode("utf-8"))
        items = cat_data.get("items") or []
        if items and items[0].get("ds_id"):
            ds_id = items[0]["ds_id"]
    except Exception:
        pass

    ds_url = f"https://roschart.ru/api/dataset/{ds_id}"
    req = urllib.request.Request(ds_url, headers=headers)
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    ds = data.get("dataset") or {}
    periods = ds.get("periods") or []
    period_label = periods[-1] if periods else ""
    series = ds.get("series") or []

    latest_by_label = {}
    for s in series:
        label = (s.get("label") or "").strip().lower()
        vals = [v for v in (s.get("values") or []) if v is not None]
        if label and vals:
            latest_by_label[label] = float(vals[-1])

    overrides = {}
    cat_ratios = {}

    for ing_id, needle, div, cut_mult, base_ref, cat in ROSSTAT_RULES:
        matched_val = None
        for lbl, val in latest_by_label.items():
            if needle in lbl:
                matched_val = val
                break
        if matched_val is None or matched_val <= 0:
            continue
        est = round((matched_val / div) * cut_mult, 1)
        # Sanity guard: 0.45x .. 2.2x of base reference
        if base_ref * 0.45 <= est <= base_ref * 2.2:
            overrides[ing_id] = est
            cat_ratios.setdefault(cat, []).append(est / base_ref)

    category_index = {}
    for cat, ratios in cat_ratios.items():
        avg = sum(ratios) / len(ratios)
        category_index[cat] = round(max(0.75, min(1.45, avg)), 3)

    return {
        "source": "Росстат (еженедельный мониторинг)",
        "periodLabel": period_label,
        "updatedAt": int(time.time() * 1000),
        "directCount": len(overrides),
        "categoryIndex": category_index,
        "overrides": overrides,
    }


BASE_FX_PER_RUB = {
    "RSD": 1.15,
    "EUR": 0.0097,
    "USD": 0.0105,
}


def fetch_fx_rates():
    headers = {"User-Agent": "SytyiBagPriceSync/1.1"}
    rates = {}
    source = ""

    # 1) open.er-api.com (free, no key)
    try:
        req = urllib.request.Request("https://open.er-api.com/v6/latest/RUB", headers=headers)
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        r = data.get("rates") or {}
        if all(k in r and float(r[k]) > 0 for k in ("RSD", "EUR", "USD")):
            rates = {k: float(r[k]) for k in ("RSD", "EUR", "USD")}
            source = "open.er-api.com"
    except Exception:
        pass

    # 2) Fallback: cbr-xml-daily.ru
    if not rates:
        try:
            req = urllib.request.Request("https://www.cbr-xml-daily.ru/daily_json.js", headers=headers)
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            val = data.get("Valute") or {}
            usd = val.get("USD")
            eur = val.get("EUR")
            rsd = val.get("RSD")
            if usd and eur:
                rates["USD"] = round(float(usd["Nominal"]) / float(usd["Value"]), 6)
                rates["EUR"] = round(float(eur["Nominal"]) / float(eur["Value"]), 6)
                if rsd:
                    rates["RSD"] = round(float(rsd["Nominal"]) / float(rsd["Value"]), 6)
                else:
                    rates["RSD"] = round(rates["EUR"] * 117.2, 6)
                source = "ЦБ РФ (cbr-xml-daily.ru)"
        except Exception:
            pass

    if not rates:
        return None

    multipliers = {}
    for cur, base_rate in BASE_FX_PER_RUB.items():
        if cur in rates and rates[cur] > 0:
            ratio = rates[cur] / base_rate
            multipliers[cur] = round(max(0.72, min(1.45, ratio)), 4)

    return {
        "source": source,
        "updatedAt": int(time.time() * 1000),
        "ratesPerRub": {k: round(v, 6) for k, v in rates.items()},
        "scaleMultipliers": {
            "rs": multipliers.get("RSD", 1.0),
            "me": multipliers.get("EUR", 1.0),
            "us": multipliers.get("USD", 1.0),
        },
    }


def main():
    args = sys.argv[1:]
    fx_path = None
    out_paths = []
    i = 0
    while i < len(args):
        if args[i] == "--fx" and i + 1 < len(args):
            fx_path = Path(args[i + 1])
            i += 2
        else:
            out_paths.append(Path(args[i]))
            i += 1
    if not out_paths:
        out_paths = [Path("data/live-prices-ru.json")]

    payload = fetch_rosstat()
    for p in out_paths:
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Wrote {p} ({payload['directCount']} direct prices, period: {payload['periodLabel']})")

    if fx_path is not None:
        fx_payload = fetch_fx_rates()
        if fx_payload:
            fx_path.parent.mkdir(parents=True, exist_ok=True)
            fx_path.write_text(json.dumps(fx_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            print(f"Wrote {fx_path} (FX source: {fx_payload['source']}, multipliers: {fx_payload['scaleMultipliers']})")
        else:
            print("Warning: failed to fetch FX rates, skipping FX output.")


if __name__ == "__main__":
    main()
