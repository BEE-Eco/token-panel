// Sohbet AI — token-panel'in "Sohbet" admin arayüzünden tetiklenir.
// Kullanıcının isteğini okur, seçilen sağlayıcıya (Gemini/OpenAI/Anthropic)
// repo bağlamını gönderir, önerilen dosya değişikliklerini uygular ve
// bir Pull Request açar (otomatik merge etmez). Sonucu "sohbet-status"
// dalındaki bir JSON dosyasına yazar ki Sohbet arayüzü izleyebilsin.
//
// Bazı dosyalar varsayılan olarak kısıtlıdır (şifreli, üçüncü parti,
// çok büyük). LLM bir kısıtlı dosyaya ihtiyaç duyarsa, değişiklik
// yapmadan "permission_needed" durumu yazılır; kullanıcı Sohbet
// arayüzünde "İzin ver ve devam et" dediğinde ALLOW_FILES ile aynı
// istek tekrar tetiklenir ve o dosya(lar) bu çalıştırma için izinli
// sayılır. Şifreli dosyalar (ör. index.html) için ayrıca site şifresi
// bir GitHub secret olarak tanımlı olmalıdır — tanımlı değilse izin
// verilse bile açılamaz.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const vm = require("vm");
const { execSync, execFileSync } = require("child_process");

const REPO = process.env.REPO; // "owner/repo"
const RUN_ID = process.env.RUN_ID;
const REQUEST_ID = process.env.REQUEST_ID || "";
const PROVIDER = (process.env.PROVIDER || "gemini").toLowerCase();
let USER_MESSAGE = process.env.USER_MESSAGE || ""; // main() içinde çözülür
const MODE = (process.env.MODE || "change").toLowerCase(); // "change" | "explain"
const ALLOW_FILES = new Set(
  (process.env.ALLOW_FILES || "").split(",").map(s => s.trim()).filter(Boolean)
);
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

const ROOT = process.cwd();
const STATUS_BRANCH = "sohbet-status";
const STATUS_FILE = "status.json";

// Hiçbir koşulda listelenmeyen/dokunulmayan dizinler ve ikili (binary) uzantılar.
const EXCLUDE_DIRS = new Set([".git", ".github", "meta", "simge", "node_modules"]);
const BINARY_EXT = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".svg", ".ico", ".webp",
  ".woff", ".woff2", ".ttf", ".otf", ".eot",
  ".zip", ".gz", ".mp4", ".mp3", ".pdf",
]);

// Şifreli dosyalar: AES-256-GCM, PBKDF2HMAC(SHA256). Şifre bir GitHub secret'tan
// okunur; secret tanımlı değilse dosya "possible:false" olarak işaretlenir
// (izin verilse de açılamaz).
const ENCRYPTED_CONFIG = {
  "index.html": { passwordEnv: "SITE_PASSWORD_INDEX", keyOrder: ["s", "i", "c", "n"], quoted: false },
  "bot.html": { passwordEnv: "SITE_PASSWORD_BOT", keyOrder: ["s", "i", "n", "c"], quoted: true },
  "satis.html": { passwordEnv: "SITE_PASSWORD_BOT", keyOrder: ["s", "i", "n", "c"], quoted: true },
};
const THIRD_PARTY = new Set(["ethers-6.13.4.min.js", "wc.js"]);
const LARGE_GENERATED = new Set(["egri-doppler.js", "egri-lansman.js"]);
const MAX_FILE_BYTES = 400 * 1024;
const HARD_MAX_FILE_BYTES = 5 * 1024 * 1024; // izinle de aşılamaz (güvenlik/sanity sınırı)

function sh(cmd, opts = {}) {
  return execSync(cmd, { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], ...opts }).toString();
}

// LLM/kullanıcı metni içeren komutlar için: kabuk (shell) devreye girmez,
// böylece metindeki `...` veya $(...) komut olarak çalıştırılamaz.
function run(file, args, opts = {}) {
  return execFileSync(file, args, { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], ...opts }).toString();
}

function describeFile(name, size) {
  if (ENCRYPTED_CONFIG[name]) {
    const cfg = ENCRYPTED_CONFIG[name];
    const hasPassword = !!process.env[cfg.passwordEnv];
    return {
      path: name, size, restricted: true, kind: "encrypted",
      reason: hasPassword ? "şifreli dosya (izinle açılıp düzenlenebilir)" : "şifreli dosya (bu dosyanın şifresi tanımlı değil, şu an açılamaz)",
      possible: hasPassword,
    };
  }
  if (THIRD_PARTY.has(name)) {
    return { path: name, size, restricted: true, kind: "third_party", reason: "üçüncü parti kütüphane (izinle değiştirilebilir)", possible: true };
  }
  if (LARGE_GENERATED.has(name)) {
    return { path: name, size, restricted: true, kind: "large_generated", reason: "büyük/üretken içerik (izinle değiştirilebilir)", possible: true };
  }
  if (size > HARD_MAX_FILE_BYTES) {
    return { path: name, size, restricted: true, kind: "too_large", reason: `dosya ${HARD_MAX_FILE_BYTES} bayttan büyük, izinle de dahil edilemez`, possible: false };
  }
  if (size > MAX_FILE_BYTES) {
    return { path: name, size, restricted: true, kind: "oversized", reason: `dosya ${MAX_FILE_BYTES} bayttan büyük (izinle dahil edilebilir)`, possible: true };
  }
  return { path: name, size, restricted: false };
}

