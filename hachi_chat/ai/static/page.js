// 将来の掲示板連携用。質問はタブ内にのみ保持し、投稿しません。
function draft(q = "") {
  sessionStorage.setItem(tabKey + "draft", q);
  location.assign(routes.board + "?draft=1");
}
let calls = [],
  view = "home",
  active = -1;
try {
  ({ calls } = JSON.parse(sessionStorage[tabKey + "history"]));
} catch {}
function save() {
  try {
    sessionStorage[tabKey + "history"] = JSON.stringify({ calls });
  } catch {}
}
const cats = [
  [
    "ごみ・資源",
    "Trash2",
    "#ddf5e7",
    "#19815a",
    [0, 1, 2, 3, 6, 8, 10, 4, 5, 7, 9],
  ],
  ["転入手続き", "ClipboardList", "#e3efff", "#3d74be", [11, 12]],
  ["町会・自治会", "UsersRound", "#fff0d9", "#c67320", [13]],
  ["防災・避難", "ShieldCheck", "#ffe6e1", "#d55f4b", [14]],
  ["その他の相談", "MessagesSquare", "#eee9fd", "#8062b5", [-1]],
];

const list = (ids) =>
  '<div class="group">' +
  ids
    .map(
      (i) =>
        '<button class="item" onclick="ask(qs[' +
        i +
        '])"><span class="q">Q</span>' +
        qs[i] +
        icon("ChevronRight") +
        "</button>",
    )
    .join("") +
  "</div>";
const form = () =>
  '<form class="compose" onsubmit="event.preventDefault();ask(this.q.value)">' +
  icon("MessageCircle") +
  '<input name="q" maxlength="500" required aria-label="相談内容" placeholder="例：ごみ袋はどこで買える？"><button aria-label="質問を送信" class="send">' +
  icon("Send") +
  "</button></form>";
