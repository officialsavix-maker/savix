(function(){
  "use strict";
  const header = document.getElementById("siteHeader");
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");
  const modal = document.getElementById("accessModal");
  const form = document.getElementById("accessForm");
  const status = document.getElementById("formStatus");
  let lastFocused = null;

  const setHeader = () => {
    if (header) header.classList.toggle("scrolled", window.scrollY > 10);
  };
  setHeader();
  window.addEventListener("scroll", setHeader, {passive:true});

  const closeMenu = () => {
    if (!navLinks || !menuToggle) return;
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-expanded","false");
    menuToggle.setAttribute("aria-label","Open menu");
  };

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    navLinks.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
  }

  const openModal = (event) => {
    if (event) event.preventDefault();
    if (!modal) return;
    lastFocused = document.activeElement;
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
    const firstField = document.getElementById("name");
    if (firstField) setTimeout(() => firstField.focus(), 60);
  };

  const closeModal = () => {
    if (!modal) return;
    modal.classList.remove("open");
    document.body.style.overflow = "";
    if (status) status.textContent = "";
    if (form) form.reset();
    if (lastFocused) lastFocused.focus();
  };

  document.querySelectorAll("[data-open-modal]").forEach(btn => btn.addEventListener("click", openModal));
  document.querySelectorAll("[data-close-modal]").forEach(btn => btn.addEventListener("click", closeModal));

  if (modal) {
    modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
  }

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      if (modal && modal.classList.contains("open")) closeModal();
      if (navLinks && navLinks.classList.contains("open")) closeMenu();
    }
    if (e.key === "Tab" && modal && modal.classList.contains("open")) {
      const focusable = modal.querySelectorAll("button, input, a[href]");
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
  });

  if (form) {
    form.addEventListener("submit", e => {
      e.preventDefault();
      const name = document.getElementById("name");
      const email = document.getElementById("email");
      if (!name || !email || !status) return;
      if (!name.value.trim() || !email.value.trim() || !email.checkValidity()) {
        status.style.color = "#a5482d";
        status.textContent = "Please enter your name and a valid email address.";
        if (!name.value.trim()) name.focus(); else email.focus();
        return;
      }
      status.style.color = "";
      status.textContent = "Thanks — this preview does not store or send your details.";
    });
  }

  document.querySelectorAll("[data-demo-action]").forEach(btn => {
    btn.addEventListener("click", () => {
      const zone = btn.closest(".upload-zone") || btn.parentElement;
      const existing = zone.querySelector(".demo-note");
      if (existing) existing.remove();
      const note = document.createElement("p");
      note.className = "demo-note";
      note.textContent = "Visual search is part of the planned SAVIX preview.";
      note.style.cssText = "font-size:.68rem;color:#7b858e;margin-top:9px;";
      zone.appendChild(note);
    });
  });

  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, {threshold:.1, rootMargin:"0px 0px -40px 0px"});
    revealEls.forEach(el => observer.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add("visible"));
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();


/* ============================================================
   SAVIX product catalogue
   ============================================================ */