function listAllFiles() {
  const out = [];
  for (const name of fs.readdirSync(ROOT)) {
    if (EXCLUDE_DIRS.has(name)) continue;
    const full = path.join(ROOT, name);
    const stat = fs.statSync(full);
    if (!stat.isFile()) continue;
    if (BINARY_EXT.has(path.extname(name).toLowerCase())) continue;
    out.push(describeFile(name, stat.size));
  }
  return out;
}

function isUsable(entry) {
  // Bu çalıştırmada okunabilir/düzenlenebilir mi?
  if (!entry.restricted) return true;
  if (!entry.possible) return false;
  return ALLOW_FILES.has(entry.path);
}

// --- Şifreli dosya yardımcıları -------------------------------------------

function readEncryptedBlob(fileContent) {
  const m = fileContent.match(/const D=(\{[\s\S]*?,n:\d+\});/);
  if (!m) throw new Error("const D={...} bloğu bulunamadı");
  const rawJson = m[1].replace(/([{,]\s*)([a-zA-Z_]+):/g, '$1"$2":');
  return JSON.parse(rawJson);
}

function decryptEncryptedFile(filePath, cfg) {
  const password = process.env[cfg.passwordEnv];
  if (!password) throw new Error(`${cfg.passwordEnv} tanımlı değil`);
  const content = fs.readFileSync(path.join(ROOT, filePath), "utf-8");
  const D = readEncryptedBlob(content);
  const salt = Buffer.from(D.s, "base64");
  const iv = Buffer.from(D.i, "base64");
  const ctFull = Buffer.from(D.c, "base64");
  const iterations = D.n;
  const tag = ctFull.subarray(ctFull.length - 16);
  const ct = ctFull.subarray(0, ctFull.length - 16);
  const key = crypto.pbkdf2Sync(password, salt, iterations, 32, "sha256");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(ct), decipher.final()]);
  return plaintext.toString("utf-8");
}

function buildDLiteral(cfg, values) {
  const kv = cfg.keyOrder.map(k => {
    const key = cfg.quoted ? `"${k}"` : k;
    const val = k === "n" ? String(values[k]) : `"${values[k]}"`;
    return `${key}:${val}`;
  }).join(",");
  return `const D={${kv}};`;
}

// İçerik bütünlüğü kontrolü: LLM'in büyük dosyaların TAM içeriğini geri
// döndürmesi isteniyor; çıktı token sınırına takılıp içerik yarıda kesilirse
// (özellikle şifreli dosyalarda PR diff'i okunaklı olmadığı için bu fark
// edilemez) sonuç felaket olur — bir kez canlı testte panelin %96'sı
// silinmiş halde PR'a girdiği görüldü. Bu yüzden her yazım öncesi eski/yeni
// uzunluk karşılaştırması ve (HTML ise) kapanış etiketi kontrolü yapılır.
function checkContentIntegrity(label, oldContent, newContent) {
  const oldLen = oldContent.length;
  const newLen = newContent.length;
  if (oldLen > 0) {
    const ratio = newLen / oldLen;
    const absDrop = oldLen - newLen;
    if (ratio < 0.5 && absDrop > 2000) {
      throw new Error(
        `${label}: içerik şüpheli şekilde küçüldü (${oldLen} -> ${newLen} karakter). ` +
        `Muhtemelen LLM çıktısı kesildi (token sınırı). Güvenlik nedeniyle işlem tamamen iptal edildi, hiçbir dosya yazılmadı/PR açılmadı.`
      );
    }
  }
  for (const tag of ["</html>", "</body>"]) {
    if (oldContent.includes(tag) && !newContent.includes(tag)) {
      throw new Error(
        `${label}: beklenen kapanış etiketi (${tag}) yeni içerikte yok, muhtemelen içerik kesilmiş. İşlem tamamen iptal edildi, hiçbir dosya yazılmadı/PR açılmadı.`
      );
    }
  }
}

