# POLYGO Admin — Email va parol orqali kirish

## Admin login
- Admin email: `adhamjonovsardor001@gmail.com`
- Kirish turi: Firebase Authentication → Email/Password.
- Parol ZIP ichida saqlanmaydi. Gmail akkauntingiz parolini bu panelga kiritmang.

## Admin hisobini bir marta yaratish
1. Firebase Console → Authentication → Sign-in method bo‘limida **Email/Password** usulini yoqing.
2. Authentication → Users → Add user orqali `adhamjonovsardor001@gmail.com` manziliga admin hisob yarating.
3. Kuchli, alohida admin parolini o‘rnating. Chatda avval yuborilgan paroldan foydalanmang.
4. Admin panelda shu email va Firebase uchun o‘rnatilgan parol bilan kiring.

## Firebase deploy
1. Firebase Console’da `polygo-6c942` loyihasini oching va Firestore’ni yoqing.
2. `firestore.rules` faylini Firestore → Rules bo‘limiga joylab Publish qiling.
3. Kompyuterda Firebase CLI o‘rnating; admin papkasida `firebase login` bajaring.
4. `firebase use polygo-6c942` buyrug‘i bilan loyihani tanlang.
5. `cd functions && npm install && cd ..` bajaring.
6. `firebase deploy --only firestore:rules,functions` bajaring. (Kontent CRUD uchun Firestore Rules deploy shart; foydalanuvchilar ro‘yxati uchun Functions deploy shart.)
7. Admin saytini HTTPS hostingga joylang. `file://` orqali ochmang.

## Imkoniyatlar
- Email/parol bilan admin login va chiqish.
- Lug‘at, o‘qish, dars, grammatika, tinglash, grammatika rejalari va testlarni qo‘shish, tahrirlash va o‘chirish.
- Qoralama yoki nashr holatini belgilash.
- Firebase Authentication foydalanuvchilari ro‘yxatini ko‘rish.

## Eslatma
Email/Password provayderi yoqilmagan, admin user yaratilmagan yoki Functions/Rules deploy qilinmagan bo‘lsa, bulut amallari ishlamaydi. Brauzer modullari uchun HTTPS yoki lokal HTTP server kerak.
