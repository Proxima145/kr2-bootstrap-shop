const requestedItem = new URLSearchParams(window.location.search).get("item");
const productPanels = [...document.querySelectorAll("[data-product]")];
const prices = {
  oves: 1590,
  zarya: 1790,
  shalfei: 1690,
  mel: 2490,
  sumerki: 2790,
  para: 2290,
};

const header = document.querySelector(".site-header");
if (header && "ResizeObserver" in window) {
  const syncHeaderHeight = () => {
    document.documentElement.style.setProperty("--shop-header-height", header.offsetHeight + "px");
  };
  syncHeaderHeight();
  new ResizeObserver(syncHeaderHeight).observe(header);
}

if (productPanels.length > 0) {
  const selectedPanel = productPanels.find((panel) => panel.dataset.product === requestedItem) ?? productPanels[0];

  for (const panel of productPanels) {
    panel.hidden = panel !== selectedPanel;
  }

  const orderUrl = "order.html?item=" + encodeURIComponent(selectedPanel.dataset.product);
  for (const link of document.querySelectorAll("#delivery-order, [data-order-link]")) {
    link.href = orderUrl;
  }
}

const orderSelect = document.querySelector("#order-item");

if (orderSelect && [...orderSelect.options].some((option) => option.value === requestedItem)) {
  orderSelect.value = requestedItem;
}

function initCatalog() {
  const catalog = document.querySelector(".catalog-section");
  if (!catalog) return;

  const search = catalog.querySelector("#catalog-search");
  const sort = catalog.querySelector("#catalog-sort");
  const favoritesOnly = catalog.querySelector("#catalog-favorites");
  const results = catalog.querySelector(".catalog-results");
  const empty = catalog.querySelector("#catalog-empty");
  const list = catalog.querySelector("#catalog-items");
  const cards = [...list.querySelectorAll(".catalog-item")];
  const storageKey = "sloy-kr2-favorites";
  const normalize = (text) => text.trim().toLocaleLowerCase("ru").replaceAll("ё", "е");
  let favorites = new Set();

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) favorites = new Set(saved);
  } catch {
    // The catalog works with in-memory favorites when browser storage is unavailable.
  }

  function renderCatalog() {
    const selected = catalog.querySelector("[name=product-category]:checked").id;
    const category = selected.replace("category-", "");
    const query = normalize(search.value);
    let visible = 0;

    for (const card of cards) {
      const saved = favorites.has(card.dataset.item);
      const title = normalize(card.querySelector(".card-title").textContent);
      card.hidden = (category !== "all" && card.dataset.category !== category)
        || !title.includes(query)
        || (favoritesOnly.checked && !saved);
      if (!card.hidden) visible += 1;

      const button = card.querySelector(".catalog-item__favorite");
      button.setAttribute("aria-pressed", String(saved));
      button.textContent = saved ? "В избранном" : "В избранное";
    }

    results.textContent = "Найдено изделий: " + visible;
    empty.hidden = visible !== 0;
  }

  for (const card of cards) {
    const button = card.querySelector(".catalog-item__favorite");
    const id = card.dataset.item;
    button.hidden = false;
    button.addEventListener("click", () => {
      if (favorites.has(id)) favorites.delete(id);
      else favorites.add(id);

      try {
        localStorage.setItem(storageKey, JSON.stringify([...favorites]));
      } catch {
        // Keep the current selection even if it cannot be saved.
      }

      if (favoritesOnly.checked && !favorites.has(id)) favoritesOnly.focus();
      renderCatalog();
    });
  }

  search.addEventListener("input", renderCatalog);
  favoritesOnly.addEventListener("change", renderCatalog);
  for (const category of catalog.querySelectorAll("[name=product-category]")) {
    category.addEventListener("change", renderCatalog);
  }
  sort.addEventListener("change", () => {
    const sorted = [...cards];
    if (sort.value) {
      const direction = sort.value === "price-asc" ? 1 : -1;
      sorted.sort((a, b) => direction * (prices[a.dataset.item] - prices[b.dataset.item]));
    }
    list.append(...sorted);
  });

  catalog.classList.add("catalog-section--interactive");
  catalog.querySelector("[data-catalog-controls]").hidden = false;
  results.hidden = false;
  renderCatalog();
}

function initOrderTotal() {
  if (!orderSelect) return;

  const quantity = document.querySelector("#order-quantity");
  const price = document.querySelector("#order-unit-price");
  const total = document.querySelector("#order-total");
  const rubles = new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  });
  quantity.required = true;

  function updateOrderTotal() {
    const unitPrice = prices[orderSelect.value];
    const count = quantity.valueAsNumber;
    const sum = unitPrice * count;
    const canCalculate = Number.isSafeInteger(count) && count > 0 && unitPrice !== undefined;
    const canDisplay = canCalculate && Number.isSafeInteger(sum);
    quantity.setCustomValidity(canCalculate && !canDisplay ? "Уменьшите количество." : "");
    price.textContent = unitPrice === undefined ? "—" : rubles.format(unitPrice);
    total.value = canDisplay ? rubles.format(sum) : "—";
  }

  for (const element of document.querySelectorAll("[data-order-enhancement]")) element.hidden = false;
  orderSelect.addEventListener("change", updateOrderTotal);
  quantity.addEventListener("input", updateOrderTotal);
  updateOrderTotal();
}

initCatalog();
initOrderTotal();