// Bul/değiştir parçalarını sırayla uygular. Her "find" metni dosyada TAM BİR
// KEZ geçmelidir; aksi halde hata verir. Dosyanın geri kalanına dokunulmaz.
// Hata mesajları herkese açık status.json'a yazılabildiği için içerik alıntılamaz.
function applyEdits(label, oldContent, edits) {
  if (!Array.isArray(edits) || !edits.length) throw new Error(`${label}: düzenleme listesi boş`);
  const crlf = oldContent.includes("\r\n");
  const eol = t => (crlf ? t.replace(/\r?\n/g, "\r\n") : t);
  let out = oldContent;
  edits.forEach((e, i) => {
    if (!e || typeof e.find !== "string" || typeof e.replace !== "string" || !e.find) {
      throw new Error(`${label}: ${i + 1}. düzenleme geçersiz (find/replace eksik)`);
    }
    const find = eol(e.find);
    const at = out.indexOf(find);
    if (at === -1) throw new Error(`${label}: ${i + 1}. düzenlemenin "find" metni dosyada bulunamadı`);
    if (out.indexOf(find, at + 1) !== -1) throw new Error(`${label}: ${i + 1}. düzenlemenin "find" metni dosyada birden fazla geçiyor`);
    out = out.slice(0, at) + eol(e.replace) + out.slice(at + find.length);
  });
  if (out === oldContent) throw new Error(`${label}: düzenlemeler hiçbir şeyi değiştirmedi`);
  return out;
}

// Dosyadaki klasik JS bloklarının sözdizimi hatası sayısı (çalıştırmaz, yalnızca derler).
function countSyntaxErrors(filePath, content) {
  let blocks = [];
  if (/\.js$/i.test(filePath)) blocks = [content];
  else if (/\.html?$/i.test(filePath)) {
    for (const m of content.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (/\bsrc\s*=/i.test(m[1])) continue;
      const type = (m[1].match(/\btype\s*=\s*["']?([^"'\s>]+)/i) || [])[1];
      if (type && !/javascript/i.test(type)) continue;
      blocks.push(m[2]);
    }
  }
  let errors = 0;
  for (const b of blocks) { try { new vm.Script(b); } catch { errors++; } }
  return errors;
}

// Planı bellekte uygular ve doğrular; diske hiçbir şey yazmaz.
function preparePlan(plan, byPath, oldPlainByPath) {
  const prepared = new Map();
  for (const f of plan.files) {
    const entry = byPath.get(f.path);
    if (!entry || !oldPlainByPath.has(f.path)) throw new Error(`${f.path}: içeriği modele verilmemiş bir dosya, düzenlenemez`);
    if (entry.restricted && !isUsable(entry)) throw new Error(`${f.path}: bu dosya için izin yok`);
    const original = oldPlainByPath.get(f.path);
    const base = prepared.has(f.path) ? prepared.get(f.path) : original;
    const next = applyEdits(f.path, base, f.edits);
    checkContentIntegrity(f.path, original, next);
    if ((original.match(CHAT_KEY_RE) || [])[1] !== (next.match(CHAT_KEY_RE) || [])[1]) {
      throw new Error(`${f.path}: SB_CHAT_KEY satırı değiştirilemez`);
    }
    if (countSyntaxErrors(f.path, next) > countSyntaxErrors(f.path, original)) {
      throw new Error(`${f.path}: değişiklik JavaScript sözdizimi hatası oluşturuyor`);
    }
    prepared.set(f.path, next);
  }
  return prepared;
}

// Şifreli bir dosyanın yeni düz-metin içeriğini şifreleyip disk üzerindeki
// dosyayı günceller. Tuzu (salt) ve iterasyon sayısını korur, yeni rastgele
// IV üretir, round-trip doğrulaması yapar ve değişikliğin yalnızca şifreli
// blok satırını etkilediğini kontrol eder (kabuk/şablon bozulmasın diye).
// Yazmadan önce ayrıca checkContentIntegrity ile eski/yeni düz metni
// karşılaştırır (bkz. yukarı) — bu olmadan tek-satır kontrolü içerik
// kesilmesini yakalayamıyordu.
function reencryptFile(filePath, cfg, newPlaintext, oldPlaintext) {
  checkContentIntegrity(filePath, oldPlaintext, newPlaintext);
  const password = process.env[cfg.passwordEnv];
  if (!password) throw new Error(`${cfg.passwordEnv} tanımlı değil`);
  const fullPath = path.join(ROOT, filePath);
  const content = fs.readFileSync(fullPath, "utf-8");
  const D = readEncryptedBlob(content);
  const salt = Buffer.from(D.s, "base64");
  const iterations = D.n;
  const key = crypto.pbkdf2Sync(password, salt, iterations, 32, "sha256");

  const plaintextBuf = Buffer.from(newPlaintext, "utf-8");
  const newIv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, newIv);
  const ct = Buffer.concat([cipher.update(plaintextBuf), cipher.final()]);
  const tag = cipher.getAuthTag();
  const ctFull = Buffer.concat([ct, tag]);

  const newDLiteral = buildDLiteral(cfg, {
    s: D.s, i: newIv.toString("base64"), c: ctFull.toString("base64"), n: D.n,
  });

  // Round-trip doğrulama: tekrar çöz, orijinal düz metinle birebir eşleşmeli.
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, newIv);
  decipher.setAuthTag(tag);
  const checkPt = Buffer.concat([decipher.update(ct), decipher.final()]);
  if (!checkPt.equals(plaintextBuf)) throw new Error(`${filePath}: round-trip doğrulaması başarısız`);

  const newContent = content.replace(/const D=\{[\s\S]*?,n:\d+\};/, () => newDLiteral);
  if (newContent === content) throw new Error(`${filePath}: içerik değişmedi (beklenmeyen durum)`);
  if (newContent.split(newDLiteral).length - 1 !== 1) throw new Error(`${filePath}: beklenmeyen eşleşme sayısı`);

  // Sadece şifreli blok satırının değiştiğini doğrula (kabuk/şablon korunuyor).
  const oldLines = content.split("\n");
  const newLines = newContent.split("\n");
  if (oldLines.length !== newLines.length) throw new Error(`${filePath}: satır sayısı değişti, beklenmeyen durum`);
  let diffCount = 0;
  for (let i = 0; i < oldLines.length; i++) if (oldLines[i] !== newLines[i]) diffCount++;
  if (diffCount !== 1) throw new Error(`${filePath}: beklenenden fazla satır değişti (${diffCount}), güvenlik nedeniyle iptal edildi`);

  fs.writeFileSync(fullPath, newContent, "utf-8");
}

// --- Sohbet gizliliği -------------------------------------------------------
// Repo (loglar, sohbet-status dalı, PR'lar) herkese açık. İstek ve yanıtlar,
// index.html'in ŞİFRELİ kısmındaki SB_CHAT_KEY ile AES-256-GCM şifrelenir.
// Bu yüzden loglara, commit'e veya PR metnine istek/özet/hata yazma.
const CHAT_KEY_RE = /var SB_CHAT_KEY = '([A-Za-z0-9+\/=]{44})';/;
let chatKey = null;
let fileGuide = {}; // index.html'deki SB_FILES: { "yol": ["grup", "açıklama"] }

function loadChatKey() {
  const page = decryptEncryptedFile("index.html", ENCRYPTED_CONFIG["index.html"]);
  const m = page.match(CHAT_KEY_RE);
  // Rehber yoksa ya da bozuksa bot yalnızca dosya adlarıyla çalışmaya devam eder.
  try { fileGuide = JSON.parse(page.match(/var SB_FILES = (\{.*\});/)[1]); } catch { fileGuide = {}; }
  if (!m) throw new Error("sohbet anahtarı bulunamadı");
  chatKey = Buffer.from(m[1], "base64");
}

function sealChat(kind, text) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", chatKey, iv);
  c.setAAD(Buffer.from(`${kind}:${REQUEST_ID}`));
  const ct = Buffer.concat([c.update(text, "utf-8"), c.final(), c.getAuthTag()]);
  return `enc1:${iv.toString("base64")}:${ct.toString("base64")}`;
}

