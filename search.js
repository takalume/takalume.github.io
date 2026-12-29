// Takalume サイト内検索（外部依存なし）
// search_index.json は build_search_index.py で全HTMLから再生成できる。
(function () {
  "use strict";

  function normalize(s) {
    return String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function tokenize(query) {
    return normalize(query).split(" ").filter(Boolean);
  }

  // 純粋な検索ロジック（nodeでもテスト可能）
  // index: [{url, title, headings:[...], text}]
  // 戻り値: [{url, title, score, snippet}] スコア降順
  function search(index, query) {
    var terms = tokenize(query);
    if (!terms.length || !Array.isArray(index)) return [];
    var results = [];
    index.forEach(function (page) {
      var title = normalize(page.title);
      var headings = normalize((page.headings || []).join(" "));
      var text = normalize(page.text);
      var hay = title + " " + headings + " " + text;
      var score = 0;
      for (var i = 0; i < terms.length; i++) {
        var t = terms[i];
        if (hay.indexOf(t) === -1) return; // 全語を含むページのみ
        if (title.indexOf(t) !== -1) score += 10;
        if (headings.indexOf(t) !== -1) score += 5;
        var pos = 0, count = 0;
        while (count < 5 && (pos = text.indexOf(t, pos)) !== -1) {
          count++; pos += t.length;
        }
        score += count;
      }
      var first = text.indexOf(terms[0]);
      var snippet = "";
      if (first !== -1) {
        var start = Math.max(0, first - 40);
        snippet = (start > 0 ? "…" : "") +
          String(page.text || "").slice(start, first + 80).trim() + "…";
      } else {
        snippet = String(page.text || "").slice(0, 100).trim() + "…";
      }
      results.push({ url: page.url, title: page.title, score: score, snippet: snippet });
    });
    results.sort(function (a, b) { return b.score - a.score; });
    return results;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { search: search, tokenize: tokenize, normalize: normalize };
    return;
  }

  // ブラウザ側
  var form = document.getElementById("search-form");
  var input = document.getElementById("search-input");
  var status = document.getElementById("search-status");
  var box = document.getElementById("search-results");
  if (!form || !input || !box) return;
  var index = null;

  function render(results, query) {
    box.textContent = "";
    if (!query.trim()) {
      status.textContent = "キーワードを入力してください。空白で区切ると、すべての言葉を含むページを探します。";
      return;
    }
    status.textContent = results.length
      ? results.length + "件見つかりました。"
      : "見つかりませんでした。言葉を変えてお試しください。";
    results.forEach(function (r) {
      var div = document.createElement("div");
      div.className = "search-result";
      var h = document.createElement("h3");
      var a = document.createElement("a");
      a.href = r.url;
      a.textContent = r.title || r.url;
      h.appendChild(a);
      var p = document.createElement("p");
      p.textContent = r.snippet;
      div.appendChild(h);
      div.appendChild(p);
      box.appendChild(div);
    });
  }

  function run() {
    var q = input.value;
    if (!index) return;
    render(search(index, q), q);
  }

  fetch("search_index.json")
    .then(function (res) {
      if (!res.ok) throw new Error("index load failed");
      return res.json();
    })
    .then(function (data) {
      index = data.pages || data;
      var q = new URLSearchParams(location.search).get("q");
      if (q) { input.value = q; }
      run();
    })
    .catch(function () {
      status.textContent = "検索インデックスを読み込めませんでした。各ページは上部のナビゲーションから開けます。";
    });

  form.addEventListener("submit", function (e) { e.preventDefault(); run(); });
  input.addEventListener("input", run);
})();
