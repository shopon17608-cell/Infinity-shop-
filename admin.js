import {auth,db} from "./firebase-config.js";
import {signInWithEmailAndPassword,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {collection,getDocs,doc,getDoc,updateDoc,addDoc,deleteDoc,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const $=id=>document.getElementById(id);let admin=false;
$("loginBtn").onclick=async()=>{try{$("loginMsg").textContent="";await signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value);}catch(e){$("loginMsg").textContent=e.message;}};
$("logoutBtn").onclick=()=>signOut(auth);
$("refreshBtn").onclick=async()=>{await loadProducts();await loadOrders();};
onAuthStateChanged(auth,async user=>{
  admin=false;
  if(!user){$("loginBox").classList.remove("hidden");$("dashboard").classList.add("hidden");$("logoutBtn").classList.add("hidden");$("adminWho").textContent="";return;}
  try{
    const a=await getDoc(doc(db,"admins",user.uid));
    if(!a.exists())throw new Error("এই অ্যাকাউন্টটি Admin হিসেবে অনুমোদিত নয়। Firebase Firestore-এর admins collection-এ UID document তৈরি করুন।");
    admin=true;$("loginBox").classList.add("hidden");$("dashboard").classList.remove("hidden");$("logoutBtn").classList.remove("hidden");$("adminWho").textContent=user.email;
    await loadProducts();await loadOrders();
  }catch(e){$("loginMsg").textContent=e.message;await signOut(auth);}
});
function resetForm(){$("productForm").reset();$("productId").value="";$("productActive").checked=true;$("saveProductBtn").textContent="পণ্য সংরক্ষণ";}
$("resetProductBtn").onclick=resetForm;
$("productForm").onsubmit=async e=>{
  e.preventDefault();if(!admin)return;
  const id=$("productId").value;
  const data={name:$("productName").value.trim(),description:$("productDescription").value.trim(),price:Number($("productPrice").value),image:$("productImage").value.trim(),active:$("productActive").checked,updatedAt:serverTimestamp()};
  if(!data.name||!Number.isFinite(data.price)||data.price<0){$("productMsg").textContent="সঠিক নাম ও দাম দিন।";return;}
  try{
    if(id)await updateDoc(doc(db,"products",id),data);
    else await addDoc(collection(db,"products"),{...data,createdAt:serverTimestamp()});
    $("productMsg").textContent="পণ্য সংরক্ষণ হয়েছে।";resetForm();await loadProducts();
  }catch(err){$("productMsg").textContent="সংরক্ষণ হয়নি: "+err.message;}
};
async function loadProducts(){
  if(!admin)return;const root=$("productAdminList");root.innerHTML="লোড হচ্ছে...";
  try{
    const snap=await getDocs(collection(db,"products"));root.innerHTML="";
    if(snap.empty){root.textContent="Firestore-এ এখনো কোনো পণ্য নেই। উপরের ফর্ম থেকে প্রথম পণ্য যোগ করুন।";return;}
    snap.forEach(d=>{
      const p=d.data(),row=document.createElement("div");row.className="order";
      const title=document.createElement("b");title.textContent=`${p.name||"নামহীন"} — ${Number(p.price||0).toLocaleString("en-US")} টাকা`;
      const desc=document.createElement("p");desc.textContent=p.description||"";
      const edit=document.createElement("button");edit.className="secondary-btn";edit.textContent="এডিট";
      edit.onclick=()=>{$("productId").value=d.id;$("productName").value=p.name||"";$("productDescription").value=p.description||"";$("productPrice").value=p.price??0;$("productImage").value=p.image||"";$("productActive").checked=p.active!==false;$("saveProductBtn").textContent="পরিবর্তন সংরক্ষণ";$("productForm").scrollIntoView({behavior:"smooth"});};
      const del=document.createElement("button");del.className="danger-btn";del.textContent="ডিলিট";
      del.onclick=async()=>{if(confirm("এই পণ্যটি ডিলিট করবেন?")){try{await deleteDoc(doc(db,"products",d.id));await loadProducts();}catch(e){alert(e.message);}}};
      row.append(title,desc,edit,del);root.append(row);
    });
  }catch(e){root.textContent="পণ্য লোড হয়নি: "+e.message;}
}
async function loadOrders(){
  if(!admin)return;const root=$("orders");root.innerHTML="লোড হচ্ছে...";
  try{
    const snap=await getDocs(collection(db,"orders"));root.innerHTML="";
    if(snap.empty){root.textContent="এখনো কোনো অর্ডার আসেনি।";return;}
    const list=[];snap.forEach(d=>list.push({id:d.id,...d.data()}));list.sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
    list.forEach(o=>{
      const el=document.createElement("div");el.className="order";
      const h=document.createElement("h3");h.textContent=(o.productName||"পণ্য")+" × "+o.quantity+" — "+Number(o.total||0).toLocaleString("en-US")+" টাকা";
      const info=document.createElement("p");info.textContent="ক্রেতা: "+(o.customerName||"")+" | ফোন: "+(o.phone||"")+" | ঠিকানা: "+(o.address||"");
      const status=document.createElement("p");status.textContent="অবস্থা: "+(o.status||"Pending");
      const id=document.createElement("small");id.textContent="Order ID: "+o.id;el.append(h,info,status,id);
      if(o.pickupAddress){const p=document.createElement("p");p.textContent="Pickup: "+o.pickupAddress+" | Contact: "+(o.pickupContact||"");el.append(p);}
      if(o.status==="Pending"){
        const c=document.createElement("button");c.className="primary-btn";c.textContent="Confirm";
        c.onclick=async()=>{const pickupAddress=prompt("এই অর্ডারের Pickup Address লিখুন:");if(!pickupAddress)return;const pickupContact=prompt("Pickup Contact Name ও Phone লিখুন:");if(!pickupContact)return;try{await updateDoc(doc(db,"orders",o.id),{status:"Confirmed",pickupAddress,pickupContact,confirmedAt:serverTimestamp()});await loadOrders();}catch(e){alert(e.message);}};
        const x=document.createElement("button");x.className="danger-btn";x.textContent="Cancel";
        x.onclick=async()=>{if(confirm("অর্ডার বাতিল করবেন?")){try{await updateDoc(doc(db,"orders",o.id),{status:"Cancelled",cancelledAt:serverTimestamp()});await loadOrders();}catch(e){alert(e.message);}}}
        el.append(c,x);
      }
      root.append(el);
    });
  }catch(e){root.textContent="অর্ডার লোড হয়নি: "+e.message;}
}