function openChat(kind, sealed) {
  const [v, iv, ct] = sealed.split(":");
  if (v !== "enc1" || !iv || !ct) throw new Error("geçersiz biçim");
  const buf = Buffer.from(ct, "base64");
  const d = crypto.createDecipheriv("aes-256-gcm", chatKey, Buffer.from(iv, "base64"));
  d.setAAD(Buffer.from(`${kind}:${REQUEST_ID}`));
  d.setAuthTag(buf.subarray(buf.length - 16));
  return Buffer.concat([d.update(buf.subarray(0, buf.length - 16)), d.final()]).toString("utf-8");
}

// --- Durum yazma / LLM çağrıları -------------------------------------------

// publicError: yalnızca anahtar yokken kullanılan, içerik taşımayan sabit metin.
async function writeStatus(status, publicError) {
  const payload = {
    request_id: REQUEST_ID,
    run_id: RUN_ID,
    updated_at: new Date().toISOString(),
    status: status.status,
  };
  if (publicError) payload.error = publicError;
  else payload.enc = sealChat("res", JSON.stringify(status));
  const tmp = path.join("/tmp", STATUS_FILE);
  fs.writeFileSync(tmp, JSON.stringify(payload, null, 2));

  const wt = path.join("/tmp", "status-worktree");
  sh(`rm -rf "${wt}"`);
  try {
    sh(`git fetch origin ${STATUS_BRANCH}`);
    sh(`git worktree add "${wt}" origin/${STATUS_BRANCH}`);
  } catch {
    // Dal yoksa boş bir orphan dal oluştur
    sh(`git worktree add --detach "${wt}"`);
    sh(`git -C "${wt}" checkout --orphan ${STATUS_BRANCH}`);
    sh(`git -C "${wt}" rm -rf . 2>/dev/null || true`);
  }
  fs.copyFileSync(tmp, path.join(wt, STATUS_FILE));
  sh(`git -C "${wt}" add ${STATUS_FILE}`);
  sh(`git -C "${wt}" -c user.name=sohbet-ai -c user.email=sohbet-ai@users.noreply.github.com commit -m "status: ${status.status}" --allow-empty`);
  sh(`git -C "${wt}" push origin HEAD:${STATUS_BRANCH}`);
  sh(`git worktree remove "${wt}" --force`);
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGemini(systemPrompt, userPrompt, schema) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY eksik");
  const model = "gemini-3.5-flash-lite";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const maxAttempts = 6;
  let lastErr;
  const generationConfig = { responseMimeType: "application/json" };
  if (schema) generationConfig.responseSchema = schema;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      const reason = data.candidates?.[0]?.finishReason;
      if (reason && reason !== "STOP") throw new Error(`Model yanıtı tamamlanmadı (${reason})`);
      return data.candidates?.[0]?.content?.parts?.map(p => p.text).join("") || "";
    }
    const bodyText = await res.text();
    lastErr = new Error(`Gemini API hatası: ${res.status} ${bodyText}`);
    // 503 (model gecici olarak mesgul) veya 429 (rate limit): birkaç saniye bekleyip tekrar dene
    if ((res.status === 503 || res.status === 429) && attempt < maxAttempts) {
      await sleep(attempt * 5000);
      continue;
    }
    throw lastErr;
  }
  throw lastErr;
}

