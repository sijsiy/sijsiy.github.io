/* 언어 전환과 목록 그리기. 내용은 index.html과 record.js에 있습니다. */
{
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const root = document.documentElement, page = document.body.dataset.page || "index";
const both = (ko, en) => en ? `<span class="k">${ko}</span><span class="e">${en}</span>` : ko;
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const me = s => esc(s).replace(/김시정|Kim, S\. J\.|Kim, S\./, "<b>$&</b>");
const dot = s => s.endsWith(".") ? s : s + ".";
const pages = v => `<span class="nb">${esc(v)}</span>`;
const title = t => esc(t).replace(/&lt;/g, "〈").replace(/&gt;/g, "〉");
const link = p => p.u || "https://scholar.google.com/scholar?q=" + encodeURIComponent('"' + p.t.split(":")[0] + '"');

/* APA 인용문 */
const apa = (p, en) => {
  const t = en && p.te || p.t, a = en && p.ae || p.a, j = en && p.je || p.j;
  return `${dot(a)} (${p.y}). ${dot(t)} ${j}, ${p.v}.${p.u?.includes("doi.org") ? " " + p.u : ""}`;
};

/* 참고문헌 한 줄 */
const cite = p => {
  const u = link(p), doi = p.u?.includes("doi.org") ? `<span class="onlyprint"> ${p.u}</span>` : "";
  const j = p.te ? `<span class="j">${esc(p.j)}</span>` : `<i>${esc(p.j)}</i>`;
  const ko = `<a class="t" href="${u}">${title(p.t)}</a><span class="by">${me(dot(p.a))} ${j}, ${pages(p.v)}.${doi}</span>`;
  const en = p.te && `<a class="t" href="${u}">${esc(p.te.replace(/^\[|\]$/g, ""))}</a><span class="by">${me(dot(p.ae))} ${p.je ? `<i>${esc(p.je)}</i>` : esc(p.j)}, ${pages(p.v)}. In Korean.${doi}</span>`;
  return both(ko, en);
};

const ROLE = {pi: ["연구책임", "Principal investigator"], chief: ["총괄간사", "Chief coordinator"], co: ["공동연구원", "Co-researcher"], part: ["참여연구원", "Researcher"], ra: ["보조연구원", "Research assistant"]};
const ext = el => $$('a[href^="http"]', el).forEach(a => { a.target = "_blank"; a.rel = "noopener"; });

/* 움직임: 줄이기를 켠 기기에서는 쓰지 않는다 */
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const move = (el, frames, ms = 320) => { if (!calm.matches) el.animate(frames, {duration: ms, easing: "cubic-bezier(.2,.7,.2,1)"}); };

/* 고른 항목 밑의 가는 줄. 다른 항목을 고르면 그쪽으로 미끄러진다 */
const glides = [];
const glide = (host, picked) => {
  const line = host.appendChild(document.createElement("i"));
  line.className = "glide"; line.setAttribute("aria-hidden", "true");
  const go = () => {
    const el = picked();
    line.style.opacity = el ? 1 : 0;
    if (el) { line.style.width = el.offsetWidth + "px"; line.style.transform = `translate(${el.offsetLeft}px,${el.offsetTop + el.offsetHeight - 4}px)`; }
  };
  glides.push(go);
  return go;
};
addEventListener("resize", () => glides.forEach(f => f()));

/* 첫 화면: 연도별 목록. tabs는 [한국어, 영어, 고르는 조건]이고 첫 번째 것이 처음에 보인다 */
const item = (t, by) => `<span class="t">${t}</span><span class="by">${by}</span>`;
const fill = (box, items, year, html) => {
  const was = new Map($$("li", box).map(li => [li.x, li.offsetTop]));
  const by = new Map();
  items.forEach(x => by.set(year(x), [...(by.get(year(x)) || []), x]));
  box.innerHTML = [...by].map(([y, xs]) => `<div class="yg"><p class="y">${y}</p><ul>${xs.map(x => `<li>${html(x)}</li>`).join("")}</ul></div>`).join("");
  const flat = [...by.values()].flat();
  $$("li", box).forEach((li, i) => {
    li.x = flat[i];
    if (!was.size) return;
    const from = was.get(li.x);
    if (from === undefined) move(li, [{opacity: 0}, {opacity: 1}], 420);
    else if (from !== li.offsetTop) move(li, [{transform: `translateY(${Math.max(-400, Math.min(400, from - li.offsetTop))}px)`}, {transform: "none"}]);
  });
  ext(box);
};
const list = (id, items, year, html, tabs) => {
  const box = document.getElementById(id + "-list"), bar = document.getElementById(id + "-tabs");
  if (!box) return;
  fill(box, tabs ? items.filter(tabs[0][2]) : items, year, html);
  if (!tabs) return;
  bar.innerHTML = tabs.map(([ko, en, on], i) => `<button type="button" aria-pressed="${!i}">${both(ko, en)} <span class="n">${items.filter(on).length}</span></button>`).join("");
  const buttons = $$("button", bar), go = glide(bar, () => bar.querySelector("[aria-pressed=true]"));
  buttons.forEach((b, i) => b.onclick = () => {
    buttons.forEach(o => o.setAttribute("aria-pressed", o === b));
    go();
    fill(box, items.filter(tabs[i][2]), year, html);
    const top = bar.closest("section");                  // 목록이 짧아져도 보던 구역에 머문다
    if (top.getBoundingClientRect().top < 0) top.scrollIntoView({behavior: "instant"});
  });
};
const span = (ko, en) => both(ko.replace(/(\d{4})\. \d+\./g, "$1"), en);
const years = p => p[1] === String(p[0]) ? "" : ", " + p[1].replace(" – ", "–");
const role = (p, n) => ROLE[p[6]] ? ", " + ROLE[p[6]][n] : "";
const copy = p => `<button type="button" class="copy">${both("인용 복사", "Copy citation")}</button>`;
const paper = p => cite(p) + copy(p);
const project = p => item(both(esc(p[2]), esc(p[3])), both(esc(p[4]) + role(p, 0) + years(p), esc(p[5]) + role(p, 1) + years(p)));
const talk = t => item(both(esc(t[4] || t[5]), esc(t[5] || t[4])), both(me(dot(t[2])) + " " + esc(t[6]), me(dot(t[3] || t[2])) + " " + esc(t[7] || t[6])));
const last = Math.max(...REC.talks.map(t => t[0]));
list("papers", REC.papers, p => p.y, paper, [["주요", "Selected", p => p.s], ["전체", "All", () => true], ["SCOPUS", "", p => p.i === "SCOPUS"], ["KCI", "", p => p.i === "KCI"]]);
list("projects", REC.projects, p => p[0], project, [["주요", "Selected", p => p[7] === 1], ["전체", "All", () => true], ["연구책임", "As PI", p => p[6] === "pi"]]);
list("talks", REC.talks, t => t[0], talk, [["최근", "Recent", t => t[0] > last - 2], ["전체", "All", () => true]]);
list("awards", REC.awards, a => a[0], a => `<div class="two">${item(both(a[1], a[2]), both(esc(a[3]), esc(a[4])))}</div>`);
list("funds", REC.funds, a => a[0], a => `<span class="t">${both(a[1], a[2])}</span>`);
list("service", REC.service, v => span(v[0], v[1]), v => `<span class="t">${both(v[2], v[3])}</span>`);

/* 첫 화면: 연구 주제를 누르면 그 주제의 논문, 프로젝트, 발표가 아래에 펼쳐진다 */
const fold = document.getElementById("theme");
if (fold) {
  const box = document.getElementById("theme-list"), cards = $$("[data-theme]");
  const tagged = (rows, name, y, html) => rows.map(x => ({x, y: y(x), tag: x.th || (Array.isArray(x) && x.find(v => /^#/.test(v))), html: `<span class="kind">${name}</span>${html(x)}`}));
  const works = [...tagged(REC.papers, both("논문", "Paper"), p => p.y, paper), ...tagged(REC.projects, both("프로젝트", "Project"), p => p[0], project), ...tagged(REC.talks, both("발표", "Talk"), t => t[0], talk)].sort((a, b) => b.y - a.y);
  const few = 5;
  const home = fold.parentElement, narrow = matchMedia("(max-width:560px)");
  let open = null;
  const show = (card, all) => {
    const xs = works.filter(w => w.tag === card.dataset.theme);
    fill(box, all ? xs : xs.slice(0, few), w => w.y, w => w.html);
    if (!all && xs.length > few) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "all"; b.innerHTML = both(`${xs.length}건 모두 보기`, `Show all ${xs.length}`);
      b.onclick = e => { e.stopPropagation(); show(card, true); box.querySelectorAll("li")[few].querySelector("a,button")?.focus({preventScroll: true}); };
      box.append(b);
    }
  };
  cards.forEach(card => {
    const n = works.filter(w => w.tag === card.dataset.theme).length;
    card.insertAdjacentHTML("beforeend", `<button type="button" class="rel" aria-expanded="false" aria-controls="theme">${both("관련 연구", "Related work")} <span class="n">${n}</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8l4-3.8"/></svg></button>`);
    card.onclick = e => {
      if (e.target.closest("a,.fold") || getSelection().toString()) return;
      open = open === card ? null : card;
      cards.forEach(c => { c.classList.toggle("on", c === open); c.querySelector(".rel").setAttribute("aria-expanded", c === open); });
      card.parentElement.classList.toggle("picked", !!open);
      fold.classList.toggle("open", !!open);
      fold.inert = !open;
      if (!open) return;
      const place = narrow.matches ? card : home;         // 한 줄로 쌓이는 화면에서는 누른 주제 바로 아래에
      if (fold.parentElement !== place) place.append(fold);
      show(card);
    };
  });
}

/* 인용 복사 */
document.addEventListener("click", async e => {
  const b = e.target.closest(".copy");
  if (!b) return;
  const x = b.closest("li").x, text = apa(x.x || x, root.lang === "en"), label = b.innerHTML;
  let ok = true;
  try { await navigator.clipboard.writeText(text); }
  catch {                                                // 브라우저가 막으면 예전 방식으로 한 번 더
    const t = document.body.appendChild(document.createElement("textarea"));
    t.value = text; t.style.cssText = "position:fixed;opacity:0"; t.select();
    ok = document.execCommand("copy"); t.remove(); b.focus({preventScroll: true});
  }
  if (b.classList.contains("done")) return;
  b.classList.add("done"); b.innerHTML = ok ? both("복사했습니다", "Copied") : both("복사하지 못했습니다", "Could not copy");
  setTimeout(() => { b.classList.remove("done"); b.innerHTML = label; }, 1600);
});

/* 첫 화면: 지금 보고 있는 구역을 차례에 표시하고, 이름이 화면 위로 지나가면 머리줄에 보인다 */
const bar = document.querySelector(".bar");
if (bar) {
  const links = $$('nav a[href^="#"]', bar), parts = links.map(a => document.getElementById(a.hash.slice(1))), name = document.querySelector("h1");
  const go = glide(bar.querySelector("nav"), () => bar.querySelector("nav [aria-current]"));
  let wait = false;
  const mark = () => {
    wait = false;
    const end = innerHeight + scrollY >= root.scrollHeight - 4;
    const now = end ? parts.length - 1 : parts.findLastIndex(p => p.getBoundingClientRect().top < 160);
    links.forEach((a, i) => i === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    go();
    bar.classList.toggle("on", name.getBoundingClientRect().bottom < bar.offsetHeight);
  };
  addEventListener("scroll", () => { if (!wait) { wait = true; requestAnimationFrame(mark); } }, {passive: true});
  addEventListener("resize", mark);
  mark();
}

/* 이력서 */
const cv = document.getElementById("cv");
if (cv) {
  const MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  const date = d => { const m = String(d).match(/^(\d{4})\. (\d+)\.(?: (\d+)\.)?$/); return m ? both(d, `${m[3] ? m[3] + " " : ""}${MON[m[2] - 1]} ${m[1]}`) : d; };
  const row = (y, w, s = "") => `<div class="r"><span class="y">${y}</span><div class="w">${w}</div>${s && `<span class="s">${s}</span>`}</div>`;
  const sec = (id, ko, en, rows) => `<section class="row wrap" id="${id}"><h2>${both(ko, en)}</h2><div>${rows.join("")}</div></section>`;
  const small = (ko, en) => `<small>${both(esc(ko), en && esc(en))}</small>`;
  cv.innerHTML = [
    sec("edu", "학력", "Education", REC.edu.map(e => row(date(e[0]), both(e[1], e[2])))),
    sec("jobs", "경력", "Employment", REC.jobs.map(j => row(both(j[0], j[1]), both(j[2], j[3])))),
    sec("papers", "논문", "Publications", REC.papers.map(p => row(p.y, cite(p), `${both(p.r, p.re)}<br>${p.i}`))),
    sec("projects", "연구과제", "Research projects", REC.projects.map(p => row(p[1], both(esc(p[2]), esc(p[3])) + small(p[4], p[5]), ROLE[p[6]] ? both(...ROLE[p[6]]) : ""))),
    sec("talks", "학술발표", "Conference talks", REC.talks.map(t => row(date(t[1]), both(esc(t[4]), esc(t[5] || t[4])) + small(t[2] + ". " + t[6], (dot(t[3] || t[2])) + " " + (t[7] || t[6])), t[8] && t[8][0] !== "#" ? t[8] : ""))),
    sec("courses", "강의", "Teaching", REC.teaching.map(t => row(both(t[0], t[1]), both(t[2], t[3]) + small(t[4], t[5])))),
    sec("awards", "수상", "Awards", REC.awards.map(a => row(a[0], both(a[1], a[2]) + small(a[3], a[4])))),
    sec("funds", "지원·펠로십", "Grants and fellowships", REC.funds.map(a => row(a[0], both(a[1], a[2])))),
    sec("service", "위원·자문", "Service", REC.service.map(s => row(both(s[0], s[1]), both(s[2], s[3])))),
  ].join("");
  const btn = document.getElementById("print");          // 다른 화면 안에 끼워진 상태에서는 인쇄가 막히므로 숨긴다
  if (window.top === window.self) { btn.hidden = false; btn.onclick = () => window.print(); }
}
ext(document);

/* 언어: 주소의 #en 또는 다른 화면에서 넘겨받은 값 */
const TITLES = {index: ["김시정, 고려대학교 연구교수", "Si-jeoung Kim, Korea University"], cv: ["김시정 이력서", "CV of Si-jeoung Kim"]};
function setLang(l) {
  const en = l === "en";
  root.lang = l;
  document.title = TITLES[page][+en];
  $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === l));
  $$("[data-cv]").forEach(a => a.href = "cv.html" + (a.dataset.cv ? (en ? "#en-" : "#") + a.dataset.cv.slice(1) : en ? "#en" : ""));
  $$("[data-home]").forEach(a => a.href = "index.html" + (en ? "#en" : ""));
  glides.forEach(f => f());
}
$$("[data-lang]").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));
const h = location.hash.slice(1), en = h === "en" || h.startsWith("en-");
setLang(en ? "en" : "ko");
document.fonts.ready.then(() => { glides.forEach(f => f()); root.classList.add("ready"); });
const to = document.getElementById(en ? h.slice(3) : h);
if (to && (page === "cv" || en)) document.fonts.ready.then(() => to.scrollIntoView());
}
