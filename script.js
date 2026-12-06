let adminAuthenticated = false;
let editingExistingImages = [];
const languageTranslations = {
  sr: {
    findCar: "Pronađi automobil", contact: "Kontakt", home: "Početna",
    inventory: "Ponuda automobila", eyebrow: "Pažljiviji izbor automobila",
    heroTitle: "Pronađi auto<br>koji te <em>pokreće.</em>",
    heroText: "Izuzetni automobili, pažljivo odabrani i spremni za tvoju sljedeću vožnju.",
    viewOffer: "Pogledaj ponudu", inventoryIntro: "Svaki automobil ima svoju priču.<br class=\"desktop-break\"> Pronađi onaj pravi za sebe.",
    saved: "Sačuvano", inOffer: "U ponudi:", oneCar: "1 automobil", carsCount: "automobila",
    carDetails: "Detalji", noCars: "Nema pronađenih automobila", removeFilters: "Ukloni filtere",
    inventoryEyebrow: "Ponuda sa karakterom", inventoryTitle: "Naša <em>ponuda</em>",
    contactEyebrow: "Tvoja sljedeća priča počinje ovdje",
    contactTitle: "Razgovarajmo o <em>automobilima.</em>",
    contactText: "Pronašli ste pravi automobil? Javite nam se direktno."
  },
  en: {
    findCar: "Find a car", contact: "Contact", home: "Home",
    inventory: "Inventory", eyebrow: "A more thoughtful choice of cars",
    heroTitle: "Find the car<br>that <em>moves you.</em>",
    heroText: "Exceptional cars, carefully selected and ready for your next drive.",
    viewOffer: "View inventory", inventoryIntro: "Every car has a story.<br class=\"desktop-break\"> Find the right one for you.",
    saved: "Saved", inOffer: "Available:", oneCar: "1 car", carsCount: "cars",
    carDetails: "Details", noCars: "No cars found", removeFilters: "Remove filters",
    inventoryEyebrow: "An offer with character", inventoryTitle: "Our <em>inventory</em>",
    contactEyebrow: "Your next story starts here",
    contactTitle: "Let’s talk <em>cars.</em>",
    contactText: "Found the right car? Get in touch with us directly."
  }
};

function applyLanguage(language) {
  const selected = languageTranslations[language] ? language : "sr";
  document.documentElement.lang = selected === "en" ? "en" : "sr";
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const key = element.dataset.i18n;
    if (languageTranslations[selected][key]) element.innerHTML = languageTranslations[selected][key];
  });
  document.querySelectorAll("[data-language]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.language === selected);
  });
  localStorage.setItem("nova-motors-language", selected);
  document.dispatchEvent(new CustomEvent("nova-language-change", { detail: { language: selected } }));
}

function currentLanguage() {
  return document.documentElement.lang === "en" ? "en" : "sr";
}
let cars = [
  {
    id: "audi-a8-l",
    make: "Audi",
    model: "A8 L",
    trim: "",
    year: 2010,
    price: 24900,
    mileage: 240000,
    fuel: "Dizel",
    engine: "3.0 V6",
    power: "245 KS",
    gearbox: "Automatik",
    drive: "4X4",
    package: "Chauffeur",
    body: "Limuzina",
    tag: "A8 L",
    color: "#56544e",
    images: [
      "assets/audi-a8-l/IMG-20261101-WA0010.jpg",
      "assets/audi-a8-l/IMG-20261101-WA0013.jpg",
      "assets/audi-a8-l/IMG-20261101-WA0011.jpg",
      "assets/audi-a8-l/IMG-20261101-WA0012.jpg",
      "assets/audi-a8-l/IMG-20261101-WA0014.jpg",
      "assets/audi-a8-l/IMG-20260928-WA0004.jpg",
      "assets/audi-a8-l/IMG-20260928-WA0001.jpg",
      "assets/audi-a8-l/IMG-20261101-WA0016.jpg",
      "assets/audi-a8-l/IMG-20261101-WA0015.jpg",
      "assets/audi-a8-l/IMG-20261101-WA0017.jpg"
    ],
    description: [
      "Puna koža",
      "Četiri električna sjedišta sa memorijom, grijanjem, hlađenjem i masažerima",
      "Dupli panoramski krov i nebo od alkantare",
      "Fond entertainment system",
      "High End 3D Bang & Olufsen sound system",
      "Električno podesiv volan sa grijanjem",
      "Kožna instrument tabla",
      "Kamera za vožnju unazad",
      "Night Vision",
      "Sistem za nadzor mrtvog ugla",
      "LED farovi i stop-svjetla",
      "Ambijentalno osvjetljenje",
      "Električne zavjesice",
      "Električno otvaranje i zatvaranje prtljažnika",
      "Četvorozonska automatska klima",
      "Webasto",
      "Bluetooth",
      "Soft-Close zatvaranje vrata",
      "Vazdušni jastuci",
      "MMI",
      "Režimi vožnje: Individual, Dynamic i Comfort",
      "Urađen veliki servis: lanci, zatezači, vodena pumpa i kompletno predihtovan motor",
      "Servisiran mjenjač",
      "Nove kočione pločice",
      "Sve dizne servisirane i pod garancijom"
    ]
  }
];

