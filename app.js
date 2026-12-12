const fields = [
  "capital", "count", "buyWeight", "buyPrice", "days", "dailyGain",
  "concentrateKg", "concentratePrice", "roughageKg", "roughagePrice",
  "vetCost", "otherCost", "salePrice"
];

const presets = {
  calf: {
    capital: 100000, count: 1, buyWeight: 240, buyPrice: 210,
    days: 180, dailyGain: 1.15, concentrateKg: 6.5, concentratePrice: 17.5,
    roughageKg: 4, roughagePrice: 3, vetCost: 3000, otherCost: 2000,
    salePrice: 197.5
  },
  sheep: {
    capital: 100000, count: 8, buyWeight: 25, buyPrice: 260,
    days: 130, dailyGain: 0.22, concentrateKg: 1.2, concentratePrice: 16.5,
    roughageKg: 0.9, roughagePrice: 4, vetCost: 350, otherCost: 250,
    salePrice: 215
  }
};

const money = new Intl.NumberFormat("ar-EG", {
  style: "currency",
  currency: "EGP",
  maximumFractionDigits: 0
});

const number = new Intl.NumberFormat("ar-EG", {
  maximumFractionDigits: 1
});

function value(id) {
  return Number(document.getElementById(id).value) || 0;
}

function setText(id, text, negative = false) {
  const element = document.getElementById(id);
  element.textContent = text;
  element.classList.toggle("negative", negative);
}

function calculate() {
  const capital = value("capital");
  const count = Math.max(1, Math.floor(value("count")));
  const buyWeight = value("buyWeight");
  const days = value("days");
  const finalWeight = buyWeight + days * value("dailyGain");

  const costPerHead =
    buyWeight * value("buyPrice") +
    days * value("concentrateKg") * value("concentratePrice") +
    days * value("roughageKg") * value("roughagePrice") +
    value("vetCost") +
    value("otherCost");

  const totalCost = costPerHead * count;
  const revenue = finalWeight * value("salePrice") * count;
  const profit = revenue - totalCost;
  const roi = totalCost > 0 ? (profit / totalCost) * 100 : 0;
  const breakEven = finalWeight > 0 ? costPerHead / finalWeight : 0;
  const remaining = capital - totalCost;

  setText("finalWeight", `${number.format(finalWeight)} كجم`);
  setText("totalCost", money.format(totalCost));
  setText("revenue", money.format(revenue));
  setText("profit", money.format(profit), profit < 0);
  setText("profitPerHead", money.format(profit / count), profit < 0);
  setText("roi", `${number.format(roi)}٪`, roi < 0);
  setText("breakEven", `${number.format(breakEven)} جنيه/كجم`);
  setText("remaining", money.format(remaining), remaining < 0);

  const warning = document.getElementById("warning");
  if (remaining < 0) {
    warning.hidden = false;
    warning.textContent = "⚠️ تكلفة الدورة أكبر من رأس المال المتاح. قلّل عدد الرؤوس أو زوّد رأس المال قبل ما تبدأ.";
  } else if (profit < 0) {
    warning.hidden = false;
    warning.textContent = "⚠️ النموذج الحالي بيخسر. راجع سعر الشراء والعلف وسعر البيع المتوقع.";
  } else {
    warning.hidden = true;
    warning.textContent = "";
  }
}

function applyPreset(name) {
  Object.entries(presets[name]).forEach(([id, presetValue]) => {
    document.getElementById(id).value = presetValue;
  });
  calculate();
}

fields.forEach((id) => {
  document.getElementById(id).addEventListener("input", calculate);
});

document.getElementById("preset-calf").addEventListener("click", () => applyPreset("calf"));
document.getElementById("preset-sheep").addEventListener("click", () => applyPreset("sheep"));

calculate();
