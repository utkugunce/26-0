/* 26-0 — Oyun motoru (DOM bağımsız).
 * Güç & kimya hesabı, fikstür üretimi, sayı-sayı maç simülasyonu, hızlı simülasyon, puan durumu. */
window.ENGINE = (function () {
  "use strict";
  var D = window.DATA;

  function rnd() { return Math.random(); }
  function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  /* ---------------- Kimya & Güç ---------------- */

  // Kimya: 0-10. Aynı kulüp+dönem çifti 1.0, aynı kulüp farklı dönem 0.4 puan.
  function chemistryOf(squadIds) {
    var players = squadIds.map(D.playerById);
    var raw = 0;
    for (var i = 0; i < players.length; i++) {
      for (var j = i + 1; j < players.length; j++) {
        if (players[i].club === players[j].club) {
          raw += (players[i].era === players[j].era) ? 1.0 : 0.4;
        }
      }
    }
    // 7 kişilik kadroda teorik maksimum C(7,2)=21; pratikte 10+ erişilmez, 8'i tavan kabul et.
    return clamp(raw / 8 * 10, 0, 10);
  }

  // Koç bonusu: taban 1, kadroda koçun kulübünden >=3 oyuncu varsa 2 (Santarelli: her kadroyla 2).
  function coachBonus(coachId, squadIds) {
    var coach = D.coachById(coachId);
    if (!coach) return 0;
    if (!coach.club) return 2;
    var n = squadIds.map(D.playerById).filter(function (p) { return p.club === coach.club; }).length;
    return n >= 3 ? 2 : 1;
  }

  // Takım gücü: reyting ortalaması + kimya bonusu (0-4) + koç bonusu (0-2)
  function teamPower(squadIds, coachId) {
    var avg = squadIds.map(D.playerById).reduce(function (s, p) { return s + p.rating; }, 0) / squadIds.length;
    return avg + chemistryOf(squadIds) / 10 * 4 + coachBonus(coachId, squadIds);
  }

  /* ---------------- Fikstür ---------------- */

  // 14 takım (13 rakip + USER), çift devreli lig usulü (circle method) → 26 hafta.
  function buildFixtures(opponentIds) {
    var teams = ["USER"].concat(opponentIds); // 14 takım
    var n = teams.length, half = n / 2;
    var rot = teams.slice(1);
    var rounds = [];
    for (var r = 0; r < n - 1; r++) {
      var pairs = [];
      var left = [teams[0]].concat(rot.slice(0, half - 1));
      var right = rot.slice(half - 1).reverse();
      for (var i = 0; i < half; i++) {
        // Ev sahipliğini turlara göre dönüşümlü dağıt
        if ((r + i) % 2 === 0) pairs.push({ home: left[i], away: right[i] });
        else pairs.push({ home: right[i], away: left[i] });
      }
      rounds.push(pairs);
      rot.push(rot.shift());
    }
    // İkinci devre: ev-deplasman ters
    var second = rounds.map(function (pairs) {
      return pairs.map(function (m) { return { home: m.away, away: m.home }; });
    });
    return rounds.concat(second); // 26 hafta × 7 maç
  }

  /* ---------------- Ralli/Set/Maç simülasyonu (kullanıcı maçı) ---------------- */

  // Güç farkından ralli kazanma olasılığı
  function rallyProb(diff) {
    return clamp(0.5 + diff * 0.006, 0.30, 0.70);
  }

  /* Bir set simüle eder; olay listesi döner.
   * Olay: {us, opp, win, type, runUs, runOpp}  type: attack|attackDig|block|ace|oppError|ourError */
  function simulateSet(pBase, target) {
    var us = 0, opp = 0, events = [];
    var runUs = 0, runOpp = 0;
    while (true) {
      var p = pBase;
      // Momentum: seri yapan taraf hafif avantajlı
      if (runUs >= 3) p += 0.02; else if (runOpp >= 3) p -= 0.02;
      // Kritik an: set sonunda geride olan hafif direnç gösterir (dram!)
      if (us >= target - 2 || opp >= target - 2) {
        if (us < opp) p += 0.012; else if (opp < us) p -= 0.012;
      }
      var win = rnd() < p;
      if (win) { us++; runUs++; runOpp = 0; } else { opp++; runOpp++; runUs = 0; }
      events.push({ us: us, opp: opp, win: win, type: sampleEventType(win), runUs: runUs, runOpp: runOpp });
      if ((us >= target || opp >= target) && Math.abs(us - opp) >= 2) break;
      if (us > 45 || opp > 45) break; // güvenlik
    }
    return { us: us, opp: opp, events: events };
  }

  function sampleEventType(win) {
    var r = rnd();
    if (win) {
      if (r < 0.42) return "attack";
      if (r < 0.50) return "attackDig";
      if (r < 0.64) return "block";
      if (r < 0.72) return "ace";
      return "oppError";
    } else {
      if (r < 0.55) return "oppAttack";
      if (r < 0.68) return "oppBlock";
      if (r < 0.76) return "oppAce";
      return "ourError";
    }
  }

  /* Taktik üstünlüğü: a, b'yi yeniyorsa +1.5 / -1.5; eşitse 0 */
  function tacticEdge(aId, bId) {
    if (aId === bId) return 0;
    var a = D.tacticById(aId);
    if (a && a.beats === bId) return 1.5;
    var b = D.tacticById(bId);
    if (b && b.beats === aId) return -1.5;
    return 0;
  }

  /* Kullanıcı maçı: set set tüm olaylarla simüle eder. */
  function simulateUserMatch(opts) {
    // opts: {power, oppPower, home, tactic, oppTactic}
    var diff = opts.power - opts.oppPower
      + (opts.home ? 1.2 : -1.2)
      + tacticEdge(opts.tactic, opts.oppTactic)
      + (rnd() * 5 - 2.5); // günün formu
    var sets = [], setsUs = 0, setsOpp = 0;
    while (setsUs < 3 && setsOpp < 3) {
      var target = (setsUs + setsOpp === 4) ? 15 : 25;
      var setDiff = diff + (rnd() * 2 - 1); // set bazlı küçük dalgalanma
      var set = simulateSet(rallyProb(setDiff), target);
      sets.push(set);
      if (set.us > set.opp) setsUs++; else setsOpp++;
    }
    return { sets: sets, setsUs: setsUs, setsOpp: setsOpp, won: setsUs === 3 };
  }

  /* ---------------- Hızlı simülasyon (diğer maçlar) ---------------- */

  function quickMatch(powerA, powerB) {
    var diff = powerA - powerB + (rnd() * 6 - 3);
    var q = 1 / (1 + Math.exp(-diff * 0.10)); // set kazanma olasılığı
    var a = 0, b = 0, scores = [];
    while (a < 3 && b < 3) {
      var target = (a + b === 4) ? 15 : 25;
      if (rnd() < q) { a++; scores.push([target, loserPts(target)]); }
      else { b++; scores.push([loserPts(target), target]); }
    }
    return { setsA: a, setsB: b, scores: scores };
  }

  function loserPts(target) {
    return target === 15 ? 7 + Math.floor(rnd() * 7) : 12 + Math.floor(rnd() * 12);
  }

  /* ---------------- Lig puanı & sıralama ---------------- */

  // TVF kuralı: 3-0/3-1 galibiyet 3p, 3-2 galibiyet 2p, 2-3 mağlubiyet 1p, diğer 0.
  function leaguePoints(setsFor, setsAgainst) {
    if (setsFor === 3) return setsAgainst === 2 ? 2 : 3;
    return setsAgainst === 3 && setsFor === 2 ? 1 : 0;
  }

  function blankRow() { return { played: 0, won: 0, lost: 0, setsFor: 0, setsAgainst: 0, points: 0 }; }

  function applyResult(table, teamId, setsFor, setsAgainst) {
    var row = table[teamId] || (table[teamId] = blankRow());
    row.played++;
    if (setsFor === 3) row.won++; else row.lost++;
    row.setsFor += setsFor;
    row.setsAgainst += setsAgainst;
    row.points += leaguePoints(setsFor, setsAgainst);
  }

  function sortedStandings(table) {
    return Object.keys(table).map(function (id) {
      var r = table[id];
      return { id: id, played: r.played, won: r.won, lost: r.lost, setsFor: r.setsFor, setsAgainst: r.setsAgainst, points: r.points };
    }).sort(function (a, b) {
      if (b.points !== a.points) return b.points - a.points;
      if (b.won !== a.won) return b.won - a.won;
      var ra = a.setsFor / Math.max(1, a.setsAgainst), rb = b.setsFor / Math.max(1, b.setsAgainst);
      return rb - ra;
    });
  }

  return {
    chemistryOf: chemistryOf,
    coachBonus: coachBonus,
    teamPower: teamPower,
    buildFixtures: buildFixtures,
    rallyProb: rallyProb,
    tacticEdge: tacticEdge,
    simulateUserMatch: simulateUserMatch,
    quickMatch: quickMatch,
    leaguePoints: leaguePoints,
    applyResult: applyResult,
    sortedStandings: sortedStandings,
    pick: pick
  };
})();