const MAX_LISTING_IMAGES = 14;

const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  "\"": "&quot;",
  "'": "&#39;"
})[character]);

const safeColor = (value) => /^#[\da-f]{6}$/i.test(value || "") ? value : "#56544e";
let refreshInventory = () => {};

function formatPrice(price) {
  return new Intl.NumberFormat("sr-Latn-ME", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0
  }).format(price);
}

function formatMileage(mileage) {
  return `${new Intl.NumberFormat("sr-Latn-ME").format(mileage)} km`;
}

function carIllustration(car) {
  return `<svg class="car-art" viewBox="0 0 440 210" role="img" aria-label="Ilustracija automobila ${escapeHTML(car.make)} ${escapeHTML(car.model)}">
    <path class="car-body" d="M61 139c7-4 18-8 31-10l43-8 42-38c12-11 25-16 42-16h63c17 0 29 6 42 17l30 29 27 7c14 3 22 12 22 25v15H57v-11c0-5 1-8 4-10Z"/>
    <path class="car-window" d="m188 84-37 34 68-1V75h-2c-11 0-20 3-29 9Zm43-9v42l81-1-26-27c-8-9-16-14-29-14h-26Z"/>
    <path class="car-highlight" d="m80 139 60-10m181-2 42 3"/>
    <path class="car-body" d="M84 128h37l13 22H89Zm200 1h45l17 21h-65Z"/>
    <circle class="car-wheel" cx="118" cy="151" r="24"/><circle class="car-wheel-core" cx="118" cy="151" r="9"/>
    <circle class="car-wheel" cx="335" cy="151" r="24"/><circle class="car-wheel-core" cx="335" cy="151" r="9"/>
    <path d="m388 125 15 4 3 8h-18Z" fill="#ead7ae"/><path d="m66 128 9-2 3 9H62Z" fill="#d77c5e"/>
  </svg>`;
}

function loadSavedCars() {
  try {
    const stored = JSON.parse(localStorage.getItem("velvet-motors-saved") || "[]");
    return new Set(Array.isArray(stored) ? stored.filter((id) => typeof id === "string" && id !== "golf-5-gti") : []);
  } catch (error) {
    console.warn("Sačuvani automobili nijesu učitani iz pregledača.", error);
    return new Set();
  }
}

function saveCars(savedCars) {
  try {
    localStorage.setItem("velvet-motors-saved", JSON.stringify([...savedCars]));
  } catch (error) {
    console.warn("Sačuvani automobili nijesu sačuvani u pregledaču.", error);
  }
}

