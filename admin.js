import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, doc, setDoc, addDoc, deleteDoc, serverTimestamp, getDocs, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = id => document.getElementById(id);
let isAdmin = false;
let currentDocs = [];
let authCheckRunning = false;

function message(id, value, error = false) {
  const el = $(id);
  if (!el) return;
  el.textContent = value;
  el.classList.toggle("error", error);
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>\"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function busy(button, value, normalText) {
  if (!button) return;
  button.disabled = value;
  button.textContent = value ? "Kuting..." : normalText;
}
function showTab(name) {
  ["content", "users"].forEach(tab => { $(`${tab}-tab`).hidden = tab !== name; });
  document.querySelectorAll("[data-tab]").forEach(button => button.classList.toggle("active", button.dataset.tab === name));
  if (name === "content") loadContent();
}

$("login-form").addEventListener("submit", async event => {
  event.preventDefault();
  const button = $("login-submit");
  const email = $("login-email").value.trim().toLowerCase();
  const password = $("login-password").value;
  busy(button, true, "Admin panelga kirish");
  message("status", "Hisob tekshirilmoqda...");
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    const friendly = ({
      "auth/invalid-credential": "Email yoki parol noto‘g‘ri.",
      "auth/user-not-found": "Bunday admin hisobi topilmadi.",
      "auth/wrong-password": "Parol noto‘g‘ri.",
      "auth/too-many-requests": "Juda ko‘p urinish. Birozdan keyin qayta urinib ko‘ring.",
      "auth/operation-not-allowed": "Firebase’da Email/Password kirish usulini yoqing."
    })[error.code] || error.message;
    message("status", `Kirish amalga oshmadi: ${friendly}`, true);
  } finally {
    busy(button, false, "Admin panelga kirish");
  }
});

$("logout").addEventListener("click", async () => {
  try { await signOut(auth); }
  catch (error) { message("status", `Chiqishda xatolik: ${error.message}`, true); }
});

onAuthStateChanged(auth, async user => {
  isAdmin = false;
  $("dash").hidden = true;
  $("login").hidden = !!user;
  $("logout").hidden = !user;
  if (!user || authCheckRunning) return;
  authCheckRunning = true;
  message("status", "Admin ruxsati tekshirilmoqda...");
  try {
    // Adminni Firebase Authentication'dagi aniq email bilan tekshiramiz.
    // Kirish uchun callable verify function talab qilinmaydi.
    const email = (user.email || "").trim().toLowerCase();
    if (email !== "adhamjonovsardor001@gmail.com") {
      throw new Error("Bu email admin sifatida ruxsat etilmagan.");
    }
    isAdmin = true;
    $("login").hidden = true;
    $("dash").hidden = false;
    $("who").textContent = `Kirdingiz: ${email}`;
    message("status", "");
    showTab("content");
  } catch (error) {
    $("login").hidden = false;
    message("status", `Admin kirishi bajarilmadi: ${error.message}`, true);
    await signOut(auth);
  } finally {
    authCheckRunning = false;
  }
});

function readForm() {
  let questions = [];
  const raw = $("questions").value.trim();
  if (raw) {
    questions = JSON.parse(raw);
    if (!Array.isArray(questions)) throw new Error("Test savollari JSON massiv bo‘lishi kerak.");
    for (const [index, row] of questions.entries()) {
      if (!Array.isArray(row) || row.length < 5 || !Number.isInteger(Number(row[4]))) {
        throw new Error(`${index + 1}-savol formati noto‘g‘ri. Misol: [\"Savol?\",\"A\",\"B\",\"C\",0]`);
      }
    }
  }
  const title = $("title").value.trim();
  if (!title) throw new Error("Sarlavha yoki so‘z kiriting.");
  const body = $("body").value.trim();
  return {
    language: $("language").value,
    level: $("level").value.trim() || "A1",
    title,
    word: title,
    translation: $("translation").value.trim(),
    topic: $("topic").value.trim(),
    category: $("topic").value.trim() || "Umumiy",
    example: $("example").value.trim(),
    exampleTranslation: $("exampleTranslation").value.trim(),
    body,
    content: body,
    explanation: body,
    questions,
    status: $("status").value,
    updatedAt: serverTimestamp(),
    updatedBy: auth.currentUser.uid
  };
}

$("form").addEventListener("submit", async event => {
  event.preventDefault();
  if (!isAdmin) return message("result", "Avval admin sifatida kiring.", true);
  const button = $("form").querySelector('button[type="submit"]');
  busy(button, true, "Saqlash");
  try {
    const data = readForm();
    const name = $("collection").value;
    const id = $("id").value.trim();
    if (id) await setDoc(doc(db, name, id), data, { merge: true });
    else await addDoc(collection(db, name), { ...data, createdAt: serverTimestamp(), createdBy: auth.currentUser.uid });
    message("result", "Saqlandi. O‘quvchi saytida ko‘rinishi uchun ‘Nashr qilish’ holatini tanlang.");
    await loadContent();
  } catch (error) { message("result", `Saqlashda xatolik: ${error.message}`, true); }
  finally { busy(button, false, "Saqlash"); }
});

