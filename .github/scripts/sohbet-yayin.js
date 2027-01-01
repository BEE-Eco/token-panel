// Sohbet AI'ın açtığı bir pull request'i yayına alır (sohbet-yayin.yml çalıştırır).
// Koşullar: istek Sohbet AI'dan, açık, ana dala; sürüm panelde onaylananla aynı; panelin testi o sürümde geçmiş.
const API = process.env.API_URL || "https://api.github.com", { REPO, GITHUB_TOKEN, PR, SHA } = process.env, ARA = Number(process.env.ARA || 10000);
const dur = m => { throw new Error(m); }, bek = ms => new Promise(r => setTimeout(r, ms));
async function api(yontem, yol, govde) {
  const r = await fetch(`${API}/repos/${REPO}${yol}`, { method: yontem, headers: { Authorization: `Bearer ${GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" }, body: govde && JSON.stringify(govde) });
  const j = await r.json().catch(() => null); if (!r.ok) dur(`${yontem} ${yol.split("?")[0]}: ${r.status}`); return j;
}
(async () => {
  if (!/^\d{1,7}$/.test(PR || "") || !/^[0-9a-f]{40}$/.test(SHA || "")) dur("geçersiz istek.");
  let p; for (let i = 0; i < 6; i++) { p = await api("GET", `/pulls/${PR}`); if (p.mergeable !== null) break; await bek(ARA / 2); }
  if (p.head?.repo?.full_name !== REPO || !/^sohbet-ai\/\d+$/.test(p.head.ref) || p.base.ref !== "main") dur("bu istek Sohbet AI'dan değil.");
  if (p.merged) dur("zaten yayına alınmış."); if (p.state !== "open") dur("istek kapatılmış.");
  if (p.head.sha !== SHA) dur("değişiklik onaydan sonra değişmiş."); if (!p.mergeable) dur("başka bir değişiklikle çakışıyor.");
  const t = (await api("GET", `/actions/workflows/panel-testi.yml/runs?head_sha=${SHA}&event=workflow_dispatch&per_page=20`)).workflow_runs[0];
  if (t?.status !== "completed" || t.conclusion !== "success") dur("panelin testi geçmemiş.");
  const m = await api("PUT", `/pulls/${PR}/merge`, { merge_method: "squash", sha: SHA }); if (!m?.merged) dur("birleştirilemedi.");
  console.log("Birleştirildi.");
  // Bu anahtarla yapılan birleştirme başka işleri kendiliğinden başlatmaz: test ve yayın elle başlatılır
  await api("POST", "/actions/workflows/panel-testi.yml/dispatches", { ref: "main" }).catch(() => console.log("Ana dal testi başlatılamadı."));
  await api("POST", "/pages/builds").catch(e => console.log("Yayın isteği: " + e.message));
  for (let i = 0; i < 48; i++) {
    await bek(ARA); const b = await api("GET", "/pages/builds/latest").catch(() => null); if (b?.commit !== m.sha) continue;
    if (b.status === "built") return console.log("Yayında."); if (b.status === "errored") dur("yayın hazırlanamadı.");
  }
  dur("yayın doğrulanamadı.");
})().catch(e => { console.error("DURDU: " + e.message); process.exit(1); });
