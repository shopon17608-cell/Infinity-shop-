import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {getAuth} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {getFirestore} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const firebaseConfig={
 apiKey:"AIzaSyC2UCtbNgZXUa2buazgrvnEspuB4hkzilc",
 authDomain:"infinity-shop-adc5c.firebaseapp.com",
 projectId:"infinity-shop-adc5c",
 storageBucket:"infinity-shop-adc5c.firebasestorage.app",
 messagingSenderId:"91041382881",
 appId:"1:91041382881:web:66b113c682c046dfaf12a0",
 measurementId:"G-M2VTMFYC86"
};
const app=initializeApp(firebaseConfig);export const auth=getAuth(app);export const db=getFirestore(app);