async function callOpenAI(systemPrompt, userPrompt) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY eksik — bu sağlayıcı için anahtar henüz eklenmedi.");
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI API hatası: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content || "";
}

async function callAnthropic(systemPrompt, userPrompt) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY eksik — bu sağlayıcı için anahtar henüz eklenmedi.");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-5",
      max_tokens: 8192,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic API hatası: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return data.content?.map(p => p.text).join("") || "";
}

async function callLLM(systemPrompt, userPrompt, schema) {
  if (PROVIDER === "openai") return callOpenAI(systemPrompt, userPrompt);
  if (PROVIDER === "anthropic") return callAnthropic(systemPrompt, userPrompt);
  return callGemini(systemPrompt, userPrompt, schema);
}

function extractJson(text) {
  const start = text.indexOf("{");
  const startArr = text.indexOf("[");
  let s = start;
  if (startArr !== -1 && (start === -1 || startArr < start)) s = startArr;
  if (s === -1) throw new Error("Modelden JSON alınamadı: " + text.slice(0, 500));
  const end = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]"));
  const slice = text.slice(s, end + 1);
  try {
    return JSON.parse(slice);
  } catch (e) {
    // Bazı modeller string içinde gecersiz kacis karakterleri birakabiliyor
    // (ör. tek basina "\" ). Bilinen gecerli JSON kacis dizilerini koru,
    // digerlerindeki ters egik cizgiyi kacislayarak tekrar dene.
    const fixed = slice.replace(/\\(?!["\\/bfnrtu])/g, "\\\\");
    return JSON.parse(fixed);
  }
}

async function main() {
  try {
    loadChatKey();
  } catch {
    await writeStatus({ status: "error" }, "Sohbet anahtarı okunamadı (SITE_PASSWORD_INDEX secret'ını kontrol et).");
    process.exit(1);
  }
  try {
    USER_MESSAGE = openChat("req", USER_MESSAGE);
  } catch {
    await writeStatus({ status: "error" }, "İstek şifreli gelmedi. Paneli yenileyip tekrar gönder.");
    process.exit(1);
  }
  await writeStatus({ status: "running", step: "başlıyor" });

  const allFiles = listAllFiles();
  const fileList = allFiles.map(f =>
    `${f.path} (${f.size} bayt)${f.restricted ? ` [KISITLI: ${f.reason}]` : ""}${fileGuide[f.path] ? ` — ${fileGuide[f.path][1]}` : ""}`
  ).join("\n");

  // Round 1: hangi dosyalar gerekli?
  const sys1 = [
    "Sen bir kripto token-panel statik sitesinin kod asistanısın.",
    "Elindeki dosya listesinden, kullanıcının isteğini gerçekleştirmek için",
    "incelemen/değiştirmen gereken TÜM dosyaları seç — [KISITLI] etiketli olsa",
    "bile, isteği yerine getirmek için gerçekten gerekliyse yine de adını listele;",
    "erişim izni ayrıca ayrı bir mekanizmayla kontrol edilecek, bunu sen düşünme.",
    "Dosya açıklamalarını dikkate al. Aynı işlem Solana için index.html'de, diğer ağlar için ayrı .js dosyalarında olabilir:",
    "istek tek bir ağı belirtmiyorsa ikisini de seç, belirtiyorsa yalnızca o ağın dosyasını seç.",
    "İstek yalnızca dosyaların sayısını, adlarını ya da ne işe yaradıklarını soruyorsa hiçbir dosya seçme, boş liste döndür.",
    'Sadece şu JSON formatında cevap ver: {"files": ["dosya1.js", "dosya2.js"]}',
  ].join(" ");
  const user1 = `Dosya listesi:\n${fileList}\n\nKullanıcı isteği:\n${USER_MESSAGE}`;

  const schema1 = {
    type: "OBJECT",
    properties: { files: { type: "ARRAY", items: { type: "STRING" } } },
    required: ["files"],
  };

  await writeStatus({ status: "running", step: "dosyalar seçiliyor" });
  const pick = extractJson(await callLLM(sys1, user1, schema1));
  const byPath = new Map(allFiles.map(f => [f.path, f]));
  const picked = [...new Set(pick.files || [])].filter(f => byPath.has(f));
  // İzinle bile açılamayan dosyalar isteği kilitlemesin; atlanır ve yanıtta belirtilir.
  const unreadable = picked.filter(f => byPath.get(f).restricted && !byPath.get(f).possible);
  const wanted = picked.filter(f => !unreadable.includes(f));
  if (!wanted.length && unreadable.length) {
    throw new Error(`Gereken dosya açılamıyor: ${unreadable.map(f => `${f} (${byPath.get(f).reason})`).join(", ")}`);
  }
  // Panelin genel tanıtımı her istekte modele verilir: "bu panel ne işe yarıyor" gibi sorular dosya seçilmeden de yanıtlansın.
  const tanitim = !wanted.includes("README.md") && fs.existsSync(path.join(ROOT, "README.md")) ? fs.readFileSync(path.join(ROOT, "README.md"), "utf-8") : "";
  const readNote = `\n\nBaktığım dosyalar: ${[...(tanitim ? ["README.md"] : []), ...wanted].join(", ") || "yok"}` +
    (unreadable.length ? `\nAçamadığım dosyalar: ${unreadable.join(", ")}` : "");

  // İzin kontrolü: kısıtlı ve bu çalıştırmada kullanılamayan dosya var mı?
  const needsPermission = [];
  for (const p of wanted) {
    const entry = byPath.get(p);
    if (entry.restricted && !isUsable(entry)) {
      needsPermission.push({ path: p, reason: entry.reason, possible: entry.possible });
    }
  }
  if (needsPermission.length) {
    await writeStatus({
      status: "permission_needed",
      step: "izin gerekli",
      needs: needsPermission,
    });
    return;
  }

  // Dosya içeriklerini oku (şifreli + izinliyse çöz, değilse düz oku).
  // oldPlainByPath, Round 2'de LLM'in döndürdüğü yeni içerikle karşılaştırıp
  // bütünlük kontrolü (checkContentIntegrity) yapabilmek için saklanır.
  const oldPlainByPath = new Map();
  const contents = wanted.map(f => {
    const entry = byPath.get(f);
    const content = (entry.restricted && entry.kind === "encrypted")
      ? decryptEncryptedFile(f, ENCRYPTED_CONFIG[f])
      : fs.readFileSync(path.join(ROOT, f), "utf-8");
    oldPlainByPath.set(f, content);
    // Sohbet anahtarı modele gönderilmez.
    return `--- ${f} ---\n${content.replace(CHAT_KEY_RE, "var SB_CHAT_KEY = '<GIZLI>';")}`;
  }).join("\n\n");

  // Depodaki bütün dosyalar (alt klasörler dahil): "kaç dosya var" gibi sorular içerik açılmadan yanıtlanabilsin.
  const repoFiles = sh("git -c core.quotepath=off ls-files").trim().split("\n");
  const guideOf = f => (fileGuide[f] || fileGuide[f.slice(0, f.lastIndexOf("/") + 1)] || [])[1];
  const repoList = `Depoda toplam ${repoFiles.length} dosya var (${repoFiles.filter(f => !f.includes("/")).length} tanesi ana klasörde):\n` +
    repoFiles.map(f => guideOf(f) ? `${f} — ${guideOf(f)}` : f).join("\n") +
    (tanitim ? `\n\nPanelin genel tanıtımı (README.md):\n${tanitim}` : "");

  if (MODE === "explain") {
    // Sadece açıkla modu: hiçbir dosyaya yazmaz, dal/commit/PR açmaz.
    // Sadece seçilen dosyaların bağlamıyla kullanıcının sorusunu yanıtlar.
    const sysExplain = [
      "Sen bir kripto token-panel statik sitesinin kod asistanısın.",
      "Sana verilen dosyaların içeriğini ve kullanıcının sorusunu/isteğini oku.",
      "HİÇBİR DOSYAYI DEĞİŞTİRME, hiçbir kod üretme. Sadece soruyu Türkçe olarak, anlaşılır ve öz biçimde yanıtla; gerekirse ilgili dosya/fonksiyon adlarından bahset.",
      "Panelin ne işe yaradığı, hangi ağları desteklediği ya da hangi ekranları olduğu gibi genel soruları panelin genel tanıtımından ve dosya listesinden doğrudan yanıtla; bunun için başka dosyanın açılmış olması gerekmez. Yanıtı kullanıcının panelde yapabileceği işlerle anlat, teknik terim kullanma.",
      "Dosya sayısı, adları ve ne işe yaradıkları sorulursa sana verilen dosya listesini kullan; sayıyı kendin sayma, yazan toplamı söyle.",
      "Kodun ayrıntısı sorulursa yalnızca açılan dosyalarda gördüğünü yaz; ilgili dosya açılmadıysa bunu söyle, tahmin yürütme. Davranış ağa göre değişiyorsa her ağı ayrı anlat.",
      'Sadece şu JSON formatında cevap ver: {"summary": "yanıtın (Türkçe, Markdown olabilir)"}',
    ].join(" ");
    const userExplain = `${repoList}\n\nAçılan dosyaların içerikleri:\n\n${contents || "(hiçbir dosya açılmadı)"}\n\nKullanıcının sorusu/isteği:\n${USER_MESSAGE}`;
    const schemaExplain = {
      type: "OBJECT",
      properties: { summary: { type: "STRING" } },
      required: ["summary"],
    };
    await writeStatus({ status: "running", step: "yanıt hazırlanıyor" });
    const explainPlan = extractJson(await callLLM(sysExplain, userExplain, schemaExplain));
    await writeStatus({ status: "done", step: "yanıtlandı", summary: (explainPlan.summary || "") + readNote });
    return;
  }

  // Round 2: değişiklikleri üret

  const sys2 = [
    "Sen bir kripto token-panel statik sitesinin kod asistanısın.",
    "Sana verilen dosyaların TAM içeriğini ve kullanıcının isteğini oku.",
    "Dosyanın tamamını ASLA geri döndürme; yalnızca bul/değiştir düzenlemeleri döndür.",
    "find: dosyadan birebir (boşluklar ve satır sonları dahil) kopyalanmış, dosyada TAM BİR KEZ geçen kısa bir metin.",
    "Metin birden fazla yerde geçiyorsa, tek olana kadar çevresindeki satırları da find içine al.",
    "replace: find metninin yerine geçecek metin. EKLEME yapmak için find metnini replace içinde aynen koru ve yeni kodu öncesine/sonrasına yaz.",
    "Mevcut davranışı bozma, istenmeyen değişiklik yapma, istenmedikçe yorum satırı ekleme.",
    "Şifreli dosyalar sana düz metin (çözülmüş) olarak verildi; onları da aynı şekilde düzenle, şifreleme senin işin değil.",
    "İstek bir değişiklik değil de soruysa: soru=true yap, files boş olsun ve soruyu summary içinde net yanıtla.",
    "Dosya sayısı, adları ve ne işe yaradıkları için verilen dosya listesini kullan; sayıyı kendin sayma, yazan toplamı söyle.",
    "Sorulan sayfa ya da özellik listede ve açılan dosyalarda yoksa 'görünmüyor' de, tahmin yürütme. Kodun ayrıntısı sorulup ilgili dosya açılmadıysa bunu söyle.",
    "İstek neyin değişeceğini anlatmıyorsa (örneğin 'güzelleştir', 'düzelt'): hiçbir şeyi değiştirme, files boş olsun, summary içinde hangi sayfada neyin değişmesini istediğini sor.",
    'Sadece şu JSON formatında cevap ver: {"summary": "kısa özet (Türkçe)", "soru": false, "files": [{"path": "...", "edits": [{"find": "...", "replace": "..."}]}]}',
  ].join(" ");
  const user2 = `${repoList}\n\nAçılan dosyaların içerikleri:\n\n${contents || "(hiçbir dosya açılmadı)"}\n\nKullanıcı isteği:\n${USER_MESSAGE}`;

  const schema2 = {
    type: "OBJECT",
    properties: {
      summary: { type: "STRING" },
      soru: { type: "BOOLEAN" },
      files: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            path: { type: "STRING" },
            edits: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: { find: { type: "STRING" }, replace: { type: "STRING" } },
                required: ["find", "replace"],
              },
            },
          },
          required: ["path", "edits"],
        },
      },
    },
    required: ["summary", "files"],
  };

  await writeStatus({ status: "running", step: "değişiklik üretiliyor" });
  // Düzenleme uygulanamazsa (metin bulunamadı, tekil değil, sözdizimi hatası...)
  // hatayı modele bildirip en fazla 3 kez denenir. Diske ancak hepsi geçerse yazılır.
  const maxPlanAttempts = 3;
  let plan, prepared, feedback = "";
  for (let attempt = 1; ; attempt++) {
    try {
      plan = extractJson(await callLLM(sys2, user2 + feedback, schema2));
      if (!plan.files || !plan.files.length) {
        await writeStatus({ status: "done", step: "değişiklik gerekmedi", summary: (plan.summary || "Değişiklik önerilmedi.") +
          (plan.soru ? '\n\nNot: Soru sormak için "Sadece açıkla" modunu seç, orada daha ayrıntılı yanıt alırsın.' : "") + readNote });
        return;
      }
      prepared = preparePlan(plan, byPath, oldPlainByPath);
      break;
    } catch (e) {
      if (attempt >= maxPlanAttempts || /API hatası|eksik/.test(e.message)) throw e;
      feedback = `\n\nÖNCEKİ DENEMEN REDDEDİLDİ: ${e.message}. Tüm düzenlemeleri düzeltilmiş haliyle baştan döndür.`;
      await writeStatus({ status: "running", step: `düzenleme tekrar deneniyor (${attempt + 1}/${maxPlanAttempts})` });
    }
  }

  // Dal oluştur, değişiklikleri yaz, commit+push, PR aç
  const branch = `sohbet-ai/${Date.now()}`;
  const publicTitle = `Sohbet AI değişikliği (${REQUEST_ID.replace(/[^\w-]/g, "").slice(0, 8) || RUN_ID})`;
  sh(`git checkout -b ${branch}`);
  const encryptedTouched = [];
  for (const [p, content] of prepared) {
    const entry = byPath.get(p);
    if (entry.restricted && entry.kind === "encrypted") {
      reencryptFile(p, ENCRYPTED_CONFIG[p], content, oldPlainByPath.get(p));
      encryptedTouched.push(p);
    } else {
      fs.writeFileSync(path.join(ROOT, p), content, "utf-8");
    }
  }
  sh(`git add -A`);
  run("git", ["-c", "user.name=sohbet-ai", "-c", "user.email=sohbet-ai@users.noreply.github.com", "commit", "-m", publicTitle]);
  sh(`git push origin ${branch}`);

  let prBody = `Bu PR, panelin "Sohbet" özelliği üzerinden otomatik oluşturuldu. İstek ve özet gizlidir, yalnızca Sohbet ekranında görünür.`;
  if (encryptedTouched.length) {
    prBody += `\n\n**Not:** ${encryptedTouched.join(", ")} şifreli olduğu için GitHub diff görünümü okunaklı olmayacaktır (sadece şifreli blok değişir). Değişikliğin özeti Sohbet ekranındadır.`;
  }
  prBody += `\n\nLütfen incele ve uygunsa birleştir (otomatik birleştirilmez).`;
  // Gövde bir geçici dosyaya yazılır ve --body-file ile verilir: böylece shell'in
  // çift tırnak içinde "\n" dizisini gerçek satır sonuna çevirmemesi sorunu oluşmaz
  // (JSON.stringify + shell quoting, gerçek satır sonlarını literal "\n" metnine çeviriyordu).
  const bodyFile = path.join(require("os").tmpdir(), `sohbet-ai-pr-body-${Date.now()}.md`);
  fs.writeFileSync(bodyFile, prBody, "utf-8");
  let prOut;
  try {
    prOut = run("gh", ["pr", "create", "--title", publicTitle, "--body-file", bodyFile, "--base", "main", "--head", branch, "--repo", REPO], {
      env: { ...process.env, GH_TOKEN: GITHUB_TOKEN },
    });
  } finally {
    fs.rmSync(bodyFile, { force: true });
  }
  const prUrl = prOut.trim().split("\n").pop();

  // Bot PR'larında testler kendiliğinden başlamaz; bu dal için elle başlatılır. Başlamazsa PR yine geçerlidir.
  try {
    run("gh", ["api", "-X", "POST", `repos/${REPO}/actions/workflows/panel-testi.yml/dispatches`, "-f", `ref=${branch}`], { env: { ...process.env, GH_TOKEN: GITHUB_TOKEN } });
  } catch { console.error("Panel testi başlatılamadı."); }

  await writeStatus({ status: "done", step: "pr açıldı", summary: (plan.summary || "") + readNote, pr_url: prUrl });
}

main().catch(async (e) => {
  console.error("Hata oluştu; ayrıntı şifreli olarak Sohbet ekranına yazıldı."); // log herkese açık
  try { await writeStatus({ status: "error", step: "hata", error: String(e && e.message || e) }); } catch {}
  process.exit(1);
});
