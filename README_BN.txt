INFINITY SHOP — GitHub Pages + Firebase (Firebase Storage লাগবে না)

এই ZIP-এ কাস্টমার সাইট, অ্যাডমিন প্যানেল, ২৫টি ব্যাগের ছবি এবং Firebase সংযোগের ফাইল আছে।

ফাইলগুলো:
- index.html: কাস্টমার ওয়েবসাইটের কাঠামো
- app.js: কাস্টমার লগইন, পণ্য দেখানো, অর্ডার ও সেটিংস লোড
- style.css: কাস্টমার ও অ্যাডমিন—দুই প্যানেলের ডিজাইন
- admin.html: অ্যাডমিন প্যানেল
- admin.js: পণ্য, নোটিশ, ওয়েবসাইটের তথ্য ও অর্ডার পরিচালনা
- firebase-config.js: Firebase সংযোগ
- products.js: ২৫টি ডিফল্ট পণ্যের তালিকা
- assets/products/: ২৫টি ব্যাগের ছবি ও Hero ছবি
- firestore.rules: Firestore নিরাপত্তা নিয়ম

প্রথমবার সেটআপ:
১. Firebase Console → Authentication → Sign-in method → Email/Password Enable রাখুন।
২. Firestore Database চালু রাখুন। Firebase Storage চালু করার দরকার নেই।
৩. Firebase Console → Firestore → Rules-এ এই ZIP-এর firestore.rules ফাইলের সম্পূর্ণ কোড কপি করে Publish করুন।
৪. GitHub repository-তে ZIP extract করে ভেতরের সব ফাইল ও assets ফোল্ডার root-এ upload/replace করুন।
৫. GitHub → Settings → Pages → Deploy from a branch → main → /(root) → Save।
৬. Firebase Authentication → Settings → Authorized domains-এ আপনার GitHub Pages domain যোগ করুন (যেমন: username.github.io)।
৭. index.html খুলে আপনার নিজের ইমেইল দিয়ে Customer Registration করুন।
৮. Firebase Console → Authentication → Users থেকে আপনার account-এর UID কপি করুন।
৯. Firestore → Data-তে admins নামে collection তৈরি করুন। Document ID হিসেবে UID দিন। Field: role (string) = admin।
১০. /admin.html খুলে ওই একই ইমেইল ও পাসওয়ার্ড দিয়ে Admin Login করুন।

অ্যাডমিন প্যানেল:
- প্রথমবার অনুমোদিত অ্যাডমিন লগইন করলে ডিফল্ট ২৫টি পণ্যের মধ্যে যেগুলো Firestore-এ নেই সেগুলো যোগ হবে। আগে থেকে থাকা পণ্যের তথ্য মুছে যাবে না।
- ওয়েবসাইট সেটিংস থেকে দোকানের নাম, tagline, উপরের notice, hero title, description ও hero image পরিবর্তন করা যাবে।
- Product Management থেকে পণ্যের নাম, দাম, বিবরণ, ছবি ও active/hidden অবস্থা বদলানো যাবে। নতুন পণ্য যোগ করা ও পণ্য ডিলিট করা যাবে।
- ছবি বাছাইয়ের তালিকায় assets/products/ ফোল্ডারের ২৫টি ব্যাগের ছবি আছে। নিজের ছবি ব্যবহার করতে চাইলে GitHub-এ assets/products/ ফোল্ডারে upload করে admin.js-এর imagePaths তালিকায় নতুন path যোগ করতে হবে।
- Order অংশে কাস্টমারের অর্ডার দেখা, Confirm/Cancel করা যাবে। Confirm করার সময় প্রতিটি অর্ডারের pickup address ও contact দিতে পারবেন।

গুরুত্বপূর্ণ:
- Admin Panel থেকে পরিবর্তন করলে তথ্য Firestore-এ সেভ হবে; Customer website একই Firestore তথ্য পড়বে। গ্রাহককে পেজ refresh করতে হতে পারে।
- GitHub Pages শুধু static hosting। Steadfast-এ সরাসরি booking বা pickup request এই কোডে করা হয় না। API secret কখনো frontend-এ দেবেন না।
- Firebase Spark plan-এর free quotas/limits প্রযোজ্য।
- firestore.rules অবশ্যই Firebase Console-এ Publish করতে হবে; শুধু GitHub-এ ফাইল রাখলে Rules কার্যকর হবে না।
