# SAVIX — Search, Compare, Decide

A fully functional, multi-page shopping intelligence website with a Python API and a catalogue-grounded AI assistant. No third-party Python packages are required.

## Run locally

```bash
python server.py
```

Open http://localhost:8000.

The SQLite database (`savix.db`) is created and seeded automatically on first run.

To use another port:

```bash
PORT=8080 python server.py
```

## What works

- Multi-page marketing website
- 24-product catalogue seeded in SQLite
- Live search by name, category, description and feature
- Category filters, maximum-price filter and sorting
- Product details with three retailer offers and total costs
- Side-by-side comparison for two or three products
- Budget planner API
- SAVIX assistant for product discovery, comparison and budget-aware suggestions
- Accessible modal dialogs, mobile navigation and responsive layouts
- Custom 404 handling

## API

### `GET /api/health`

Returns service status and product count.

### `GET /api/products`

Query parameters:

- `q` — search term
- `category` — Audio, Workspace, Home, Kitchen or Lifestyle
- `max_price` — integer
- `sort` — `featured`, `low`, `high` or `name`

Example:

```text
/api/products?q=headphones&max_price=10000&sort=low
```

### `GET /api/products/{id}`

Returns a product with its retailer offers.

### `POST /api/compare`

```json
{"ids": [1, 6]}
```

Returns two or three products and flags the lowest total.

### `POST /api/budget`

```json
{
  "budget": 15000,
  "items": [
    {"id": 1, "quantity": 1},
    {"id": 11, "quantity": 2}
  ]
}
```

Returns line items, total, remaining budget and over/under status.

### `POST /api/assistant`

```json
{"message": "Find headphones under 5000"}
```

Returns a grounded reply plus matching catalogue products.

## Notes on pricing and AI

Catalogue prices are indicative demo prices, clearly labelled on the site. They are not live retailer quotes. To connect live retailer feeds, replace the `products` and `offers` seed logic in `server.py` with an authorised data source.

The assistant is deterministic and grounded in the product database. It does not invent products, prices or availability. An external LLM can be added later for phrasing, but catalogue facts should continue to come from the API.

## Deploy

### Docker

```bash
docker build -t savix .
docker run -p 8000:8000 savix
```

### Render, Railway or similar

- Start command: `python server.py`
- Port: use the platform-provided `PORT` environment variable
- No build step or external Python dependencies required

### Persistent database

The app uses SQLite. On platforms with ephemeral filesystems, mount a persistent volume and point the database to it:

```text
SAVIX_DB=/data/savix.db
```

Mount the volume at `/data`. Without this, the catalogue reseeds after each redeploy; the demo products will still work, but any user-created data would not persist.

### Important

This is no longer a purely static site. Deploy it as a Python web service so `/api/*` routes work. Static-only hosts will show the visual fallback catalogue but the AI assistant and budget API will be unavailable.

## Project structure

```text
index.html, search.html, smartprice.html, ...   Pages
assets/styles.css                                Shared design system
assets/main.js                                   Catalogue, comparison, assistant UI
server.py                                        HTTP server, API and SQLite seed
savix.db                                         Created automatically
```
