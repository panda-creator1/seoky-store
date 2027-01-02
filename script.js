(function(){
 const panel=document.getElementById('seoky-social-panel');
 const toggles=Array.from(document.querySelectorAll('.seoky-social-rail button'));
 const close=panel&&panel.querySelector('.seoky-social-close');
 if(!panel||!toggles.length||!close)return;
 function setOpen(open){panel.classList.toggle('is-open',open);panel.setAttribute('aria-hidden',String(!open));panel.inert=!open;toggles.forEach(b=>b.setAttribute('aria-expanded',String(open)));if(open)close.focus();}
 toggles.forEach(b=>b.addEventListener('click',()=>setOpen(!panel.classList.contains('is-open'))));
 close.addEventListener('click',()=>{setOpen(false);toggles[0].focus();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.classList.contains('is-open')){setOpen(false);toggles[0].focus();}});
 document.addEventListener('click',e=>{if(panel.classList.contains('is-open')&&!panel.contains(e.target)&&!e.target.closest('.seoky-social-rail'))setOpen(false);});
})();

/* =====================================================
   GLOBAL STATE & SAFE STORAGE
===================================================== */

function safeParse(value, fallback){
  try{
    return JSON.parse(value);
  }catch{
    return fallback;
  }
}

function storageGet(key){
  try { return localStorage.getItem(key); }
  catch (error) { return undefined; }
}

function storageSet(key, value){
  try { localStorage.setItem(key, value); return true; }
  catch (error) { return false; }
}

function storageRemove(key){
  try { localStorage.removeItem(key); return true; }
  catch (error) { return false; }
}

let selectedSize="M";
const PROMO_CODES = Object.freeze({ "SEOKY10": 10, "SYK55": 55 });
let promoDiscount=0;
let activePromoCode="";
let wishlistMemory=[];

let viewedProducts = safeParse(
  storageGet("seokyViewed") || "[]",
  []
);
if (!Array.isArray(viewedProducts)) viewedProducts = [];

const PRODUCTS={
  "black-tee":{
    id:"black-tee",
    name:"SEOKY BLACK TEE",
    price:1500,
    image:"black-tee.png",
    image2:"black-2.png",
    color:"Black",
    stock:10
  },
  "gray-tee":{
    id:"gray-tee",
    name:"SEOKY GRAY TEE",
    price:1500,
    image:"gray-tee.png",
    image2:"gray-2.png",
    color:"Gray",
    stock:10
  },
  "white-tee":{
    id:"white-tee",
    name:"SEOKY WHITE TEE",
    price:1500,
    image:"white-tee.png",
    image2:"white-2.png",
    color:"White",
    stock:10
  },
  "navy-blue-tee":{
    id:"navy-blue-tee",
    name:"SEOKY NAVY BLUE TEE",
    price:1500,
    image:"navy-blue-tee.png",
    image2:"navy-blue-2.png",
    color:"Navy Blue",
    stock:10
  },
  "olive-green-tee":{
    id:"olive-green-tee",
    name:"SEOKY OLIVE GREEN TEE",
    price:1500,
    image:"olive-green-tee.png",
    image2:"olive-green-2.png",
    color:"Olive Green",
    stock:10
  },
  "sand-tee":{
    id:"sand-tee",
    name:"SEOKY SAND TEE",
    price:1500,
    image:"sand-tee.png",
    image2:"sand-2.png",
    color:"Sand",
    stock:10
  },
  "burgundy-tee":{
    id:"burgundy-tee",
    name:"SEOKY BURGUNDY TEE",
    price:1500,
    image:"burgundy-tee.png",
    image2:"burgundy-2.png",
    color:"Burgundy",
    stock:10
  },
  "faded-blue-tee":{
    id:"faded-blue-tee",
    name:"SEOKY FADED BLUE TEE",
    price:1500,
    image:"faded-blue-tee.png",
    image2:"faded-blue-2.png",
    color:"Faded Blue",
    stock:10
  },
  "chocolate-brown-tee":{
    id:"chocolate-brown-tee",
    name:"SEOKY CHOCOLATE BROWN TEE",
    price:1500,
    image:"chocolate-brown-tee.png",
    image2:"chocolate-brown-2.png",
    color:"Chocolate Brown",
    stock:10
  }
};

viewedProducts = viewedProducts.filter(
  id => typeof id === "string" && Object.prototype.hasOwnProperty.call(PRODUCTS, id)
);

const WHATSAPP_NUMBER="94762240238";

/* =====================================================
   HELPERS
===================================================== */

function formatMoney(value){
  return Number(value || 0).toLocaleString("en-LK");
}

function getCartSubtotal(){
  return cart.reduce(
    (sum,item)=> sum + Number(item.price || 0) * Number(item.qty || 0),
    0
  );
}

function getDiscountAmount(){
  const subtotal = getCartSubtotal();
  return subtotal * (promoDiscount / 100);
}

function getCartTotal(){
  const subtotal = getCartSubtotal();
  const discount = getDiscountAmount();
  return Math.max(0, subtotal - discount);
}

function getWishlist(){
  const raw = storageGet("seokyWishlist");
  if (raw === undefined) return wishlistMemory;

  const list = safeParse(raw || "[]", null);
  if (!Array.isArray(list)) return wishlistMemory;

  wishlistMemory = Array.from(new Set(
    list.filter(
      id => typeof id === "string" && Object.prototype.hasOwnProperty.call(PRODUCTS, id)
    )
  ));
  return wishlistMemory;
}

function saveWishlist(list){
  wishlistMemory = Array.isArray(list)
    ? list.filter(id => typeof id === "string" && Object.prototype.hasOwnProperty.call(PRODUCTS, id))
    : [];

  const saved = storageSet("seokyWishlist", JSON.stringify(wishlistMemory));
  if (!saved) showToast("Saved items are available for this session only");
}

function normalizeCart(){
  const original = JSON.stringify(cart);
  const validSizes = ["S", "M", "L", "XL"];

  const normalized = cart
    .filter(item => item && typeof item === "object" && !Array.isArray(item) && PRODUCTS[item.id])
    .map(item => {
      const product = PRODUCTS[item.id];
      const size = validSizes.includes(item.size) ? item.size : "M";
      const rawQty = Number(item.qty);
      const qty = Number.isFinite(rawQty) ? Math.max(1, Math.floor(rawQty)) : 1;
      return {
        key: `${product.id}-${size}`,
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        size,
        qty
      };
    });

  const merged = new Map();
  normalized.forEach(item => {
    const existing = merged.get(item.key);
    if (existing) existing.qty += item.qty;
    else merged.set(item.key, item);
  });
  cart = Array.from(merged.values());

  if (JSON.stringify(cart) !== original) {
    storageSet("seokyCart", JSON.stringify(cart));
  }
}

/* =====================================================
   HERO SLIDER & SWIPE
===================================================== */

let currentSlide=0;
let slideTimer;

const slides = document.querySelectorAll(".hero-slide");
const dots = document.querySelectorAll(".dot");

function goToSlide(index){
  if (!slides.length) return;
  if (index < 0) index = slides.length - 1;
  if (index >= slides.length) index = 0;

  slides.forEach((slide,i)=> slide.classList.toggle("active", i===index));
  dots.forEach((dot,i)=> dot.classList.toggle("active", i===index));

  currentSlide = index;
}

function nextSlide(){
  goToSlide(currentSlide + 1);
}

