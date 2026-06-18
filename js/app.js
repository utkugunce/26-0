/* 26-0 — Uygulama katmanı: ekranlar, çark, kadro kurma, sezon ve canlı maç merkezi. */
(function () {
  "use strict";
  var D = window.DATA, E = window.ENGINE;

  /* ================= Durum ================= */

  var state = null;

  function newState() {
    return {
      phase: "identity",
      identity: null,
      identityRespinUsed: false,
      squad: [null, null, null, null, null, null, null], // DATA.SLOTS sırasıyla
      slotIndex: 0,
      respinsLeft: 3,
      pendingOffer: null,   // {club, era, candidates:[id]}
      coach: null,
      coachOffer: null,     // [id, id, id]
      opponents: [],        // 13 rakip kulüp id
      fixtures: [],         // 26 hafta × 7 maç
      week: 0,
      table: {},
      results: [],          // kullanıcının maç sonuçları
      lost: false,
      continueAfterLoss: false,
      seasonStats: {}       // playerId -> yıldız sayısı
    };
  }

  function save() {
    try { localStorage.setItem(D.STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }
  function loadSave() {
    try {
      var raw = localStorage.getItem(D.STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function clearSave() {
    try { localStorage.removeItem(D.STORAGE_KEY); } catch (e) {}
  }

  function getRecords() {
    try {
      return JSON.parse(localStorage.getItem(D.RECORDS_KEY)) || { bestWins: 0, bestPoints: 0, titles: 0 };
    } catch (e) { return { bestWins: 0, bestPoints: 0, titles: 0 }; }
  }
  function updateRecords(wins, points, champion) {
    var r = getRecords();
    r.bestWins = Math.max(r.bestWins, wins);
    r.bestPoints = Math.max(r.bestPoints, points);
    if (champion) r.titles++;
    try { localStorage.setItem(D.RECORDS_KEY, JSON.stringify(r)); } catch (e) {}
  }

  /* ================= Yardımcılar ================= */

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmt(tpl, map) {
    return tpl.replace(/\{(\w+)\}/g, function (_, k) { return map[k] !== undefined ? map[k] : "{" + k + "}"; });
  }

  function squadPlayers() {
    return state.squad.filter(Boolean).map(D.playerById);
  }
  function usedPersons() {
    var set = {};
    squadPlayers().forEach(function (p) { set[p.person] = true; });
    return set;
  }
  function myPower() {
    return E.teamPower(state.squad, state.coach);
  }
  function myWins() {
    return state.results.filter(function (r) { return r.setsUs === 3; }).length;
  }
  function myPoints() {
    return state.results.reduce(function (s, r) { return s + E.leaguePoints(r.setsUs, r.setsOpp); }, 0);
  }
  function teamName() {
    var c = D.clubById(state.identity);
    return c ? c.name : "Rüya Takımı";
  }

  function setTheme(clubId) {
    var c = D.clubById(clubId);
    if (!c) return;
    document.documentElement.style.setProperty("--accent", c.c1);
    document.documentElement.style.setProperty("--accent2", c.c2);
  }

  var SCREENS = ["start", "identity", "squad", "season", "match", "end"];
  function show(name) {
    SCREENS.forEach(function (s) { $("screen-" + s).hidden = (s !== name); });
    window.scrollTo(0, 0);
  }

  /* ================= Çark ================= */

  var wheelRotations = {}; // elementId -> birikmiş dönüş

  function renderWheel(elw, segments) {
    var n = segments.length, ang = 360 / n;
    var stops = [];
    for (var i = 0; i < n; i++) {
      stops.push(segments[i].color + " " + (i * ang) + "deg " + ((i + 1) * ang) + "deg");
    }
    elw.style.background = "conic-gradient(" + stops.join(",") + ")";
    elw.innerHTML = "";
    for (var j = 0; j < n; j++) {
      var lab = el("div", "wheel-label");
      lab.style.transform = "rotate(" + (j * ang + ang / 2) + "deg)";
      var span = el("span", "", esc(segments[j].label));
      span.style.color = segments[j].text || "#fff";
      lab.appendChild(span);
      elw.appendChild(lab);
    }
    elw.style.transform = "rotate(" + (wheelRotations[elw.id] || 0) + "deg)";
  }

  function spinWheel(elw, segments, onDone) {
    var n = segments.length, ang = 360 / n;
    var target = Math.floor(Math.random() * n);
    var center = target * ang + ang / 2;
    var current = wheelRotations[elw.id] || 0;
    // Hedef segmentin merkezi üstteki ibreye gelsin; +5 tam tur
    var goal = Math.ceil(current / 360) * 360 + 360 * 5 + (360 - center);
    wheelRotations[elw.id] = goal;
    elw.classList.add("spinning");
    requestAnimationFrame(function () {
      elw.style.transform = "rotate(" + goal + "deg)";
    });
    var fired = false;
    function finish() {
      if (fired) return;
      fired = true;
      elw.classList.remove("spinning");
      onDone(target);
    }
    elw.addEventListener("transitionend", finish, { once: true });
    setTimeout(finish, 4600); // güvenlik
  }

  /* ================= Başlangıç ekranı ================= */

  function renderStart() {
    show("start");
    var rec = getRecords();
    $("recordsBox").innerHTML =
      "<div class='rec'><span>" + rec.titles + "</span>Namağlup Şampiyonluk</div>" +
      "<div class='rec'><span>" + rec.bestWins + "</span>En İyi Galibiyet Serisi</div>" +
      "<div class='rec'><span>" + rec.bestPoints + "</span>Puan Rekoru (maks. 78)</div>";
    var s = loadSave();
    var resumable = s && (s.phase === "identity" || s.phase === "squad" || s.phase === "season");
    $("btnContinue").hidden = !resumable;
  }

  /* ================= Kulüp kimliği ================= */

  function identitySegments() {
    return D.CLUBS.map(function (c) {
      return { label: c.short, color: c.c1, text: c.c2, club: c };
    });
  }

  function renderIdentity() {
    show("identity");
    var res = $("identityResult");
    res.hidden = true;
    res.innerHTML = "";
    renderWheel($("identityWheel"), identitySegments());
    $("btnSpinIdentity").disabled = false;
  }

  function onSpinIdentity() {
    var segs = identitySegments();
    $("btnSpinIdentity").disabled = true;
    spinWheel($("identityWheel"), segs, function (idx) {
      var club = segs[idx].club;
      state.identity = club.id;
      setTheme(club.id);
      save();
      var res = $("identityResult");
      res.hidden = false;
      res.innerHTML =
        "<div class='club-badge' style='--cb1:" + club.c1 + ";--cb2:" + club.c2 + "'>" + esc(club.short) + "</div>" +
        "<h3>" + esc(club.name) + "</h3>" +
        "<p>Rüya kadron bu sezon <strong>" + esc(club.name) + "</strong> formasıyla sahada!</p>" +
        "<div class='btn-row'>" +
        "<button class='btn btn-primary' id='btnIdentityOk'>Kadroyu Kurmaya Başla</button>" +
        (state.identityRespinUsed ? "" : "<button class='btn btn-ghost' id='btnIdentityRespin'>Tekrar Çevir (1 hak)</button>") +
        "</div>";
      $("btnIdentityOk").onclick = confirmIdentity;
      var rs = $("btnIdentityRespin");
      if (rs) rs.onclick = function () {
        state.identityRespinUsed = true;
        save();
        renderIdentity();
        onSpinIdentity();
      };
    });
  }

  function confirmIdentity() {
    state.opponents = D.CLUBS.filter(function (c) { return c.id !== state.identity; }).map(function (c) { return c.id; });
    state.fixtures = E.buildFixtures(state.opponents);
    state.phase = "squad";
    save();
    renderSquad();
  }

  /* ================= Kadro kurma ================= */

  function slotStoreKeys() { // kort üzerindeki yerleşim sırası
    return [2, 4, 1, 0, 5, 3, 6]; // görsel dizilim için indeks haritası
  }

  function renderSquad() {
    show("squad");
    setTheme(state.identity);
    $("squadTitle").textContent = teamName() + " — Rüya Kadronu Kur";
    $("squadSub").textContent = "Her mevki için çark, bir kulüp + dönem seçer; o dönemin efsanelerinden birini kadrona kat.";
    renderCourt();
    renderChemistry();
    renderPickStage();
  }

  function renderCourt() {
    var court = $("court");
    court.innerHTML = "";
    var net = el("div", "court-net");
    court.appendChild(net);
    var grid = el("div", "court-grid");
    slotStoreKeys().forEach(function (slotIdx) {
      grid.appendChild(slotCard(slotIdx));
    });
    // Koç kartı
    var coachCard = el("div", "slot-card coach-slot" + (state.slotIndex === 7 && !state.coach ? " active" : ""));
    if (state.coach) {
      var co = D.coachById(state.coach);
      coachCard.innerHTML = "<div class='slot-pos'>Koç</div><div class='slot-name'>" + esc(co.name) + "</div><div class='slot-rating'>" + co.rating + "</div>";
    } else {
      coachCard.innerHTML = "<div class='slot-pos'>Koç</div><div class='slot-empty'>—</div>";
    }
    grid.appendChild(coachCard);
    court.appendChild(grid);
  }

  function slotCard(i) {
    var slot = D.SLOTS[i];
    var pid = state.squad[i];
    var card = el("div", "slot-card" + (i === state.slotIndex ? " active" : ""));
    if (pid) {
      var p = D.playerById(pid);
      var club = D.clubById(p.club);
      card.innerHTML =
        "<div class='slot-pos'>" + esc(slot.label) + "</div>" +
        "<div class='slot-name'>" + esc(p.name) + "</div>" +
        "<div class='slot-meta'><span class='chip' style='background:" + club.c1 + ";color:" + club.c2 + "'>" + esc(club.short) + "</span><span class='slot-rating'>" + p.rating + "</span></div>";
    } else {
      card.innerHTML = "<div class='slot-pos'>" + esc(slot.label) + "</div><div class='slot-empty'>—</div>";
    }
    return card;
  }

  function renderChemistry() {
    var ids = state.squad.filter(Boolean);
    var chem = ids.length >= 2 ? E.chemistryOf(ids) : 0;
    $("chemFill").style.width = (chem * 10) + "%";
    $("chemVal").textContent = chem.toFixed(1);
    if (ids.length === 7) {
      $("powerVal").textContent = myPower().toFixed(1);
    } else {
      $("powerVal").textContent = "—";
    }
  }

  // Mevki için çevrilebilir kulüp+dönem kombinasyonları
  function combosFor(posKey) {
    var used = usedPersons();
    var map = {};
    D.PLAYERS.forEach(function (p) {
      if (p.pos !== posKey || used[p.person]) return;
      var key = p.club + "||" + p.era;
      (map[key] = map[key] || []).push(p.id);
    });
    return Object.keys(map).map(function (key) {
      var parts = key.split("||");
      return { club: parts[0], era: parts[1], candidates: map[key] };
    });
  }

  function comboSegments(combos) {
    return combos.map(function (c) {
      var club = D.clubById(c.club);
      return { label: club.short, color: club.c1, text: club.c2, combo: c };
    });
  }

  function renderPickStage() {
    var stage = $("pickStage");
    stage.innerHTML = "";

    if (state.slotIndex < 7) {
      var slot = D.SLOTS[state.slotIndex];
      if (state.pendingOffer) return renderOffer(stage, slot);

      stage.appendChild(el("h3", "pick-title", "Sıradaki mevki: <span class='hl'>" + esc(slot.label) + "</span>"));
      stage.appendChild(el("p", "pick-sub", "Çark hangi kulübün hangi dönemini getirecek?"));
      var wrap = el("div", "wheel-wrap small");
      wrap.innerHTML = "<div class='wheel-pointer'>▼</div><div class='wheel' id='squadWheel'></div>";
      stage.appendChild(wrap);
      var combos = combosFor(slot.key);
      renderWheel(wrap.querySelector("#squadWheel"), comboSegments(combos));
      var btn = el("button", "btn btn-primary btn-lg", "ÇARKI ÇEVİR");
      btn.onclick = function () {
        btn.disabled = true;
        var segs = comboSegments(combosFor(slot.key));
        renderWheel($("squadWheel"), segs);
        spinWheel($("squadWheel"), segs, function (idx) {
          var combo = segs[idx].combo;
          // En fazla 3 aday sun
          var cand = combo.candidates.slice();
          while (cand.length > 3) cand.splice(Math.floor(Math.random() * cand.length), 1);
          state.pendingOffer = { club: combo.club, era: combo.era, candidates: cand };
          save();
          renderPickStage();
        });
      };
      var act = el("div", "wheel-actions");
      act.appendChild(btn);
      stage.appendChild(act);
      return;
    }

    // Koç seçimi
    if (!state.coach) return renderCoachPick(stage);

    // Kadro tamam
    renderSquadDone(stage);
  }

  function renderOffer(stage, slot) {
    var offer = state.pendingOffer;
    var club = D.clubById(offer.club);
    stage.appendChild(el("h3", "pick-title",
      "<span class='chip big' style='background:" + club.c1 + ";color:" + club.c2 + "'>" + esc(club.name) + "</span> · " + esc(offer.era)));
    stage.appendChild(el("p", "pick-sub", esc(slot.label) + " mevkisi için bir efsane seç:"));

    var row = el("div", "cand-row");
    offer.candidates.forEach(function (pid) {
      var p = D.playerById(pid);
      var card = el("div", "player-card");
      card.style.setProperty("--pc1", club.c1);
      card.style.setProperty("--pc2", club.c2);
      card.innerHTML =
        "<div class='pc-top'><span class='pc-pos'>" + esc(D.POS_NAMES[p.pos]) + "</span><span class='pc-rating'>" + p.rating + "</span></div>" +
        "<div class='pc-avatar'>" + esc(initials(p.name)) + "</div>" +
        "<div class='pc-name'>" + esc(p.name) + "</div>" +
        "<div class='pc-era'>" + esc(club.short) + " · " + esc(offer.era) + "</div>" +
        "<div class='pc-note'>" + esc(p.note || "") + "</div>" +
        "<button class='btn btn-primary btn-sm'>KADROYA KAT</button>";
      card.querySelector("button").onclick = function () {
        state.squad[state.slotIndex] = pid;
        state.pendingOffer = null;
        state.slotIndex++;
        save();
        renderSquad();
      };
      row.appendChild(card);
    });
    stage.appendChild(row);

    var act = el("div", "wheel-actions");
    if (state.respinsLeft > 0) {
      var rb = el("button", "btn btn-ghost", "Yeniden Çevir (" + state.respinsLeft + " hak)");
      rb.onclick = function () {
        state.respinsLeft--;
        state.pendingOffer = null;
        save();
        renderPickStage();
      };
      act.appendChild(rb);
    } else {
      act.appendChild(el("p", "pick-sub", "Yeniden çevirme hakkın kalmadı."));
    }
    stage.appendChild(act);
  }

  function initials(name) {
    return name.split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 3).toLocaleUpperCase("tr");
  }

  function renderCoachPick(stage) {
    if (!state.coachOffer) {
      var pool = D.COACHES.map(function (c) { return c.id; });
      var offer = [];
      while (offer.length < 3 && pool.length) {
        offer.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      }
      state.coachOffer = offer;
      save();
    }
    stage.appendChild(el("h3", "pick-title", "Son adım: <span class='hl'>Koçunu seç</span>"));
    stage.appendChild(el("p", "pick-sub", "Kadronla uyumlu koç ekstra güç katar (kadronda kulübünden 3+ oyuncu varsa +2)."));
    var row = el("div", "cand-row");
    state.coachOffer.forEach(function (cid) {
      var c = D.coachById(cid);
      var club = c.club ? D.clubById(c.club) : null;
      var bonus = E.coachBonus(cid, state.squad.filter(Boolean));
      var card = el("div", "player-card coach-card");
      card.innerHTML =
        "<div class='pc-top'><span class='pc-pos'>Koç" + (club ? " · " + esc(club.short) : " · Milli Takım") + "</span><span class='pc-rating'>" + c.rating + "</span></div>" +
        "<div class='pc-avatar'>" + esc(initials(c.name)) + "</div>" +
        "<div class='pc-name'>" + esc(c.name) + "</div>" +
        "<div class='pc-note'>" + esc(c.note) + "</div>" +
        "<div class='pc-era'>Bu kadroyla bonus: +" + bonus + "</div>" +
        "<button class='btn btn-primary btn-sm'>GÖREVE GETİR</button>";
      card.querySelector("button").onclick = function () {
        state.coach = cid;
        save();
        renderSquad();
      };
      row.appendChild(card);
    });
    stage.appendChild(row);
  }

  function renderSquadDone(stage) {
    stage.appendChild(el("h3", "pick-title", "Kadro hazır! 🏐"));
    var power = myPower();
    var chem = E.chemistryOf(state.squad);
    stage.appendChild(el("p", "pick-sub",
      "Takım gücü <strong>" + power.toFixed(1) + "</strong> · Kimya <strong>" + chem.toFixed(1) + "/10</strong>. " +
      "Şimdi 26 maçlık namağlup yolculuğu başlıyor."));
    var btn = el("button", "btn btn-primary btn-xl", "SEZONU BAŞLAT");
    btn.onclick = function () {
      state.phase = "season";
      save();
      renderSeason();
    };
    stage.appendChild(btn);
  }

  /* ================= Sezon ================= */

  function userMatchOfWeek(w) {
    var round = state.fixtures[w];
    for (var i = 0; i < round.length; i++) {
      if (round[i].home === "USER" || round[i].away === "USER") return round[i];
    }
    return null;
  }

  function renderSeason() {
    show("season");
    setTheme(state.identity);
    var wins = myWins(), losses = state.results.length - wins;
    var badge = state.lost
      ? "<span class='badge badge-lost'>Seri bozuldu</span>"
      : "<span class='badge badge-alive'>NAMAĞLUP</span>";
    $("seasonHeader").innerHTML =
      "<div><h2>" + esc(teamName()) + " Rüya Kadrosu</h2>" +
      "<p>" + Math.min(state.week + 1, 26) + ". Hafta · " + wins + "G " + losses + "M · " + myPoints() + " puan</p></div>" + badge;

    renderNextMatch();
    renderFixtures();
    renderStandings();
    renderSquadMini();
  }

  var chosenTactic = null;

  function renderNextMatch() {
    var card = $("nextMatchCard");
    if (state.week >= 26) {
      card.innerHTML = "<h3 class='card-title'>Sezon tamamlandı</h3>";
      finishSeason();
      return;
    }
    var m = userMatchOfWeek(state.week);
    var home = m.home === "USER";
    var oppId = home ? m.away : m.home;
    var opp = D.clubById(oppId);
    chosenTactic = chosenTactic || "denge";

    var tacticBtns = D.TACTICS.map(function (t) {
      return "<button class='tactic-btn" + (chosenTactic === t.id ? " sel" : "") + "' data-t='" + t.id + "'>" +
        t.icon + " " + esc(t.name) + "<small>" + esc(t.desc) + "</small></button>";
    }).join("");

    card.innerHTML =
      "<h3 class='card-title'>" + (state.week + 1) + ". Hafta · " + (home ? "İç Saha" : "Deplasman") + "</h3>" +
      "<div class='vs-row'>" +
      "<div class='vs-team'><div class='club-badge sm' style='--cb1:var(--accent);--cb2:var(--accent2)'>SEN</div><strong>" + esc(teamName()) + "</strong><span>Rüya Kadrosu</span></div>" +
      "<div class='vs-x'>VS</div>" +
      "<div class='vs-team'><div class='club-badge sm' style='--cb1:" + opp.c1 + ";--cb2:" + opp.c2 + "'>" + esc(opp.short) + "</div><strong>" + esc(opp.name) + "</strong><span>Güç: " + stars(opp.power) + "</span></div>" +
      "</div>" +
      "<div class='tactic-row'>" + tacticBtns + "</div>" +
      "<button class='btn btn-primary btn-xl' id='btnPlay'>MAÇA ÇIK 🏐</button>";

    card.querySelectorAll(".tactic-btn").forEach(function (b) {
      b.onclick = function () {
        chosenTactic = b.getAttribute("data-t");
        renderNextMatch();
      };
    });
    $("btnPlay").onclick = function () { startMatch(oppId, home, chosenTactic); };
  }

  function stars(power) {
    var n = Math.round((power - 70) / 5); // 74→1, 94→5
    n = Math.max(1, Math.min(5, n));
    var s = "";
    for (var i = 0; i < 5; i++) s += i < n ? "★" : "☆";
    return s;
  }

  function renderFixtures() {
    var box = $("fixtureList");
    box.innerHTML = "";
    for (var w = 0; w < 26; w++) {
      var m = userMatchOfWeek(w);
      var home = m.home === "USER";
      var opp = D.clubById(home ? m.away : m.home);
      var res = state.results[w];
      var row = el("div", "fx-row" + (w === state.week ? " now" : ""));
      var score = "";
      if (res) {
        var winCls = res.setsUs === 3 ? "fx-win" : "fx-loss";
        score = "<span class='" + winCls + "'>" + res.setsUs + "-" + res.setsOpp + "</span>";
      } else {
        score = "<span class='fx-pending'>–</span>";
      }
      row.innerHTML =
        "<span class='fx-week'>" + (w + 1) + "</span>" +
        "<span class='chip' style='background:" + opp.c1 + ";color:" + opp.c2 + "'>" + esc(opp.short) + "</span>" +
        "<span class='fx-name'>" + esc(opp.name) + "</span>" +
        "<span class='fx-ha'>" + (home ? "İÇ" : "DEP") + "</span>" + score;
      box.appendChild(row);
    }
    var now = box.querySelector(".now");
    if (now) now.scrollIntoView({ block: "nearest" });
  }

  function renderStandings() {
    var rows = E.sortedStandings(state.table);
    if (!rows.length) {
      $("standingsBox").innerHTML = "<p class='pick-sub'>İlk hafta maçları sonrası oluşacak.</p>";
      return;
    }
    var html = "<table><thead><tr><th></th><th class='tl'>Takım</th><th>O</th><th>G</th><th>M</th><th>P</th></tr></thead><tbody>";
    rows.forEach(function (r, i) {
      var isUser = r.id === "USER";
      var name = isUser ? teamName() + " ⭐" : D.clubById(r.id).name;
      html += "<tr class='" + (isUser ? "me" : "") + "'><td>" + (i + 1) + "</td><td class='tl'>" + esc(name) + "</td>" +
        "<td>" + r.played + "</td><td>" + r.won + "</td><td>" + r.lost + "</td><td><strong>" + r.points + "</strong></td></tr>";
    });
    $("standingsBox").innerHTML = html + "</tbody></table>";
  }

  function renderSquadMini() {
    var box = $("squadMini");
    box.innerHTML = "";
    state.squad.forEach(function (pid, i) {
      var p = D.playerById(pid);
      var club = D.clubById(p.club);
      var row = el("div", "mini-row");
      row.innerHTML =
        "<span class='chip' style='background:" + club.c1 + ";color:" + club.c2 + "'>" + esc(club.short) + "</span>" +
        "<span class='mini-name'>" + esc(p.name) + "</span>" +
        "<span class='mini-pos'>" + esc(D.SLOTS[i].label) + "</span>" +
        "<span class='mini-rate'>" + p.rating + "</span>";
      box.appendChild(row);
    });
    var co = D.coachById(state.coach);
    var crow = el("div", "mini-row coach");
    crow.innerHTML = "<span class='chip' style='background:#444;color:#fff'>KOÇ</span><span class='mini-name'>" + esc(co.name) + "</span><span class='mini-pos'></span><span class='mini-rate'>" + co.rating + "</span>";
    box.appendChild(crow);
  }

  /* ================= Maç merkezi ================= */

  var matchCtx = null; // aktif maç oynatma durumu

  function opponentTactic(club) {
    var styleMap = { servis: "servis", blok: "blok", denge: "denge", atak: "denge" };
    var fav = styleMap[club.style] || "denge";
    if (Math.random() < 0.5) return fav;
    return E.pick(D.TACTICS).id;
  }

  function startMatch(oppId, home, tactic) {
    var opp = D.clubById(oppId);
    var oppTac = opponentTactic(opp);
    var sim = E.simulateUserMatch({
      power: myPower(),
      oppPower: opp.power,
      home: home,
      tactic: tactic,
      oppTactic: oppTac
    });
    matchCtx = {
      opp: opp, home: home, tactic: tactic, oppTactic: oppTac,
      sim: sim,
      setIdx: 0, evIdx: 0,
      setsUs: 0, setsOpp: 0,
      doneSets: [],
      fast: false,
      timer: null,
      starPoints: {},
      finished: false
    };
    show("match");
    $("matchEnd").hidden = true;
    $("matchEnd").innerHTML = "";
    $("feed").innerHTML = "";
    $("btnSpeed").textContent = "Tempo: Detaylı";
    $("momLeft").textContent = "SEN";
    $("momRight").textContent = opp.short;
    feedNote((home ? "İç sahada" : "Deplasmanda") + " " + opp.name + " karşısındayız. Taktiğin: " + D.tacticById(tactic).name + ". Maç başlıyor!");
    renderScoreboard(0, 0);
    scheduleNext(600);
  }

  function renderScoreboard(usPts, oppPts) {
    var c = matchCtx;
    var setChips = c.doneSets.map(function (s) {
      return "<span class='set-chip " + (s.us > s.opp ? "w" : "l") + "'>" + s.us + "-" + s.opp + "</span>";
    }).join("");
    $("scoreboard").innerHTML =
      "<div class='sb-team'><strong>" + esc(teamName()) + "</strong><span class='sb-sets'>" + c.setsUs + "</span></div>" +
      "<div class='sb-mid'><div class='sb-pts'>" + usPts + " : " + oppPts + "</div><div class='sb-setno'>" + (c.doneSets.length + 1) + ". Set</div><div class='sb-chips'>" + setChips + "</div></div>" +
      "<div class='sb-team'><span class='sb-sets'>" + c.setsOpp + "</span><strong>" + esc(c.opp.name) + "</strong></div>";
  }

  function feedLine(html, cls) {
    var f = $("feed");
    var line = el("div", "feed-line " + (cls || ""));
    line.innerHTML = html;
    f.prepend(line);
    while (f.children.length > 60) f.removeChild(f.lastChild);
  }
  function feedNote(text) { feedLine("<em>" + esc(text) + "</em>", "note"); }

  function pickByPos(positions) {
    var pool = [];
    squadPlayers().forEach(function (p) {
      if (positions.indexOf(p.pos) !== -1) {
        var w = Math.max(1, p.rating - 80);
        for (var i = 0; i < w; i++) pool.push(p);
      }
    });
    return pool.length ? E.pick(pool) : squadPlayers()[0];
  }

  function commentFor(ev) {
    var C = D.COMMENTARY, c = matchCtx;
    var club = c.opp.short;
    switch (ev.type) {
      case "attack": {
        var p = pickByPos(["OH", "O"]);
        addStar(p.id);
        return { html: fmt(E.pick(C.ourAttack), { p: bold(p.name) }), cls: "us" };
      }
      case "attackDig": {
        var lib = squadPlayers().filter(function (x) { return x.pos === "L"; })[0];
        var att = pickByPos(["OH", "O"]);
        addStar(att.id); if (lib) addStar(lib.id);
        return { html: fmt(E.pick(C.ourAttackAfterDig), { L: bold(lib ? lib.name : "Libero"), p: bold(att.name) }), cls: "us" };
      }
      case "block": {
        var mb = pickByPos(["MB", "MB", "OH"]);
        addStar(mb.id);
        return { html: fmt(E.pick(C.ourBlock), { p: bold(mb.name) }), cls: "us" };
      }
      case "ace": {
        var sv = pickByPos(["S", "O", "OH"]);
        addStar(sv.id);
        return { html: fmt(E.pick(C.ourAce), { p: bold(sv.name) }), cls: "us" };
      }
      case "oppError": return { html: fmt(E.pick(C.oppError), { club: club }), cls: "us soft" };
      case "oppAttack": return { html: fmt(E.pick(C.oppAttack), { club: club }), cls: "opp" };
      case "oppBlock": return { html: fmt(E.pick(C.oppBlock), { club: club }), cls: "opp" };
      case "oppAce": return { html: fmt(E.pick(C.oppAce), { club: club }), cls: "opp" };
      default: return { html: E.pick(C.ourError), cls: "opp soft" };
    }
  }

  function bold(s) { return "<strong>" + esc(s) + "</strong>"; }

  function addStar(pid) {
    matchCtx.starPoints[pid] = (matchCtx.starPoints[pid] || 0) + 1;
  }

  function updateMomentum(ev) {
    // Son sayıların dengesi: runUs/runOpp üzerinden basit gösterim
    var bal = 50 + (ev.runUs * 9) - (ev.runOpp * 9);
    $("momFill").style.width = Math.max(8, Math.min(92, bal)) + "%";
  }

  function scheduleNext(delay) {
    var c = matchCtx;
    if (!c || c.finished) return;
    clearTimeout(c.timer);
    c.timer = setTimeout(stepMatch, delay);
  }

  function stepMatch() {
    var c = matchCtx;
    if (!c || c.finished) return;
    var set = c.sim.sets[c.setIdx];

    if (c.evIdx >= set.events.length) {
      // Set bitti
      c.doneSets.push({ us: set.us, opp: set.opp });
      if (set.us > set.opp) { c.setsUs++; feedNote((c.doneSets.length) + ". seti " + set.us + "-" + set.opp + " ALDIK! 🙌"); }
      else { c.setsOpp++; feedNote((c.doneSets.length) + ". set " + set.us + "-" + set.opp + " rakibin..."); }
      renderScoreboard(0, 0);
      c.setIdx++;
      c.evIdx = 0;
      if (c.setIdx >= c.sim.sets.length) return endMatch();
      feedNote((c.setIdx + 1) + ". set başlıyor.");
      return scheduleNext(c.fast ? 150 : 900);
    }

    var ev = set.events[c.evIdx];
    c.evIdx++;
    var target = (c.doneSets.length === 4) ? 15 : 25;

    if (!c.fast || c.evIdx % 4 === 0 || ev.us >= target - 2 || ev.opp >= target - 2) {
      var com = commentFor(ev);
      feedLine("<span class='feed-score'>" + ev.us + "-" + ev.opp + "</span> " + com.html, com.cls + (ev.win ? "" : ""));
    } else if (ev.win) {
      addStar(pickByPos(["OH", "O"]).id);
    }

    // Mola, set/maç sayısı anonsları
    if (ev.runOpp === 4) {
      var co = D.coachById(state.coach);
      feedNote(fmt(E.pick(D.COMMENTARY.timeout), { coach: co.name }));
    }
    if (ev.us === target - 1 && ev.opp < target - 1) {
      feedNote(c.setsUs === 2 ? D.COMMENTARY.matchPointUs : D.COMMENTARY.setPointUs);
    } else if (ev.opp === target - 1 && ev.us < target - 1) {
      feedNote(c.setsOpp === 2 ? D.COMMENTARY.matchPointOpp : D.COMMENTARY.setPointOpp);
    }

    renderScoreboard(ev.us, ev.opp);
    updateMomentum(ev);
    scheduleNext(c.fast ? 60 : 380);
  }

  function skipMatch() {
    var c = matchCtx;
    if (!c || c.finished) return;
    clearTimeout(c.timer);
    // Kalan olayları yıldız istatistiğine işle
    for (var s = c.setIdx; s < c.sim.sets.length; s++) {
      var set = c.sim.sets[s];
      var from = (s === c.setIdx) ? c.evIdx : 0;
      for (var i = from; i < set.events.length; i++) {
        if (set.events[i].win) addStar(pickByPos(["OH", "O"]).id);
      }
      if (s >= c.doneSets.length + (s === c.setIdx && c.evIdx > 0 ? 0 : 0)) {} // no-op
    }
    c.doneSets = c.sim.sets.map(function (st) { return { us: st.us, opp: st.opp }; });
    c.setsUs = c.sim.setsUs;
    c.setsOpp = c.sim.setsOpp;
    endMatch();
  }

  function endMatch() {
    var c = matchCtx;
    if (c.finished) return;
    c.finished = true;
    clearTimeout(c.timer);
    renderScoreboard(
      c.doneSets.length ? c.doneSets[c.doneSets.length - 1].us : 0,
      c.doneSets.length ? c.doneSets[c.doneSets.length - 1].opp : 0
    );

    var won = c.sim.won;
    var scores = c.sim.sets.map(function (s) { return [s.us, s.opp]; });

    // Maçın yıldızı
    var starId = null, best = -1;
    Object.keys(c.starPoints).forEach(function (pid) {
      if (c.starPoints[pid] > best) { best = c.starPoints[pid]; starId = pid; }
    });
    if (!starId) starId = state.squad[2];
    state.seasonStats[starId] = (state.seasonStats[starId] || 0) + 1;

    // Sonucu işle
    state.results.push({
      week: state.week, oppId: c.opp.id, home: c.home,
      setsUs: c.sim.setsUs, setsOpp: c.sim.setsOpp,
      scores: scores, tactic: c.tactic, oppTactic: c.oppTactic, star: starId
    });
    E.applyResult(state.table, "USER", c.sim.setsUs, c.sim.setsOpp);
    E.applyResult(state.table, c.opp.id, c.sim.setsOpp, c.sim.setsUs);

    // Haftanın diğer maçları
    state.fixtures[state.week].forEach(function (m) {
      if (m.home === "USER" || m.away === "USER") return;
      var A = D.clubById(m.home), B = D.clubById(m.away);
      var q = E.quickMatch(A.power + 1.0, B.power); // küçük ev avantajı
      E.applyResult(state.table, m.home, q.setsA, q.setsB);
      E.applyResult(state.table, m.away, q.setsB, q.setsA);
    });

    if (!won) state.lost = true;
    state.week++;
    save();

    // Sonuç paneli
    var lp = E.leaguePoints(c.sim.setsUs, c.sim.setsOpp);
    var edge = E.tacticEdge(c.tactic, c.oppTactic);
    var tacName = D.tacticById(c.tactic).name, oppTacName = D.tacticById(c.oppTactic).name;
    var edgeText = edge > 0 ? "Taktik üstünlüğü sendeydi! ✅" : edge < 0 ? "Rakip taktikte seni avladı. ⚠️" : "Taktikler dengeledi.";
    var star = D.playerById(starId);
    var setChips = scores.map(function (s) {
      return "<span class='set-chip " + (s[0] > s[1] ? "w" : "l") + "'>" + s[0] + "-" + s[1] + "</span>";
    }).join(" ");

    var endHtml =
      "<h3 class='" + (won ? "match-won" : "match-lost") + "'>" +
      (won ? c.sim.setsUs + "-" + c.sim.setsOpp + " KAZANDIN! 🎉" : c.sim.setsUs + "-" + c.sim.setsOpp + " KAYBETTİN…") + "</h3>" +
      "<div class='sb-chips big'>" + setChips + "</div>" +
      "<p>Lig puanı: <strong>+" + lp + "</strong></p>" +
      "<p>Taktik: <strong>" + esc(tacName) + "</strong> vs <strong>" + esc(oppTacName) + "</strong> — " + edgeText + "</p>" +
      "<p>Maçın yıldızı: <strong>⭐ " + esc(star.name) + "</strong></p>" +
      "<button class='btn btn-primary btn-lg' id='btnBackSeason'>" + (won ? "Sezona Dön" : "Devam Et") + "</button>";

    var panel = $("matchEnd");
    panel.innerHTML = endHtml;
    panel.hidden = false;
    panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    $("btnBackSeason").onclick = function () {
      matchCtx = null;
      chosenTactic = null;
      if (!won && !state.continueAfterLoss) return renderEnd(false);
      if (state.week >= 26) return finishSeason();
      state.phase = "season";
      save();
      renderSeason();
    };
  }

  /* ================= Sezon sonu ================= */

  function finishSeason() {
    renderEnd(!state.lost);
  }

  function renderEnd(champion) {
    show("end");
    state.phase = "end";
    var wins = myWins(), losses = state.results.length - wins, points = myPoints();
    updateRecords(wins, points, champion && state.results.length === 26);
    save();

    var row = state.table["USER"] || { setsFor: 0, setsAgainst: 0 };
    var topStarId = null, bestN = -1;
    Object.keys(state.seasonStats).forEach(function (pid) {
      if (state.seasonStats[pid] > bestN) { bestN = state.seasonStats[pid]; topStarId = pid; }
    });
    var topStar = topStarId ? D.playerById(topStarId) : null;

    var box = $("endBox");
    if (champion && state.results.length === 26) {
      box.innerHTML =
        "<div class='end-trophy'>🏆</div>" +
        "<h2 class='end-title gold'>26-0 · NAMAĞLUP ŞAMPİYON!</h2>" +
        "<p class='end-sub'>" + esc(teamName()) + " Rüya Kadrosu tarihe geçti.</p>" +
        "<div class='end-stats'>" +
        statBox(points + " / 78", "Puan") +
        statBox(row.setsFor + "-" + row.setsAgainst, "Set Averajı") +
        (topStar ? statBox("⭐ " + esc(topStar.name), "Sezonun Yıldızı (" + bestN + " maç)") : "") +
        "</div>" +
        "<div class='btn-row'>" +
        "<button class='btn btn-primary btn-lg' id='btnShare'>Sonucu Kopyala 📋</button>" +
        "<button class='btn btn-ghost btn-lg' id='btnRestart'>Yeni Sezon</button>" +
        "</div>";
      startConfetti();
    } else if (state.results.length < 26) {
      var lastRes = state.results[state.results.length - 1];
      var lastOpp = D.clubById(lastRes.oppId);
      box.innerHTML =
        "<div class='end-trophy'>💔</div>" +
        "<h2 class='end-title'>Rüya " + state.results.length + ". haftada bitti…</h2>" +
        "<p class='end-sub'>" + esc(lastOpp.name) + " namağlup seriyi " + lastRes.setsOpp + "-" + lastRes.setsUs + " ile noktaladı.</p>" +
        "<div class='end-stats'>" +
        statBox(wins + "G " + losses + "M", "Seri") +
        statBox(points, "Puan") +
        "</div>" +
        "<div class='btn-row'>" +
        "<button class='btn btn-primary btn-lg' id='btnRestart'>Yeniden Dene</button>" +
        "<button class='btn btn-ghost btn-lg' id='btnContinueSeason'>Sezonu Yine de Tamamla</button>" +
        "</div>";
    } else {
      box.innerHTML =
        "<div class='end-trophy'>🏐</div>" +
        "<h2 class='end-title'>Sezon tamamlandı</h2>" +
        "<p class='end-sub'>" + wins + " galibiyet, " + losses + " mağlubiyet, " + points + " puan. Namağlup rüya bir dahaki sezona!</p>" +
        "<div class='end-stats'>" +
        statBox(wins + "G " + losses + "M", "Sezon") +
        statBox(points + " / 78", "Puan") +
        (topStar ? statBox("⭐ " + esc(topStar.name), "Sezonun Yıldızı") : "") +
        "</div>" +
        "<div class='btn-row'><button class='btn btn-primary btn-lg' id='btnRestart'>Yeni Sezon</button></div>";
    }

    var shareBtn = $("btnShare");
    if (shareBtn) shareBtn.onclick = shareResult;
    $("btnRestart").onclick = function () {
      stopConfetti();
      clearSave();
      state = newState();
      save();
      renderIdentity();
    };
    var cont = $("btnContinueSeason");
    if (cont) cont.onclick = function () {
      state.continueAfterLoss = true;
      state.phase = "season";
      save();
      renderSeason();
    };
  }

  function statBox(value, label) {
    return "<div class='stat-box'><span>" + value + "</span>" + esc(label) + "</div>";
  }

  function shareResult() {
    var wins = myWins(), points = myPoints();
    var row = state.table["USER"] || { setsFor: 0, setsAgainst: 0 };
    var lines = [
      "26-0 · Sultanlar Ligi Namağlup Simülatörü",
      "🏐 " + teamName() + " Rüya Kadrosu",
      "🏆 26-0 NAMAĞLUP ŞAMPİYON · " + points + " puan",
      "Set averajı: " + row.setsFor + "-" + row.setsAgainst,
      ""
    ];
    var emojis = "";
    for (var i = 0; i < wins; i++) {
      emojis += "✅";
      if ((i + 1) % 13 === 0) emojis += "\n";
    }
    var text = lines.join("\n") + emojis;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        $("btnShare").textContent = "Kopyalandı! ✅";
      });
    }
  }

  /* ================= Konfeti ================= */

  var confettiRAF = null;
  function startConfetti() {
    var canvas = $("confetti");
    canvas.style.display = "block";
    var ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    var colors = [getComputedStyle(document.documentElement).getPropertyValue("--accent") || "#ffd700", "#fff", "#ff6b81", "#54d6ff", "#ffd700"];
    var parts = [];
    for (var i = 0; i < 140; i++) {
      parts.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * canvas.height,
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 8,
        vy: 1.5 + Math.random() * 2.5,
        vx: Math.random() * 2 - 1,
        rot: Math.random() * Math.PI,
        vr: Math.random() * 0.1 - 0.05,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parts.forEach(function (p) {
        p.y += p.vy; p.x += p.vx; p.rot += p.vr;
        if (p.y > canvas.height + 20) { p.y = -20; p.x = Math.random() * canvas.width; }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      confettiRAF = requestAnimationFrame(tick);
    }
    tick();
  }
  function stopConfetti() {
    if (confettiRAF) cancelAnimationFrame(confettiRAF);
    confettiRAF = null;
    var canvas = $("confetti");
    canvas.style.display = "none";
  }

  /* ================= Yönlendirme & olaylar ================= */

  function route() {
    stopConfetti();
    switch (state.phase) {
      case "identity": renderIdentity(); break;
      case "squad": renderSquad(); break;
      case "season":
        if (state.week >= 26) finishSeason();
        else renderSeason();
        break;
      case "end": renderEnd(!state.lost && state.results.length === 26); break;
      default: renderStart();
    }
  }

  function startNewGame() {
    state = newState();
    save();
    renderIdentity();
  }

  document.addEventListener("DOMContentLoaded", function () {
    $("btnStart").onclick = startNewGame;
    $("btnContinue").onclick = function () {
      state = loadSave() || newState();
      if (state.identity) setTheme(state.identity);
      route();
    };
    $("btnHowTo").onclick = function () { $("howToModal").hidden = false; };
    $("btnCloseHowTo").onclick = function () { $("howToModal").hidden = true; };
    $("howToModal").onclick = function (e) { if (e.target === $("howToModal")) $("howToModal").hidden = true; };
    $("btnReset").onclick = function () {
      if (confirm("Mevcut sezon silinecek. Emin misin?")) {
        clearSave();
        state = newState();
        renderStart();
      }
    };
    $("brandHome").onclick = function () { renderStart(); };
    $("btnSpinIdentity").onclick = onSpinIdentity;
    $("btnSpeed").onclick = function () {
      if (!matchCtx || matchCtx.finished) return;
      matchCtx.fast = !matchCtx.fast;
      $("btnSpeed").textContent = "Tempo: " + (matchCtx.fast ? "Hızlı" : "Detaylı");
    };
    $("btnSkip").onclick = skipMatch;

    state = newState();
    renderStart();
  });
})();