function renderInventory() {
  const carGrid = document.querySelector("#car-grid");
  if (!carGrid) return;

  const search = document.querySelector("#search");
  const bodyStyle = document.querySelector("#body-style");
  const maxPrice = document.querySelector("#max-price");
  const sortOrder = document.querySelector("#sort-order");
  const resultsCount = document.querySelector("#results-count");
  const emptyState = document.querySelector("#empty-state");
  const savedToggle = document.querySelector("#saved-toggle");
  const savedCount = document.querySelector("#saved-count");
  const filters = document.querySelector("#filters");
  const savedCars = loadSavedCars();
  let showingSaved = false;

  function getVisibleCars() {
    const query = search.value.trim().toLowerCase();
    const selectedBody = bodyStyle.value;
    const budget = Number(maxPrice ? maxPrice.value : "");
    const matchingCars = cars.filter((car) => {
      const searchable = `${car.make} ${car.model} ${car.trim} ${car.body}`.toLowerCase();
      return searchable.includes(query)
        && (!selectedBody || car.body === selectedBody)
        && (!budget || (car.price != null && car.price <= budget))
        && (!showingSaved || savedCars.has(car.id));
    });

    if (sortOrder.value === "price-low") matchingCars.sort((a, b) => a.price == null ? (b.price == null ? 0 : 1) : b.price == null ? -1 : a.price - b.price);
    if (sortOrder.value === "price-high") matchingCars.sort((a, b) => a.price == null ? (b.price == null ? 0 : 1) : b.price == null ? -1 : b.price - a.price);
    if (sortOrder.value === "year-new") matchingCars.sort((a, b) => a.year == null ? (b.year == null ? 0 : 1) : b.year == null ? -1 : b.year - a.year);
    return matchingCars;
  }

  function renderCar(car) {
    const translation = languageTranslations[currentLanguage()];
    const image = car.images[0]
      ? `<img src="${escapeHTML(car.images[0])}" alt="${escapeHTML(car.make)} ${escapeHTML(car.model)}">`
      : carIllustration(car);
    const photoCount = car.images.length > 1 ? `<span class="photo-count">${car.images.length} fotografija</span>` : "";
    const specifications = [
      car.mileage != null ? formatMileage(car.mileage) : "",
      car.fuel,
      car.power
    ].filter(Boolean);
    const adminActions = adminAuthenticated
      ? `<div class="admin-card-actions"><button type="button" data-edit-car="${escapeHTML(car.id)}">Izmjeni</button><button type="button" data-delete-car="${escapeHTML(car.id)}">Obriši</button></div>`
      : "";
    return `<article class="car-card">
      <a class="car-visual" href="car.html?id=${encodeURIComponent(car.id)}" style="--card-background:linear-gradient(135deg,${safeColor(car.color)},#252620);--car-color:${safeColor(car.color)}" aria-label="Pogledaj detalje: ${escapeHTML(car.make)} ${escapeHTML(car.model)}">
        ${image}<span class="car-tag">${escapeHTML(car.tag)}</span>${photoCount}
      </a>
      <button class="favorite-button${savedCars.has(car.id) ? " is-saved" : ""}" type="button" data-favorite="${escapeHTML(car.id)}" aria-label="${savedCars.has(car.id) ? "Ukloni" : "Sačuvaj"} ${escapeHTML(car.make)} ${escapeHTML(car.model)}" aria-pressed="${savedCars.has(car.id)}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>
      </button>
      <div class="car-info">
        <div class="car-meta"><span>${escapeHTML(car.year ?? "Godište nije navedeno")} · ${escapeHTML(car.body)}</span><span>${escapeHTML(car.trim || car.tag)}</span></div>
        <h2><a href="car.html?id=${encodeURIComponent(car.id)}">${escapeHTML(car.make)} ${escapeHTML(car.model)}</a></h2>
        <div class="car-specs">${specifications.length ? specifications.map((specification) => `<span>${escapeHTML(specification)}</span>`).join("") : "<span>Specifikacije u pripremi</span>"}</div>
        <div class="car-divider"></div>
        <div class="car-bottom"><span class="car-price">${car.price != null ? formatPrice(car.price) : "Cijena na upit"}</span>
          <a class="view-car" href="car.html?id=${encodeURIComponent(car.id)}">${translation.carDetails} <span aria-hidden="true">↗</span></a>
        </div>
        ${adminActions}
      </div>
    </article>`;
  }

  function render() {
    const visibleCars = getVisibleCars();
    carGrid.innerHTML = visibleCars.map(renderCar).join("");
    const translation = languageTranslations[currentLanguage()];
    const vehicleCount = visibleCars.length === 1
      ? translation.oneCar
      : `${new Intl.NumberFormat(currentLanguage() === "en" ? "en" : "sr-Latn-ME").format(visibleCars.length)} ${translation.carsCount}`;
    resultsCount.innerHTML = showingSaved
      ? `${translation.saved}: <strong>${vehicleCount}</strong>`
      : `${translation.inOffer} <strong>${vehicleCount}</strong>`;
    emptyState.hidden = visibleCars.length !== 0;
    carGrid.hidden = visibleCars.length === 0;
    savedCount.textContent = String(savedCars.size);
    savedToggle.classList.toggle("is-active", showingSaved);
    savedToggle.setAttribute("aria-pressed", String(showingSaved));
  }

  refreshInventory = render;
  filters.addEventListener("input", render);
  filters.addEventListener("change", render);
  filters.addEventListener("reset", () => {
    showingSaved = false;
    requestAnimationFrame(render);
  });
  sortOrder.addEventListener("change", render);
  document.querySelector("#empty-reset").addEventListener("click", () => filters.reset());
  savedToggle.addEventListener("click", () => {
    showingSaved = !showingSaved;
    render();
  });
  carGrid.addEventListener("click", (event) => {
    const editButton = event.target.closest("[data-edit-car]");
    if (editButton) {
      openListingEditor(editButton.dataset.editCar);
      return;
    }
    const deleteButton = event.target.closest("[data-delete-car]");
    if (deleteButton) {
      deleteListing(deleteButton.dataset.deleteCar);
      return;
    }
    const button = event.target.closest("[data-favorite]");
    if (!button) return;
    const id = button.dataset.favorite;
    if (savedCars.has(id)) savedCars.delete(id);
    else savedCars.add(id);
    saveCars(savedCars);
    render();
  });
  render();
}

