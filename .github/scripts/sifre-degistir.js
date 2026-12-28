// Panel şifresini değiştirir: index.html'i eski şifreyle (SITE_PASSWORD_INDEX) açar,
// yeni şifreyle (SITE_PASSWORD_NEW), yeni tuz ve IV ile yeniden şifreler.
// Log herkese açıktır: şifre ya da içerik yazdırma.
const fs = require("fs");
const crypto = require("crypto");
const FILE = process.env.PANEL_FILE || "index.html";
const oldPw = process.env.SITE_PASSWORD_INDEX || "", newPw = process.env.SITE_PASSWORD_NEW || "";
const dur = m => { console.error("DURDU: " + m); process.exit(1); };

if (!oldPw) dur("SITE_PASSWORD_INDEX tanımlı değil.");
if (!newPw) dur("SITE_PASSWORD_NEW tanımlı değil.");
if (newPw !== newPw.trim() || /[\r\n]/.test(newPw)) dur("Yeni şifrenin başında/sonunda boşluk ya da satır sonu var.");
if (newPw.length < 16) dur("Yeni şifre en az 16 karakter olmalı.");
if (newPw === oldPw) dur("Yeni şifre eskisiyle aynı.");

const RE = /const D=\{s:"([^"]+)",i:"([^"]+)",c:"([^"]+)",n:(\d+)\};/g;
const key = (pw, salt, n) => crypto.pbkdf2Sync(pw, salt, n, 32, "sha256");
function ac(html, pw) {
  const m = [...html.matchAll(RE)];
  if (m.length !== 1) dur("Şifreli bölüm bulunamadı.");
  const [, s, i, c, n] = m[0], buf = Buffer.from(c, "base64");
  const d = crypto.createDecipheriv("aes-256-gcm", key(pw, Buffer.from(s, "base64"), +n), Buffer.from(i, "base64"));
  d.setAuthTag(buf.subarray(-16));
  return { n: +n, text: Buffer.concat([d.update(buf.subarray(0, -16)), d.final()]).toString("utf-8") };
}

const html = fs.readFileSync(FILE, "utf-8");
let eski;
try { eski = ac(html, oldPw); } catch { dur("SITE_PASSWORD_INDEX bu dosyayı açmıyor."); }

function degistir(t, re, yeni, ad) {
  if ((t.match(new RegExp(re.source, "g")) || []).length !== 1) dur(ad + " satırı bulunamadı.");
  return t.replace(re, () => yeni);
}
let t = eski.text;
t = degistir(t, /var SB_PW_HASH = '[0-9a-f]{64}';/, `var SB_PW_HASH = '${crypto.createHash("sha256").update(newPw).digest("hex")}';`, "SB_PW_HASH");
// Eski sürümler depo geçmişinde eski şifreyle açılabildiği için sohbet anahtarı da yenilenir.
t = degistir(t, /var SB_CHAT_KEY = '[A-Za-z0-9+\/=]{44}';/, `var SB_CHAT_KEY = '${crypto.randomBytes(32).toString("base64")}';`, "SB_CHAT_KEY");

const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
const c = crypto.createCipheriv("aes-256-gcm", key(newPw, salt, eski.n), iv);
const ct = Buffer.concat([c.update(t, "utf-8"), c.final(), c.getAuthTag()]);
const out = html.replace(RE, () => `const D={s:"${salt.toString("base64")}",i:"${iv.toString("base64")}",c:"${ct.toString("base64")}",n:${eski.n}};`);

if (ac(out, newPw).text !== t) dur("Doğrulama başarısız.");
let eskiAciyor = true; try { ac(out, oldPw); } catch { eskiAciyor = false; }
if (eskiAciyor) dur("Eski şifre hâlâ açıyor.");
fs.writeFileSync(FILE, out, "utf-8");
console.log("Tamam: yeni şifre açıyor, eski şifre açmıyor.");
