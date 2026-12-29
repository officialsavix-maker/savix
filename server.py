#!/usr/bin/env python3
"""
SAVIX application server.
Zero external dependencies: Python standard library only.

Run:
    python server.py
Then open http://localhost:8000
"""
from __future__ import annotations

import json
import os
import re
import sqlite3
import mimetypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, parse_qs, unquote

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = Path(os.environ.get("SAVIX_DB", str(BASE_DIR / "savix.db")))
MAX_BODY = 1_000_000

PRODUCTS = [
    (1,"Aero NC Headphones","Audio",8999,0,"Popular","Over-ear noise cancelling with 40-hour battery.","headphones audio travel bluetooth"),
    (2,"Pebble Bluetooth Speaker","Audio",3499,49,"","Compact water-resistant speaker for everyday listening.","speaker audio portable bluetooth"),
    (3,"Studio Monitor Pair","Audio",18999,0,"","Balanced near-field monitors for focused work.","speakers audio studio desk"),
    (4,"Orbit Mechanical Keyboard","Workspace",4499,0,"Popular","Hot-swappable switches with a compact 75% layout.","keyboard workspace desk typing"),
    (5,"Flux 1TB Portable SSD","Workspace",7299,0,"","Fast, pocket-sized storage with USB-C.","ssd storage workspace laptop"),
    (6,"Clarity 27-inch 4K Monitor","Workspace",24999,0,"New","Colour-accurate display with a slim adjustable stand.","monitor display workspace 4k"),
    (7,"Arc Laptop Stand","Workspace",1899,49,"","Aluminium stand with six height positions.","stand laptop workspace desk"),
    (8,"Ergo Task Chair","Workspace",12999,0,"","Adjustable lumbar support and breathable mesh.","chair workspace office desk"),
    (9,"Halo Desk Lamp","Home",2199,0,"","Warm-to-cool dimmable light with a clean profile.","lamp light home desk"),
    (10,"Nimbus Air Purifier","Home",11499,0,"","Quiet three-stage filtration for medium rooms.","purifier air home clean"),
    (11,"Linen Throw Blanket","Home",1499,49,"","Soft washed linen with a relaxed woven finish.","blanket linen home decor"),
    (12,"Oak Bedside Table","Home",6999,299,"","Solid oak top with a soft-close drawer.","table furniture home bedroom"),
    (13,"Smart LED Light Strip","Home",1299,49,"","Adjustable white and colour lighting with app control.","light led smart home"),
    (14,"Brew Pour-Over Kettle","Kitchen",3299,0,"","Variable temperature control and a balanced spout.","kettle coffee kitchen brew"),
    (15,"Terra Cookware Set","Kitchen",5799,0,"Popular","Non-stick ceramic pans with stay-cool handles.","cookware pans kitchen set"),
    (16,"Burr Coffee Grinder","Kitchen",4999,0,"","Consistent grind settings for filter and espresso.","grinder coffee kitchen"),
    (17,"Compact Projector","Home",18999,0,"New","Full-HD projection with automatic keystone correction.","projector home cinema display"),
    (18,"Stride Running Shoes","Lifestyle",4299,49,"","Lightweight daily trainers with a responsive sole.","shoes running lifestyle sport"),
    (19,"Trail Daypack","Lifestyle",2899,0,"","Weather-resistant 22L pack with a padded laptop sleeve.","bag backpack travel lifestyle"),
    (20,"Everyday Tote","Lifestyle",1799,49,"","Structured canvas tote with an internal pocket.","bag tote lifestyle canvas"),
    (21,"Focus Notebook Set","Lifestyle",699,49,"","Three dotted notebooks with lay-flat binding.","notebook stationery lifestyle"),
    (22,"Steel Water Bottle","Lifestyle",899,49,"","Double-wall insulated bottle with a leakproof lid.","bottle water lifestyle"),
    (23,"Standing Desk","Workspace",21999,0,"","Electric height adjustment with memory presets.","desk standing workspace office"),
    (24,"Ambient Floor Lamp","Home",4799,299,"","Soft upward light with a dimmable warm glow.","lamp floor home lighting"),
]

