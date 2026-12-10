import { auth, db } from "./firebase-config.js";
import { products as starterProducts } from "./products.js";
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  collection, getDocs, doc, getDoc, setDoc, updateDoc, deleteDoc,
  serverTimestamp, writeBatch
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const $ = id => document.getElementById(id);
let isAdmin = false;
let cachedProducts = [];
const imagePaths = Array.from({ length: 25 }, (_, index) => `assets/products/bag-${String(index + 1).padStart(2, "0")}.webp`);
const say = (id, message) => { $(id).textContent = message; };

function fillImageOptions(select, includeHero = false) {
  select.innerHTML = "";
  if (includeHero) {
    const hero = document.createElement("option"); hero.value = "assets/products/hero-bag.webp"; hero.textContent = "Hero bag image"; select.append(hero);
  }
  imagePaths.forEach(path => { const option = document.createElement("option"); option.value = path; option.textContent = path.split("/").pop(); select.append(option); });
}
fillImageOptions($("productImage"));
fillImageOptions($("heroImageInput"), true);

$("loginBtn").onclick = async () => {
  try {
    say("loginMsg", "লগইন হচ্ছে...");
    await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value);
  } catch (error) { say("loginMsg", "লগইন করা যায়নি: " + error.message); }
};
$("logoutBtn").onclick = () => signOut(auth);

onAuthStateChanged(auth, async user => {
  isAdmin = false;
  if (!user) {
    $("loginBox").classList.remove("hidden"); $("dashboard").classList.add("hidden");
    $("logoutBtn").classList.add("hidden"); $("adminWho").textContent = "";
    return;
  }
  try {
    const adminSnapshot = await getDoc(doc(db, "admins", user.uid));
    if (!adminSnapshot.exists() || adminSnapshot.data().role !== "admin") throw new Error("এই অ্যাকাউন্ট Admin হিসেবে অনুমোদিত নয়।");
    isAdmin = true;
    $("loginBox").classList.add("hidden"); $("dashboard").classList.remove("hidden");
    $("logoutBtn").classList.remove("hidden"); $("adminWho").textContent = user.email || "Admin";
    await seedMissingProducts();
    await Promise.all([loadShopSettings(), loadProducts(), loadOrders()]);
  } catch (error) {
    say("loginMsg", error.message);
    if (!isAdmin) await signOut(auth);
  }
});

async function seedMissingProducts() {
  const snapshot = await getDocs(collection(db, "products"));
  const existing = new Set(snapshot.docs.map(item => item.id));
  const missing = starterProducts.filter(product => !existing.has(product.id));
  if (!missing.length) return;
  const batch = writeBatch(db);
  missing.forEach(product => batch.set(doc(db, "products", product.id), product));
  await batch.commit();
}

async function loadShopSettings() {
  const snapshot = await getDoc(doc(db, "settings", "shop"));
  const data = snapshot.exists() ? snapshot.data() : {};
  $("shopNameInput").value = data.shopName || "INFINITY SHOP";
  $("taglineInput").value = data.tagline || "আপনার পছন্দ, আমাদের যত্ন।";
  $("noticeInput").value = data.notice || "";
  $("heroTitleInput").value = data.heroTitle || "আপনার প্রতিদিনের সঙ্গী, পছন্দের ব্যাগ";
  $("heroDescriptionInput").value = data.heroDescription || "প্রতিদিনের ব্যবহারের জন্য সুন্দর, সহজ ও প্রয়োজনীয় ব্যাগ বেছে নিন Infinity Shop থেকে।";
  $("heroImageInput").value = data.heroImage || "assets/products/hero-bag.webp";
}