function home() {
  active = -1;
  main.innerHTML =
    '<section class="hero"><canvas class="land"></canvas><h1>八王子で、何にお困りですか？</h1><p>' +
    notice +
    "</p>" +
    form() +
    '</section><section class="wrap"><h2>カテゴリーから相談する</h2><div class="cats">' +
    cats
      .map(
        ([t, k, b, c], i) =>
          '<button class="cat" onclick="category(' +
          i +
          ')"><span class="symbol" style="background:' +
          b +
          ";color:" +
          c +
          '">' +
          icon(k) +
          "</span>" +
          t +
          "</button>",
      )
      .join("") +
    "</div><h2>よくある質問</h2>" +
    list([15, 0, 11, 13, 16]) +
    "</section>";
  paint($(".land"));
}
function category(i) {
  pop(
    cats[i][0],
    i === 4
      ? "<p>公式資料にない質問も試せます。</p>" +
          list([16]) +
          '<br><button class="outline" onclick="draft()">掲示板（準備中）</button>'
      : list(i === 0 ? [15, ...cats[i][4]] : cats[i][4]),
  );
}
function answer(i) {
  if (i === 15)
    return '八王子市の指定収集袋は、スーパーやコンビニなどの取扱店で購入できます。<div class="source"><small>出典　八王子市「八王子市のごみ・資源物の出し方について」<br>資料発行　2025年3月</small></div>';
  if (i < 0)
    return "手元の市の資料では確認できませんでした。八王子市の公式案内もご確認ください。";
  let d = docs[i];
  return "<b>" + d.title + "</b>" + esc(d.lines.join("\n")) + sources(d);
}
const pending = new Set();
async function ask(q) {
  q = q.trim();
  if (!q) return;
  dlg.close();
  if (active < 0) {
    calls.unshift([]);
    active = 0;
  }
  const thread = calls[active];
  if (pending.has(thread)) return;
  const token = thread.at(-1)?.token;
  const row = { q, i: -1, mode: "loading", token };
  thread.push(row);
  pending.add(thread);
  showChat(active);
  try {
    const r = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q, token }),
    });
    const data = await r.json();
    if (!r.ok)
      Object.assign(row, data, {
        mode: "error",
        error: data.error || "送信できませんでした。",
      });
    else Object.assign(row, data);
  } catch {
    Object.assign(row, {
      mode: "error",
      error: "通信できません。Flaskが起動しているか確認してください。",
    });
  } finally {
    pending.delete(thread);
    save();
    if (view === "home" && calls[active] === thread && !dlg.open)
      showChat(active);
  }
}
function references(row) {
  if (!row.refs?.length) return "";
  const label = row.origin === "saved"
    ? "市のサイトに接続できないため保存資料を使用。最新情報はリンク先をご確認ください。"
    : "八王子市公式サイトから取得";
  return "<br><small>" + label + "</small>" + row.refs.map((s) => {
    if (!/^https:\/\/www\.city\.hachioji\.tokyo\.jp\//.test(s.url)) return "";
    const link = sources({sources: [{url: esc(s.url), label: esc(s.label), date: esc(s.date)}]});
    if (!s.checked) return link;
    return link + "<small>取得 " + esc(s.checked) + "（日本時間）</small>" +
      "<details><summary>公式ページの抜粋を読む</summary>" + esc(s.excerpt) + "…</details>";
  }).join("");
}
function reply(row, n) {
  if (row.mode === "loading")
    return '<span role="status">回答を準備しています…</span>';
  if (row.mode === "error")
    return (
      esc(row.error) + references(row) +
      '<br><button class="outline" onclick="ask(calls[active][' +
      n +
      '].q)">再送信</button>'
    );
  if (row.mode === "missing") return esc(row.answer);
  if (row.refs) {
    const label = row.mode === "dify" ? "Dify · AI回答" : "資料検索デモ · 保存済みの要約";
    return "<small>" + label + "</small><br>" + esc(row.answer) + references(row);
  }
  // 更新前に保存したタブ内の履歴
  if (row.mode !== "dify")
    return "<small>資料検索デモ</small><br>" + answer(row.i);
  let ref =
    row.i === 15
      ? "<small>参考資料　八王子市「八王子市のごみ・資源物の出し方について」2025年3月発行</small>"
      : row.i >= 0
        ? "<small>質問に関連する資料</small>" + sources(docs[row.i])
        : "";
  return (
    "<small>Dify · AI回答</small><br>" +
    esc(row.answer) +
    (ref ? "<br>" + ref : "")
  );
}
function showChat(i) {
  dlg.close();
  active = i;
  view = "home";
  let thread = calls[i],
    last = thread.at(-1).i;
  main.innerHTML =
    '<section class="wrap discussion"><div class="between"><h2>くらし相談</h2><button class="outline" onclick="go(&quot;home&quot;)">' +
    icon("Plus") +
    "新しい相談</button></div><small>" +
    notice +
    "</small>" +
    thread
      .map(
        ({ q, i }, n) =>
          '<div class="question">' +
          esc(q) +
          '</div><div class="bot"><canvas></canvas><div class="answer">' +
          reply(thread[n], n) +
          '<div><button class="outline" onclick="draft(calls[active][' +
          n +
          '].q)">' +
          icon("UsersRound") +
          "掲示板（準備中）</button></div></div></div>",
      )
      .join("") +
    '<div class="askmore"><div class="chips">' +
    ([11, 12].includes(last) ? [11, 12, 13] : [15, 2, 0, 16])
      .map(
        (i) =>
          '<button class="outline" onclick="ask(qs[' +
          i +
          '])">' +
          qs[i] +
          "</button>",
      )
      .join("") +
    "</div>" +
    form() +
    "</div></section>";
  if (pending.has(thread))
    document
      .querySelectorAll(".compose input,.compose button,.chips button")
      .forEach((el) => (el.disabled = true));
  document.querySelectorAll(".bot canvas").forEach((c) => paint(c, true));
  $(".askmore").scrollIntoView({ block: "end" });
}
function historyView() {
  pop(
    "相談履歴",
    calls.length
      ? '<div class="group">' +
          calls
            .map(
              (t, i) =>
                '<button class="item" onclick="showChat(' +
                i +
                ')">' +
                icon("MessageCircle") +
                esc(t[0].q.slice(0, 40)) +
                icon("ChevronRight") +
                "</button>",
            )
            .join("") +
          '</div><br><button onclick="clearHistory()">' +
          icon("Trash2") +
          "履歴を消す</button>"
      : "このタブで相談した内容がここに表示されます。",
  );
}
function clearHistory() {
  if (confirm("このタブの相談履歴を消しますか？")) {
    calls = [];
    save();
    home();
  }
}
calls.flat().forEach((row) => {
  if (row.mode === "loading")
    Object.assign(row, { mode: "error", error: "通信が中断されました。" });
});
dlg.addEventListener("close", () => {
  if (
    !dlg.open &&
    view === "home" &&
    active >= 0 &&
    $(".answer [role=status]") &&
    !pending.has(calls[active])
  )
    showChat(active);
});

home();
const param = new URLSearchParams(location.search);
if (param.has("history")) historyView();
if (param.has("ask")) {
  const q = sessionStorage.getItem(tabKey + "question");
  sessionStorage.removeItem(tabKey + "question");
  if (q) {
    $(".compose input").value = q;
    $(".compose input").focus();
  }
}
