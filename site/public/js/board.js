// Task board, feature cards and hero stats, all rendered from tasks.json.

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const TRACK_LABEL = { ai: "AI", web: "Web", content: "Content", design: "Design" };
const LEVEL_LABEL = { "good-first-issue": "Good first issue", intermediate: "Intermediate", advanced: "Advanced" };
const PAGE = 12;

// Splits a task body into its summary paragraph(s) and acceptance-criteria bullets.
function splitBody(body) {
  const [summary, criteria = ""] = body.split(/\n+\*\*Acceptance criteria\*\*\n+/);
  const items = criteria.split("\n").filter((l) => /^\s*[-*] /.test(l)).map((l) => l.replace(/^\s*[-*] /, ""));
  return { summary: summary.trim(), items };
}
const inline = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");

export function initBoard({ repo, site }) {
  const $ = (s) => document.querySelector(s);
  let board = { features: [], tasks: [] };
  let track = "";
  let shown = PAGE;

  const claimUrl = (t) => {
    const f = board.features.find((x) => x.id === t.feature);
    const body = `I'd like to work on **${t.id}: ${t.title}** (${f?.name ?? t.feature}).\n\n${t.body}\n\n**My plan:**\n- \n\n_Claimed from https://${site}/#tasks_`;
    return `${repo}/issues/new?${new URLSearchParams({ title: `[${t.id}] ${t.title}`, body })}`;
  };
  const searchUrl = (t) => `${repo}/issues?q=${encodeURIComponent(`is:issue "[${t.id}]"`)}`;

  function renderTasks() {
    const feature = $("#f-feature").value, level = $("#f-level").value, status = $("#f-status").value;
    const list = board.tasks.filter((t) => (!track || t.track === track) && (!feature || t.feature === feature) && (!level || t.level === level) && (!status || t.status === status));
    $("#task-count").textContent = `${list.length} task${list.length === 1 ? "" : "s"} match.`;
    $("#more").hidden = list.length <= shown;
    $("#task-list").innerHTML = list.length
      ? list.slice(0, shown).map((t) => {
          const f = board.features.find((x) => x.id === t.feature);
          const { summary, items } = splitBody(t.body);
          const action = t.status === "done"
            ? `<span class="badge done">Shipped</span>`
            : `<span><a href="${searchUrl(t)}" rel="noopener">Taken?</a> · <a class="btn small" href="${claimUrl(t)}" rel="noopener">Claim on GitHub</a></span>`;
          return `<li class="task ${t.status}">
            <header><span class="id">${esc(t.id)}</span><span class="badge ${t.level}">${LEVEL_LABEL[t.level] ?? esc(t.level)}</span><span class="badge track">${TRACK_LABEL[t.track] ?? esc(t.track)}</span></header>
            <h3>${esc(t.title)}</h3>
            <p>${inline(summary)}</p>
            ${items.length ? `<details><summary>Acceptance criteria</summary><ul>${items.map((i) => `<li>${inline(i)}</li>`).join("")}</ul></details>` : ""}
            <footer><span>${esc(f?.name ?? t.feature)}</span>${action}</footer>
          </li>`;
        }).join("")
      : `<li class="empty card">No tasks match these filters. Try another track or set Level to All.</li>`;
  }

  function renderFeatures() {
    $("#features-grid").innerHTML = board.features.map((f) => {
      const tasks = board.tasks.filter((t) => t.feature === f.id);
      const done = tasks.filter((t) => t.status === "done").length;
      return `<article class="feature">
        <span class="badge track">${tasks.length} tasks</span>
        <h3>${esc(f.name)}</h3>
        <p>${esc(f.summary)}</p>
        <div class="meta"><span>${done} of ${tasks.length} done</span><span>${tasks.length - done} open</span></div>
        <div class="bar" role="img" aria-label="${done} of ${tasks.length} tasks done"><span style="width:${tasks.length ? Math.max(3, (100 * done) / tasks.length) : 0}%"></span></div>
        <a class="small" href="${repo}/blob/main/${f.module}" rel="noopener"><code>${esc(f.module)}</code></a>
      </article>`;
    }).join("");
  }

  function renderStats() {
    const open = board.tasks.filter((t) => t.status === "open");
    const stats = [["Open tasks", open.length], ["Good first issues", open.filter((t) => t.level === "good-first-issue").length], ["AI tasks", open.filter((t) => t.track === "ai").length], ["Toolkits", board.features.filter((f) => f.id !== "site").length]];
    $("#stats").innerHTML = stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  }

  document.querySelectorAll(".track-tabs button").forEach((b) => b.addEventListener("click", () => {
    track = b.dataset.track; shown = PAGE;
    document.querySelectorAll(".track-tabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    renderTasks();
  }));
  ["#f-feature", "#f-level", "#f-status"].forEach((id) => $(id).addEventListener("change", () => { shown = PAGE; renderTasks(); }));
  $("#more").addEventListener("click", () => { shown += PAGE * 2; renderTasks(); });

  fetch("/data/tasks.json")
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => {
      board = data;
      $("#f-feature").insertAdjacentHTML("beforeend", board.features.map((f) => `<option value="${f.id}">${esc(f.name)}</option>`).join(""));
      renderStats(); renderFeatures(); renderTasks();
    })
    .catch(() => {
      const msg = `<li class="err">Couldn't load the task board just now. Refresh, or read <a href="${repo}/blob/main/tasks.json">tasks.json on GitHub</a>.</li>`;
      $("#task-list").innerHTML = msg;
      $("#features-grid").innerHTML = "";
      $("#stats").innerHTML = "";
    });
}