$("saveSettingsBtn").onclick = async () => {
  if (!isAdmin) return;
  const button = $("saveSettingsBtn"); button.disabled = true; say("settingsMsg", "সেভ হচ্ছে...");
  try {
    await setDoc(doc(db, "settings", "shop"), {
      shopName: $("shopNameInput").value.trim() || "INFINITY SHOP",
      tagline: $("taglineInput").value.trim(), notice: $("noticeInput").value.trim(),
      heroTitle: $("heroTitleInput").value.trim(), heroDescription: $("heroDescriptionInput").value.trim(),
      heroImage: $("heroImageInput").value, updatedAt: serverTimestamp(), updatedBy: auth.currentUser.uid
    }, { merge: true });
    say("settingsMsg", "সফলভাবে সেভ হয়েছে। কাস্টমার সাইট রিফ্রেশ করলে পরিবর্তন দেখাবে।");
  } catch (error) { say("settingsMsg", "সেভ হয়নি: " + error.message); }
  finally { button.disabled = false; }
};

async function loadProducts() {
  const snapshot = await getDocs(collection(db, "products"));
  cachedProducts = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
  cachedProducts.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  $("productCount").textContent = `${cachedProducts.length}টি পণ্য`;
  const root = $("productsAdminList"); root.innerHTML = "";
  if (!cachedProducts.length) { root.textContent = "এখনো কোনো পণ্য নেই।"; return; }
  cachedProducts.forEach(product => {
    const card = document.createElement("article"); card.className = "admin-product-row";
    const image = document.createElement("img"); image.src = product.image || ""; image.alt = product.name || "Product";
    image.onerror = () => { image.style.visibility = "hidden"; };
    const details = document.createElement("div"); details.className = "admin-product-details";
    const name = document.createElement("b"); name.textContent = product.name || "নামহীন পণ্য";
    const meta = document.createElement("p"); meta.textContent = `${Number(product.price || 0).toLocaleString("en-US")} টাকা · ${product.active === false ? "লুকানো" : "সক্রিয়"}`;
    const path = document.createElement("small"); path.textContent = product.image || "ছবির পাথ দেওয়া নেই";
    details.append(name, meta, path);
    const actions = document.createElement("div"); actions.className = "admin-row-actions";
    const edit = document.createElement("button"); edit.className = "secondary-btn"; edit.textContent = "এডিট"; edit.onclick = () => editProduct(product);
    const remove = document.createElement("button"); remove.className = "danger-btn"; remove.textContent = "ডিলিট"; remove.onclick = () => removeProduct(product);
    actions.append(edit, remove); card.append(image, details, actions); root.append(card);
  });
}

function editProduct(product) {
  $("productId").value = product.id;
  $("productName").value = product.name || "";
  $("productPrice").value = Number(product.price || 0);
  $("productDescription").value = product.description || "";
  $("productActive").value = product.active === false ? "false" : "true";
  if (![...$("productImage").options].some(option => option.value === product.image)) {
    const custom = document.createElement("option"); custom.value = product.image || ""; custom.textContent = product.image || "Custom image"; $("productImage").append(custom);
  }
  $("productImage").value = product.image || imagePaths[0];
  $("saveProductBtn").textContent = "পরিবর্তন সেভ করুন";
  say("productMsg", `এডিট করছেন: ${product.name}`);
  $("productManager").scrollIntoView({ behavior: "smooth" });
}
function clearProductForm() {
  $("productForm").reset(); $("productId").value = ""; $("productImage").value = imagePaths[0];
  $("saveProductBtn").textContent = "পণ্য সেভ করুন"; say("productMsg", "");
}
$("clearProductBtn").onclick = clearProductForm;

$("productForm").addEventListener("submit", async event => {
  event.preventDefault(); if (!isAdmin) return;
  const name = $("productName").value.trim(); const price = Number($("productPrice").value);
  if (!name || !Number.isFinite(price) || price < 0) return say("productMsg", "পণ্যের নাম ও সঠিক দাম দিন।");
  const id = $("productId").value || `bag-${Date.now()}`;
  const data = { name, price, image: $("productImage").value, description: $("productDescription").value.trim(), active: $("productActive").value === "true", updatedAt: serverTimestamp() };
  const button = $("saveProductBtn"); button.disabled = true;
  try {
    await setDoc(doc(db, "products", id), data, { merge: true });
    say("productMsg", "পণ্য সফলভাবে সেভ হয়েছে।"); clearProductForm(); await loadProducts();
  } catch (error) { say("productMsg", "পণ্য সেভ হয়নি: " + error.message); }
  finally { button.disabled = false; }
});

