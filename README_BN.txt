INFINITY SHOP — GitHub Pages + Firebase (Storage লাগবে না)

ফিচার: Customer Email/Password login/register, product catalog (products.js), image files in assets/products/, Firestore orders, separate Admin Login, Admin order Confirm/Cancel, প্রতি অর্ডারে pickup address/contact save.

১. Firebase Authentication → Sign-in method → Email/Password Enable করুন।
২. Firestore Database তৈরি রাখুন। Storage চালু করতে হবে না।
৩. Firebase Console → Firestore → Rules-এ firestore.rules-এর সম্পূর্ণ কোড বসিয়ে Publish করুন।
৪. GitHub-এ Public repository তৈরি করুন। এই ZIP extract করে ভেতরের সব ফাইল/ফোল্ডার repository root-এ upload করুন।
৫. GitHub → Settings → Pages → Deploy from a branch → main → /(root) → Save।
৬. Firebase Console → Authentication → Settings → Authorized domains-এ আপনার GitHub Pages hostname (যেমন username.github.io) যোগ করুন।
৭. আপনার সাইটের index.html খুলে আপনার নিজের ইমেইল দিয়ে Customer Registration করুন।
৮. Firebase Console → Authentication → Users থেকে আপনার account-এর UID কপি করুন।
৯. Firestore → Data → Start collection: Collection ID admins; Document ID আপনার UID; field role (string) = admin। Save।
১০. /admin.html খুলে ওই একই ইমেইল ও পাসওয়ার্ড দিয়ে Admin Login করুন।

পণ্য ও ছবি পরিবর্তন:
- products.js ফাইলে name, price, image, description পরিবর্তন করুন।
- ব্যাগের ছবি assets/products/ ফোল্ডারে রাখুন। যেমন bag-1.jpg; products.js-এ image: "assets/products/bag-1.jpg" লিখুন।
- hero image-এর নাম hero-bag.jpg রাখতে পারেন।
- ছবির filename এবং extension একদম একই হতে হবে।
- নতুন পণ্য যোগ করতে products array-তে object কপি করে নতুন id দিন।

সীমাবদ্ধতা:
- পণ্য Admin Panel থেকে edit হয় না; কোডের products.js বদলাতে হবে, আপনার অনুরোধ অনুযায়ী।
- Admin শুধু orders দেখে Confirm/Cancel করে।
- Confirm করলে pickup address/contact Firestore-এ save হয়; Steadfast-এ real booking/pickup request যায় না।
- GitHub Pages static hosting; ভবিষ্যতে Steadfast API secret নিরাপদে ব্যবহারের জন্য server-side backend দরকার হবে। API secret frontend-এ দেবেন না।
- Firebase Spark plan-এর free quotas/limits প্রযোজ্য।
