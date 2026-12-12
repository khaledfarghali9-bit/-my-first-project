const STORAGE_KEY = "supermarket-inventory-v1";

const sampleProducts = [
  { id: crypto.randomUUID(), name: "سكر 1 كجم", category: "مواد غذائية", quantity: 40, minQuantity: 10, costPrice: 32, salePrice: 36, expiry: "" },
  { id: crypto.randomUUID(), name: "زيت عباد الشمس 1 لتر", category: "مواد غذائية", quantity: 8, minQuantity: 10, costPrice: 72, salePrice: 82, expiry: "" },
  { id: crypto.randomUUID(), name: "لبن كامل الدسم 1 لتر", category: "ألبان وأجبان", quantity: 24, minQuantity: 12, costPrice: 38, salePrice: 45, expiry: "" }
];

let products = loadProducts();

const money = new Intl.NumberFormat("ar-EG", {
  style: "currency", currency: "EGP",
  minimumFractionDigits: 2, maximumFractionDigits: 2
});

// كل الحسابات المالية بتتعمل بالقرش كعدد صحيح، عشان مفيش أخطاء كسور عشرية.
function toPiasters(amount) {
  return Math.round((Number(amount) || 0) * 100);
}

function formatPiasters(piasters) {
  return money.format(piasters / 100);
}
const number = new Intl.NumberFormat("ar-EG");

function loadProducts() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : sampleProducts;
  } catch {
    return sampleProducts;
  }
}

function saveProducts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

function daysUntil(dateValue) {
  if (!dateValue) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(`${dateValue}T00:00:00`);
  return Math.round((expiry - today) / 86400000);
}

function productStatus(product) {
  const days = daysUntil(product.expiry);
  if (days !== null && days < 0) return { label: "منتهي", className: "expired" };
  if (product.quantity === 0) return { label: "خلص", className: "out" };
  if (days !== null && days <= 14) return { label: "قرب ينتهي", className: "expiring" };
  if (product.quantity <= product.minQuantity) return { label: "قرب يخلص", className: "low" };
  return { label: "متوفر", className: "" };
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

function render() {
  const query = document.getElementById("search").value.trim().toLowerCase();
  const filter = document.getElementById("filter").value;

  const visible = products.filter((product) => {
    const matchesSearch = `${product.name} ${product.category}`.toLowerCase().includes(query);
    const days = daysUntil(product.expiry);
    const matchesFilter =
      filter === "all" ||
      (filter === "low" && product.quantity > 0 && product.quantity <= product.minQuantity) ||
      (filter === "out" && product.quantity === 0) ||
      (filter === "expiring" && days !== null && days <= 14);
    return matchesSearch && matchesFilter;
  });

  document.getElementById("stat-products").textContent = number.format(products.length);
  document.getElementById("stat-units").textContent = number.format(
    products.reduce((sum, product) => sum + product.quantity, 0)
  );
  document.getElementById("stat-cost").textContent = formatPiasters(
    products.reduce((sum, product) => sum + product.quantity * toPiasters(product.costPrice), 0)
  );
  document.getElementById("stat-sale").textContent = formatPiasters(
    products.reduce((sum, product) => sum + product.quantity * toPiasters(product.salePrice), 0)
  );
  document.getElementById("stat-low").textContent = number.format(
    products.filter((product) => product.quantity <= product.minQuantity).length
  );

  const body = document.getElementById("products-body");
  body.innerHTML = visible.map((product) => {
    const status = productStatus(product);
    const rowClass = product.quantity === 0 ? "out" :
      product.quantity <= product.minQuantity ? "low" : "";
    return `
      <tr class="${rowClass}">
        <td><strong>${escapeHtml(product.name)}</strong></td>
        <td>${escapeHtml(product.category)}</td>
        <td>${number.format(product.quantity)}</td>
        <td>${formatPiasters(toPiasters(product.costPrice))}</td>
        <td>${formatPiasters(toPiasters(product.salePrice))}</td>
        <td>${formatPiasters(toPiasters(product.salePrice) - toPiasters(product.costPrice))}</td>
        <td>${product.expiry ? escapeHtml(product.expiry) : "—"}</td>
        <td><span class="badge ${status.className}">${status.label}</span></td>
        <td>
          <div class="row-actions">
            <button class="small sell" data-action="sell" data-id="${product.id}">بيع قطعة</button>
            <button class="small secondary" data-action="edit" data-id="${product.id}">تعديل</button>
            <button class="small danger" data-action="delete" data-id="${product.id}">حذف</button>
          </div>
        </td>
      </tr>`;
  }).join("");

  document.getElementById("empty").hidden = visible.length > 0;
}

function resetForm() {
  document.getElementById("product-form").reset();
  document.getElementById("product-id").value = "";
  document.getElementById("quantity").value = 0;
  document.getElementById("minQuantity").value = 5;
  document.getElementById("costPrice").value = 0;
  document.getElementById("salePrice").value = 0;
  document.getElementById("form-title").textContent = "إضافة منتج";
  document.getElementById("save-button").textContent = "إضافة المنتج";
  document.getElementById("cancel-edit").hidden = true;
}

document.getElementById("product-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const id = document.getElementById("product-id").value;
  const product = {
    id: id || crypto.randomUUID(),
    name: document.getElementById("name").value.trim(),
    category: document.getElementById("category").value,
    quantity: Math.max(0, Math.floor(Number(document.getElementById("quantity").value) || 0)),
    minQuantity: Math.max(0, Math.floor(Number(document.getElementById("minQuantity").value) || 0)),
    costPrice: toPiasters(Math.max(0, Number(document.getElementById("costPrice").value) || 0)) / 100,
    salePrice: toPiasters(Math.max(0, Number(document.getElementById("salePrice").value) || 0)) / 100,
    expiry: document.getElementById("expiry").value
  };

  if (id) {
    products = products.map((item) => item.id === id ? product : item);
  } else {
    products.unshift(product);
  }

  saveProducts();
  resetForm();
  render();
});

document.getElementById("products-body").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const product = products.find((item) => item.id === button.dataset.id);
  if (!product) return;

  if (button.dataset.action === "sell" && product.quantity > 0) {
    product.quantity -= 1;
  }

  if (button.dataset.action === "delete") {
    if (!confirm(`متأكد إنك عايز تحذف ${product.name}؟`)) return;
    products = products.filter((item) => item.id !== product.id);
  }

  if (button.dataset.action === "edit") {
    document.getElementById("product-id").value = product.id;
    document.getElementById("name").value = product.name;
    document.getElementById("category").value = product.category;
    document.getElementById("quantity").value = product.quantity;
    document.getElementById("minQuantity").value = product.minQuantity;
    document.getElementById("costPrice").value = product.costPrice;
    document.getElementById("salePrice").value = product.salePrice;
    document.getElementById("expiry").value = product.expiry || "";
    document.getElementById("form-title").textContent = "تعديل منتج";
    document.getElementById("save-button").textContent = "حفظ التعديل";
    document.getElementById("cancel-edit").hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  saveProducts();
  render();
});

document.getElementById("cancel-edit").addEventListener("click", resetForm);
document.getElementById("search").addEventListener("input", render);
document.getElementById("filter").addEventListener("change", render);

saveProducts();
render();
