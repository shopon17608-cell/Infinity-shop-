import { auth, db } from "./firebase-config.js";
import { products as starterProducts } from "./products.js";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  onAuthStateChanged, signOut, deleteUser, EmailAuthProvider,
  reauthenticateWithCredential
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  collection, addDoc, getDocs, query, where, serverTimestamp,
  doc, getDoc
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const $ = id => document.getElementById(id);
let user = null;
let selectedProduct = null;
let shopSettings = {};
const money = n => Number(n || 0).toLocaleString("en-US") + " টাকা";
const say = text => { $("authMsg").textContent = text; };

const themeColors = [
  ["#f5f7fb","#ffffff"],["#eaf2ff","#ffffff"],["#eefaf4","#ffffff"],["#f4f0ff","#ffffff"],["#fff5ed","#ffffff"],
  ["#e7f4ff","#f8fbff"],["#eff5f0","#ffffff"],["#f7f1eb","#ffffff"],["#eaf0f7","#ffffff"],["#f5f5f5","#ffffff"],
  ["#e0edff","#f8fbff"],["#dcfce7","#ffffff"],["#e0f2fe","#ffffff"],["#f0fdf4","#f7fff9"],["#f1f5f9","#ffffff"],
  ["#e5e7eb","#f9fafb"],["#dbeafe","#eff6ff"],["#d1fae5","#ecfdf5"],["#f0f9ff","#ffffff"],["#faf5ff","#ffffff"],
  ["#e2e8f0","#f8fafc"],["#fef3c7","#ffffff"],["#fce7f3","#ffffff"],["#dbeafe","#ecfdf5"],["#e5e7eb","#eaf2ff"]
];
function applyTheme(colors) {
  if (!Array.isArray(colors) || colors.length !== 2) return;
  document.body.style.background = colors[0];
  localStorage.setItem("infinityTheme", JSON.stringify(colors));
}
try { const saved = JSON.parse(localStorage.getItem("infinityTheme")); if (saved) applyTheme(saved); } catch {}

const themeGrid = $("themeGrid");
if (themeGrid) themeColors.forEach((colors, index) => {
  const button = document.createElement("button");
  button.className = "theme-swatch";
  button.title = `থিম ${index + 1}`;
  button.style.background = `linear-gradient(135deg,${colors[0]},${colors[1]})`;
  button.addEventListener("click", () => {
    applyTheme(colors);
    document.querySelectorAll(".theme-swatch").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
  });
  themeGrid.append(button);
});

function openModal(id) { $(id)?.classList.add("show"); }
function closeModal(id) { $(id)?.classList.remove("show"); }
document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => closeModal(button.dataset.close)));
document.querySelectorAll(".modal").forEach(modal => modal.addEventListener("click", event => { if (event.target === modal) modal.classList.remove("show"); }));
$("profileBtn").onclick = () => openModal("profileModal");
$("menuProfile").onclick = () => { $("mainMenu").classList.remove("open"); openModal("profileModal"); };
$("menuSettings").onclick = () => { $("mainMenu").classList.remove("open"); openModal("settingsModal"); };
$("menuOrders").onclick = () => { $("mainMenu").classList.remove("open"); $("my-orders").scrollIntoView({ behavior: "smooth" }); };
$("menuBtn").onclick = () => $("mainMenu").classList.toggle("open");
document.addEventListener("click", event => { if (!event.target.closest(".menu-wrap")) $("mainMenu").classList.remove("open"); });