function renderListing() {
  const container = document.querySelector("#listing-content");
  if (!container) return;

  const requestedId = new URLSearchParams(window.location.search).get("id");
  const car = cars.find((item) => item.id === requestedId);
  if (!car) {
    document.title = "Automobil nije pronađen — Nova Motors";
    container.innerHTML = `<section class="listing-missing"><h1>Ovaj automobil nije u ponudi</h1><p>Izaberite automobil iz naše ponude.</p><a class="button button-dark" href="inventory.html">Pogledajte ponudu <span aria-hidden="true">↗</span></a></section>`;
    return;
  }

  document.title = `${car.make} ${car.model} — Nova Motors`;
  const specs = [
    ["Godište", car.year != null ? String(car.year) : ""],
    ["Kilometraža", car.mileage != null ? formatMileage(car.mileage) : ""],
    ["Motor", car.engine],
    ["Snaga", car.power],
    ["Gorivo", car.fuel],
    ["Mjenjač", car.gearbox],
    ["Pogon", car.drive],
    ["Paket opreme", car.package],
    ["Karoserija", car.body]
  ].filter(([, value]) => value);
  const descriptionContent = Array.isArray(car.description)
    ? `<ul>${car.description.map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ul>`
    : `<p>${escapeHTML(car.description)}</p>`;
  let selectedPhoto = 0;

  container.innerHTML = `<article class="listing-detail">
    <div class="listing-heading">
      <div><p class="eyebrow eyebrow-dark"><span></span> ${escapeHTML(car.tag)}</p><h1>${escapeHTML(car.make)} <em>${escapeHTML(car.model)}</em></h1></div>
      <p class="listing-price">${car.price != null ? formatPrice(car.price) : "Cijena na upit"}</p>
    </div>
    <section class="detail-gallery" aria-label="Galerija fotografija: ${escapeHTML(car.make)} ${escapeHTML(car.model)}">
      <div class="gallery-stage" id="gallery-stage" style="--card-background:linear-gradient(135deg,${safeColor(car.color)},#252620);--car-color:${safeColor(car.color)}"></div>
      <div class="gallery-controls" id="gallery-controls"></div>
    </section>
    <section class="specification-section" aria-labelledby="specifications-title">
      <p class="eyebrow eyebrow-dark"><span></span> Detalji</p>
      <h2 id="specifications-title">Specifikacije</h2>
      <dl class="specification-grid">${specs.map(([label, value]) => `<div><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd></div>`).join("")}</dl>
    </section>
    <section class="description-section" aria-labelledby="description-title">
      <p class="eyebrow eyebrow-dark"><span></span> Više o automobilu</p>
      <h2 id="description-title">Opis</h2>
      ${descriptionContent}
    </section>
    <a class="button button-dark listing-enquire" href="contact.html">Kontaktirajte nas za ovaj automobil <span aria-hidden="true">↗</span></a>
  </article>`;

  const stage = document.querySelector("#gallery-stage");
  const controls = document.querySelector("#gallery-controls");
  function renderGallery() {
    if (!car.images.length) {
      stage.innerHTML = `${carIllustration(car)}<p class="gallery-placeholder">Fotografije ovog automobila biće prikazane ovdje.</p>`;
      controls.hidden = true;
      return;
    }

    const imagePath = car.images[selectedPhoto];
    stage.innerHTML = `<img src="${escapeHTML(imagePath)}" alt="Fotografija ${selectedPhoto + 1} od ${car.images.length}: ${escapeHTML(car.make)} ${escapeHTML(car.model)}">`;
    controls.hidden = car.images.length < 2;
    controls.innerHTML = `<button type="button" class="gallery-arrow" data-step="-1" aria-label="Prethodna fotografija" ${selectedPhoto === 0 ? "disabled" : ""}>←</button>
      <div class="gallery-thumbnails">${car.images.map((path, index) => `<button type="button" class="gallery-thumb${index === selectedPhoto ? " is-active" : ""}" data-photo="${index}" aria-label="Prikaži fotografiju ${index + 1}" aria-pressed="${index === selectedPhoto}"><img src="${escapeHTML(path)}" alt="" loading="lazy"></button>`).join("")}</div>
      <span class="gallery-position">${selectedPhoto + 1} / ${car.images.length}</span>
      <button type="button" class="gallery-arrow" data-step="1" aria-label="Sljedeća fotografija" ${selectedPhoto === car.images.length - 1 ? "disabled" : ""}>→</button>`;
  }

  controls.addEventListener("click", (event) => {
    const thumbnail = event.target.closest("[data-photo]");
    if (thumbnail) selectedPhoto = Number(thumbnail.dataset.photo);
    const arrow = event.target.closest("[data-step]");
    if (arrow) selectedPhoto = Math.max(0, Math.min(car.images.length - 1, selectedPhoto + Number(arrow.dataset.step)));
    renderGallery();
  });
  renderGallery();
}