$("delete").addEventListener("click", async () => {
  if (!isAdmin) return message("result", "Avval admin sifatida kiring.", true);
  const id = $("id").value.trim();
  if (!id) return message("result", "O‘chirish uchun ro‘yxatdan elementni tanlang.", true);
  if (!window.confirm("Ushbu kontentni o‘chirishni tasdiqlaysizmi?")) return;
  const button = $("delete");
  busy(button, true, "O‘chirish");
  try {
    await deleteDoc(doc(db, $("collection").value, id));
    $("form").reset(); $("id").value = "";
    message("result", "Kontent o‘chirildi.");
    await loadContent();
  } catch (error) { message("result", `O‘chirishda xatolik: ${error.message}`, true); }
  finally { busy(button, false, "O‘chirish"); }
});

function fillEditor(id) {
  const item = currentDocs.find(entry => entry.id === id);
  if (!item) return;
  const x = item.data;
  $("collection").value = $("list-collection").value;
  $("id").value = item.id;
  $("language").value = x.language || "en";
  $("level").value = x.level || "A1";
  $("title").value = x.title || x.word || "";
  $("translation").value = x.translation || "";
  $("topic").value = x.topic || x.category || "";
  $("example").value = x.example || "";
  $("exampleTranslation").value = x.exampleTranslation || "";
  $("body").value = x.body || x.content || x.explanation || "";
  $("questions").value = JSON.stringify(x.questions || [], null, 2);
  $("status").value = x.status || "draft";
  message("result", `Tahrirlash uchun tanlandi: ${item.id}`);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function loadContent() {
  if (!isAdmin) return;
  const name = $("list-collection").value;
  const root = $("content-list");
  root.textContent = "Yuklanmoqda...";
  try {
    const snapshot = await getDocs(query(collection(db, name), limit(150)));
    currentDocs = snapshot.docs.map(d => ({ id: d.id, data: d.data() }));
    if (!currentDocs.length) { root.textContent = "Hozircha ma’lumot yo‘q."; return; }
    root.innerHTML = currentDocs.map(item => {
      const x = item.data;
      return `<article class="panel content-item"><b>${escapeHTML(x.title || x.word || "Nomsiz")}</b><small>${escapeHTML(x.language || "")} · ${escapeHTML(x.level || "")} · ${escapeHTML(x.status || "draft")}</small><p>${escapeHTML((x.body || x.content || x.translation || "").slice(0, 180))}</p><button type="button" data-edit-id="${escapeHTML(item.id)}">Tahrirlash</button></article>`;
    }).join("");
    root.querySelectorAll("[data-edit-id]").forEach(button => button.addEventListener("click", () => fillEditor(button.dataset.editId)));
  } catch (error) { root.textContent = `Yuklashda xatolik: ${error.message}`; }
}

$("refresh").addEventListener("click", loadContent);
$("list-collection").addEventListener("change", loadContent);
document.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", () => showTab(button.dataset.tab)));

$("load-users").addEventListener("click", async () => {
  if (!isAdmin) return;
  const root = $("users-list");
  const button = $("load-users");
  busy(button, true, "Foydalanuvchilarni yuklash");
  root.textContent = "Foydalanuvchilar yuklanmoqda...";
  try {
    const { getFunctions, httpsCallable } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js");
    const functions = getFunctions(app, "us-central1");
    const listUsers = httpsCallable(functions, "listPolygoUsers");
    const result = await listUsers({});
    const users = result.data?.users || [];
    root.innerHTML = users.map(user => `<article class="panel content-item"><b>${escapeHTML(user.displayName || user.email || "Foydalanuvchi")}</b><p>${escapeHTML(user.email || "Email yo‘q")}</p><small>Holati: ${user.disabled ? "O‘chirilgan" : "Faol"} · Ro‘yxatdan o‘tgan: ${escapeHTML(user.createdAt || "Noma’lum")}</small><p>UID: ${escapeHTML(user.uid)}</p></article>`).join("") || "Hozircha foydalanuvchi yo‘q.";
    message("users-status", `${users.length} ta foydalanuvchi topildi.`);
  } catch (error) {
    root.textContent = `Yuklashda xatolik: ${error.message}`;
    message("users-status", "Foydalanuvchilarni olish uchun Functions deploy qilingan bo‘lishi kerak.", true);
  } finally { busy(button, false, "Foydalanuvchilarni yuklash"); }
});
