const $ = (s) => document.querySelector(s),
  main = $("main"),
  dlg = $("dialog");
const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.9">' +
  icons[k]
    .map(
      ([tag, attrs]) =>
        "<" +
        tag +
        " " +
        Object.entries(attrs)
          .map(([a, b]) => a + '="' + b + '"')
          .join(" ") +
        "/>",
    )
    .join("") +
  "</svg>";
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
function pop(title, body) {
  $("#dialogBody").innerHTML =
    '<div class="between"><h2>' +
    title +
    '</h2><button aria-label="閉じる" onclick="dlg.close()">' +
    icon("X") +
    "</button></div>" +
    body;
  if (!dlg.open) dlg.showModal();
}
function sources(d) {
  return d.sources
    .map(
      (s) =>
        '<div class="source"><a href="' +
        s.url +
        '" target="_blank" rel="noopener">八王子市「' +
        s.label +
        "」 " +
        icon("ExternalLink") +
        "</a><small>更新日　" +
        s.date +
        "</small></div>",
    )
    .join("");
}

function go(v) {
  location.assign(routes[v === "home" ? "ai" : v]);
}
function openHistory() {
  if (typeof historyView === "function") historyView();
  else location.assign(routes.ai + "?history=1");
}
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon)));
paint($("#face"), true);