function startSlider(){
  clearInterval(slideTimer);
  if (document.hidden || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
  slideTimer = setInterval(nextSlide, 5000);
}

startSlider();

document.addEventListener("visibilitychange", () => {
  if (document.hidden) clearInterval(slideTimer);
  else startSlider();
});

const hero = document.getElementById("heroSlider");
let touchStartX=0;
let touchEndX=0;

if (hero){
  hero.addEventListener("touchstart", e=>{
    touchStartX = e.changedTouches[0].screenX;
  }, {passive:true});

  hero.addEventListener("touchend", e=>{
    touchEndX = e.changedTouches[0].screenX;
    const distance = touchEndX - touchStartX;
    if (Math.abs(distance) < 50) return;
    if (distance < 0) nextSlide();
    else goToSlide(currentSlide - 1);
    startSlider();
  }, {passive:true});
}

/* =====================================================
   CART
===================================================== */

let cart = safeParse(storageGet("seokyCart") || "[]", []);
if (!Array.isArray(cart)) cart = [];

normalizeCart();

const savedPromoCode = (storageGet("seokyPromoCode") || "").trim().toUpperCase();
if (cart.length > 0 && Object.prototype.hasOwnProperty.call(PROMO_CODES, savedPromoCode)) {
  activePromoCode = savedPromoCode;
  promoDiscount = PROMO_CODES[savedPromoCode];
} else {
  activePromoCode = "";
  promoDiscount = 0;
  storageRemove("seokyPromoCode");
}

function clearPromo(){
  promoDiscount = 0;
  activePromoCode = "";
  storageRemove("seokyPromoCode");
}

function saveCart(){
  if (!storageSet("seokyCart", JSON.stringify(cart))) {
    showToast("Cart is active for this session only");
  }
  updateCartCount();
}

function updateCartCount(){
  const total = cart.reduce((sum,item)=> sum + Number(item.qty || 0), 0);
  const topCount = document.getElementById("cartCount");
  const bottomCount = document.getElementById("bottomCount");

  if (topCount){
    topCount.textContent = total;
    topCount.classList.remove("bump");
    void topCount.offsetWidth;
    if (total > 0) topCount.classList.add("bump");
  }

  if (bottomCount) bottomCount.textContent = total;
}

function addToCart(id, name, price, image, size="M"){
  const product = PRODUCTS[id];
  if (!product) return;

  const validSizes = ["S", "M", "L", "XL"];
  const safeSize = validSizes.includes(size) ? size : "M";
  const key = `${product.id}-${safeSize}`;
  const existing = cart.find(item => item.key === key);

  if (existing) {
    existing.qty++;
  } else {
    cart.push({
      key,
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      size: safeSize,
      qty: 1
    });
  }

  saveCart();

  const addButton =
    document.activeElement &&
    document.activeElement.classList &&
    document.activeElement.classList.contains("add")
      ? document.activeElement
      : null;

  if (addButton) {
    const originalText =
      addButton.dataset.originalText ||
      addButton.textContent.trim() ||
      "ADD TO CART";

    addButton.dataset.originalText = originalText;
    addButton.classList.remove("cart-added");
    void addButton.offsetWidth;
    addButton.classList.add("cart-added");
    addButton.textContent = "ADDED";

    clearTimeout(addButton._addedTimer);
    addButton._addedTimer = setTimeout(() => {
      addButton.classList.remove("cart-added");
      addButton.textContent = originalText;
    }, 1400);
  }
}

function changeQty(key, amount){
  const item = cart.find(p=>p.key===key);
  if (!item) return;

  item.qty += amount;
  if (item.qty <= 0) cart = cart.filter(p=>p.key!==key);
  if (cart.length === 0) clearPromo();

  saveCart();
  renderCart();
}

function removeItem(key){
  cart = cart.filter(item => item.key !== key);
  if (cart.length === 0) clearPromo();

  saveCart();
  renderCart();
}

/* =====================================================
   CART RENDER
===================================================== */

function renderCart(){
  const cartItems = document.getElementById("cartItems");
  const cartBottom = document.getElementById("cartBottom");

  if (cart.length === 0){
    cartItems.innerHTML = `
      <div class="empty">
        Your cart is empty.
        <br><br>
        Pick a tee and come back here 👕
      </div>
    `;
    cartBottom.innerHTML = "";
    return;
  }

  const subtotal = getCartSubtotal();
  const discount = getDiscountAmount();
  const total = getCartTotal();
  const remaining = Math.max(0, 3000 - subtotal);
  const pct = Math.min(100, subtotal / 3000 * 100);

  cartItems.innerHTML = cart.map(item=>{
    const color = PRODUCTS[item.id]?.color || "Color not specified";
    return `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}">
        <div class="cart-meta">
          <h4>${item.name}</h4>
          <div class="cart-item-variant">
            Color: ${color} · Size: ${item.size || "M"}
          </div>
          <div>
            Rs. ${formatMoney(item.price)} each · Item total: Rs. ${formatMoney(item.price*item.qty)}
          </div>
          <div class="qty">
            <button type="button" onclick="changeQty('${item.key}',-1)">−</button>
            <b>${item.qty}</b>
            <button type="button" onclick="changeQty('${item.key}',1)">+</button>
            <button type="button" class="remove-btn" onclick="removeItem('${item.key}')">Remove</button>
          </div>
        </div>
      </div>
    `;
  }).join("");

  cartBottom.innerHTML = `
    <div class="shipping-progress">
      ${
        remaining > 0
          ? `Add Rs. ${formatMoney(remaining)} more for FREE SHIPPING 🚚`
          : `FREE SHIPPING UNLOCKED 🚚`
      }
      <div class="shipping-bar">
        <i style="width:${pct}%"></i>
      </div>
    </div>

    <div class="promo-row">
      <input
        id="promoInput"
        value="${activePromoCode}"
        placeholder="Promo code"
        onkeydown="if(event.key==='Enter'){event.preventDefault();applyPromo()}"
      >
      <button type="button" onclick="applyPromo()">APPLY</button>
    </div>

    <div
      id="promoMsg"
      style="
        font-size:12px;
        margin-top:7px;
        color:${promoDiscount>0 ? '#4bd477' : '#777'}
      "
    >
      ${promoDiscount > 0 ? `${promoDiscount}% discount applied` : ""}
    </div>

    <div style="display:flex;justify-content:space-between;padding-top:22px;font-weight:800">
      <span>Subtotal</span>
      <span>Rs. ${formatMoney(subtotal)}</span>
    </div>

    ${
      discount > 0
        ? `
        <div style="display:flex;justify-content:space-between;padding-top:10px;color:#4bd477;font-weight:800">
          <span>Discount (${promoDiscount}%)</span>
          <span>− Rs. ${formatMoney(discount)}</span>
        </div>
        `
        : ""
    }

    <div style="display:flex;justify-content:space-between;padding-top:12px;font-size:18px;font-weight:900">
      <span>Total</span>
      <span>Rs. ${formatMoney(total)}</span>
    </div>

    <button class="checkout" type="button" onclick="openCheckout()">
      ORDER ON WHATSAPP
    </button>
  `;
}

function syncOverlayScrollLock(){
  const hasOpenOverlay = !!document.querySelector(
    ".drawer.open,.search-panel.open,.seoky-modal-backdrop.open,.modal-backdrop.open"
  );
  document.body.classList.toggle("seoky-overlay-open", hasOpenOverlay);
}

function openCart(){
  renderCart();
  document.getElementById("cartDrawer").classList.add("open");
  syncOverlayScrollLock();
}

function closeCart(){
  document.getElementById("cartDrawer").classList.remove("open");
  syncOverlayScrollLock();
}

/* =====================================================
   SEARCH
===================================================== */

function openSearch(){
  document.getElementById("searchPanel").classList.add("open");
  syncOverlayScrollLock();
  setTimeout(()=>{
    document.getElementById("searchInput").focus();
  }, 100);
  searchProducts();
}

function closeSearch(){
  document.getElementById("searchPanel").classList.remove("open");
  syncOverlayScrollLock();
}

function searchProducts(){
  const input = document.getElementById("searchInput");
  const resultsBox = document.getElementById("searchResults");
  const query = input.value.toLowerCase().trim();

  const results = Object.values(PRODUCTS).filter(
    p => p.name.toLowerCase().includes(query) || p.color.toLowerCase().includes(query)
  );

  if (results.length === 0){
    resultsBox.innerHTML = `<div style="color:#777;padding:20px 0">No products found.</div>`;
    return;
  }

  resultsBox.innerHTML = results.map(p=>`
    <div style="display:flex;gap:15px;align-items:center;padding:12px 0;border-bottom:1px solid #292929">
      <img
        src="${p.image}"
        alt="${p.name}"
        style="width:65px;height:70px;object-fit:cover;background:#eee;border-radius:7px"
      >
      <div style="flex:1">
        <b>${p.name}</b>
        <div style="color:#777;margin-top:5px">Rs. ${formatMoney(p.price)}</div>
      </div>
      <button
        type="button"
        class="add"
        style="width:auto;margin:0"
        onclick="addToCart('${p.id}','${p.name}',${p.price},'${p.image}','M');closeSearch()"
      >
        ADD
      </button>
    </div>
  `).join("");
}

/* =====================================================
   PROMO & SIZE GUIDE & MENU
===================================================== */

function applyPromo(){
  const input = document.getElementById("promoInput");
  const code = (input?.value || "").trim().toUpperCase();
  if (Object.prototype.hasOwnProperty.call(PROMO_CODES, code)) {
    promoDiscount = PROMO_CODES[code];
    activePromoCode = code;
    if (!storageSet("seokyPromoCode", code)) {
      showToast("Promo applied for this session only");
    }
    renderCart();
    showToast(`${code} applied · ${promoDiscount}% OFF`);
  } else {
    clearPromo();
    renderCart();
    if (code) showToast("Invalid promo code");
  }
}

function openSizeGuide(){
  document.getElementById("sizeGuideModal").classList.add("open");
  syncOverlayScrollLock();
}

function closeSizeGuide(){
  document.getElementById("sizeGuideModal").classList.remove("open");
  syncOverlayScrollLock();
}

function toggleMenu(){
  document.getElementById("menuCard").classList.toggle("open");
}

/* =====================================================
   WISHLIST
===================================================== */

function updateWishlistCards(){
  const wishlist = getWishlist();

  document.querySelectorAll(".heart[data-product-id]").forEach(button=>{
    const id = button.dataset.productId;
    const liked = wishlist.includes(id);

    button.textContent = "＋";
    button.classList.toggle("liked", liked);

    let note = button.parentElement.querySelector(".wishlist-saved-note");
    if (!note){
      note = document.createElement("span");
      note.className = "wishlist-saved-note";
      note.textContent = "SAVED";
      button.parentElement.appendChild(note);
    }
    note.classList.toggle("show", liked);
  });
}

function toggleWishlistCard(id, button){
  let wishlist = getWishlist();

  if (wishlist.includes(id)){
    wishlist = wishlist.filter(x=>x!==id);
    button.textContent = "＋";
    button.classList.remove("liked");
    const note = button.parentElement.querySelector(".wishlist-saved-note");
    if (note) note.classList.remove("show");
    showToast("Removed from wishlist");
  } else {
    wishlist = [...wishlist, id];
    button.textContent = "＋";
    button.classList.add("liked");
    let note = button.parentElement.querySelector(".wishlist-saved-note");
    if (!note){
      note = document.createElement("span");
      note.className = "wishlist-saved-note";
      note.textContent = "SAVED";
      button.parentElement.appendChild(note);
    }
    note.classList.remove("show");
    void note.offsetWidth;
    note.classList.add("show");
    button.classList.remove("wishlist-burst");
    void button.offsetWidth;
    button.classList.add("wishlist-burst");
    showToast("Saved to wishlist");
  }

  saveWishlist(wishlist);
  updateWishlistCards();
  updateProductModalWishlist(id);
}

function updateProductModalWishlist(id){
  const wb = document.getElementById("seokyWishlist");
  if (!wb) return;
  const wishlist = getWishlist();
  wb.textContent = wishlist.includes(id) ? "SAVED" : "SAVE";
}

/* =====================================================
   TOAST
===================================================== */

let toastTimer;

function showToast(message){
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>{
    toast.classList.remove("show");
  }, 1800);
}