async function loadShopSettings() {
  try {
    const snapshot = await getDoc(doc(db, "settings", "shop"));
    if (snapshot.exists()) shopSettings = snapshot.data();
  } catch (error) { console.warn("Shop settings could not be loaded:", error); }
  const settings = {
    shopName: "INFINITY SHOP",
    tagline: "আপনার পছন্দ, আমাদের যত্ন।",
    notice: "",
    heroTitle: "আপনার প্রতিদিনের সঙ্গী, পছন্দের ব্যাগ",
    heroDescription: "প্রতিদিনের ব্যবহারের জন্য সুন্দর, সহজ ও প্রয়োজনীয় ব্যাগ বেছে নিন Infinity Shop থেকে।",
    heroImage: "assets/products/hero-bag.webp",
    ...shopSettings
  };
  document.title = settings.shopName;
  $("shopName").textContent = settings.shopName;
  $("footerShopName").textContent = settings.shopName;
  $("footerTagline").textContent = settings.tagline;
  $("heroTitle").textContent = settings.heroTitle;
  $("heroDescription").textContent = settings.heroDescription;
  $("heroImage").src = settings.heroImage;
  $("heroImage").onerror = () => { $("heroImage").style.visibility = "hidden"; };
  if (settings.notice.trim()) {
    $("noticeText").textContent = settings.notice;
    $("noticeBar").classList.remove("hidden");
  } else {
    $("noticeBar").classList.add("hidden");
  }
}

async function loadProducts() {
  const root = $("products");
  root.innerHTML = '<p class="muted">প্রোডাক্ট লোড হচ্ছে...</p>';
  let list = [];
  try {
    const snapshot = await getDocs(collection(db, "products"));
    snapshot.forEach(item => list.push({ id: item.id, ...item.data() }));
  } catch (error) { console.warn("Firestore products read:", error); }
  if (!list.length) list = starterProducts;
  list = list.filter(product => product.active !== false);
  root.innerHTML = "";
  if (!list.length) { root.innerHTML = '<p class="muted">এখনো কোনো পণ্য যোগ করা হয়নি।</p>'; return; }
  list.forEach(product => {
    const card = document.createElement("article"); card.className = "product-card";
    const image = document.createElement("img"); image.src = product.image || "assets/products/bag-01.webp"; image.alt = product.name || "Bag"; image.loading = "lazy";
    image.onerror = () => { image.onerror = null; const placeholder = document.createElement("div"); placeholder.className = "no-photo"; placeholder.textContent = "ছবি পাওয়া যায়নি"; image.replaceWith(placeholder); };
    const info = document.createElement("div"); info.className = "product-info";
    const name = document.createElement("h3"); name.textContent = product.name || "নামহীন পণ্য";
    const description = document.createElement("p"); description.textContent = product.description || "";
    const price = document.createElement("div"); price.className = "price"; price.textContent = money(product.price);
    const button = document.createElement("button"); button.className = "order-btn"; button.textContent = "অর্ডার করুন"; button.addEventListener("click", () => placeOrder(product));
    info.append(name, description, price, button); card.append(image, info); root.append(card);
  });
}

$("registerBtn").onclick = async () => {
  const email = $("email").value.trim(); const password = $("password").value;
  if (!email || password.length < 6) return say("সঠিক ইমেইল ও কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।");
  try { await createUserWithEmailAndPassword(auth, email, password); say("অ্যাকাউন্ট তৈরি হয়েছে।"); }
  catch (error) { say(error.message); }
};
$("loginBtn").onclick = async () => {
  try { await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value); }
  catch (error) { say(error.message); }
};
async function logout() { try { await signOut(auth); } catch (error) { alert("লগআউট করা যায়নি: " + error.message); } }
$("menuLogout").onclick = logout;
$("settingsLogout").onclick = logout;
$("menuDelete").onclick = deleteAccount;
$("settingsDelete").onclick = deleteAccount;
async function deleteAccount() {
  if (!auth.currentUser) return alert("আগে লগইন করুন।");
  if (!confirm("আপনি কি নিশ্চিতভাবে অ্যাকাউন্ট ডিলিট করতে চান? এই কাজটি ফেরানো যাবে না।")) return;
  const password = prompt("নিরাপত্তার জন্য আপনার অ্যাকাউন্টের পাসওয়ার্ড দিন:");
  if (password === null) return;
  try {
    const credential = EmailAuthProvider.credential(auth.currentUser.email, password);
    await reauthenticateWithCredential(auth.currentUser, credential);
    await deleteUser(auth.currentUser);
    closeModal("settingsModal"); alert("আপনার অ্যাকাউন্ট ডিলিট হয়েছে।");
  } catch (error) { alert("অ্যাকাউন্ট ডিলিট করা যায়নি: " + error.message); }
}

