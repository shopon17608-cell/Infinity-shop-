import {auth,db} from "./firebase-config.js";
import {products as starterProducts} from "./products.js";
import {createUserWithEmailAndPassword,signInWithEmailAndPassword,onAuthStateChanged,signOut,deleteUser,EmailAuthProvider,reauthenticateWithCredential} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {collection,addDoc,getDocs,query,where,serverTimestamp,orderBy} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const $=id=>document.getElementById(id);
let user=null;
const money=n=>Number(n||0).toLocaleString("en-US")+" টাকা";
const say=t=>{ $("authMsg").textContent=t; };

const themeColors=[
["#f5f7fb","#ffffff"],["#eaf2ff","#ffffff"],["#eefaf4","#ffffff"],["#f4f0ff","#ffffff"],["#fff5ed","#ffffff"],
["#e7f4ff","#f8fbff"],["#eff5f0","#ffffff"],["#f7f1eb","#ffffff"],["#eaf0f7","#ffffff"],["#f5f5f5","#ffffff"],
["#e0edff","#f8fbff"],["#dcfce7","#ffffff"],["#e0f2fe","#ffffff"],["#f0fdf4","#f7fff9"],["#f1f5f9","#ffffff"],
["#e5e7eb","#f9fafb"],["#dbeafe","#eff6ff"],["#d1fae5","#ecfdf5"],["#f0f9ff","#ffffff"],["#faf5ff","#ffffff"],
["#e2e8f0","#f8fafc"],["#fef3c7","#ffffff"],["#fce7f3","#ffffff"],["#dbeafe","#ecfdf5"],["#e5e7eb","#eaf2ff"]
];

function applyTheme(colors){
  if(!Array.isArray(colors)||colors.length!==2)return;
  document.body.style.background=colors[0];
  localStorage.setItem("infinityTheme",JSON.stringify(colors));
}
try{applyTheme(JSON.parse(localStorage.getItem("infinityTheme")));}catch{}

const themeGrid=$("themeGrid");
themeColors.forEach((colors,i)=>{
  const b=document.createElement("button");
  b.className="theme-swatch";b.title=`থিম ${i+1}`;
  b.style.background=`linear-gradient(135deg,${colors[0]},${colors[1]})`;
  b.onclick=()=>{applyTheme(colors);document.querySelectorAll(".theme-swatch").forEach(x=>x.classList.remove("active"));b.classList.add("active");};
  themeGrid.append(b);
});

function openModal(id){$(id).classList.add("show");}
function closeModal(id){$(id).classList.remove("show");}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
$("profileBtn").onclick=()=>openModal("profileModal");
$("menuProfile").onclick=()=>{ $("mainMenu").classList.remove("open");openModal("profileModal"); };
$("menuSettings").onclick=()=>{ $("mainMenu").classList.remove("open");openModal("settingsModal"); };
$("menuOrders").onclick=()=>{ $("mainMenu").classList.remove("open");$("my-orders").scrollIntoView({behavior:"smooth"}); };
$("menuBtn").onclick=()=> $("mainMenu").classList.toggle("open");
document.addEventListener("click",e=>{if(!e.target.closest(".menu-wrap"))$("mainMenu").classList.remove("open");});
document.querySelectorAll(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)m.classList.remove("show");}));

async function loadProducts(){
  const root=$("products");root.innerHTML="";
  let list=[];
  try{
    const snap=await getDocs(collection(db,"products"));
    if(!snap.empty)snap.forEach(d=>list.push({id:d.id,...d.data()}));
  }catch(e){console.warn("Firestore products read:",e);}
  if(!list.length)list=starterProducts.filter(p=>p.active!==false);
  if(!list.length){root.innerHTML='<p class="muted">এখনো কোনো পণ্য যোগ করা হয়নি। Admin Panel থেকে পণ্য যোগ করুন।</p>';return;}
  list.filter(p=>p.active!==false).forEach(p=>{
    const card=document.createElement("article");card.className="product-card";
    const img=document.createElement("img");img.src=p.image||"assets/products/placeholder.jpg";img.alt=p.name||"Bag";
    img.onerror=()=>{
      img.onerror=null;
      const placeholder=document.createElement("div");placeholder.className="no-photo";placeholder.textContent="NO PHOTO FOUND";
      img.replaceWith(placeholder);
    };
    const info=document.createElement("div");info.className="product-info";
    const h=document.createElement("h3");h.textContent=p.name||"নামহীন পণ্য";
    const desc=document.createElement("p");desc.textContent=p.description||"";
    const price=document.createElement("div");price.className="price";price.textContent=money(p.price);
    const btn=document.createElement("button");btn.className="order-btn";btn.textContent="অর্ডার করুন";btn.onclick=()=>placeOrder(p);
    info.append(h,desc,price,btn);card.append(img,info);root.append(card);
  });
}

$("registerBtn").onclick=async()=>{
  const email=$("email").value.trim(),password=$("password").value;
  if(!email||password.length<6)return say("সঠিক ইমেইল ও কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।");
  try{await createUserWithEmailAndPassword(auth,email,password);say("অ্যাকাউন্ট তৈরি হয়েছে।");}
  catch(e){say(e.message);}
};
$("loginBtn").onclick=async()=>{
  try{await signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value);}
  catch(e){say(e.message);}
};
async function logout(){try{await signOut(auth);}catch(e){alert("লগআউট করা যায়নি: "+e.message);}}
$("menuLogout").onclick=logout;
$("settingsLogout").onclick=logout;