/* =====================================================
   PRODUCT MODAL
===================================================== */

let activeProductId=null;

function setSeokyGalleryImage(src, alt, index){
  const image = document.getElementById("seokyModalImage");
  image.classList.remove("gallery-swap");
  void image.offsetWidth;
  image.src = src;
  image.alt = alt;
  image.classList.add("gallery-swap");

  document.querySelectorAll("#seokyGalleryThumbs button").forEach((button,i)=>{
    button.classList.toggle("active", i===index);
  });
}

function openSeokyProductModal(id){
  const product = PRODUCTS[id];
  if (!product) return;

  activeProductId = id;

  document.getElementById("seokyModalImage").src = product.image;
  document.getElementById("seokyModalImage").alt = product.name;
  document.getElementById("seokyModalName").textContent = product.name;
  document.getElementById("seokyModalPrice").textContent = "Rs. " + formatMoney(product.price);
  document.getElementById("seokyModalDetailPrice").textContent = "Rs. " + formatMoney(product.price);
  document.getElementById("seokyModalColor").textContent = product.color;

  selectedSize = "M";

  document.querySelectorAll("#seokySizes .size-btn").forEach(button=>{
    button.classList.toggle("active", button.dataset.size===selectedSize);
    button.onclick = ()=>{
      selectedSize = button.dataset.size;
      document.querySelectorAll("#seokySizes .size-btn").forEach(x=> x.classList.toggle("active", x===button));
    };
  });

  updateProductModalWishlist(id);

  const wb = document.getElementById("seokyWishlist");
  wb.onclick = ()=>{
    let wishlist = getWishlist();
    if (wishlist.includes(id)){
      wishlist = wishlist.filter(x=>x!==id);
      wb.textContent = "SAVE";
      wb.classList.remove("liked","wishlist-burst");
      showToast("Removed from wishlist");
    } else {
      wishlist = [...wishlist, id];
      wb.textContent = "SAVED";
      wb.classList.add("liked");
      wb.classList.remove("wishlist-burst");
      void wb.offsetWidth;
      wb.classList.add("wishlist-burst");
      showToast("Saved to wishlist");
    }
    saveWishlist(wishlist);
    updateWishlistCards();
  };

  const galleryImages = [product.image, product.image2].filter(Boolean);
  galleryImages.forEach(src=>{
    const preload = new Image();
    preload.src = src;
  });

  document.getElementById("seokyGalleryThumbs").innerHTML = galleryImages.map((src,index)=>`
    <button type="button" class="${index===0 ? "active" : ""}" aria-label="${product.name} image ${index+1}">
      <img src="${src}" alt="${product.name} image ${index+1}">
    </button>
  `).join("");

  document.querySelectorAll("#seokyGalleryThumbs button").forEach((button,index)=>{
    button.onclick = ()=> setSeokyGalleryImage(galleryImages[index], product.name, index);
  });

  document.getElementById("seokyModalCart").onclick = function(){
    addToCart(product.id, product.name, product.price, product.image, selectedSize);
    closeSeokyProductModal();
  };

  viewedProducts = [id, ...viewedProducts.filter(x=>x!==id)].slice(0,4);
  storageSet("seokyViewed", JSON.stringify(viewedProducts));

  document.getElementById("seokyProductModal").classList.add("open");
  syncOverlayScrollLock();
}

