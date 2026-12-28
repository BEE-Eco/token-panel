// Sohbet AI — token-panel'in "Sohbet" admin arayüzünden tetiklenir.
// Kullanıcının isteğini okur, seçilen sağlayıcıya (Gemini/OpenAI/Anthropic)
// repo bağlamını gönderir, önerilen dosya değişikliklerini uygular ve
// bir Pull Request açar (otomatik merge etmez). Sonucu "sohbet-status"
// dalındaki bir JSON dosyasına yazar ki Sohbet arayüzü izleyebilsin.

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const REPO = process.env.REPO; // "owner/repo"
const RUN_ID = process.env.RUN_ID;
const REQUEST_ID = process.env.REQUEST_ID || "";
const PROVIDER = (process.env.PROVIDER || "gemini").toLowerCase();
const USER_MESSAGE = process.env.USER_MESSAGE || "";
const MODE = (process.env.MODE || "change").toLowerCase(); // "change" | "explain"
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

const ROOT = process.cwd();
const STATUS_BRANCH = "sohbet-status";
const STATUS_FILE = "status.json";

// Şifreli / üçüncü parti / çok büyük dosyalar: bu sistem bunlara dokunamaz.
const EXCLUDE = new Set([
  "index.html", "bot.html", "satis.html", // AES-GCM şifreli payload içeriyor
  "ethers-6.13.4.min.js", "wc.js",         // üçüncü parti kütüphaneler
  "egri-doppler.js", "egri-lansman.js",    // çok büyük, üretken içerik
]);
const EXCLUDE_DIRS = new Set([".git", ".github", "meta", "simge", "node_modules"]);
const MAX_FILE_BYTES = 400 * 1024;

function sh(cmd, opts = {}) {
  return execSync(cmd, { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], ...opts }).toString();
}

function listCandidateFiles() {
  const out = [];
  for (const name of fs.readdirSync(ROOT)) {
    if (EXCLUDE_DIRS.has(name) || EXCLUDE.has(name)) continue;
    const full = path.join(ROOT, name);
    const stat = fs.statSync(full);
    if (!stat.isFile()) continue;
    if (stat.size > MAX_FILE_BYTES) continue;
    out.push({ path: name, size: stat.size });
  }
  return out;
}