async function removeProduct(product) {
  if (!isAdmin || !confirm(`“${product.name}” পণ্যটি ডিলিট করবেন?`)) return;
  try { await deleteDoc(doc(db, "products", product.id)); await loadProducts(); }
  catch (error) { alert("ডিলিট করা যায়নি: " + error.message); }
}

async function loadOrders() {
  if (!isAdmin) return;
  const root = $("orders"); root.textContent = "অর্ডার লোড হচ্ছে...";
  try {
    const snapshot = await getDocs(collection(db, "orders"));
    const orders = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
    orders.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    root.innerHTML = "";
    if (!orders.length) { root.textContent = "এখনো কোনো অর্ডার আসেনি।"; return; }
    orders.forEach(order => {
      const card = document.createElement("article"); card.className = "admin-order-card";
      const heading = document.createElement("div"); heading.className = "admin-order-heading";
      const title = document.createElement("b"); title.textContent = `${order.productName || "পণ্য"} × ${order.quantity || 1}`;
      const status = document.createElement("span"); status.className = `order-status ${String(order.status || "Pending").toLowerCase()}`; status.textContent = order.status || "Pending";
      heading.append(title, status);
      const info = document.createElement("p"); info.textContent = `ক্রেতা: ${order.customerName || "—"} · ফোন: ${order.phone || "—"}`;
      const address = document.createElement("p"); address.textContent = `ঠিকানা: ${order.address || "—"}`;
      const total = document.createElement("p"); total.className = "admin-order-total"; total.textContent = `মোট: ${Number(order.total || 0).toLocaleString("en-US")} টাকা`;
      const id = document.createElement("small"); id.textContent = `Order ID: ${order.id}`;
      card.append(heading, info, address, total);
      if (order.pickupAddress) { const pickup = document.createElement("p"); pickup.textContent = `পিকআপ: ${order.pickupAddress} · যোগাযোগ: ${order.pickupContact || "—"}`; card.append(pickup); }
      card.append(id);
      if (order.status === "Pending") {
        const actions = document.createElement("div"); actions.className = "admin-row-actions order-actions";
        const confirmButton = document.createElement("button"); confirmButton.className = "primary-btn"; confirmButton.textContent = "কনফার্ম করুন";
        confirmButton.onclick = async () => {
          const pickupAddress = prompt("এই অর্ডারের পিকআপ ঠিকানা লিখুন:"); if (!pickupAddress?.trim()) return;
          const pickupContact = prompt("পিকআপ যোগাযোগের নাম ও ফোন নম্বর লিখুন:"); if (!pickupContact?.trim()) return;
          try { await updateDoc(doc(db, "orders", order.id), { status: "Confirmed", pickupAddress: pickupAddress.trim(), pickupContact: pickupContact.trim(), confirmedAt: serverTimestamp() }); await loadOrders(); }
          catch (error) { alert("কনফার্ম করা যায়নি: " + error.message); }
        };
        const cancelButton = document.createElement("button"); cancelButton.className = "danger-btn"; cancelButton.textContent = "বাতিল";
        cancelButton.onclick = async () => {
          if (!confirm("এই অর্ডারটি বাতিল করবেন?")) return;
          try { await updateDoc(doc(db, "orders", order.id), { status: "Cancelled", cancelledAt: serverTimestamp() }); await loadOrders(); }
          catch (error) { alert("বাতিল করা যায়নি: " + error.message); }
        };
        actions.append(confirmButton, cancelButton); card.append(actions);
      }
      root.append(card);
    });
  } catch (error) { root.textContent = "অর্ডার লোড করা যায়নি: " + error.message; }
}

$("refreshBtn").onclick = async () => {
  try { await Promise.all([loadShopSettings(), loadProducts(), loadOrders()]); }
  catch (error) { alert("রিফ্রেশ করা যায়নি: " + error.message); }
};
