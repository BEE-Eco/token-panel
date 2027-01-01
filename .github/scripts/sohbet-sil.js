// Bir sohbetin GitHub'daki kayıtlarını siler (sohbet-sil.yml çalıştırır):
// 1) çalışma kayıtları, 2) yayına alınmamış pull request'i kapatıp dalı, 3) sohbet-status dalındaki yanıtı ve geçmişi.
// Yalnızca verilen kimliklere ait olanlara dokunur. Log herkese açıktır, içerik yazdırmaz.
const { execFileSync } = require("child_process");
const API = process.env.API_URL || "https://api.github.com", REPO = process.env.REPO, TOKEN = process.env.GITHUB_TOKEN, DAL = "sohbet-status";
const idler = [...new Set((process.env.IDLER || "").split(",").map(s => s.trim()).filter(Boolean))];
if (!idler.length || idler.length > 20 || idler.some(i => !/^[\w-]{16,64}$/.test(i))) { console.error("DURDU: geçersiz kimlik."); process.exit(1); }

const bek = ms => new Promise(r => setTimeout(r, ms));
async function api(yontem, yol, govde, sorunDegil = []) {
  const r = await fetch(`${API}/repos/${REPO}${yol}`, { method: yontem, headers: { Authorization: `Bearer ${TOKEN}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" }, body: govde && JSON.stringify(govde) });
  if (!r.ok && !sorunDegil.includes(r.status)) throw Object.assign(new Error(`${yontem} ${yol.split("?")[0]}: ${r.status}`), { kod: r.status });
  return r.status === 204 ? null : r.json().catch(() => null);
}
const git = (a, o = {}) => execFileSync("git", a, { encoding: "utf-8", maxBuffer: 1 << 28, ...o }).trim();

async function calismalar() {
  const bul = [];
  for (let s = 1; s <= 10; s++) {
    const l = (await api("GET", `/actions/workflows/sohbet-ai.yml/runs?per_page=100&page=${s}`)).workflow_runs || [];
    bul.push(...l.filter(r => idler.some(i => String(r.display_title).split(" ").includes(i)))); if (l.length < 100) break;
  }
  for (const r of bul) for (let d = 0; ; d++) try { await api("DELETE", `/actions/runs/${r.id}`, null, [404]); break; } catch (e) { if (d >= 5 || ![403, 409].includes(e.kod)) throw e; await bek(5000); }
  console.log(`Çalışma kaydı silindi: ${bul.length}`);
}
async function istekler() {
  const kisa = idler.map(i => `(${i.slice(0, 8)})`); let n = 0;
  for (let s = 1; s <= 10; s++) {
    const l = await api("GET", `/pulls?state=all&per_page=100&page=${s}`);
    for (const p of l) {
      if (p.merged_at || p.head?.repo?.full_name !== REPO || !/^sohbet-ai\/\d+$/.test(p.head.ref) || !kisa.some(k => p.title.endsWith(k))) continue;
      if (p.state === "open") await api("PATCH", `/pulls/${p.number}`, { state: "closed" });
      await api("DELETE", `/git/refs/heads/${p.head.ref}`, null, [404, 422]); n++;
    }
    if (l.length < 100) break;
  }
  console.log(`Kapatılan istek ve silinen dal: ${n}`);
}
// Durum dalı bu sohbetin kayıtları çıkarılarak baştan yazılır, diğer sohbetlerin kayıtları sırasıyla kalır
function durum() {
  if (!git(["ls-remote", "--heads", "origin", DAL])) return console.log("Durum dalı yok.");
  git(["fetch", "--quiet", "--no-tags", ...(git(["rev-parse", "--is-shallow-repository"]) === "true" ? ["--unshallow"] : []), "origin", `+refs/heads/${DAL}:refs/remotes/origin/${DAL}`]);
  const uc = git(["rev-parse", `origin/${DAL}`]); let ust = "", n = 0;
  const kimlik = ["-c", "user.name=sohbet-ai", "-c", "user.email=sohbet-ai@users.noreply.github.com"];
  for (const c of git(["rev-list", "--reverse", uc]).split("\n")) {
    let id = ""; try { id = JSON.parse(git(["show", `${c}:status.json`], { stdio: ["ignore", "pipe", "ignore"] })).request_id; } catch { }
    if (idler.includes(id)) { n++; continue; }
    const [agac, tarih, ileti] = git(["show", "-s", "--format=%T%n%aI%n%s", c]).split("\n");
    ust = git([...kimlik, "commit-tree", agac, ...(ust ? ["-p", ust] : []), "-m", ileti || "status"], { env: { ...process.env, GIT_AUTHOR_DATE: tarih, GIT_COMMITTER_DATE: tarih } });
  }
  if (!n) return console.log("Durum kaydı yok.");
  if (!ust) { const b = git(["hash-object", "-w", "--stdin"], { input: '{"request_id":"","status":"bos"}\n' }); ust = git([...kimlik, "commit-tree", git(["mktree"], { input: `100644 blob ${b}\tstatus.json\n` }), "-m", "status: bos"]); }
  git(["push", "--quiet", `--force-with-lease=${DAL}:${uc}`, "origin", `${ust}:refs/heads/${DAL}`]);
  console.log(`Durum kaydı silindi: ${n}`);
}
(async () => { await calismalar(); await istekler(); durum(); console.log("Tamam."); })().catch(e => { console.error("DURDU: " + e.message); process.exit(1); });