function closeSeokyProductModal(){
  document.getElementById("seokyProductModal").classList.remove("open");
  activeProductId = null;
  syncOverlayScrollLock();
}

/* =====================================================
   CHECKOUT
===================================================== */

function openCheckout(){
  if (cart.length === 0){
    showToast("Your cart is empty");
    return;
  }

  const itemsBox = document.getElementById("checkoutItems");
  itemsBox.innerHTML = cart.map(item=>{
    const color = PRODUCTS[item.id]?.color || "Color not specified";
    return `
      <div class="checkout-item-line" style="margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #292929">
        <strong>${item.name}</strong>
        <div style="color:#999;font-size:13px;margin-top:4px">
          Color: ${color} · Size: ${item.size || "M"} · Qty: ${item.qty}
        </div>
        <div style="margin-top:5px;font-weight:700">
          Rs. ${formatMoney(item.price)} each · Rs. ${formatMoney(item.price*item.qty)} total
        </div>
      </div>
    `;
  }).join("");

  const subtotal = getCartSubtotal();
  const discount = getDiscountAmount();
  const total = getCartTotal();

  const totalsBox = document.getElementById("checkoutTotals");
  totalsBox.innerHTML = `
    <div style="display:flex;justify-content:space-between;margin-bottom:8px">
      <span>Subtotal</span>
      <span>Rs. ${formatMoney(subtotal)}</span>
    </div>
    ${
      discount > 0
        ? `
        <div style="display:flex;justify-content:space-between;margin-bottom:8px;color:#4bd477">
          <span>Promo code (${activePromoCode})</span>
          <span>${promoDiscount}% OFF</span>
        </div>
        <div class="checkout-discount" style="display:flex;justify-content:space-between;margin-bottom:8px">
          <span>Discount (${promoDiscount}%)</span>
          <span>− Rs. ${formatMoney(discount)}</span>
        </div>
        `
        : ""
    }
  `;

  document.getElementById("checkoutTotal").textContent =
    (subtotal >= 3000 ? "Product total (free delivery): Rs. " : "Product total before delivery: Rs. ") +
    formatMoney(total);

  const deliveryNote = document.getElementById("checkoutDeliveryNote");
  if (deliveryNote) {
    deliveryNote.textContent = subtotal >= 3000
      ? "Delivery: Free shipping threshold reached (Rs. 3,000 subtotal)."
      : "Delivery fee: To be confirmed with SEOKY on WhatsApp.";
  }

  document.getElementById("checkoutModal").classList.add("open");
  closeCart();
  syncOverlayScrollLock();
}

function closeCheckout(){
  document.getElementById("checkoutModal").classList.remove("open");
  syncOverlayScrollLock();
}

function submitCheckout(event){
  event.preventDefault();

  if (cart.length === 0){
    showToast("Your cart is empty");
    return;
  }

  const name = document.getElementById("checkoutName").value.trim();
  const phone = document.getElementById("checkoutPhone").value.trim();
  const address = document.getElementById("checkoutAddress").value.trim();

  const orderLines = cart.map(item=>{
    const color = PRODUCTS[item.id]?.color || "Color not specified";
    return `• ${item.name} · Color: ${color} · Size ${item.size || "M"} x${item.qty} — Rs. ${formatMoney(item.price*item.qty)}`;
  }).join("\n");

  const subtotal = getCartSubtotal();
  const discount = getDiscountAmount();
  const total = getCartTotal();

  const discountLine = discount > 0
    ? `\nPromo code: ${activePromoCode} (${promoDiscount}% OFF)\nDiscount: - Rs. ${formatMoney(discount)}`
    : "";

  const message =
`Hi SEOKY! 👋

I'd like to place an order.

Name: ${name}
Phone: ${phone}
Address: ${address}

ORDER:
${orderLines}

Subtotal: Rs. ${formatMoney(subtotal)}
${discountLine}
Product total: Rs. ${formatMoney(total)}
Delivery: ${subtotal >= 3000 ? "Free shipping threshold reached (Rs. 3,000 subtotal)" : "Fee to be confirmed with SEOKY"}

Please confirm stock, delivery fee (if applicable), and final order details before treating this as confirmed.

Thank you!`;

  window.open(
    "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message),
    "_blank"
  );

  closeCheckout();
}

/* =====================================================
   OUTSIDE CLICK, SCROLL REVEAL, ESCAPE & INIT
===================================================== */

document.addEventListener("click", event=>{
  const menu = document.getElementById("menuCard");
  const menuButton = event.target.closest(".header .icon-btn");
  if (menu && menu.classList.contains("open") && !menu.contains(event.target) && !menuButton){
    menu.classList.remove("open");
  }
});

function initRevealAnimations(){
  const revealItems = document.querySelectorAll(
    ".section,.campaign,.seoky-shop-details,.footer-brand,.footer-links,.footer-contact,.product"
  );

  if (!("IntersectionObserver" in window)){
    revealItems.forEach(el=>el.classList.add("revealed"));
    return;
  }

  const observer = new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if (entry.isIntersecting){
        entry.target.classList.add("revealed");
        observer.unobserve(entry.target);
      }
    });
  }, {threshold:.12, rootMargin:"0px 0px -40px 0px"});

  revealItems.forEach(el=>observer.observe(el));
}

document.addEventListener("keydown", e=>{
  if (e.key !== "Escape") return;
  closeCart();
  closeSearch();
  closeCheckout();
  closeSeokyProductModal();
  closeSizeGuide();
  const menu = document.getElementById("menuCard");
  if (menu) menu.classList.remove("open");
  syncOverlayScrollLock();
});

updateCartCount();
updateWishlistCards();
initRevealAnimations();

/* =====================================================
   SEOKY — INTERACTION ENGINE
===================================================== */