onAuthStateChanged(auth, async currentUser => {
  user = currentUser;
  $("auth").classList.toggle("hidden", !!currentUser);
  $("who").textContent = currentUser ? currentUser.email : "";
  $("my-orders").classList.toggle("hidden", !currentUser);
  $("menuLogout").classList.toggle("hidden", !currentUser);
  $("menuDelete").classList.toggle("hidden", !currentUser);
  $("profileEmail").textContent = currentUser ? currentUser.email : "লগইন করা নেই";
  $("profileUid").textContent = currentUser ? currentUser.uid : "—";
  if (currentUser) await loadOrders();
});

function updateOrderTotal() {
  const quantity = Math.max(1, Number($("orderQuantity").value) || 1);
  $("orderTotal").textContent = money((Number(selectedProduct?.price) || 0) * quantity);
}
function placeOrder(product) {
  if (!user) { $("auth").scrollIntoView({ behavior: "smooth" }); say("অর্ডার করতে আগে লগইন করুন।"); return; }
  selectedProduct = product;
  $("orderProductId").value = product.id || "";
  $("orderProductName").textContent = product.name || "পণ্য";
  $("orderUnitPrice").textContent = "প্রতি পিস: " + money(product.price);
  $("orderCustomerName").value = ""; $("orderPhone").value = ""; $("orderAddress").value = "";
  $("orderQuantity").value = "1"; $("orderFormMsg").textContent = "";
  updateOrderTotal(); openModal("orderModal");
}
$("orderQuantity").addEventListener("input", updateOrderTotal);
$("orderForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!user || !selectedProduct) { $("orderFormMsg").textContent = "অর্ডার করতে আবার লগইন করুন।"; return; }
  const customerName = $("orderCustomerName").value.trim();
  const phone = $("orderPhone").value.trim();
  const address = $("orderAddress").value.trim();
  const quantity = Number($("orderQuantity").value);
  if (!customerName || !phone || !address || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    $("orderFormMsg").textContent = "সব তথ্য সঠিকভাবে পূরণ করুন।"; return;
  }
  const unitPrice = Number(selectedProduct.price) || 0;
  const button = $("submitOrderBtn"); button.disabled = true; button.textContent = "জমা হচ্ছে...";
  try {
    const reference = await addDoc(collection(db, "orders"), {
      customerUid: user.uid, customerEmail: user.email, customerName, phone, address,
      productId: selectedProduct.id || "", productName: selectedProduct.name || "",
      unitPrice, quantity, total: unitPrice * quantity, status: "Pending", createdAt: serverTimestamp()
    });
    closeModal("orderModal"); alert("আপনার অর্ডার জমা হয়েছে। Order ID: " + reference.id); await loadOrders();
  } catch (error) { $("orderFormMsg").textContent = "অর্ডার জমা হয়নি: " + error.message; }
  finally { button.disabled = false; button.textContent = "অর্ডার জমা দিন"; }
});

async function loadOrders() {
  if (!user) return;
  const root = $("ordersList"); root.textContent = "লোড হচ্ছে...";
  try {
    const result = await getDocs(query(collection(db, "orders"), where("customerUid", "==", user.uid)));
    root.innerHTML = "";
    if (result.empty) { root.textContent = "এখনো কোনো অর্ডার নেই।"; return; }
    const orders = []; result.forEach(item => orders.push({ id: item.id, ...item.data() }));
    orders.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    orders.forEach(order => {
      const element = document.createElement("div"); element.className = "order";
      const title = document.createElement("b"); title.textContent = `${order.productName || "পণ্য"} × ${order.quantity || 1}`;
      const total = document.createElement("p"); total.textContent = "মোট: " + money(order.total);
      const status = document.createElement("p"); status.className = "status"; status.textContent = "অবস্থা: " + (order.status || "Pending");
      const id = document.createElement("small"); id.textContent = "Order ID: " + order.id;
      element.append(title, total, status, id); root.append(element);
    });
  } catch (error) { root.textContent = "অর্ডার লোড হয়নি: " + error.message; }
}

await Promise.all([loadShopSettings(), loadProducts()]);