$("menuDelete").onclick=deleteAccount;
$("settingsDelete").onclick=deleteAccount;
async function deleteAccount(){
  if(!auth.currentUser){alert("আগে লগইন করুন।");return;}
  const ok=confirm("আপনি কি নিশ্চিতভাবে অ্যাকাউন্ট ডিলিট করতে চান? এই কাজটি ফেরানো যাবে না।");
  if(!ok)return;
  const password=prompt("নিরাপত্তার জন্য আপনার অ্যাকাউন্টের পাসওয়ার্ড দিন:");
  if(password===null)return;
  try{
    const credential=EmailAuthProvider.credential(auth.currentUser.email,password);
    await reauthenticateWithCredential(auth.currentUser,credential);
    await deleteUser(auth.currentUser);
    closeModal("settingsModal");alert("আপনার অ্যাকাউন্ট ডিলিট হয়েছে।");
  }catch(e){alert("অ্যাকাউন্ট ডিলিট করা যায়নি: "+e.message);}
}

onAuthStateChanged(auth,async u=>{
  user=u;
  $("auth").classList.toggle("hidden",!!u);
  $("who").textContent=u?u.email:"";
  $("my-orders").classList.toggle("hidden",!u);
  $("menuLogout").classList.toggle("hidden",!u);
  $("menuDelete").classList.toggle("hidden",!u);
  $("profileEmail").textContent=u?u.email:"লগইন করা নেই";
  $("profileUid").textContent=u?u.uid:"—";
  if(u)await loadOrders();
});
let selectedProduct=null;
function updateOrderTotal(){
  const qty=Math.max(1,Number($("orderQuantity").value)||1);
  const unit=Number(selectedProduct?.price)||0;
  $("orderTotal").textContent=money(unit*qty);
}
async function placeOrder(p){
  if(!user){$("auth").scrollIntoView({behavior:"smooth"});say("অর্ডার করতে আগে লগইন করুন।");return;}
  selectedProduct=p;
  $("orderProductId").value=p.id||"";
  $("orderProductName").textContent=p.name||"পণ্য";
  $("orderUnitPrice").textContent="প্রতি পিস: "+money(p.price);
  $("orderCustomerName").value="";$("orderPhone").value="";$("orderAddress").value="";
  $("orderQuantity").value="1";$("orderFormMsg").textContent="";
  updateOrderTotal();openModal("orderModal");
}
$("orderQuantity").addEventListener("input",updateOrderTotal);
$("orderForm").addEventListener("submit",async e=>{
  e.preventDefault();
  if(!user||!selectedProduct){$("orderFormMsg").textContent="অর্ডার করতে আবার লগইন করুন।";return;}
  const customerName=$("orderCustomerName").value.trim();
  const phone=$("orderPhone").value.trim();
  const address=$("orderAddress").value.trim();
  const quantity=Number($("orderQuantity").value);
  if(!customerName||!phone||!address||!Number.isInteger(quantity)||quantity<1){$("orderFormMsg").textContent="সব বাধ্যতামূলক তথ্য সঠিকভাবে পূরণ করুন।";return;}
  const unitPrice=Number(selectedProduct.price)||0;
  const btn=$("submitOrderBtn");btn.disabled=true;btn.textContent="জমা হচ্ছে...";
  try{
    const ref=await addDoc(collection(db,"orders"),{
      customerUid:user.uid,customerEmail:user.email,customerName,phone,address,
      productId:selectedProduct.id||"",productName:selectedProduct.name||"",unitPrice,quantity,total:unitPrice*quantity,
      status:"Pending",createdAt:serverTimestamp()
    });
    closeModal("orderModal");alert("আপনার অর্ডার জমা হয়েছে। অ্যাডমিন কনফার্ম করলে এখানে অবস্থা দেখতে পাবেন। Order ID: "+ref.id);await loadOrders();
  }catch(err){$("orderFormMsg").textContent="অর্ডার জমা হয়নি: "+err.message;}
  finally{btn.disabled=false;btn.textContent="অর্ডার জমা দিন";}
});

async function loadOrders(){
  if(!user)return;
  const root=$("ordersList");root.innerHTML="লোড হচ্ছে...";
  try{
    const q=query(collection(db,"orders"),where("customerUid","==",user.uid));
    const snap=await getDocs(q);root.innerHTML="";
    if(snap.empty){root.textContent="এখনো কোনো অর্ডার নেই।";return;}
    const arr=[];snap.forEach(d=>arr.push({id:d.id,...d.data()}));
    arr.sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
    arr.forEach(o=>{
      const el=document.createElement("div");el.className="order";
      const title=document.createElement("b");title.textContent=(o.productName||"পণ্য")+" × "+o.quantity;
      const p=document.createElement("p");p.textContent="মোট: "+money(o.total);
      const st=document.createElement("p");st.className="status";st.textContent="অবস্থা: "+(o.status||"Pending");
      const id=document.createElement("small");id.textContent="Order ID: "+o.id;
      el.append(title,p,st,id);root.append(el);
    });
  }catch(e){root.textContent="অর্ডার লোড হয়নি: "+e.message;}
}
loadProducts();
