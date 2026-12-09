
import { auth, db } from "./firebase-config.js";

import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
  collection,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const $ = id => document.getElementById(id);

let isAdmin = false;

const showMessage = message => {
  const box = $("loginMsg");
  if (box) box.textContent = message;
};

// LOGIN
$("loginBtn").onclick = async () => {
  try {
    showMessage("লগইন হচ্ছে...");
    await signInWithEmailAndPassword(
      auth,
      $("email").value.trim(),
      $("password").value
    );
  } catch (error) {
    showMessage("Login Error: " + error.message);
  }
};

// LOGOUT
$("logoutBtn").onclick = () => signOut(auth);

// AUTH CHECK
onAuthStateChanged(auth, async user => {
  isAdmin = false;

  if (!user) {
    $("loginBox").classList.remove("hidden");
    $("dashboard").classList.add("hidden");
    $("logoutBtn").classList.add("hidden");
    $("adminWho").textContent = "";
    return;
  }

  try {
    const adminDoc = await getDoc(
      doc(db, "admins", user.uid)
    );

    if (!adminDoc.exists()) {
      throw new Error("এই অ্যাকাউন্ট Admin হিসেবে অনুমোদিত নয়।");
    }

    isAdmin = true;

    $("loginBox").classList.add("hidden");
    $("dashboard").classList.remove("hidden");
    $("logoutBtn").classList.remove("hidden");
    $("adminWho").textContent = user.email;

    // Orders container নিশ্চিত করা
    let ordersBox = $("orders");

    if (!ordersBox) {
      ordersBox = document.createElement("div");
      ordersBox.id = "orders";
      $("dashboard").appendChild(ordersBox);
    }

    await loadOrders();

  } catch (error) {
    showMessage(error.message);

    if (!adminDocError(error)) {
      console.error(error);
    }

    if (!isAdmin) await signOut(auth);
  }
});

function adminDocError(error) {
  return error.message.includes("অনুমোদিত নয়");
}

// REFRESH
$("refreshBtn").onclick = loadOrders;

// LOAD ORDERS
async function loadOrders() {
  if (!isAdmin) return;

  const root = $("orders");

  if (!root) {
    console.error("Orders container missing");
    return;
  }

  root.textContent = "অর্ডার লোড হচ্ছে...";

  try {
    const snap = await getDocs(collection(db, "orders"));

    root.innerHTML = "";

    if (snap.empty) {
      root.textContent = "এখনো কোনো অর্ডার আসেনি।";
      return;
    }

    const orders = [];

    snap.forEach(item => {
      orders.push({
        id: item.id,
        ...item.data()
      });
    });

    orders.sort(
      (a, b) =>
        (b.createdAt?.seconds || 0) -
        (a.createdAt?.seconds || 0)
    );

    orders.forEach(order => {
      const el = document.createElement("div");
      el.className = "order";

      const title = document.createElement("h3");
      title.textContent =
        (order.productName || "পণ্য") +
        " × " + (order.quantity || 1) +
        " — " + (order.total || 0) + " টাকা";

      const info = document.createElement("p");
      info.textContent =
        "ক্রেতা: " + (order.customerName || "") +
        " | ফোন: " + (order.phone || "") +
        " | ঠিকানা: " + (order.address || "");

      const status = document.createElement("p");
      status.textContent = "অবস্থা: " + (order.status || "Pending");

      const id = document.createElement("small");
      id.textContent = "Order ID: " + order.id;

      el.append(title, info, status, id);

      if (order.pickupAddress) {
        const pickup = document.createElement("p");
        pickup.textContent =
          "Pickup: " + order.pickupAddress +
          " | Contact: " + (order.pickupContact || "");
        el.appendChild(pickup);
      }

      if (order.status === "Pending") {
        const confirm = document.createElement("button");
        confirm.textContent = "Confirm";

        confirm.onclick = async () => {
          const address = prompt("Pickup Address লিখুন:");
          if (!address) return;

          const contact = prompt("Pickup Contact Name ও Phone লিখুন:");
          if (!contact) return;

          try {
            await updateDoc(doc(db, "orders", order.id), {
              status: "Confirmed",
              pickupAddress: address,
              pickupContact: contact,
              confirmedAt: serverTimestamp()
            });

            await loadOrders();
          } catch (e) {
            alert("Update Error: " + e.message);
          }
        };

        const cancel = document.createElement("button");
        cancel.textContent = "Cancel";
        cancel.className = "light";

        cancel.onclick = async () => {
          if (!confirm("অর্ডার বাতিল করবেন?")) return;

          try {
            await updateDoc(doc(db, "orders", order.id), {
              status: "Cancelled",
              cancelledAt: serverTimestamp()
            });

            await loadOrders();
          } catch (e) {
            alert("Update Error: " + e.message);
          }
        };

        el.append(confirm, cancel);
      }

      root.appendChild(el);
    });

  } catch (error) {
    root.textContent = "অর্ডার লোড করতে সমস্যা: " + error.message;
  }
}