document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});
renderInventory();
renderListing();

async function loadRemoteCars() {
  try {
    const response = await fetch("/api/cars", { cache: "no-store" });
    if (!response.ok) throw new Error(`Oglasi nijesu učitani (${response.status}).`);
    const payload = await response.json();
    if (!Array.isArray(payload.cars)) throw new Error("Server je vratio neispravan spisak oglasa.");
    const existingIds = new Set(cars.map((car) => car.id));
    const hiddenListingIds = new Set(["0e5e44ae-43aa-4d0a-a324-4a4556256c8d"]);
    const remoteCars = payload.cars.filter((car) => car
      && typeof car.id === "string"
      && !existingIds.has(car.id)
      && !hiddenListingIds.has(car.id));
    cars = [...cars, ...remoteCars];
    refreshInventory();
    renderListing();
  } catch (error) {
    console.warn("Dodatni oglasi nijesu učitani.", error);
  }
}

loadRemoteCars();

const adminDialog = document.querySelector("#admin-dialog");
const adminOpenButton = document.querySelector("#admin-open");
const adminLoginPanel = document.querySelector("#admin-login-panel");
const adminPanel = document.querySelector("#admin-panel");
const adminLoginStatus = document.querySelector("#admin-login-status");
const adminStatus = document.querySelector("#admin-status");