async function writeStatus(status) {
  const payload = {
    request_id: REQUEST_ID,
    run_id: RUN_ID,
    provider: PROVIDER,
    message: USER_MESSAGE,
    updated_at: new Date().toISOString(),
    ...status,
  };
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
  await writeStatus({ status: "running", step: "başlıyor" });

  const files = listCandidateFiles();
  const fileList = files.map(f => `${f.path} (${f.size} bayt)`).join("\n");

  // Round 1: hangi dosyalar gerekli?
  const sys1 = [
    "Sen bir kripto token-panel statik sitesinin kod asistanısın.",
    "Elindeki dosya listesinden, kullanıcının isteğini gerçekleştirmek için",
    "incelemen gereken dosyaları seç. Şifreli (index.html, bot.html, satis.html)",
    "dosyalara erişimin YOK, onları isteme.",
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
  const wanted = (pick.files || []).filter(f => files.some(x => x.path === f));

  const contents = wanted.map(f => {
    const content = fs.readFileSync(path.join(ROOT, f), "utf-8");
    return `--- ${f} ---\n${content}`;
  }).join("\n\n");

  if (MODE === "explain") {
    // Sadece açıkla modu: hiçbir dosyaya yazmaz, dal/commit/PR açmaz.
    // Sadece seçilen dosyaların bağlamıyla kullanıcının sorusunu yanıtlar.
    const sysExplain = [
      "Sen bir kripto token-panel statik sitesinin kod asistanısın.",
      "Sana verilen dosyaların içeriğini ve kullanıcının sorusunu/isteğini oku.",
      "HİÇBİR DOSYAYI DEĞİŞTİRME, hiçbir kod üretme. Sadece soruyu Türkçe olarak,",
      "anlaşılır ve öz biçimde yanıtla; gerekirse ilgili dosya/fonksiyon adlarından bahset.",
      'Sadece şu JSON formatında cevap ver: {"summary": "yanıtın (Türkçe, Markdown olabilir)"}',
    ].join(" ");
    const userExplain = `Dosya içerikleri:\n\n${contents}\n\nKullanıcının sorusu/isteği:\n${USER_MESSAGE}`;
    const schemaExplain = {
      type: "OBJECT",
      properties: { summary: { type: "STRING" } },
      required: ["summary"],
    };
    await writeStatus({ status: "running", step: "yanıt hazırlanıyor" });
    const explainPlan = extractJson(await callLLM(sysExplain, userExplain, schemaExplain));
    await writeStatus({ status: "done", step: "yanıtlandı", summary: explainPlan.summary || "" });
    return;
  }

  // Round 2: değişiklikleri üret

  const sys2 = [
    "Sen bir kripto token-panel statik sitesinin kod asistanısın.",
    "Sana verilen dosyaların TAM içeriğini ve kullanıcının isteğini oku.",
    "Yalnızca gerçekten değiştirmen gereken dosyaları, YENİ TAM İÇERİKLERİYLE döndür.",
    "Mevcut davranışı bozma, istenmeyen değişiklik yapma, yorum satırı ekleme.",
    'Sadece şu JSON formatında cevap ver: {"summary": "kısa özet (Türkçe)", "files": [{"path": "...", "content": "..."}]}',
  ].join(" ");
  const user2 = `Dosya içerikleri:\n\n${contents}\n\nKullanıcı isteği:\n${USER_MESSAGE}`;

  const schema2 = {
    type: "OBJECT",
    properties: {
      summary: { type: "STRING" },
      files: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: { path: { type: "STRING" }, content: { type: "STRING" } },
          required: ["path", "content"],
        },
      },
    },
    required: ["summary", "files"],
  };

  await writeStatus({ status: "running", step: "değişiklik üretiliyor" });
  const plan = extractJson(await callLLM(sys2, user2, schema2));

  if (!plan.files || !plan.files.length) {
    await writeStatus({ status: "done", step: "değişiklik gerekmedi", summary: plan.summary || "Değişiklik önerilmedi." });
    return;
  }

  // Dal oluştur, değişiklikleri yaz, commit+push, PR aç
  const branch = `sohbet-ai/${Date.now()}`;
  sh(`git checkout -b ${branch}`);
  for (const f of plan.files) {
    if (EXCLUDE.has(f.path) || f.path.includes("..")) continue; // şifreli dosyalara asla yazma
    fs.writeFileSync(path.join(ROOT, f.path), f.content, "utf-8");
  }
  sh(`git -c user.name=sohbet-ai -c user.email=sohbet-ai@users.noreply.github.com add -A`);
  sh(`git -c user.name=sohbet-ai -c user.email=sohbet-ai@users.noreply.github.com commit -m "Sohbet AI: ${plan.summary || USER_MESSAGE}"`);
  sh(`git push origin ${branch}`);

  const prBody = `Bu PR, panelin "Sohbet" özelliği üzerinden otomatik oluşturuldu.\n\n**İstek:** ${USER_MESSAGE}\n\n**Özet:** ${plan.summary || ""}\n\nLütfen incele ve uygunsa birleştir (otomatik birleştirilmez).`;
  // Gövde bir geçici dosyaya yazılır ve --body-file ile verilir: böylece shell'in
  // çift tırnak içinde "\n" dizisini gerçek satır sonuna çevirmemesi sorunu oluşmaz
  // (JSON.stringify + shell quoting, gerçek satır sonlarını literal "\n" metnine çeviriyordu).
  const bodyFile = path.join(require("os").tmpdir(), `sohbet-ai-pr-body-${Date.now()}.md`);
  fs.writeFileSync(bodyFile, prBody, "utf-8");
  let prOut;
  try {
    prOut = sh(`gh pr create --title ${JSON.stringify("Sohbet AI: " + (plan.summary || USER_MESSAGE).slice(0, 60))} --body-file ${JSON.stringify(bodyFile)} --base main --head ${branch} --repo ${REPO}`, {
      env: { ...process.env, GH_TOKEN: GITHUB_TOKEN },
    });
  } finally {
    fs.rmSync(bodyFile, { force: true });
  }
  const prUrl = prOut.trim().split("\n").pop();

  await writeStatus({ status: "done", step: "pr açıldı", summary: plan.summary || "", pr_url: prUrl });
}

main().catch(async (e) => {
  console.error(e);
  try { await writeStatus({ status: "error", step: "hata", error: String(e && e.message || e) }); } catch {}
  process.exit(1);
});
