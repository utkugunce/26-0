/* 26-0 — Sultanlar Ligi Namağlup Simülatörü
 * Veri katmanı: kulüpler, efsane oyuncu havuzu, koçlar, taktikler, anlatım metinleri.
 * Hayran yapımıdır; oyuncu/dönem eşleşmeleri ve reytingler eğlence amaçlıdır. */
window.DATA = (function () {
  "use strict";

  // Kadrodaki 7 slot
  var SLOTS = [
    { key: "S",  label: "Pasör" },
    { key: "O",  label: "Pasör Çaprazı" },
    { key: "OH", label: "Smaçör 1" },
    { key: "OH", label: "Smaçör 2" },
    { key: "MB", label: "Orta Oyuncu 1" },
    { key: "MB", label: "Orta Oyuncu 2" },
    { key: "L",  label: "Libero" }
  ];

  var POS_NAMES = { S: "Pasör", O: "Pasör Çaprazı", OH: "Smaçör", MB: "Orta Oyuncu", L: "Libero" };

  // Vodafone Sultanlar Ligi 2025-26 kulüpleri (kimlik çarkı + rakipler)
  var CLUBS = [
    { id: "fb",      name: "Fenerbahçe Medicana",   short: "FB",  c1: "#ffed00", c2: "#16215b", power: 94, style: "atak" },
    { id: "vkb",     name: "VakıfBank",             short: "VKB", c1: "#ffd200", c2: "#15151a", power: 94, style: "servis" },
    { id: "ecz",     name: "Eczacıbaşı Dynavit",    short: "ECZ", c1: "#f47b20", c2: "#002d62", power: 92, style: "atak" },
    { id: "gs",      name: "Galatasaray Daikin",    short: "GS",  c1: "#fdb912", c2: "#a90432", power: 87, style: "denge" },
    { id: "thy",     name: "Türk Hava Yolları",     short: "THY", c1: "#c90019", c2: "#2b2b31", power: 86, style: "atak" },
    { id: "bjk",     name: "Beşiktaş",              short: "BJK", c1: "#1c1c22", c2: "#f4f4f4", power: 84, style: "blok" },
    { id: "zeren",   name: "Zeren Spor",            short: "ZRN", c1: "#7a1f3d", c2: "#f4f4f4", power: 83, style: "denge" },
    { id: "kuzey",   name: "Kuzeyboru",             short: "KZB", c1: "#00a3a3", c2: "#0b2240", power: 81, style: "blok" },
    { id: "aydin",   name: "Aydın BŞB",             short: "AYD", c1: "#f2a900", c2: "#0b2c4d", power: 79, style: "denge" },
    { id: "nilufer", name: "Nilüfer Belediyespor",  short: "NLF", c1: "#009e60", c2: "#f4f4f4", power: 78, style: "servis" },
    { id: "ilbank",  name: "İlbank",                short: "İLB", c1: "#0072bc", c2: "#f4f4f4", power: 77, style: "blok" },
    { id: "goztepe", name: "Göztepe",               short: "GZT", c1: "#ffcc00", c2: "#e30613", power: 76, style: "denge" },
    { id: "bahce",   name: "Bahçelievler Bld.",     short: "BHÇ", c1: "#1e6fb8", c2: "#f4f4f4", power: 75, style: "denge" },
    { id: "aras",    name: "Aras Spor",             short: "ARS", c1: "#d2232a", c2: "#f4f4f4", power: 74, style: "servis" }
  ];

  /* Efsane havuzu.
   * person: aynı oyuncunun farklı dönem kartlarını tekilleştirmek için.
   * era: çark segmenti = kulüp + dönem. */
  var PLAYERS = [
    // ---- VakıfBank · Yükseliş Yılları (2005-2012)
    { id: "gozde1",   person: "gozde",   name: "Gözde Kırdar",        pos: "OH", club: "vkb", era: "Yükseliş Yılları (2005-2012)", rating: 92, note: "Kaptan, iki kıta şampiyonluğunun mimarı" },
    { id: "bahar1",   person: "bahar",   name: "Bahar Toksoy",        pos: "MB", club: "vkb", era: "Yükseliş Yılları (2005-2012)", rating: 89, note: "Filenin Sultanları'nın orta direği" },
    { id: "jovana1",  person: "jovana",  name: "Jovana Brakočević",   pos: "O",  club: "vkb", era: "Yükseliş Yılları (2005-2012)", rating: 91, note: "Sırp top tutucu, sayı makinesi" },

    // ---- VakıfBank · Avrupa'nın Zirvesi (2013-2019)
    { id: "zhu1",     person: "zhu",     name: "Zhu Ting",            pos: "OH", club: "vkb", era: "Avrupa'nın Zirvesi (2013-2019)", rating: 99, note: "Dünyanın en iyisi, üç CEV Şampiyonlar Ligi" },
    { id: "gabi1",    person: "gabi",    name: "Gabi Guimarães",      pos: "OH", club: "vkb", era: "Avrupa'nın Zirvesi (2013-2019)", rating: 95, note: "Brezilyalı yıldız, savunmada da devleşir" },
    { id: "lonneke1", person: "lonneke", name: "Lonneke Slöetjes",    pos: "O",  club: "vkb", era: "Avrupa'nın Zirvesi (2013-2019)", rating: 95, note: "Hollandalı çekiç" },
    { id: "rasic1",   person: "rasic",   name: "Milena Rašić",        pos: "MB", club: "vkb", era: "Avrupa'nın Zirvesi (2013-2019)", rating: 95, note: "Blok kraliçesi" },
    { id: "naz2",     person: "naz",     name: "Naz Aydemir Akyol",   pos: "S",  club: "vkb", era: "Avrupa'nın Zirvesi (2013-2019)", rating: 93, note: "Türkiye'nin beyni" },
    { id: "kubra1",   person: "kubra",   name: "Kübra Akman",         pos: "MB", club: "vkb", era: "Avrupa'nın Zirvesi (2013-2019)", rating: 90, note: "Genç yaşta Avrupa şampiyonu" },
    { id: "gozde2",   person: "gozde",   name: "Gözde Kırdar",        pos: "OH", club: "vkb", era: "Avrupa'nın Zirvesi (2013-2019)", rating: 93, note: "Kaptan, finallerin kadını" },

    // ---- VakıfBank · Hükümdarlık (2020'ler)
    { id: "haak1",    person: "haak",    name: "Isabelle Haak",       pos: "O",  club: "vkb", era: "Hükümdarlık (2020'ler)", rating: 97, note: "İsveçli skor canavarı" },
    { id: "gabi2",    person: "gabi",    name: "Gabi Guimarães",      pos: "OH", club: "vkb", era: "Hükümdarlık (2020'ler)", rating: 97, note: "Kaptan, her şeyi yapar" },
    { id: "cansu1",   person: "cansu",   name: "Cansu Özbay",         pos: "S",  club: "vkb", era: "Hükümdarlık (2020'ler)", rating: 92, note: "Avrupa şampiyonu pasör" },
    { id: "zehra1",   person: "zehra",   name: "Zehra Güneş",         pos: "MB", club: "vkb", era: "Hükümdarlık (2020'ler)", rating: 94, note: "Dünyanın konuştuğu blok" },
    { id: "ogbogu1",  person: "ogbogu",  name: "Chiaka Ogbogu",       pos: "MB", club: "vkb", era: "Hükümdarlık (2020'ler)", rating: 92, note: "ABD'li hızlı hücum uzmanı" },
    { id: "ayca1",    person: "ayca",    name: "Ayça Aykaç",          pos: "L",  club: "vkb", era: "Hükümdarlık (2020'ler)", rating: 91, note: "Saha savunmasının patronu" },

    // ---- Eczacıbaşı · Altın Çağ (2000'ler)
    { id: "neslihan1",person: "neslihan",name: "Neslihan Demir",      pos: "O",  club: "ecz", era: "Altın Çağ (2000'ler)", rating: 95, note: "Filenin Sultanları'nın efsane kaptanı" },
    { id: "esra1",    person: "esra",    name: "Esra Gümüş",          pos: "OH", club: "ecz", era: "Altın Çağ (2000'ler)", rating: 91, note: "Zarif ve öldürücü smaçör" },
    { id: "eda1",     person: "eda",     name: "Eda Erdem",           pos: "MB", club: "ecz", era: "Altın Çağ (2000'ler)", rating: 90, note: "Geleceğin kaptanı, gençlik yılları" },

    // ---- Eczacıbaşı · Dünya Şampiyonu (2015-2019)
    { id: "boskovic1",person: "boskovic",name: "Tijana Bošković",     pos: "O",  club: "ecz", era: "Dünya Şampiyonu (2015-2019)", rating: 98, note: "Boz; durdurulamaz güç" },
    { id: "larson1",  person: "larson",  name: "Jordan Larson",       pos: "OH", club: "ecz", era: "Dünya Şampiyonu (2015-2019)", rating: 95, note: "ABD'li komple yıldız" },
    { id: "maja1",    person: "maja",    name: "Maja Ognjenović",     pos: "S",  club: "ecz", era: "Dünya Şampiyonu (2015-2019)", rating: 94, note: "Sırp oyun kurucu sanatçı" },
    { id: "thaisa1",  person: "thaisa",  name: "Thaisa Menezes",      pos: "MB", club: "ecz", era: "Dünya Şampiyonu (2015-2019)", rating: 93, note: "İki olimpiyat altını" },
    { id: "simge1",   person: "simge",   name: "Simge Aköz",          pos: "L",  club: "ecz", era: "Dünya Şampiyonu (2015-2019)", rating: 94, note: "Yerde top bırakmaz" },

    // ---- Eczacıbaşı · 2020'ler
    { id: "boskovic2",person: "boskovic",name: "Tijana Bošković",     pos: "O",  club: "ecz", era: "2020'ler", rating: 99, note: "Zirvedeki Boz" },
    { id: "hande1",   person: "hande",   name: "Hande Baladın",       pos: "OH", club: "ecz", era: "2020'ler", rating: 90, note: "Milli takımın güleryüzlü gücü" },
    { id: "saliha1",  person: "saliha",  name: "Saliha Şahin",        pos: "OH", club: "ecz", era: "2020'ler", rating: 87, note: "Yükselen yıldız" },
    { id: "simge2",   person: "simge",   name: "Simge Aköz",          pos: "L",  club: "ecz", era: "2020'ler", rating: 93, note: "Tecrübenin zirvesi" },

    // ---- Fenerbahçe · İlk Zafer Yılları (2009-2013)
    { id: "kim1",     person: "kim",     name: "Kim Yeon-koung",      pos: "OH", club: "fb",  era: "İlk Zafer Yılları (2009-2013)", rating: 97, note: "İmparator; 2012 Şampiyonlar Ligi MVP'si" },
    { id: "naz1",     person: "naz",     name: "Naz Aydemir Akyol",   pos: "S",  club: "fb",  era: "İlk Zafer Yılları (2009-2013)", rating: 91, note: "Genç oyun kurucu" },
    { id: "seda1",    person: "seda",    name: "Seda Tokatlıoğlu",    pos: "O",  club: "fb",  era: "İlk Zafer Yılları (2009-2013)", rating: 89, note: "Sol elin zarafeti" },
    { id: "eda2",     person: "eda",     name: "Eda Erdem",           pos: "MB", club: "fb",  era: "İlk Zafer Yılları (2009-2013)", rating: 93, note: "Sarı-lacivertin yeni lideri" },

    // ---- Fenerbahçe · İmparator Dönemi (2014-2018)
    { id: "kim2",     person: "kim",     name: "Kim Yeon-koung",      pos: "OH", club: "fb",  era: "İmparator Dönemi (2014-2018)", rating: 98, note: "Kadıköy'ün kraliçesi" },
    { id: "eda3",     person: "eda",     name: "Eda Erdem",           pos: "MB", club: "fb",  era: "İmparator Dönemi (2014-2018)", rating: 94, note: "Kaptan kolluğuyla" },
    { id: "meliha1",  person: "meliha",  name: "Meliha İsmailoğlu",   pos: "OH", club: "fb",  era: "İmparator Dönemi (2014-2018)", rating: 89, note: "Patlayıcı hücum gücü" },
    { id: "orge1",    person: "orge",    name: "Gizem Örge",          pos: "L",  club: "fb",  era: "İmparator Dönemi (2014-2018)", rating: 90, note: "Sahanın enerjisi" },

    // ---- Fenerbahçe · Vargas Çağı (2020'ler)
    { id: "vargas1",  person: "vargas",  name: "Melissa Vargas",      pos: "O",  club: "fb",  era: "Vargas Çağı (2020'ler)", rating: 99, note: "Sınır tanımayan skorer" },
    { id: "arina1",   person: "arina",   name: "Arina Fedorovtseva",  pos: "OH", club: "fb",  era: "Vargas Çağı (2020'ler)", rating: 93, note: "Genç yetenek fırtınası" },
    { id: "anacris1", person: "anacris", name: "Ana Cristina",        pos: "OH", club: "fb",  era: "Vargas Çağı (2020'ler)", rating: 94, note: "Brezilya'nın yeni mücevheri" },
    { id: "eda4",     person: "eda",     name: "Eda Erdem",           pos: "MB", club: "fb",  era: "Vargas Çağı (2020'ler)", rating: 95, note: "Efsane kaptan" },
    { id: "orge2",    person: "orge",    name: "Gizem Örge",          pos: "L",  club: "fb",  era: "Vargas Çağı (2020'ler)", rating: 93, note: "Avrupa şampiyonu libero" },
    { id: "elif1",    person: "elif",    name: "Elif Şahin",          pos: "S",  club: "fb",  era: "Vargas Çağı (2020'ler)", rating: 89, note: "Yeni neslin pasörü" },
    { id: "stysiak1", person: "stysiak", name: "Magdalena Stysiak",   pos: "O",  club: "fb",  era: "Vargas Çağı (2020'ler)", rating: 92, note: "2.03'lük Polonyalı kule" },

    // ---- Galatasaray · Aslan Sultanlar (2012-2025)
    { id: "neslihan2",person: "neslihan",name: "Neslihan Demir",      pos: "O",  club: "gs",  era: "Aslan Sultanlar (2012-2025)", rating: 92, note: "Efsanenin sarı-kırmızı yılları" },
    { id: "ilkin1",   person: "ilkin",   name: "İlkin Aydın",         pos: "OH", club: "gs",  era: "Aslan Sultanlar (2012-2025)", rating: 90, note: "Milli takımın çiçeği" },
    { id: "guveli1",  person: "guveli",  name: "Yasemin Güveli",      pos: "MB", club: "gs",  era: "Aslan Sultanlar (2012-2025)", rating: 88, note: "Hızlı hücumun ustası" },
    { id: "eylul1",   person: "eylul",   name: "Eylül Akarçeşme",     pos: "L",  club: "gs",  era: "Aslan Sultanlar (2012-2025)", rating: 86, note: "Genç savunma yıldızı" },

    // ---- Türk Hava Yolları · 2020'ler
    { id: "ebrar1",   person: "ebrar",   name: "Ebrar Karakurt",      pos: "O",  club: "thy", era: "2020'ler", rating: 93, note: "Asi ve karşı konulmaz" },
    { id: "kubra2",   person: "kubra",   name: "Kübra Akman",         pos: "MB", club: "thy", era: "2020'ler", rating: 89, note: "Tecrübeli orta oyuncu" },
    { id: "busra1",   person: "busra",   name: "Büşra Cansu",         pos: "MB", club: "thy", era: "2020'ler", rating: 87, note: "Milli takım emektarı" },

    // ---- Beşiktaş · Kara Kartal Yılları
    { id: "derya1",   person: "derya",   name: "Derya Cebecioğlu",    pos: "OH", club: "bjk", era: "Kara Kartal Yılları", rating: 88, note: "Genç yaşta parlayan yıldız" }
  ];

  // Koçlar (club: kimya uyumu; null = her kadroyla uyumlu)
  var COACHES = [
    { id: "guidetti",   name: "Giovanni Guidetti",  club: "vkb",  rating: 95, note: "Modern voleybolun dehası" },
    { id: "terzic",     name: "Zoran Terzić",       club: "fb",   rating: 93, note: "Kupa koleksiyoncusu" },
    { id: "santarelli", name: "Daniele Santarelli", club: null,   rating: 94, note: "Şampiyonların adamı — her kadroyla uyumlu" },
    { id: "motta",      name: "Marco Aurelio Motta",club: "ecz",  rating: 90, note: "Brezilya ekolü" },
    { id: "akbas",      name: "Ferhat Akbaş",       club: "ecz",  rating: 89, note: "Türk voleybolunun genç kurdu" },
    { id: "abbondanza", name: "Marcello Abbondanza",club: "fb",   rating: 88, note: "Sert İtalyan disiplini" },
    { id: "barbolini",  name: "Massimo Barbolini",  club: "gs",   rating: 89, note: "Taktik satranç ustası" }
  ];

  // Taktikler: her biri bir diğerini yener (üstünlük: +1.5 güç)
  var TACTICS = [
    { id: "servis", name: "Servis Baskısı", icon: "🎯", beats: "denge",  desc: "Riskli servislerle rakibi karşılamada boğ." },
    { id: "blok",   name: "Blok-Savunma",   icon: "🧱", beats: "servis", desc: "Duvarı ör, rallileri uzat, hücumu söndür." },
    { id: "denge",  name: "Dengeli Oyun",   icon: "⚖️", beats: "blok",   desc: "Sabırlı pas dağılımıyla duvarı boz." }
  ];

  // ---- Anlatım şablonları ({p}=oyuncu, {club}=rakip, {coach}=koç)
  var COMMENTARY = {
    ourAttack: [
      "{p} köşeye çiviledi! 💥",
      "{p} pipe'ı yere indirdi!",
      "{p} blok aut vurdu, sayı bizim!",
      "{p} paralele patlattı, savunma çaresiz!",
      "Müthiş hücum! {p} çapraza bıraktı.",
      "{p} ikinci topu yere bıraktı, zekice!"
    ],
    ourAttackAfterDig: [
      "{L} yerden çıkardı, {p} sayıya çevirdi! 🔥",
      "İnanılmaz savunma {L}! Ardından {p} noktaladı."
    ],
    ourBlock: [
      "BLOK! {p} duvar ördü! 🧱",
      "{p} elleriyle kapattı, top rakip sahada!",
      "Tek kişilik blok {p}! Salon ayakta!"
    ],
    ourAce: [
      "AS! {p} servisle yıktı! 🎯",
      "{p} çizgiye servis attı, karşılanamadı!",
      "Float servis {p}'den... AS!"
    ],
    oppError: [
      "{club} file hatası yaptı, sayı bizim.",
      "{club} servisi dışarı attı.",
      "{club} hücumu aut! Çizgi hakemi emin.",
      "{club} karşılamada dağıldı, kolay sayı."
    ],
    oppAttack: [
      "{club} hücumu yere indirdi.",
      "{club} bloğun üstünden geldi.",
      "{club} pipe ile sayı buldu.",
      "{club} smacı çok sertti."
    ],
    oppBlock: [
      "{club} bloğu çalıştı, sayı rakibin.",
      "{club} duvarı geçit vermedi."
    ],
    oppAce: [
      "{club} servis sayısı aldı.",
      "Zor servis, karşılayamadık. Sayı {club}'da."
    ],
    ourError: [
      "Hücumumuz aut oldu.",
      "File temasımız var, sayı rakibin.",
      "Servisimiz filede takıldı."
    ],
    timeout: [
      "{coach} mola aldı, taktik tahtası başında. 📋",
      "Seri rakipte; {coach} oyunu durdurdu."
    ],
    setPointUs: "SET SAYISI bizde! 🔥",
    setPointOpp: "Dikkat: rakip set sayısında!",
    matchPointUs: "MAÇ SAYISI! Salon nefesini tuttu! 🏐",
    matchPointOpp: "Rakip maç sayısında... Kâbus kapıda!"
  };

  var STORAGE_KEY = "yirmialti-sifir-save-v1";
  var RECORDS_KEY = "yirmialti-sifir-records-v1";

  return {
    SLOTS: SLOTS,
    POS_NAMES: POS_NAMES,
    CLUBS: CLUBS,
    PLAYERS: PLAYERS,
    COACHES: COACHES,
    TACTICS: TACTICS,
    COMMENTARY: COMMENTARY,
    STORAGE_KEY: STORAGE_KEY,
    RECORDS_KEY: RECORDS_KEY,
    clubById: function (id) {
      for (var i = 0; i < CLUBS.length; i++) if (CLUBS[i].id === id) return CLUBS[i];
      return null;
    },
    playerById: function (id) {
      for (var i = 0; i < PLAYERS.length; i++) if (PLAYERS[i].id === id) return PLAYERS[i];
      return null;
    },
    coachById: function (id) {
      for (var i = 0; i < COACHES.length; i++) if (COACHES[i].id === id) return COACHES[i];
      return null;
    },
    tacticById: function (id) {
      for (var i = 0; i < TACTICS.length; i++) if (TACTICS[i].id === id) return TACTICS[i];
      return null;
    }
  };
})();