async function adminRequest(url, options) {
  const response = await fetch(url, {
    cache: "no-store",
    ...options,
    headers: {
      ...(options && options.headers),
      ...(options && options.body ? { "Content-Type": "application/json" } : {})
    }
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Server je vratio neispravan odgovor.");
  }
  if (!response.ok) throw new Error(payload.error || "Zahtjev nije uspio.");
  return payload;
}

function showAdminPanel(authenticated) {
  adminAuthenticated = authenticated;
  adminLoginPanel.hidden = authenticated;
  adminPanel.hidden = !authenticated;
  adminLoginStatus.textContent = "";
  if (!authenticated) document.querySelector("#admin-password").value = "";
  if (typeof refreshInventory === "function") refreshInventory();
}

function setAdminStatus(message, success) {
  adminStatus.textContent = message;
  adminStatus.classList.toggle("is-success", Boolean(success));
}

function openListingEditor(id) {
  const car = cars.find((item) => item.id === id);
  if (!car) return;

  const form = document.querySelector("#listing-form");
  document.querySelector("#listing-edit-id").value = id;
  document.querySelector("#admin-title").textContent = "Izmjeni oglas";
  form.elements.make.value = car.make || "";
  form.elements.model.value = car.model || "";
  form.elements.year.value = car.year ?? "";
  form.elements.price.value = car.price ?? "";
  form.elements.mileage.value = car.mileage ?? "";
  form.elements.body.value = car.body || "Ostalo";
  form.elements.fuel.value = car.fuel || "";
  form.elements.engine.value = car.engine || "";
  form.elements.power.value = car.power || "";
  form.elements.gearbox.value = car.gearbox || "";
  form.elements.drive.value = car.drive || "";
  form.elements.package.value = car.package || "";
  form.elements.tag.value = car.tag || car.model || "";
  form.elements.color.value = /^#[\da-f]{6}$/i.test(car.color || "") ? car.color : "#56544e";
  form.elements.description.value = Array.isArray(car.description) ? car.description.join("\n") : car.description || "";
  editingExistingImages = Array.isArray(car.images) ? [...car.images] : [];
  document.querySelector("#listing-images").value = "";
  document.querySelector("#listing-submit").textContent = "Sačuvaj izmjene";
  if (typeof adminDialog.showModal === "function") adminDialog.showModal();
  else adminDialog.setAttribute("open", "");
  setAdminStatus("", false);
}

async function deleteListing(id) {
  if (!window.confirm("Da li želite trajno obrisati ovaj oglas?")) return;
  try {
    await adminRequest("/api/cars", {
      method: "DELETE",
      body: JSON.stringify({ id })
    });
    cars = cars.filter((car) => car.id !== id);
    refreshInventory();
    renderListing();
  } catch (error) {
    setAdminStatus(error.message, false);
  }
}

async function checkAdminSession() {
  try {
    const session = await adminRequest("/api/admin", { method: "GET" });
    showAdminPanel(session.authenticated);
  } catch (error) {
    showAdminPanel(false);
    if (error.message !== "Prijavite se kao administrator.") {
      adminLoginStatus.textContent = error.message;
    }
  }
}

if (adminDialog && adminOpenButton) {
  adminOpenButton.addEventListener("click", async () => {
    if (typeof adminDialog.showModal === "function") adminDialog.showModal();
    else adminDialog.setAttribute("open", "");
    await checkAdminSession();
  });
  document.querySelector("#admin-close").addEventListener("click", () => adminDialog.close());
  adminDialog.addEventListener("click", (event) => {
    if (event.target === adminDialog) adminDialog.close();
  });

  document.querySelector("#admin-login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    adminLoginStatus.textContent = "Provjeravam prijavu…";
    const formData = new FormData(event.currentTarget);
    try {
      await adminRequest("/api/admin", {
        method: "POST",
        body: JSON.stringify({
          email: formData.get("email") || document.querySelector("#admin-email").value,
          password: document.querySelector("#admin-password").value
        })
      });
      showAdminPanel(true);
      setAdminStatus("", false);
    } catch (error) {
      adminLoginStatus.textContent = error.message;
    }
  });

  document.querySelector("#admin-logout").addEventListener("click", async () => {
    try {
      await adminRequest("/api/admin", { method: "DELETE" });
      showAdminPanel(false);
      setAdminStatus("", false);
    } catch (error) {
      setAdminStatus(error.message, false);
    }
  });

  async function imageToBase64(file) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Fotografija se ne može obraditi u ovom pregledaču.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
    return dataUrl.slice(dataUrl.indexOf(",") + 1);
  }

  const imageInput = document.querySelector("#listing-images");
  const imagePicker = document.querySelector("#admin-image-picker");
  const imageSummary = document.querySelector("#admin-image-summary");
  const imagePreviews = document.querySelector("#admin-image-previews");
  let previewUrls = [];

  function renderImageSelection() {
    previewUrls.forEach((url) => URL.revokeObjectURL(url));
    previewUrls = [];
    imagePreviews.replaceChildren();

    const files = Array.from(imageInput.files || []);
    imageSummary.textContent = files.length
      ? `${files.length} fotografija izabrano. Možete dodati do ${MAX_LISTING_IMAGES}.`
      : `Nijedna fotografija nije izabrana. Možete dodati do ${MAX_LISTING_IMAGES} JPG, PNG ili WebP slika.`;
    imageSummary.classList.toggle("admin-image-summary-error", files.length > MAX_LISTING_IMAGES);

    files.slice(0, MAX_LISTING_IMAGES).forEach((file) => {
      const url = URL.createObjectURL(file);
      previewUrls.push(url);
      const preview = document.createElement("div");
      preview.className = "admin-image-preview";
      const image = document.createElement("img");
      image.src = url;
      image.alt = "";
      const name = document.createElement("span");
      name.textContent = file.name;
      preview.append(image, name);
      imagePreviews.append(preview);
    });
  }

  if (adminDialog) checkAdminSession();

  document.querySelectorAll("[data-language]").forEach((button) => {
    button.addEventListener("click", () => applyLanguage(button.dataset.language));
  });
  document.addEventListener("nova-language-change", () => {
    if (typeof refreshInventory === "function") refreshInventory();
  });
  applyLanguage(localStorage.getItem("nova-motors-language") || "sr");

  imagePicker.addEventListener("click", () => imageInput.click());
  imageInput.addEventListener("change", renderImageSelection);

  document.querySelector("#listing-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const submitButton = document.querySelector("#listing-submit");
    const formData = new FormData(form);
    const values = Object.fromEntries(formData.entries());
    const editId = document.querySelector("#listing-edit-id").value;
    const files = Array.from(form.querySelector('[name="images"]').files || []);
    if (files.length > MAX_LISTING_IMAGES) {
      setAdminStatus(`Možete dodati najviše ${MAX_LISTING_IMAGES} fotografija.`, false);
      return;
    }

    submitButton.disabled = true;
    setAdminStatus("Pripremam oglas…", false);
    try {
      const imageUrls = [];
      for (let index = 0; index < files.length; index += 1) {
        setAdminStatus(`Obrađujem fotografiju ${index + 1} od ${files.length}…`, false);
        const base64 = await imageToBase64(files[index]);
        const uploaded = await adminRequest("/api/upload", {
          method: "POST",
          body: JSON.stringify({ base64 })
        });
        imageUrls.push(uploaded.url);
      }

      setAdminStatus(editId ? "Čuvam izmjene…" : "Čuvam oglas…", false);
      delete values.images;
      delete values.editId;
      const listing = {
        ...values,
        id: editId || undefined,
        images: files.length ? imageUrls : (editId ? editingExistingImages : [])
      };
      const result = await adminRequest("/api/cars", {
        method: editId ? "PUT" : "POST",
        body: JSON.stringify(listing)
      });
      if (editId) {
        cars = cars.map((car) => car.id === editId ? result.car : car);
      } else {
        cars.unshift(result.car);
      }
      refreshInventory();
      renderListing();
      form.reset();
      document.querySelector("#listing-edit-id").value = "";
      document.querySelector("#admin-title").textContent = "Dodaj oglas";
      submitButton.textContent = "Sačuvaj oglas";
      editingExistingImages = [];
      renderImageSelection();
      setAdminStatus(editId ? "Oglas je uspješno izmijenjen." : "Oglas je uspješno sačuvan i prikazan na sajtu.", true);
    } catch (error) {
      setAdminStatus(error.message, false);
    } finally {
      submitButton.disabled = false;
    }
  });
}
