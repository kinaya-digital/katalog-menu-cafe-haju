import { CONFIG } from "./config.js";
import { parseCsv } from "./csv-parser.js";

const STORAGE = { menu: "cafe-haju-menu-cache", cart: "cafe-haju-cart" };
const currency = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});
const $ = (selector, root = document) => root.querySelector(selector);
const state = {
  menus: [],
  cart: readCart(),
  activeMenu: null,
  detailQty: 1,
  filters: { query: "", category: "", tag: "", status: "", sort: "default" },
  hasLiveData: false,
};

const ui = {
  menuGrid: $("#menuGrid"),
  featured: $("#featured"),
  featuredGrid: $("#featuredGrid"),
  resultCount: $("#resultCount"),
  loadMessage: $("#loadMessage"),
  emptyState: $("#emptyState"),
  category: $("#categoryFilter"),
  search: $("#searchInput"),
  tag: $("#tagFilter"),
  status: $("#statusFilter"),
  sort: $("#sortFilter"),
  cartDialog: $("#cartDialog"),
  detailDialog: $("#detailDialog"),
  toast: $("#toast"),
};

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE.cart) || "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((item) => typeof item.id === "string" && Number.isInteger(item.qty) && item.qty > 0);
  } catch {
    return [];
  }
}

function storeLocally(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    showToast("Penyimpanan lokal tidak tersedia. Perubahan ini mungkin tidak tersimpan setelah halaman ditutup.");
    return false;
  }
}

function saveCart() {
  storeLocally(STORAGE.cart, JSON.stringify(state.cart));
  renderCart();
}

function csvToMenus(csv) {
  const rows = parseCsv(csv.replace(/^\uFEFF/, ""));
  if (!rows.length) throw new Error("File CSV tidak berisi data menu.");
  const headers = rows[0].map((header) => header.trim());
  const required = ["ID Menu", "Nama Menu", "Kategori", "Harga Jual", "Status"];
  const positions = Object.fromEntries(headers.map((header, index) => [header, index]));
  const missing = required.filter((header) => positions[header] === undefined);
  if (missing.length) throw new Error(`Kolom wajib tidak ditemukan: ${missing.join(", ")}.`);

  let invalidRows = 0;
  const menus = rows.slice(1).map((cells) => {
    const value = (header) => (cells[positions[header]] || "").trim();
    const price = parseRupiah(value("Harga Jual"));
    const menu = {
      id: value("ID Menu"),
      name: value("Nama Menu"),
      category: value("Kategori"),
      description: value("Deskripsi & Vibe"),
      price,
      tag: value("Tag Kalcer"),
      status: value("Status"),
      imageUrl: value("Gambar"),
    };
    if (!menu.id || !menu.name || !menu.category || !menu.status || !Number.isFinite(price) || price < 0) {
      invalidRows += 1;
      return null;
    }
    menu.imageUrl = normalizeImageUrl(menu.imageUrl);
    return menu;
  }).filter(Boolean);

  if (!menus.length) throw new Error("Tidak ada baris menu valid pada CSV.");
  const ids = new Set();
  for (const menu of menus) {
    if (ids.has(menu.id)) throw new Error(`ID menu duplikat: ${menu.id}.`);
    ids.add(menu.id);
  }
  return { menus, invalidRows };
}

function parseRupiah(value) {
  const raw = value.replace(/[^\d,.-]/g, "");
  if (!raw || !/\d/.test(raw)) return Number.NaN;
  const separators = [...raw.matchAll(/[,.]/g)];
  if (!separators.length) return Number(raw);
  const lastSeparator = separators[separators.length - 1].index;
  const trailingDigits = raw.length - lastSeparator - 1;
  const hasBothSeparators = raw.includes(",") && raw.includes(".");
  const isDecimal = trailingDigits > 0 && trailingDigits < 3 && (hasBothSeparators || separators.length === 1);
  const normalized = isDecimal
    ? `${raw.slice(0, lastSeparator).replace(/[,.]/g, "")}.${raw.slice(lastSeparator + 1)}`
    : raw.replace(/[,.]/g, "");
  return Number(normalized);
}

function normalizeImageUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    if (url.hostname === "drive.google.com") {
      const fileId = url.searchParams.get("id") || url.pathname.match(/^\/file\/d\/([^/]+)/)?.[1];
      if (fileId) {
        return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1200`;
      }
    }
    return url.href;
  } catch {
    return "";
  }
}

function normalizeCartAgainstMenu() {
  const availableIds = new Set(state.menus.map((menu) => menu.id));
  const priorLength = state.cart.length;
  state.cart = state.cart.filter((item) => availableIds.has(item.id));
  saveCart();
  if (state.cart.length < priorLength) {
    showCartNotice("Beberapa menu dihapus dari keranjang karena tidak lagi tersedia pada katalog terbaru.");
  }
}

function readCachedMenu() {
  try {
    const cached = JSON.parse(localStorage.getItem(STORAGE.menu) || "null");
    if (!Array.isArray(cached) || !cached.length) return null;
    const valid = cached.every((menu) => menu
      && typeof menu.id === "string"
      && typeof menu.name === "string"
      && typeof menu.category === "string"
      && typeof menu.status === "string"
      && Number.isFinite(menu.price)
      && menu.price >= 0);
    return valid ? cached : null;
  } catch {
    return null;
  }
}

async function loadMenus() {
  setLoading(true);
  ui.loadMessage.hidden = true;
  try {
    if (!CONFIG.menuCsvUrl || CONFIG.menuCsvUrl.includes("PASTE_PUBLISHED_CSV_URL")) {
      throw new Error("URL CSV belum dikonfigurasi. Tempel URL Publish to web pada js/config.js.");
    }
    const url = new URL(CONFIG.menuCsvUrl);
    url.searchParams.set("_", Date.now().toString());
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error(`CSV tidak dapat dimuat (HTTP ${response.status}).`);
    const parsedCsv = csvToMenus(await response.text());
    const menus = parsedCsv.menus;
    state.menus = menus;
    state.hasLiveData = true;
    storeLocally(STORAGE.menu, JSON.stringify(menus));
    normalizeCartAgainstMenu();
    updateCategoryOptions();
    renderCatalog();
    if (parsedCsv.invalidRows) {
      showLoadMessage(`${parsedCsv.invalidRows} baris CSV dilewati karena data wajib kosong atau tidak valid.`, false);
    } else {
      ui.loadMessage.hidden = true;
    }
  } catch (error) {
    const cached = readCachedMenu();
    if (cached) {
      state.menus = cached;
      state.hasLiveData = false;
      normalizeCartAgainstMenu();
      updateCategoryOptions();
      renderCatalog();
      showLoadMessage(`${error.message} Menampilkan salinan menu terakhir yang berhasil dimuat; data ini mungkin belum terbaru.`, true);
    } else {
      state.menus = [];
      renderCatalog();
      showLoadMessage(`${error.message} Periksa URL dan koneksi, lalu coba muat ulang.`, true);
    }
  } finally {
    setLoading(false);
  }
}

function setLoading(loading) {
  $("#reloadMenu").disabled = loading;
  $("#reloadMenu").innerHTML = loading ? '<span aria-hidden="true">↻</span> Memuat...' : '<span aria-hidden="true">↻</span> Muat Ulang Menu';
}

function showLoadMessage(message, retry) {
  ui.loadMessage.replaceChildren();
  const text = document.createElement("span");
  text.textContent = message;
  ui.loadMessage.append(text);
  if (retry) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Coba Lagi";
    button.addEventListener("click", loadMenus);
    ui.loadMessage.append(button);
  }
  ui.loadMessage.hidden = false;
}

function updateCategoryOptions() {
  const current = ui.category.value;
  const categories = [...new Set(state.menus.map((menu) => menu.category))].sort((a, b) => a.localeCompare(b, "id"));
  ui.category.replaceChildren(new Option("Semua Kategori", ""));
  categories.forEach((category) => ui.category.add(new Option(category, category)));
  if (categories.includes(current)) ui.category.value = current;
}

function tagClass(tag) {
  return ({
    "Best Seller": "tag-best",
    Viral: "tag-viral",
    Signature: "tag-signature",
    New: "tag-new",
    Healthy: "tag-healthy",
  })[tag] || "tag-neutral";
}

function statusClass(status) {
  if (status === "Tersedia") return "stock-available";
  if (status === "Stok Terbatas") return "stock-limited";
  if (status === "Habis") return "stock-soldout";
  return "stock-neutral";
}

function imageFrame(url, name, className = "") {
  const frame = document.createElement("div");
  frame.className = `image-frame ${className}`.trim();
  const fallback = document.createElement("span");
  fallback.className = "image-fallback";
  fallback.textContent = "HAJU";
  frame.append(fallback);
  if (url) {
    const image = document.createElement("img");
    image.src = url;
    image.alt = name;
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => {
      image.remove();
      frame.classList.add("image-failed");
    }, { once: true });
    frame.prepend(image);
  } else {
    frame.classList.add("image-failed");
  }
  return frame;
}

function makeTag(tag) {
  const badge = document.createElement("span");
  badge.className = `menu-tag ${tagClass(tag)}`;
  badge.textContent = tag === "Best Seller" ? `★ ${tag}` : tag;
  return badge;
}

function makeCard(menu) {
  const card = document.createElement("article");
  card.className = "menu-card";
  card.append(imageFrame(menu.imageUrl, menu.name, "card-image"));
  const body = document.createElement("div");
  body.className = "card-body";
  const meta = document.createElement("div");
  meta.className = "card-meta";
  const category = document.createElement("span");
  category.textContent = menu.category;
  meta.append(category);
  if (menu.tag) meta.append(makeTag(menu.tag));
  body.append(meta);

  const title = document.createElement("h3");
  title.textContent = menu.name;
  body.append(title);
  const description = document.createElement("p");
  description.className = "card-description";
  description.textContent = menu.description || "Disiapkan dengan perhatian, untuk dinikmati perlahan.";
  body.append(description);

  const footer = document.createElement("div");
  footer.className = "card-footer";
  const price = document.createElement("strong");
  price.className = "card-price";
  price.textContent = currency.format(menu.price);
  footer.append(price);
  const stock = document.createElement("span");
  stock.className = `stock-badge ${statusClass(menu.status)}`;
  stock.textContent = menu.status;
  footer.append(stock);
  body.append(footer);

  if (menu.status === "Stok Terbatas") {
    const warning = document.createElement("p");
    warning.className = "stock-warning";
    warning.textContent = "Stok dapat berubah; ketersediaan dikonfirmasi cafe.";
    body.append(warning);
  }

  const actions = document.createElement("div");
  actions.className = "card-actions";
  const detail = document.createElement("button");
  detail.className = "button button-card-detail";
  detail.type = "button";
  detail.textContent = "Detail";
  detail.addEventListener("click", () => openDetail(menu));
  actions.append(detail);
  const add = document.createElement("button");
  add.className = "button button-card-add";
  add.type = "button";
  add.textContent = menu.status === "Habis" ? "Habis" : "Tambah +";
  add.disabled = menu.status === "Habis";
  add.addEventListener("click", () => addToCart(menu, 1));
  actions.append(add);
  body.append(actions);
  card.append(body);
  return card;
}

function renderCatalog() {
  const query = state.filters.query.toLocaleLowerCase("id");
  let menus = state.menus.filter((menu) => {
    const searchable = `${menu.name} ${menu.description}`.toLocaleLowerCase("id");
    return (!query || searchable.includes(query))
      && (!state.filters.category || menu.category === state.filters.category)
      && (!state.filters.tag || menu.tag === state.filters.tag)
      && (!state.filters.status || menu.status === state.filters.status);
  });
  if (state.filters.sort === "price-asc") menus.sort((a, b) => a.price - b.price);
  if (state.filters.sort === "price-desc") menus.sort((a, b) => b.price - a.price);
  if (state.filters.sort === "name") menus.sort((a, b) => a.name.localeCompare(b.name, "id"));

  ui.menuGrid.replaceChildren(...menus.map((menu) => makeCard(menu)));
  ui.resultCount.textContent = `${menus.length} menu ditemukan`;
  ui.emptyState.hidden = menus.length > 0;
  const featuredMenus = state.menus.filter((menu) => menu.tag === "Best Seller" && menu.status !== "Habis").slice(0, 3);
  ui.featured.hidden = featuredMenus.length === 0;
  ui.featuredGrid.replaceChildren(...featuredMenus.map((menu) => makeCard(menu)));
}

function addToCart(menu, quantity) {
  if (!menu || menu.status === "Habis" || !Number.isInteger(quantity) || quantity < 1) return;
  const existing = state.cart.find((item) => item.id === menu.id);
  if (existing) existing.qty += quantity;
  else state.cart.push({ id: menu.id, qty: quantity });
  saveCart();
  showToast(`${menu.name} ditambahkan ke keranjang.`);
}

function menuFor(id) {
  return state.menus.find((menu) => menu.id === id);
}

function totalUnits() {
  return state.cart.reduce((total, item) => total + item.qty, 0);
}

function renderCart() {
  const count = totalUnits();
  $("#cartCount").textContent = count > 99 ? "99+" : String(count);
  $("#cartCount").setAttribute("aria-label", `${count} item`);
  const lines = state.cart.map((item) => ({ item, menu: menuFor(item.id) })).filter(({ menu }) => menu);
  const container = $("#cartItems");
  container.replaceChildren(...lines.map(({ item, menu }) => {
    const row = document.createElement("article");
    row.className = `cart-item${menu.status === "Habis" ? " cart-item-unavailable" : ""}`;
    const name = document.createElement("div");
    name.className = "cart-item-name";
    const heading = document.createElement("strong");
    heading.textContent = menu.name;
    const unitPrice = document.createElement("small");
    unitPrice.textContent = `${currency.format(menu.price)} / item`;
    name.append(heading, unitPrice);
    if (menu.status === "Habis") {
      const sold = document.createElement("span");
      sold.className = "cart-unavailable";
      sold.textContent = "Habis — hapus dari keranjang untuk melanjutkan";
      name.append(sold);
    }
    const controls = document.createElement("div");
    controls.className = "cart-item-controls";
    const qty = document.createElement("div");
    qty.className = "quantity-control quantity-small";
    const minus = document.createElement("button");
    minus.type = "button";
    minus.textContent = "−";
    minus.setAttribute("aria-label", `Kurangi ${menu.name}`);
    minus.disabled = menu.status === "Habis";
    minus.addEventListener("click", () => changeCartQty(item.id, -1));
    const quantity = document.createElement("output");
    quantity.textContent = String(item.qty);
    const plus = document.createElement("button");
    plus.type = "button";
    plus.textContent = "+";
    plus.setAttribute("aria-label", `Tambah ${menu.name}`);
    plus.disabled = menu.status === "Habis";
    plus.addEventListener("click", () => changeCartQty(item.id, 1));
    qty.append(minus, quantity, plus);
    const subtotal = document.createElement("strong");
    subtotal.className = "cart-subtotal";
    subtotal.textContent = currency.format(menu.price * item.qty);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-item";
    remove.textContent = "Hapus";
    remove.addEventListener("click", () => removeCartItem(item.id));
    controls.append(qty, subtotal, remove);
    row.append(name, controls);
    return row;
  }));
  const isEmpty = lines.length === 0;
  $("#cartEmpty").hidden = !isEmpty;
  $("#checkoutForm").hidden = isEmpty;
  $("#cartTotalItems").textContent = `${count} item`;
  $("#cartTotalPrice").textContent = currency.format(cartTotal());
  $("#checkoutButton").disabled = state.cart.some((item) => menuFor(item.id)?.status === "Habis");
  $("#checkoutButton").title = $("#checkoutButton").disabled ? "Hapus menu yang habis sebelum melanjutkan." : "";
}

function cartTotal() {
  return state.cart.reduce((total, item) => {
    const menu = menuFor(item.id);
    return total + (menu ? menu.price * item.qty : 0);
  }, 0);
}

function changeCartQty(id, change) {
  const item = state.cart.find((entry) => entry.id === id);
  const menu = menuFor(id);
  if (!item || !menu || menu.status === "Habis") return;
  item.qty += change;
  if (item.qty <= 0) state.cart = state.cart.filter((entry) => entry.id !== id);
  saveCart();
}

function removeCartItem(id) {
  state.cart = state.cart.filter((item) => item.id !== id);
  saveCart();
  showToast("Menu dihapus dari keranjang.");
}

function openDetail(menu) {
  state.activeMenu = menu;
  state.detailQty = 1;
  $("#detailCategory").textContent = menu.category;
  $("#detailName").textContent = menu.name;
  $("#detailPrice").textContent = currency.format(menu.price);
  $("#detailDescription").textContent = menu.description || "Disiapkan dengan perhatian, untuk dinikmati perlahan.";
  $("#detailStock").textContent = menu.status === "Stok Terbatas"
    ? "Stok dapat berubah; ketersediaan akan dikonfirmasi oleh cafe."
    : menu.status;
  $("#detailStock").className = `detail-stock ${statusClass(menu.status)}`;
  $("#detailQty").textContent = "1";
  $("#addDetail").disabled = menu.status === "Habis";
  $("#addDetail").textContent = menu.status === "Habis" ? "Menu Habis" : "Tambah ke Keranjang";
  const image = $("#detailImage");
  const freshImage = image.cloneNode(false);
  image.replaceWith(freshImage);
  freshImage.alt = menu.name;
  freshImage.src = menu.imageUrl || "";
  freshImage.hidden = !menu.imageUrl;
  freshImage.addEventListener("error", () => {
    freshImage.hidden = true;
    freshImage.parentElement.classList.add("image-failed");
  }, { once: true });
  const tags = $("#detailTags");
  tags.replaceChildren();
  if (menu.tag) tags.append(makeTag(menu.tag));
  ui.detailDialog.showModal();
}

function showCartNotice(message) {
  const notice = $("#cartNotice");
  notice.textContent = message;
  notice.hidden = false;
}

let toastTimer;
function showToast(message) {
  ui.toast.textContent = message;
  ui.toast.classList.add("toast-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ui.toast.classList.remove("toast-visible"), 2600);
}

function checkout(event) {
  event.preventDefault();
  if (!state.cart.length) {
    showCartNotice("Keranjang masih kosong.");
    return;
  }
  if (state.cart.some((item) => !menuFor(item.id) || menuFor(item.id).status === "Habis")) {
    showCartNotice("Hapus menu yang tidak tersedia dari keranjang sebelum melanjutkan.");
    return;
  }
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const formData = new FormData(form);
  const name = String(formData.get("customerName") || "").trim();
  const orderType = String(formData.get("orderType") || "");
  if (!name || !orderType) return;
  const table = String(formData.get("tableNumber") || "").trim();
  const note = String(formData.get("orderNote") || "").trim();
  const lines = state.cart.map((item, index) => {
    const menu = menuFor(item.id);
    return `${index + 1}. ${menu.name}\n   ${item.qty} x ${currency.format(menu.price)} = ${currency.format(menu.price * item.qty)}`;
  });
  const message = [
    "Halo Cafe Haju, saya ingin memesan:",
    "",
    `Nama: ${name}`,
    `Tipe Pesanan: ${orderType}`,
    `Nomor Meja: ${table || "-"}`,
    "",
    "DETAIL PESANAN",
    ...lines,
    "",
    `Total Item: ${totalUnits()}`,
    `TOTAL PEMBAYARAN: ${currency.format(cartTotal())}`,
    "",
    `Catatan: ${note || "-"}`,
    "",
    "Mohon konfirmasi ketersediaan menu dan pesanan saya.",
    "Terima kasih.",
  ].join("\n");
  const whatsappUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
  window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  showCartNotice("WhatsApp dibuka dengan ringkasan pesanan. Pesanan baru diproses setelah dikonfirmasi Cafe Haju; keranjang belum dikosongkan.");
}

function bindEvents() {
  $("#reloadMenu").addEventListener("click", loadMenus);
  $("#openCart").addEventListener("click", () => ui.cartDialog.showModal());
  $("[data-close-cart]").addEventListener("click", () => ui.cartDialog.close());
  $("[data-close-detail]").addEventListener("click", () => ui.detailDialog.close());
  $("#browseMenu").addEventListener("click", () => {
    ui.cartDialog.close();
    $("#menu").scrollIntoView({ behavior: "smooth" });
  });
  $("#addDetail").addEventListener("click", () => {
    addToCart(state.activeMenu, state.detailQty);
    ui.detailDialog.close();
  });
  document.querySelectorAll("[data-detail-qty]").forEach((button) => {
    button.addEventListener("click", () => {
      state.detailQty = Math.max(1, state.detailQty + Number(button.dataset.detailQty));
      $("#detailQty").textContent = String(state.detailQty);
    });
  });
  $("#checkoutForm").addEventListener("submit", checkout);
  const filterBindings = [
    [ui.search, "query", "input"],
    [ui.category, "category", "change"],
    [ui.tag, "tag", "change"],
    [ui.status, "status", "change"],
    [ui.sort, "sort", "change"],
  ];
  filterBindings.forEach(([element, key, event]) => element.addEventListener(event, () => {
    state.filters[key] = element.value;
    renderCatalog();
  }));
  const reset = () => {
    state.filters = { query: "", category: "", tag: "", status: "", sort: "default" };
    ui.search.value = "";
    ui.category.value = "";
    ui.tag.value = "";
    ui.status.value = "";
    ui.sort.value = "default";
    renderCatalog();
  };
  $("#resetFilters").addEventListener("click", reset);
  $("#emptyReset").addEventListener("click", reset);
  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      ui.search.focus();
    }
  });
}

$("#currentYear").textContent = String(new Date().getFullYear());
bindEvents();
renderCart();
loadMenus();