CATEGORY_WORDS = {
    "Audio": ["audio", "headphone", "headphones", "speaker", "speakers", "sound"],
    "Workspace": ["workspace", "desk", "office", "laptop", "keyboard", "monitor", "chair"],
    "Home": ["home", "lamp", "purifier", "blanket", "table", "projector", "lighting"],
    "Kitchen": ["kitchen", "coffee", "cookware", "kettle", "grinder", "pan"],
    "Lifestyle": ["lifestyle", "shoe", "shoes", "bag", "backpack", "travel", "notebook", "bottle"],
}


def db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = db()
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            price INTEGER NOT NULL,
            delivery INTEGER NOT NULL DEFAULT 0,
            tag TEXT NOT NULL DEFAULT '',
            description TEXT NOT NULL,
            keywords TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS offers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_id INTEGER NOT NULL,
            retailer TEXT NOT NULL,
            price INTEGER NOT NULL,
            delivery INTEGER NOT NULL,
            FOREIGN KEY(product_id) REFERENCES products(id)
        );
        CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
        """
    )
    count = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
    if count == 0:
        conn.executemany(
            "INSERT INTO products(id,name,category,price,delivery,tag,description,keywords) VALUES (?,?,?,?,?,?,?,?)",
            PRODUCTS,
        )
        for pid, name, cat, price, delivery, tag, desc, keys in PRODUCTS:
            p2 = round(price * 1.04 / 10) * 10
            p3 = round(price * 1.07 / 10) * 10
            conn.executemany(
                "INSERT INTO offers(product_id,retailer,price,delivery) VALUES (?,?,?,?)",
                [(pid, "Retailer A", price, delivery), (pid, "Retailer B", p2, 49), (pid, "Retailer C", p3, 0)],
            )
        conn.commit()
    conn.close()


def row_to_product(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "category": row["category"],
        "price": row["price"],
        "delivery": row["delivery"],
        "tag": row["tag"],
        "description": row["description"],
        "keywords": row["keywords"],
        "total": row["price"] + row["delivery"],
    }


def search_products(q: str = "", category: str = "", max_price: int | None = None, sort: str = "featured") -> list[dict]:
    sql = "SELECT * FROM products WHERE 1=1"
    params: list = []
    if q:
        sql += " AND (LOWER(name) LIKE ? OR LOWER(category) LIKE ? OR LOWER(description) LIKE ? OR LOWER(keywords) LIKE ?)"
        like = f"%{q.strip().lower()}%"
        params.extend([like, like, like, like])
    if category and category != "All":
        sql += " AND category = ?"
        params.append(category)
    if max_price is not None:
        sql += " AND price <= ?"
        params.append(int(max_price))
    if sort == "low":
        sql += " ORDER BY price ASC"
    elif sort == "high":
        sql += " ORDER BY price DESC"
    elif sort == "name":
        sql += " ORDER BY name ASC"
    else:
        sql += " ORDER BY id ASC"
    conn = db()
    rows = conn.execute(sql, params).fetchall()
    conn.close()
    return [row_to_product(r) for r in rows]


def product_detail(pid: int) -> dict | None:
    conn = db()
    row = conn.execute("SELECT * FROM products WHERE id = ?", (pid,)).fetchone()
    if not row:
        conn.close()
        return None
    offers = conn.execute(
        "SELECT retailer, price, delivery FROM offers WHERE product_id = ? ORDER BY (price + delivery) ASC",
        (pid,),
    ).fetchall()
    conn.close()
    product = row_to_product(row)
    product["offers"] = [
        {**dict(o), "total": o["price"] + o["delivery"]} for o in offers
    ]
    return product


def budget_plan(items: list[dict], budget: int) -> dict:
    conn = db()
    lines = []
    for item in items:
        try:
            pid = int(item.get("id"))
            qty = max(1, min(20, int(item.get("quantity", 1))))
        except (TypeError, ValueError):
            continue
        row = conn.execute("SELECT * FROM products WHERE id = ?", (pid,)).fetchone()
        if not row:
            continue
        item_total = row["price"] * qty
        delivery = row["delivery"]
        lines.append({
            "id": pid,
            "name": row["name"],
            "quantity": qty,
            "unit_price": row["price"],
            "delivery": delivery,
            "line_total": item_total + delivery,
        })
    conn.close()
    total = sum(x["line_total"] for x in lines)
    remaining = budget - total
    return {
        "items": lines,
        "total": total,
        "budget": budget,
        "remaining": remaining,
        "within_budget": remaining >= 0,
        "status": "Within budget" if remaining >= 0 else "Over budget",
    }


def detect_category(text: str) -> str:
    for cat, words in CATEGORY_WORDS.items():
        if any(w in text for w in words):
            return cat
    return ""


def parse_budget(text: str) -> int | None:
    patterns = [
        r"(?:under|below|less than|within|budget of|budget|around|upto|up to)\s*(?:rs\.?|inr|₹)?\s*([\d,]+)",
        r"(?:rs\.?|inr|₹)\s*([\d,]+)",
        r"([\d,]+)\s*(?:rupees|budget)",
    ]
    for pattern in patterns:
        m = re.search(pattern, text, re.I)
        if m:
            try:
                value = int(m.group(1).replace(",", ""))
                if 100 <= value <= 10_000_000:
                    return value
            except ValueError:
                pass
    return None


def assistant(message: str) -> dict:
    text = (message or "").strip()
    low = text.lower()
    if not text:
        return {"reply": "Ask me to find a product, compare options or plan a budget.", "products": []}

    budget = parse_budget(low)
    category = detect_category(low)

    if "compare" in low:
        names = re.split(r"\band\b|\bvs\.?\b", re.sub(r"\bcompare\b", "", low, flags=re.I), flags=re.I)
        catalogue = search_products()
        found = []
        seen = set()
        for part in names:
            part = part.strip(" ?.,")
            tokens = [t for t in re.findall(r"[a-z0-9]+", part) if len(t) > 2]
            if not tokens:
                continue
            best = None
            best_score = 0
            for p in catalogue:
                haystack = (p["name"] + " " + p["category"] + " " + p["keywords"]).lower()
                score = sum(1 for t in tokens if t in haystack)
                if score > best_score:
                    best_score = score
                    best = p
            if best and best["id"] not in seen:
                seen.add(best["id"])
                found.append(best)
        found = found[:3]
        if len(found) >= 2:
            lines = []
            for p in found:
                delivery = "free delivery" if p["delivery"] == 0 else f"₹{p['delivery']:,} delivery"
                lines.append(f"{p['name']} — ₹{p['price']:,} plus {delivery}")
            return {"reply": "Here is a quick comparison. The lowest item price is not always the lowest total cost.\n\n" + "\n".join("• " + x for x in lines), "products": found}
        return {"reply": "I could not find two matching products. Try naming them more specifically, such as “compare Aero NC Headphones and Studio Monitor Pair”.", "products": []}

    stop = {"find", "show", "me", "a", "an", "the", "for", "under", "below", "within", "budget", "of", "i", "need", "want", "best", "good", "cheap", "cheapest", "buy", "some", "with", "and", "please", "can", "you", "my", "is", "what", "recommend"}
    tokens = [t for t in re.findall(r"[a-z0-9]+", low) if t not in stop and len(t) > 2 and not t.isdigit()]
    q = " ".join(tokens[:5])

    results = search_products(q=q, category=category, max_price=budget, sort="low")
    if not results and q:
        results = search_products(category=category, max_price=budget, sort="low")
    if not results:
        results = search_products(category=category, max_price=budget, sort="low")[:4]

    if results:
        intro = "Here are catalogue options"
        if budget:
            intro += f" within ₹{budget:,}"
        if category:
            intro += f" in {category}"
        intro += ". Prices are indicative and include the listed item cost; delivery is shown separately."
        return {"reply": intro, "products": results[:5]}

    return {
        "reply": "I could not match that request to the catalogue. Try a product type such as headphones, keyboard, lamp, coffee or backpack — optionally with a budget.",
        "products": [],
    }


class Handler(BaseHTTPRequestHandler):
    server_version = "SAVIX/1.0"

    def _send_json(self, data, status=200):
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _read_json(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0 or length > MAX_BODY:
            return None
        try:
            return json.loads(self.rfile.read(length).decode("utf-8"))
        except (json.JSONDecodeError, UnicodeDecodeError):
            return None

    def _serve_static(self, path: str):
        clean = unquote(path)
        if clean in ("", "/"):
            clean = "/index.html"
        if "." not in Path(clean).name:
            clean += ".html"
        target = (BASE_DIR / clean.lstrip("/")).resolve()
        try:
            target.relative_to(BASE_DIR)
        except ValueError:
            self.send_error(403)
            return
        if not target.exists() or not target.is_file():
            target = BASE_DIR / "404.html"
            if not target.exists():
                self.send_error(404)
                return
            status = 404
        else:
            status = 200
        ctype = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
        data = target.read_bytes()
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        query = parse_qs(parsed.query)
        try:
            if path == "/api/health":
                self._send_json({"ok": True, "service": "SAVIX", "products": len(PRODUCTS)})
                return
            if path == "/api/products":
                q = query.get("q", [""])[0]
                cat = query.get("category", ["All"])[0]
                sort = query.get("sort", ["featured"])[0]
                max_price = query.get("max_price", [None])[0]
                max_price = int(max_price) if max_price and max_price.isdigit() else None
                results = search_products(q=q, category=cat, max_price=max_price, sort=sort)
                self._send_json({"count": len(results), "products": results})
                return
            m = re.fullmatch(r"/api/products/(\d+)", path)
            if m:
                detail = product_detail(int(m.group(1)))
                if detail:
                    self._send_json(detail)
                else:
                    self._send_json({"error": "Product not found"}, 404)
                return
            self._serve_static(path)
        except Exception as exc:
            self._send_json({"error": "Server error", "detail": str(exc)}, 500)

    def do_POST(self):
        parsed = urlparse(self.path)
        try:
            if parsed.path == "/api/compare":
                data = self._read_json() or {}
                ids = data.get("ids", [])
                if not isinstance(ids, list) or not (2 <= len(ids) <= 3):
                    self._send_json({"error": "Provide two or three product ids."}, 400)
                    return
                products = [product_detail(int(i)) for i in ids if str(i).isdigit()]
                products = [p for p in products if p]
                if len(products) < 2:
                    self._send_json({"error": "At least two valid products are required."}, 400)
                    return
                best = min(p["price"] + p["delivery"] for p in products)
                for p in products:
                    p["is_lowest_total"] = (p["price"] + p["delivery"]) == best
                self._send_json({"products": products})
                return

            if parsed.path == "/api/budget":
                data = self._read_json() or {}
                items = data.get("items", [])
                budget = data.get("budget")
                if not isinstance(items, list) or not items:
                    self._send_json({"error": "Add at least one product."}, 400)
                    return
                try:
                    budget = int(budget)
                except (TypeError, ValueError):
                    self._send_json({"error": "Budget must be a number."}, 400)
                    return
                if budget <= 0:
                    self._send_json({"error": "Budget must be greater than zero."}, 400)
                    return
                self._send_json(budget_plan(items, budget))
                return

            if parsed.path == "/api/assistant":
                data = self._read_json() or {}
                message = str(data.get("message", ""))[:1000]
                if not message.strip():
                    self._send_json({"error": "Message is required."}, 400)
                    return
                self._send_json(assistant(message))
                return

            self._send_json({"error": "Not found"}, 404)
        except Exception as exc:
            self._send_json({"error": "Server error", "detail": str(exc)}, 500)

    def log_message(self, fmt, *args):
        print("%s - %s" % (self.address_string(), fmt % args))


def main():
    init_db()
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer(("0.0.0.0", port), Handler)
    print(f"SAVIX running at http://localhost:{port}")
    print("API: /api/products, /api/compare, /api/budget, /api/assistant")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping SAVIX.")
        server.server_close()


if __name__ == "__main__":
    main()