(function(){
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = window.matchMedia('(hover:none) and (pointer:coarse)').matches;

  const bar = document.createElement('div');
  bar.id = 'seokyScrollProgress';
  document.body.prepend(bar);
  let ticking = false;
  function scrollFX(){
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
    bar.style.width = pct + '%';
    document.body.classList.toggle('seoky-scrolled', window.scrollY > 18);
    ticking = false;
  }
  window.addEventListener('scroll', ()=>{
    if (!ticking){ requestAnimationFrame(scrollFX); ticking = true; }
  }, {passive:true});
  scrollFX();

  if (reduce) return;

  if (!touch){
    document.querySelectorAll('.product').forEach(card=>{
      let raf = 0;
      card.addEventListener('pointermove', e=>{
        if (e.pointerType === 'touch') return;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5;
        const y = (e.clientY - r.top) / r.height - .5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(()=>{
          card.style.transform = `perspective(900px) rotateX(${(-y*2.2).toFixed(2)}deg) rotateY(${(x*2.8).toFixed(2)}deg) translateY(-4px)`;
        });
      }, {passive:true});
      card.addEventListener('pointerleave', ()=>{
        cancelAnimationFrame(raf);
        card.style.transform = '';
      });
    });
  }

  const rippleTargets = '.cta,.add,.checkout,.outline,.icon-btn,.heart';
  document.addEventListener('pointerdown', e=>{
    const el = e.target.closest(rippleTargets);
    if (!el) return;
    if (e.pointerType === 'mouse' && !touch) return;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.style.overflow = 'hidden';
    const r = el.getBoundingClientRect();
    const rip = document.createElement('span');
    rip.className = 'seoky-ripple';
    rip.style.left = (e.clientX - r.left) + 'px';
    rip.style.top = (e.clientY - r.top) + 'px';
    el.appendChild(rip);
    setTimeout(()=>rip.remove(), 700);
  }, {passive:true});

  const heroSection = document.querySelector('.hero');
  const heroContent = heroSection?.querySelector('.hero-content');
  if (heroSection && heroContent && !touch){
    let raf = 0;
    heroSection.addEventListener('pointermove', e=>{
      const r = heroSection.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(()=>heroContent.style.transform = `translate3d(${(x*7).toFixed(1)}px,${(y*5).toFixed(1)}px,0)`);
    }, {passive:true});
    heroSection.addEventListener('pointerleave', ()=>heroContent.style.transform = '');
  }

  const candidates = document.querySelectorAll('.campaign,.section-head,.seoky-info-grid,.footer-grid');
  candidates.forEach(el=>el.classList.add('seoky-reveal'));
  if (!("IntersectionObserver" in window)){
    candidates.forEach(el=>el.classList.add('seoky-visible'));
    return;
  }
  const io = new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if (entry.isIntersecting){
        entry.target.classList.add('seoky-visible');
        io.unobserve(entry.target);
      }
    });
  }, {threshold:.12, rootMargin:'0px 0px -30px 0px'});
  candidates.forEach(el=>io.observe(el));
})();

/* =====================================================
   SHOP FILTERS, SORTING & SAVED ITEMS
===================================================== */

(function(){
  const colorFilter = document.getElementById('seokyColorFilter');
  const sortSelect = document.getElementById('seokySortProducts');
  const resetButton = document.getElementById('seokyResetFilters');
  const wishlistFilter = document.getElementById('seokyWishlistFilter');
  const savedCount = document.getElementById('seokySavedCount');
  const count = document.getElementById('seokyProductCount');
  const grid = document.querySelector('#shop .products');
  if (!grid || !colorFilter || !sortSelect) return;

  const cards = Array.from(grid.querySelectorAll('.product'));
  cards.forEach(card => {
    const id = card.dataset.productId;
    const price = card.querySelector('.price');
    if (price && !card.querySelector('.seoky-availability')) {
      const note = document.createElement('span');
      note.className = 'seoky-availability';
      note.textContent = 'Confirm availability on WhatsApp';
      price.insertAdjacentElement('afterend', note);
    }
    if (!PRODUCTS[id]) card.dataset.productId = '';
  });

  let savedOnly = false;

  function readSavedProducts(){
    return typeof getWishlist === 'function' ? getWishlist() : [];
  }

  function updateSavedCount(){
    const saved = readSavedProducts();
    if (savedCount) savedCount.textContent = String(saved.length);
    if (wishlistFilter) {
      wishlistFilter.classList.toggle('active', savedOnly);
      wishlistFilter.setAttribute('aria-pressed', String(savedOnly));
    }
  }

  function updateProducts(){
    const chosenColor = colorFilter.value;
    const sort = sortSelect.value;
    const saved = readSavedProducts();
    const ordered = cards.slice().sort((a,b) => {
      const pa = PRODUCTS[a.dataset.productId] || {name:'',color:'',price:0};
      const pb = PRODUCTS[b.dataset.productId] || {name:'',color:'',price:0};
      if (sort === 'price-low') return pa.price - pb.price;
      if (sort === 'price-high') return pb.price - pa.price;
      if (sort === 'name') return pa.name.localeCompare(pb.name);
      return cards.indexOf(a) - cards.indexOf(b);
    });
    ordered.forEach(card => grid.appendChild(card));
    let visible = 0;
    ordered.forEach(card => {
      const product = PRODUCTS[card.dataset.productId];
      const show = !!product && (chosenColor === 'all' || product.color === chosenColor) && (!savedOnly || saved.includes(card.dataset.productId));
      card.hidden = !show;
      if (show) visible++;
    });
    if (count) count.textContent = visible + (visible === 1 ? ' product' : ' products');
  }

  colorFilter.addEventListener('change', updateProducts);
  sortSelect.addEventListener('change', updateProducts);
  wishlistFilter?.addEventListener('click', () => { savedOnly = !savedOnly; updateProducts(); updateSavedCount(); });
  resetButton?.addEventListener('click', () => {
    colorFilter.value = 'all';
    sortSelect.value = 'featured';
    savedOnly = false;
    updateProducts();
    updateSavedCount();
  });

  document.querySelectorAll('footer .footer-links a[data-seoky-color]').forEach(link => {
    link.addEventListener('click', () => {
      if (resetButton) resetButton.click();
      colorFilter.value = link.dataset.seokyColor;
      colorFilter.dispatchEvent(new Event('change', {bubbles:true}));
    });
  });

  window.addEventListener('storage', () => { updateProducts(); updateSavedCount(); });
  document.addEventListener('click', event => {
    if (event.target.closest('.heart, .wishlist-btn, #seokyWishlist')) {
      setTimeout(() => { updateProducts(); updateSavedCount(); }, 80);
    }
  });

  updateProducts();
  updateSavedCount();

  try {
    const oldUser = JSON.parse(storageGet('seokyUser') || 'null');
    if (oldUser && Object.prototype.hasOwnProperty.call(oldUser, 'password')) {
      delete oldUser.password;
      storageSet('seokyUser', JSON.stringify(oldUser));
    }
  } catch (e) { /* Ignore malformed demo data */ }
})();

/* =====================================================
   SIZE HELPER, ENTRANCE, MARQUEE & PWA
===================================================== */

window.seokyFindMySize = function(){
  const input = document.getElementById("seokyChestInput");
  const result = document.getElementById("seokySizeResult");
  if (!input || !result) return;
  const chest = parseFloat(input.value);
  if (!Number.isFinite(chest)) { result.textContent = "Type your chest size in inches first."; return; }
  let size = null;
  if (chest < 38) size = "S";
  else if (chest < 40) size = "M";
  else if (chest < 42) size = "L";
  else if (chest <= 44) size = "XL";
  if (!size){
    result.textContent = chest < 36
      ? "Below the guide — S is your closest fit, with the oversized drape doing the rest."
      : "Above the guide — XL is your closest fit. Confirm with SEOKY on WhatsApp.";
    return;
  }
  result.textContent = "Your size: " + size + " — for a clean regular fit. Size down if you want it less oversized.";
};

