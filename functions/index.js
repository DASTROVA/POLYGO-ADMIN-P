const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
initializeApp();

const ADMIN_EMAIL = "adhamjonovsardor001@gmail.com";
function requireAdmin(request) {
  if (!request.auth) throw new HttpsError("unauthenticated", "Admin email va paroli bilan kiring.");
  if ((request.auth.token.email || "").toLowerCase() !== ADMIN_EMAIL) {
    throw new HttpsError("permission-denied", "Admin ruxsati talab qilinadi.");
  }
}

exports.verifyPolygoAdmin = onCall(async request => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Admin email va paroli bilan kiring.");
  const user = await getAuth().getUser(request.auth.uid);
  if ((user.email || "").toLowerCase() !== ADMIN_EMAIL) {
    throw new HttpsError("permission-denied", "Faqat belgilangan admin email manzili kira oladi.");
  }
  await getAuth().setCustomUserClaims(user.uid, { ...(user.customClaims || {}), admin: true });
  return { admin: true, email: user.email };
});

exports.listPolygoUsers = onCall(async request => {
  requireAdmin(request);
  const result = await getAuth().listUsers(1000);
  const users = result.users.map(user => ({
    uid: user.uid,
    email: user.email || "",
    displayName: user.displayName || "",
    disabled: user.disabled,
    createdAt: user.metadata.creationTime || ""
  }));
  return { users };
});