(function(){
  const grid = document.getElementById("productGrid");
  if (!grid) return;

  let products = [
    {id:1,name:"Aero NC Headphones",cat:"Audio",price:8999,delivery:0,tag:"Popular",desc:"Over-ear noise cancelling with 40-hour battery.",tags:"headphones audio travel bluetooth"},
    {id:2,name:"Pebble Bluetooth Speaker",cat:"Audio",price:3499,delivery:49,tag:"",desc:"Compact water-resistant speaker for everyday listening.",tags:"speaker audio portable bluetooth"},
    {id:3,name:"Studio Monitor Pair",cat:"Audio",price:18999,delivery:0,tag:"",desc:"Balanced near-field monitors for focused work.",tags:"speakers audio studio desk"},
    {id:4,name:"Orbit Mechanical Keyboard",cat:"Workspace",price:4499,delivery:0,tag:"Popular",desc:"Hot-swappable switches with a compact 75% layout.",tags:"keyboard workspace desk typing"},
    {id:5,name:"Flux 1TB Portable SSD",cat:"Workspace",price:7299,delivery:0,tag:"",desc:"Fast, pocket-sized storage with USB-C.",tags:"ssd storage workspace laptop"},
    {id:6,name:"Clarity 27-inch 4K Monitor",cat:"Workspace",price:24999,delivery:0,tag:"New",desc:"Colour-accurate display with a slim adjustable stand.",tags:"monitor display workspace 4k"},
    {id:7,name:"Arc Laptop Stand",cat:"Workspace",price:1899,delivery:49,tag:"",desc:"Aluminium stand with six height positions.",tags:"stand laptop workspace desk"},
    {id:8,name:"Ergo Task Chair",cat:"Workspace",price:12999,delivery:0,tag:"",desc:"Adjustable lumbar support and breathable mesh.",tags:"chair workspace office desk"},
    {id:9,name:"Halo Desk Lamp",cat:"Home",price:2199,delivery:0,tag:"",desc:"Warm-to-cool dimmable light with a clean profile.",tags:"lamp light home desk"},
    {id:10,name:"Nimbus Air Purifier",cat:"Home",price:11499,delivery:0,tag:"",desc:"Quiet three-stage filtration for medium rooms.",tags:"purifier air home clean"},
    {id:11,name:"Linen Throw Blanket",cat:"Home",price:1499,delivery:49,tag:"",desc:"Soft washed linen with a relaxed woven finish.",tags:"blanket linen home decor"},
    {id:12,name:"Oak Bedside Table",cat:"Home",price:6999,delivery:299,tag:"",desc:"Solid oak top with a soft-close drawer.",tags:"table furniture home bedroom"},
    {id:13,name:"Smart LED Light Strip",cat:"Home",price:1299,delivery:49,tag:"",desc:"Adjustable white and colour lighting with app control.",tags:"light led smart home"},
    {id:14,name:"Brew Pour-Over Kettle",cat:"Kitchen",price:3299,delivery:0,tag:"",desc:"Variable temperature control and a balanced spout.",tags:"kettle coffee kitchen brew"},
    {id:15,name:"Terra Cookware Set",cat:"Kitchen",price:5799,delivery:0,tag:"Popular",desc:"Non-stick ceramic pans with stay-cool handles.",tags:"cookware pans kitchen set"},
    {id:16,name:"Burr Coffee Grinder",cat:"Kitchen",price:4999,delivery:0,tag:"",desc:"Consistent grind settings for filter and espresso.",tags:"grinder coffee kitchen"},
    {id:17,name:"Compact Projector",cat:"Home",price:18999,delivery:0,tag:"New",desc:"Full-HD projection with automatic keystone correction.",tags:"projector home cinema display"},
    {id:18,name:"Stride Running Shoes",cat:"Lifestyle",price:4299,delivery:49,tag:"",desc:"Lightweight daily trainers with a responsive sole.",tags:"shoes running lifestyle sport"},
    {id:19,name:"Trail Daypack",cat:"Lifestyle",price:2899,delivery:0,tag:"",desc:"Weather-resistant 22L pack with a padded laptop sleeve.",tags:"bag backpack travel lifestyle"},
    {id:20,name:"Everyday Tote",cat:"Lifestyle",price:1799,delivery:49,tag:"",desc:"Structured canvas tote with an internal pocket.",tags:"bag tote lifestyle canvas"},
    {id:21,name:"Focus Notebook Set",cat:"Lifestyle",price:699,delivery:49,tag:"",desc:"Three dotted notebooks with lay-flat binding.",tags:"notebook stationery lifestyle"},
    {id:22,name:"Steel Water Bottle",cat:"Lifestyle",price:899,delivery:49,tag:"",desc:"Double-wall insulated bottle with a leakproof lid.",tags:"bottle water lifestyle"},
    {id:23,name:"Standing Desk",cat:"Workspace",price:21999,delivery:0,tag:"",desc:"Electric height adjustment with memory presets.",tags:"desk standing workspace office"},
    {id:24,name:"Ambient Floor Lamp",cat:"Home",price:4799,delivery:299,tag:"",desc:"Soft upward light with a dimmable warm glow.",tags:"lamp floor home lighting"}
  ];

  const state = {query:"", cat:"All", maxPrice:30000, sort:"featured", compare:new Set()};
  const categories = ["All","Audio","Workspace","Home","Kitchen","Lifestyle"];
  const fmt = new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0});

  const icon = (cat) => {
    const paths = {
      Audio:'<path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="2" y="14" width="5" height="7" rx="2"/><rect x="17" y="14" width="5" height="7" rx="2"/>',
      Workspace:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
      Home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M9 20v-4h6v4"/>',
      Kitchen:'<path d="M4 8h12v6a5 5 0 01-5 5H9a5 5 0 01-5-5z"/><path d="M16 9h2a2 2 0 010 4h-2M6 3v2M10 3v2M14 3v2"/>',
      Lifestyle:'<path d="M6 8h12l1 13H5z"/><path d="M9 8V6a3 3 0 016 0v2"/>'
    };
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[cat] || paths.Home}</svg>`;
  };

  const categoryCount = c => c === "All" ? products.length : products.filter(p => p.cat === c).length;

  const updateCategoryCounts = () => {
    categories.forEach(cat => {
      const btn = document.querySelector(`[data-cat="${cat}"]`);
      if (btn) {
        const count = btn.querySelector("span");
        if (count) count.textContent = categoryCount(cat);
      }
    });
  };
  updateCategoryCounts();

  const filtered = () => {
    let list = products.filter(p => {
      const q = state.query.toLowerCase().trim();
      const matchesQuery = !q || (p.name + " " + p.cat + " " + p.tags + " " + p.desc).toLowerCase().includes(q);
      const matchesCat = state.cat === "All" || p.cat === state.cat;
      return matchesQuery && matchesCat && p.price <= state.maxPrice;
    });
    if (state.sort === "low") list = list.slice().sort((a,b) => a.price - b.price);
    if (state.sort === "high") list = list.slice().sort((a,b) => b.price - a.price);
    if (state.sort === "name") list = list.slice().sort((a,b) => a.name.localeCompare(b.name));
    return list;
  };

  const card = p => {
    const active = state.compare.has(p.id);
    return `<article class="product-card">
      <div class="product-thumb">${icon(p.cat)}${p.tag ? `<span class="product-tag">${p.tag}</span>` : ""}</div>
      <div class="product-body">
        <div class="product-cat">${p.cat}</div>
        <h3 class="product-name">${p.name}</h3>
        <p class="product-desc">${p.desc}</p>
        <div class="product-price-row">
          <div class="product-price">${fmt.format(p.price)}<small>Indicative price</small></div>
          <span class="stock-note">${p.delivery === 0 ? "Free delivery" : "+ delivery"}</span>
        </div>
        <div class="product-actions">
          <button class="btn btn-primary" type="button" data-view="${p.id}">View prices</button>
          <button class="compare-toggle" type="button" data-compare="${p.id}" aria-pressed="${active}" aria-label="${active ? "Remove from" : "Add to"} compare: ${p.name}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v18M16 3v18M3 8h5M16 8h5M3 16h5M16 16h5"/></svg>
          </button>
        </div>
      </div>
    </article>`;
  };

  const render = () => {
    const list = filtered();
    grid.innerHTML = list.map(card).join("");
    const count = document.getElementById("resultCount");
    if (count) count.innerHTML = `Showing <strong>${list.length}</strong> of ${products.length} products <span>· indicative catalogue prices</span>`;
    const empty = document.getElementById("emptyState");
    if (empty) empty.classList.toggle("show", list.length === 0);
    grid.hidden = list.length === 0;
    bindCards();
  };

  const bindCards = () => {
    grid.querySelectorAll("[data-view]").forEach(btn => btn.addEventListener("click", () => openProduct(Number(btn.dataset.view))));
    grid.querySelectorAll("[data-compare]").forEach(btn => btn.addEventListener("click", () => toggleCompare(Number(btn.dataset.compare))));
  };

  const searchInput = document.getElementById("productSearch");
  if (searchInput) {
    searchInput.addEventListener("input", e => { state.query = e.target.value; render(); });
    const form = document.getElementById("catalogForm");
    if (form) form.addEventListener("submit", e => { e.preventDefault(); state.query = searchInput.value; render(); });
  }

  document.querySelectorAll("[data-cat]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.cat = btn.dataset.cat;
      document.querySelectorAll("[data-cat]").forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
      render();
    });
  });

  const priceRange = document.getElementById("priceRange");
  const priceLabel = document.getElementById("priceLabel");
  if (priceRange) {
    priceRange.addEventListener("input", e => {
      state.maxPrice = Number(e.target.value);
      if (priceLabel) priceLabel.textContent = state.maxPrice >= 30000 ? "Any price" : fmt.format(state.maxPrice);
      render();
    });
  }

  const sortSelect = document.getElementById("sortSelect");
  if (sortSelect) sortSelect.addEventListener("change", e => { state.sort = e.target.value; render(); });

  const resetBtn = document.getElementById("filterReset");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      state.query = ""; state.cat = "All"; state.maxPrice = 30000; state.sort = "featured";
      if (searchInput) searchInput.value = "";
      if (priceRange) priceRange.value = 30000;
      if (priceLabel) priceLabel.textContent = "Any price";
      if (sortSelect) sortSelect.value = "featured";
      document.querySelectorAll("[data-cat]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.cat === "All")));
      render();
    });
  }

  document.querySelectorAll("[data-search]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!searchInput) return;
      searchInput.value = btn.dataset.search;
      state.query = btn.dataset.search;
      render();
      searchInput.focus();
    });
  });

  const toast = document.getElementById("catalogToast");
  let toastTimer;
  const showToast = msg => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
  };

  const toggleCompare = id => {
    if (state.compare.has(id)) {
      state.compare.delete(id);
    } else {
      if (state.compare.size >= 3) { showToast("You can compare up to three products at a time."); return; }
      state.compare.add(id);
    }
    updateTray();
    render();
  };

  const updateTray = () => {
    const tray = document.getElementById("compareTray");
    if (!tray) return;
    tray.classList.toggle("show", state.compare.size > 0);
    const items = document.getElementById("trayItems");
    if (items) {
      items.innerHTML = [...state.compare].map(id => {
        const p = products.find(x => x.id === id);
        return `<span class="tray-chip">${p.name}<button type="button" data-remove="${p.id}" aria-label="Remove ${p.name}">&times;</button></span>`;
      }).join("");
      items.querySelectorAll("[data-remove]").forEach(btn => btn.addEventListener("click", () => toggleCompare(Number(btn.dataset.remove))));
    }
    const count = document.getElementById("trayCount");
    if (count) count.textContent = state.compare.size;
  };

  const compareBtn = document.getElementById("openCompare");
  if (compareBtn) compareBtn.addEventListener("click", openCompare);
  const clearBtn = document.getElementById("clearCompare");
  if (clearBtn) clearBtn.addEventListener("click", () => { state.compare.clear(); updateTray(); render(); });

  const openSheet = sheet => { if (sheet) { sheet.classList.add("open"); document.body.style.overflow = "hidden"; } };
  const closeSheet = sheet => { if (sheet) { sheet.classList.remove("open"); document.body.style.overflow = ""; } };

  document.querySelectorAll(".sheet-backdrop").forEach(sheet => {
    sheet.addEventListener("click", e => { if (e.target === sheet) closeSheet(sheet); });
    sheet.querySelectorAll("[data-close-sheet]").forEach(btn => btn.addEventListener("click", () => closeSheet(sheet)));
  });

  const openProduct = id => {
    const p = products.find(x => x.id === id);
    if (!p) return;
    const p2 = Math.round(p.price * 1.04 / 10) * 10;
    const p3 = Math.round(p.price * 1.07 / 10) * 10;
    const d2 = 49, d3 = 0;
    const offers = [
      {store:"Retailer A",price:p.price,delivery:p.delivery},
      {store:"Retailer B",price:p2,delivery:d2},
      {store:"Retailer C",price:p3,delivery:d3}
    ].map(o => ({...o,total:o.price+o.delivery})).sort((a,b) => a.total-b.total);
    const body = document.getElementById("productSheetBody");
    if (!body) return;
    body.innerHTML = `<div class="sheet-head"><div class="product-cat">${p.cat}</div><h2 id="productSheetTitle">${p.name}</h2><p>${p.desc}</p></div>
      <div class="sheet-body">
        <table class="offer-table"><thead><tr><th>Retailer</th><th>Item</th><th>Delivery</th><th style="text-align:right">Total</th></tr></thead><tbody>
        ${offers.map((o,i) => `<tr><td>${o.store}${i===0?'<div class="best-cell">Lowest total</div>':''}</td><td class="muted-cell">${fmt.format(o.price)}</td><td class="muted-cell">${o.delivery===0?'Free':fmt.format(o.delivery)}</td><td class="price-cell ${i===0?'lowest':''}">${fmt.format(o.total)}</td></tr>`).join("")}
        </tbody></table>
        <p style="font-size:.67rem;color:#8b959e;margin-top:12px">Indicative demo prices. Delivery and availability would be confirmed with the retailer.</p>
        <div class="sheet-actions"><button class="btn btn-primary" type="button" data-add-compare="${p.id}">Add to compare</button><button class="btn btn-ghost" type="button" data-close-sheet>Close</button></div>
      </div>`;
    body.querySelectorAll("[data-close-sheet]").forEach(btn => btn.addEventListener("click", () => closeSheet(document.getElementById("productSheet"))));
    body.querySelector("[data-add-compare]").addEventListener("click", () => { toggleCompare(p.id); closeSheet(document.getElementById("productSheet")); showToast(p.name + " added to compare."); });
    openSheet(document.getElementById("productSheet"));
  };

  const openCompare = () => {
    if (state.compare.size < 2) { showToast("Choose at least two products to compare."); return; }
    const selected = [...state.compare].map(id => products.find(p => p.id === id));
    const total = p => p.price + p.delivery;
    const best = Math.min(...selected.map(total));
    const body = document.getElementById("compareSheetBody");
    if (!body) return;
    body.innerHTML = `<div class="sheet-head"><div class="product-cat">Comparison</div><h2 id="compareSheetTitle">${selected.length} products, side by side</h2><p>Indicative item prices, delivery and total cost.</p></div>
      <div class="sheet-body">
        <table class="compare-table"><thead><tr><th></th>${selected.map(p => `<th>${p.name}</th>`).join("")}</tr></thead><tbody>
        <tr><td>Category</td>${selected.map(p => `<td>${p.cat}</td>`).join("")}</tr>
        <tr><td>Item price</td>${selected.map(p => `<td>${fmt.format(p.price)}</td>`).join("")}</tr>
        <tr><td>Delivery</td>${selected.map(p => `<td>${p.delivery===0?'Free':fmt.format(p.delivery)}</td>`).join("")}</tr>
        <tr><td>Total</td>${selected.map(p => `<td class="${total(p)===best?'lowest':''}">${fmt.format(total(p))}</td>`).join("")}</tr>
        <tr><td>Lowest total</td>${selected.map(p => `<td>${total(p)===best?'Yes':'No'}</td>`).join("")}</tr>
        </tbody></table>
        <div class="sheet-actions"><button class="btn btn-primary" type="button" data-close-sheet>Done</button></div>
      </div>`;
    body.querySelectorAll("[data-close-sheet]").forEach(btn => btn.addEventListener("click", () => closeSheet(document.getElementById("compareSheet"))));
    openSheet(document.getElementById("compareSheet"));
  };

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      document.querySelectorAll(".sheet-backdrop.open").forEach(sheet => closeSheet(sheet));
    }
  });

  const hydrateCatalogue = async () => {
    const badge = document.getElementById("apiStatus");
    try {
      const res = await fetch("/api/products", {headers:{"Accept":"application/json"}});
      if (!res.ok) throw new Error("API unavailable");
      const data = await res.json();
      if (!Array.isArray(data.products) || !data.products.length) throw new Error("Empty catalogue");
      products = data.products.map(p => ({
        id:p.id, name:p.name, cat:p.category, price:p.price, delivery:p.delivery,
        tag:p.tag || "", desc:p.description, tags:p.keywords || ""
      }));
      if (badge) { badge.textContent = "Live API connected"; badge.classList.add("online"); }
      updateCategoryCounts();
      render();
    } catch (err) {
      if (badge) { badge.textContent = "Preview catalogue"; badge.classList.remove("online"); }
    }
  };

  render();
  hydrateCatalogue();
})();


/* ============================================================
   SAVIX Assistant
   ============================================================ */
(function(){
  const panel = document.getElementById("aiPanel");
  const fab = document.getElementById("aiFab");
  if (!panel || !fab) return;

  const messages = document.getElementById("aiMessages");
  const form = document.getElementById("aiForm");
  const input = document.getElementById("aiInput");
  const send = document.getElementById("aiSend");
  const close = document.getElementById("aiClose");
  const quick = document.querySelectorAll("[data-ai-prompt]");
  const fmt = new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0});

  const setOpen = open => {
    panel.classList.toggle("open", open);
    fab.setAttribute("aria-expanded", String(open));
    if (open) setTimeout(() => input.focus(), 80);
  };

  fab.addEventListener("click", () => setOpen(!panel.classList.contains("open")));
  close.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && panel.classList.contains("open")) setOpen(false); });

  const addMessage = (text, who, products=[]) => {
    const el = document.createElement("div");
    el.className = "ai-msg " + who;
    el.style.whiteSpace = "pre-line";
    el.textContent = text;
    if (products.length) {
      const list = document.createElement("div");
      list.className = "ai-products";
      products.forEach(p => {
        const row = document.createElement("div");
        row.className = "ai-product";
        const info = document.createElement("div");
        const name = document.createElement("strong");
        name.textContent = p.name;
        const price = document.createElement("span");
        price.textContent = fmt.format(p.price) + " · " + p.category;
        info.append(name, price);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = "View";
        btn.addEventListener("click", () => {
          const search = document.getElementById("productSearch");
          if (search) {
            search.value = p.name;
            search.dispatchEvent(new Event("input", {bubbles:true}));
            document.getElementById("productGrid").scrollIntoView({behavior:"smooth",block:"start"});
          }
          setOpen(false);
        });
        row.append(info, btn);
        list.appendChild(row);
      });
      el.appendChild(list);
    }
    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;
  };

  const ask = async text => {
    const message = (text || input.value).trim();
    if (!message) return;
    addMessage(message, "user");
    input.value = "";
    send.disabled = true;
    const typing = document.createElement("div");
    typing.className = "ai-msg bot";
    typing.textContent = "Checking the catalogue…";
    typing.id = "aiTyping";
    messages.appendChild(typing);
    messages.scrollTop = messages.scrollHeight;
    try {
      const res = await fetch("/api/assistant", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({message})
      });
      if (!res.ok) throw new Error("Assistant unavailable");
      const data = await res.json();
      typing.remove();
      addMessage(data.reply || "I could not process that request.", "bot", data.products || []);
    } catch (err) {
      typing.remove();
      addMessage("The assistant needs the SAVIX server. Start it with “python server.py”, open http://localhost:8000, and try again.", "bot");
    } finally {
      send.disabled = false;
      input.focus();
    }
  };

  form.addEventListener("submit", e => { e.preventDefault(); ask(); });
  quick.forEach(btn => btn.addEventListener("click", () => ask(btn.dataset.aiPrompt)));

  addMessage("Hi — I'm the SAVIX assistant. I can find products, compare options or help plan a budget. What are you looking for?", "bot");
})();