(function(){
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;

  const cards = Array.from(document.querySelectorAll("#shop .products .product"));
  cards.forEach((card, i)=>{
    const delay = (i % 3) * 90 + Math.floor(i / 3) * 70;
    card.style.setProperty("--enter-delay", delay + "ms");
    card.addEventListener("animationend", event=>{
      if (event.animationName === "seokyCardIn") card.classList.add("entered");
    });
  });

  if (!reduceMotion && !sessionStorage.getItem("seokyPreSeen")){
    sessionStorage.setItem("seokyPreSeen", "1");
    const pre = document.createElement("div");
    pre.id = "seokyPreloader";
    pre.innerHTML = '<div class="seoky-pre-word">'
      + "SEOKY".split("").map((ch, i)=> '<span style="animation-delay:' + (i * 0.07) + 's">' + ch + '</span>').join("")
      + '</div><div class="seoky-pre-sub">Ambalangoda — Sri Lanka</div>'
      + '<div class="seoky-pre-bar"><i></i></div>';
    document.body.appendChild(pre);
    const hide = ()=> pre.classList.add("done");
    window.addEventListener("load", ()=> setTimeout(hide, 650), { once:true });
    setTimeout(hide, 2400);
    setTimeout(()=> pre.remove(), 4200);
  }

  const ticker = document.querySelector(".ticker");
  if (ticker && !ticker.querySelector(".seoky-ticker-track")){
    const text = ticker.textContent.trim();
    if (text){
      const half = '<span>' + text + '</span><span>' + text + '</span>';
      ticker.innerHTML = '<div class="seoky-ticker-track">' + half + half + '</div>';
    }
  }

  const shop = document.getElementById("shop");
  if (shop && !document.querySelector(".seoky-marquee")){
    const phrase = '<span>WEAR IT EVERY DAY.</span>';
    const half = '<div style="display:flex">' + phrase + phrase + '</div>';
    const strip = document.createElement("div");
    strip.className = "seoky-marquee";
    strip.setAttribute("aria-hidden", "true");
    strip.innerHTML = '<div class="seoky-marquee-track">' + half + half + '</div>';
    shop.insertAdjacentElement("afterend", strip);
  }

  document.addEventListener("animationend", e=>{
    if (e.animationName === "seokyImgSettle") e.target.classList.add("seoky-settled");
  });

  if (!reduceMotion){
    document.querySelectorAll("#shop .product").forEach(card=>{
      const imgWrap = card.querySelector(".product-img");
      if (!imgWrap) return;
      card.addEventListener("pointermove", e=>{
        const r = imgWrap.getBoundingClientRect();
        imgWrap.style.setProperty("--gx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
        imgWrap.style.setProperty("--gy", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
      }, {passive:true});
    });
  }

  if (!reduceMotion && typeof window.addToCart === "function"){
    const originalAddToCart = window.addToCart;
    window.addToCart = function(){
      const result = originalAddToCart.apply(this, arguments);
      try {
        const from = document.activeElement;
        const target = document.querySelector(".header .cart-wrap") || document.getElementById("cartCount");
        if (from && target && from.classList && from.classList.contains("add")){
          const a = from.getBoundingClientRect();
          const b = target.getBoundingClientRect();
          const dot = document.createElement("span");
          dot.className = "seoky-fly-dot";
          dot.style.left = (a.left + a.width / 2 - 7) + "px";
          dot.style.top = (a.top + a.height / 2 - 7) + "px";
          document.body.appendChild(dot);
          const dx = (b.left + b.width / 2) - (a.left + a.width / 2);
          const dy = (b.top + b.height / 2) - (a.top + a.height / 2);
          const anim = dot.animate([
            { transform: "translate(0,0) scale(1)", opacity: 1 },
            { transform: "translate(" + dx * .55 + "px," + (dy - 90) + "px) scale(.85)", opacity: 1, offset: .55 },
            { transform: "translate(" + dx + "px," + dy + "px) scale(.35)", opacity: .7 }
          ], { duration: 750, easing: "cubic-bezier(.22,.8,.3,1)" });
          anim.onfinish = ()=> dot.remove();
          setTimeout(()=> dot.remove(), 900);
        }
      } catch (e) { /* decoration only */ }
      return result;
    };
  }

  if (typeof window.openCart === "function"){
    const originalOpenCart = window.openCart;
    window.openCart = function(){
      const result = originalOpenCart.apply(this, arguments);
      const drawer = document.querySelector(".drawer");
      if (drawer){
        drawer.classList.remove("seoky-just-opened");
        void drawer.offsetWidth;
        drawer.classList.add("seoky-just-opened");
        setTimeout(()=> drawer.classList.remove("seoky-just-opened"), 800);
      }
      return result;
    };
  }

  if (!finePointer || reduceMotion) return;

  document.querySelectorAll(".campaign .cta, .checkout").forEach(btn=>{
    btn.addEventListener("pointermove", e=>{
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      btn.style.transform = "translate(" + (x * 10).toFixed(1) + "px," + (y * 7).toFixed(1) + "px)";
    });
    btn.addEventListener("pointerleave", ()=>{ btn.style.transform = ""; });
  });
})();

(function(){
  const pill = document.createElement("div");
  pill.className = "seoky-pill";
  pill.setAttribute("role", "status");
  document.body.appendChild(pill);
  let pillTimer = null;
  function showPill(text, action){
    pill.textContent = text;
    pill.classList.add("show", "tap");
    pill.onclick = action || null;
    pill.classList.toggle("tap", !!action);
    clearTimeout(pillTimer);
    if (!action) pillTimer = setTimeout(()=> pill.classList.remove("show"), 4000);
  }
  function hidePill(){ pill.classList.remove("show"); }

  function netStatus(){
    if (navigator.onLine) { hidePill(); }
    else { showPill("you're offline — browsing the saved store"); }
  }
  window.addEventListener("offline", netStatus);
  window.addEventListener("online", ()=>{ showPill("back online"); });
  if (!navigator.onLine) netStatus();

  if (typeof window.openCheckout === "function"){
    const originalCheckout = window.openCheckout;
    window.openCheckout = function(){
      if (!navigator.onLine){
        showPill("you're offline — whatsapp checkout needs internet");
        return;
      }
      return originalCheckout.apply(this, arguments);
    };
  }

  if ("serviceWorker" in navigator){
    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", ()=>{
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
    window.addEventListener("load", ()=>{
      navigator.serviceWorker.register("service-worker.js").then(reg=>{
        function offerUpdate(worker){
          if (!worker) return;
          showPill("new version of the store — tap to refresh", ()=>{
            worker.postMessage("SKIP_WAITING");
          });
        }
        if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
        reg.addEventListener("updatefound", ()=>{
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener("statechange", ()=>{
            if (installing.state === "installed" && navigator.serviceWorker.controller){
              offerUpdate(reg.waiting || installing);
            }
          });
        });
      }).catch(()=>{ /* works without service worker */ });
    });
  }
})();

/* =====================================================
   SEOKY SPECIAL DAYS — CANVAS CELEBRATIONS + PREVIEW MODE
   Open index.html?special-test=1 to preview any celebration.
===================================================== */
(function seokySpecialDayEffects(){
  if (!document.body) return;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;
  const TIME_ZONE = 'Asia/Colombo';

  // Sri Lankan 2027 calendar entries. Lunar/religious dates can change with official announcements.
  const YEARLY_DATES = {
    '2027-01-15': { name:'Thai Pongal', theme:'pongal' },
    '2027-03-10': { name:'Eid al-Fitr', theme:'eid' },
    '2027-05-17': { name:'Eid al-Adha', theme:'eid' },
    '2027-05-19': { name:'Vesak', theme:'vesak' },
    '2027-05-20': { name:'Day after Vesak', theme:'vesak' },
    '2027-06-18': { name:'Poson', theme:'poson' },
    '2027-10-28': { name:'Deepavali', theme:'deepavali' },
  };

  const recurring = [
    { date:'01-01', name:'New Year', theme:'newyear' },
    { date:'02-14', name:"Valentine's Day", theme:'valentine' },
    { date:'10-31', name:'Halloween', theme:'halloween' },
    { date:'12-25', name:'Christmas', theme:'christmas' },
    { date:'01-14', name:'Thai Pongal', theme:'pongal' },
    { date:'02-04', name:'Sri Lanka Independence Day', theme:'independence' },
    { date:'04-13', name:'Sinhala & Tamil New Year', theme:'avurudu' },
    { date:'04-14', name:'Sinhala & Tamil New Year', theme:'avurudu' },
  ];

  const PALETTES = {
    newyear:['#ffe7a0','#fff8d8','#e6b84f'], valentine:['#ff8fb8','#ffd2e3','#e84d83'],
    halloween:['#ff9b54','#b58aff','#ffcf75'], christmas:['#e8f8ff','#9bd9ff','#ffe6a0'],
    pongal:['#ffd36e','#f4a64b','#fff0b2'], independence:['#f4d36e','#e8a84d','#fff1c2'],
    avurudu:['#ffcf70','#ff8c83','#ffe8a5'], vesak:['#ffe9a8','#fff8df','#f4c86a'],
    poson:['#e5f2ff','#fff5d0','#a9d8ff'], deepavali:['#ffcf70','#ff8e50','#fff0b0'],
    eid:['#bcebd4','#e4f7ff','#e5d2a0']
  };
  const TYPES = {
    newyear:['spark','star','confetti'], valentine:['heart','glow','petal'], halloween:['bat','ember','glow'],
    christmas:['snow','star','glow'], pongal:['petal','spark','confetti'], independence:['ribbon','star','spark'],
    avurudu:['petal','ribbon','spark'], vesak:['lantern','lotus','glow'], poson:['lantern','lotus','glow'],
    deepavali:['diya','spark','glow'], eid:['crescent','star','glow']
  };

  function sriLankaDate(){
    const parts = new Intl.DateTimeFormat('en-CA',{timeZone:TIME_ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const out={}; parts.forEach(p=>out[p.type]=p.value); return `${out.year}-${out.month}-${out.day}`;
  }
  const today=sriLankaDate();
  const automaticEvent=YEARLY_DATES[today]||recurring.find(e=>e.date===today.slice(5));
  const testMode=new URLSearchParams(location.search).get('special-test')==='1';
  let canvas=null,ctx=null,raf=0,particles=[],activeEvent=null,lastFrame=0,spawnClock=0;
  const isMobile=()=>matchMedia('(max-width: 700px)').matches;
  const rand=(a,b)=>a+Math.random()*(b-a);

  function stop(){
    if(canvas && canvas._seokyCleanup) canvas._seokyCleanup();
    if(raf) cancelAnimationFrame(raf); raf=0;
    if(canvas) canvas.remove(); canvas=null; ctx=null; particles=[];
    document.body.classList.remove('seoky-special-day-active');
    activeEvent=null;
  }
  function addParticle(initial){
    const theme=activeEvent.theme, types=TYPES[theme]||TYPES.newyear, palette=PALETTES[theme]||PALETTES.newyear;
    const type=types[Math.floor(Math.random()*types.length)];
    particles.push({x:rand(0,canvas.width),y:initial?rand(0,canvas.height):rand(-35,-8),
      vx:rand(-.22,.22),vy:rand(.22,.72),size:rand(type==='lantern'?9:3,type==='lantern'?15:8),
      alpha:rand(.28,.72),phase:rand(0,Math.PI*2),rot:rand(-.8,.8),spin:rand(-.008,.008),
      color:palette[Math.floor(Math.random()*palette.length)],type});
  }
  function pathHeart(c,x,y,s){c.beginPath();c.moveTo(x,y+s*.3);c.bezierCurveTo(x-s*1.2,y-s*.45,x-s*.55,y-s*1.05,x,y-s*.35);c.bezierCurveTo(x+s*.55,y-s*1.05,x+s*1.2,y-s*.45,x,y+s*.3);}
  function drawParticle(p,t){
    const c=ctx, pulse=.78+Math.sin(t*.0018+p.phase)*.22;
    c.save(); c.translate(p.x,p.y); c.rotate(p.rot); c.globalAlpha=p.alpha*pulse;
    c.fillStyle=p.color; c.strokeStyle=p.color; c.lineWidth=1.25;
    c.shadowColor=p.color; c.shadowBlur=p.type==='glow'||p.type==='lantern'||p.type==='diya'?17:8;
    const s=p.size;
    if(p.type==='heart'){pathHeart(c,0,0,s);c.fill();}
    else if(p.type==='petal'){c.beginPath();c.ellipse(0,0,s*.42,s,0,0,Math.PI*2);c.fill();}
    else if(p.type==='snow'){c.beginPath();for(let i=0;i<6;i++){c.rotate(Math.PI/3);c.moveTo(0,0);c.lineTo(0,-s);c.moveTo(0,-s*.55);c.lineTo(-s*.22,-s*.78);c.moveTo(0,-s*.55);c.lineTo(s*.22,-s*.78);}c.stroke();}
    else if(p.type==='star'||p.type==='spark'){c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?s*.22:s;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fill();}
    else if(p.type==='crescent'||p.type==='moon'){c.beginPath();c.arc(0,0,s*.72,-Math.PI*.72,Math.PI*.72);c.arc(s*.38,-s*.38,s*.72,Math.PI*.72,-Math.PI*.72,true);c.closePath();c.fill();}
    else if(p.type==='lantern'||p.type==='diya'){c.beginPath();c.roundRect(-s*.48,-s*.58,s*.96,s*1.16,s*.2);c.stroke();c.beginPath();c.moveTo(-s*.65,-s*.58);c.lineTo(s*.65,-s*.58);c.moveTo(0,-s*.58);c.lineTo(0,-s*1.05);c.stroke();c.beginPath();c.ellipse(0,-s*.1,s*.2,s*.34,0,0,Math.PI*2);c.fill();}
    else if(p.type==='lotus'){for(let i=0;i<5;i++){c.save();c.rotate((i-2)*.48);c.beginPath();c.ellipse(0,-s*.3,s*.25,s*.65,0,0,Math.PI*2);c.fill();c.restore();}}
    else if(p.type==='bat'){c.beginPath();c.moveTo(-s,-s*.1);c.lineTo(-s*.42,-s*.45);c.lineTo(-s*.25,-s*.05);c.lineTo(0,-s*.3);c.lineTo(s*.25,-s*.05);c.lineTo(s*.42,-s*.45);c.lineTo(s,s*.1);c.lineTo(s*.35,s*.22);c.lineTo(0,s*.08);c.lineTo(-s*.35,s*.22);c.closePath();c.fill();}
    else if(p.type==='ribbon'){c.beginPath();c.moveTo(-s,-s*.3);c.quadraticCurveTo(0,s*.9,s,-s*.3);c.stroke();}
    else if(p.type==='confetti'){c.fillRect(-s*.35,-s*.7,s*.7,s*1.4);}
    else if(p.type==='bubble'||p.type==='glow'){c.beginPath();c.arc(0,0,s*.55,0,Math.PI*2);if(p.type==='glow')c.fill();else c.stroke();}
    c.restore();
  }
  function frame(now){
    if(!canvas||!ctx||!activeEvent)return;
    if(now-lastFrame<30){raf=requestAnimationFrame(frame);return;} // cap near 30fps
    const dt=Math.min(2,(now-lastFrame||16)/16);lastFrame=now;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const max=isMobile()?17:30;
    spawnClock+=dt;
    if(spawnClock>(isMobile()?1.8:1.25)&&particles.length<max){addParticle(false);spawnClock=0;}
    particles.forEach(p=>{
      p.phase+=.012*dt;p.x+=p.vx*dt+Math.sin(p.phase)*.18*dt;p.y+=p.vy*dt;p.rot+=p.spin*dt;
      drawParticle(p,now);
    });
    particles=particles.filter(p=>p.y<canvas.height+30);
    raf=requestAnimationFrame(frame);
  }
  const WISHES = {
    newyear:{eyebrow:'A fresh beginning',title:'Happy New Year!',message:'May this year bring you fresh beginnings, beautiful moments and endless reasons to smile.'},
    valentine:{eyebrow:'A little more love',title:'Happy Valentine’s Day!',message:'Wishing you a day filled with love, kindness and the people who make your heart smile.'},
    halloween:{eyebrow:'A little spooky magic',title:'Happy Halloween!',message:'Hope your day is full of playful surprises, sweet moments and a little bit of magic.'},
    christmas:{eyebrow:'Season of joy',title:'Merry Christmas!',message:'May your days be warm, peaceful and filled with joy, love and lovely memories.'},
    pongal:{eyebrow:'A harvest of happiness',title:' இனிய தைப்பொங்கல் நல்வாழ்த்துகள்',message:'Wishing you abundance, gratitude, prosperity and a bright new season.'},
    independence:{eyebrow:'Pride • Unity • Freedom',title:'Happy Independence Day!',message:'May the spirit of freedom, unity and hope shine brightly in every heart.'},
    avurudu:{eyebrow:'සුබ නැකතකින් නව ඇරඹුමක්',title:'සුබ සිංහල හා දෙමළ අලුත් අවුරුද්දක්!',message:'සතුට, සාමය, සෞභාග්‍යය සහ ආදරය පිරි සුන්දර අලුත් අවුරුද්දක් වේවා!'},
    vesak:{eyebrow:'A season of light & compassion',title:'පින්බර වෙසක් මංගල්‍යයක් වේවා!',message:'ඔබේ දිවියට සැනසීම, කරුණාව සහ ප්‍රඥාවේ ආලෝකය උදාවේවා!'},
    poson:{eyebrow:'Light • Wisdom • Peace',title:'පින්බර පොසොන් පොහොය දිනයක් වේවා!',message:'මෙත් සිතින් පිරුණු, සාමය සහ සැනසීම උදාකරන පින්බර දිනයක් වේවා!'},
    deepavali:{eyebrow:'Let the light shine',title:'இனிய தீபாவளி நல்வாழ்த்துகள்!',message:'May the light of Deepavali bring happiness, hope, prosperity and peace to you and your loved ones.'},
    eid:{eyebrow:'Peace • Gratitude • Togetherness',title:'Eid Mubarak!',message:'May this blessed celebration bring peace, happiness and countless blessings to you and your family.'}
  };
  let wishTimer=0;
  function showWishPopup(event, force){
    if(!event)return;
    const copy=WISHES[event.theme]; if(!copy)return;
    const key='seoky-wish-'+event.theme+'-'+sriLankaDate();
    try{if(!force&&sessionStorage.getItem(key)==='1')return;}catch(e){}
    clearTimeout(wishTimer);
    const old=document.querySelector('.seoky-wish-backdrop'); if(old)old.remove();
    wishTimer=window.setTimeout(()=>{
      const backdrop=document.createElement('div');backdrop.className='seoky-wish-backdrop';
      backdrop.innerHTML='<section class="seoky-wish-card" role="dialog" aria-modal="true" aria-labelledby="seokyWishTitle"><span class="seoky-wish-orbit" aria-hidden="true"></span><button class="seoky-wish-close" type="button" aria-label="Close">×</button><div class="seoky-wish-mark" aria-hidden="true">✦</div><p class="seoky-wish-eyebrow"></p><h2 id="seokyWishTitle"></h2><p class="seoky-wish-message"></p><button class="seoky-wish-ok" type="button">Thank you</button></section>';
      backdrop.querySelector('.seoky-wish-eyebrow').textContent=copy.eyebrow;
      backdrop.querySelector('h2').textContent=copy.title;
      backdrop.querySelector('.seoky-wish-message').textContent=copy.message;
      const close=()=>{backdrop.classList.remove('is-visible');window.setTimeout(()=>backdrop.remove(),220);};
      backdrop.querySelector('.seoky-wish-close').addEventListener('click',close);
      backdrop.querySelector('.seoky-wish-ok').addEventListener('click',close);
      backdrop.addEventListener('click',e=>{if(e.target===backdrop)close();});
      document.addEventListener('keydown',function onKey(e){if(e.key==='Escape'){close();document.removeEventListener('keydown',onKey);}});
      document.body.appendChild(backdrop);
      requestAnimationFrame(()=>backdrop.classList.add('is-visible'));
      try{sessionStorage.setItem(key,'1');}catch(e){}
    },650);
  }

  function showEvent(event){
    stop(); if(!event)return;
    activeEvent=event;
    canvas=document.createElement('canvas');canvas.className='seoky-special-canvas seoky-theme-'+event.theme;canvas.setAttribute('aria-hidden','true');
    document.body.appendChild(canvas);ctx=canvas.getContext('2d',{alpha:true});
    document.body.classList.add('seoky-special-day-active');
    const resize=()=>{const dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px';ctx.setTransform(dpr,0,0,dpr,0,0);};
    resize();window.addEventListener('resize',resize,{passive:true});
    // Keep resize listener bounded to this active celebration.
    const observer=new ResizeObserver(resize);observer.observe(document.documentElement);
    const cleanup=()=>{window.removeEventListener('resize',resize);observer.disconnect();};
    canvas._seokyCleanup=cleanup;
    const count=isMobile()?11:19;for(let i=0;i<count;i++)addParticle(true);
    lastFrame=0;raf=requestAnimationFrame(frame);
    showWishPopup(event,testMode);
  }
  if(testMode){
    const panel=document.createElement('aside');panel.className='seoky-special-test';panel.setAttribute('aria-label','Special day effect preview');
    panel.innerHTML='<div class="seoky-special-test-title">✦ SEOKY Celebration Lab</div><select aria-label="Choose a special day"></select><div class="seoky-special-test-actions"><button type="button" data-preview>Preview effect</button><button type="button" data-auto>Today</button></div><div class="seoky-special-test-hint">Live preview · effects are date-aware · Sri Lanka time</div>';
    document.body.appendChild(panel);const select=panel.querySelector('select'),options=[];
    recurring.forEach((event,index)=>options.push({id:'r'+index,event}));
    Object.entries(YEARLY_DATES).forEach(([date,event])=>options.push({id:date,event}));
    options.forEach(({id,event})=>{const o=document.createElement('option');o.value=id;o.textContent=event.name;select.appendChild(o);});
    select.value='r0';
    panel.querySelector('[data-preview]').addEventListener('click',()=>{const item=options.find(x=>x.id===select.value);if(item)showEvent(item.event);});
    panel.querySelector('[data-auto]').addEventListener('click',()=>showEvent(automaticEvent));
    showEvent(options[0].event);
  }else if(automaticEvent){
    showEvent(automaticEvent);
    const watcher=setInterval(()=>{if(sriLankaDate()!==today){clearInterval(watcher);stop();}},60000);
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&raf){cancelAnimationFrame(raf);raf=0;}else if(!document.hidden&&activeEvent&&!raf){lastFrame=0;raf=requestAnimationFrame(frame);}});
    window.addEventListener('pagehide',()=>{clearInterval(watcher);stop();},{once:true});
  }
})();
