# 26-0 — Vodafone Sultanlar Ligi Namağlup Simülatörü 🏐

[38-0.online](https://38-0.online) (Süper Lig namağlup futbol simülatörü) oyununun **voleybol / Vodafone Sultanlar Ligi** uyarlaması. Hayran yapımıdır; TVF, Vodafone veya kulüplerle resmi bir bağı yoktur.

Futbolda 20 takım × 38 maç → **38-0** hedefi varken, Sultanlar Ligi'nde **14 takım × 26 maç** olduğu için hedef **26-0**: bütün sezonu tek maç bile kaybetmeden tamamlamak.

## Nasıl oynanır?

1. **Kulüp kimliğini çarkla bul.** Rüya kadron, çarkın seçtiği kulübün adıyla ligde mücadele eder.
2. **Kadronu kur.** 7 mevki (pasör, pasör çaprazı, 2 smaçör, 2 orta oyuncu, libero) için çarkı çevir; çarkın getirdiği *kulüp + dönem* kombinasyonunun efsanelerinden birini seç. 3 "yeniden çevir" hakkın var.
3. **Koçunu seç.** Kadronla uyumlu koç (kulübünden 3+ oyuncu) ekstra güç katar.
4. **Kimyayı gözet.** Aynı kulüp ve dönemden oyuncular takım kimyasını yükseltir; kimya, takım gücüne +4'e kadar bonus verir.
5. **26 maçı da kazan.** Her hafta taktiğini seç (Servis Baskısı / Blok-Savunma / Dengeli — taş-kağıt-makas gibi her biri birini yener), maçı sayı sayı canlı izle. Tek mağlubiyet namağlup rüyayı bitirir.

## Puanlama (gerçek TVF kuralı)

| Sonuç | Puan |
|-------|------|
| 3-0 / 3-1 galibiyet | 3 |
| 3-2 galibiyet | 2 |
| 2-3 mağlubiyet | 1 |
| 0-3 / 1-3 mağlubiyet | 0 |

Mükemmel sezon = **26 galibiyet, 78 puan, 26-0.**

## Özellikler

- 🎡 İki aşamalı çark: kulüp kimliği + her mevki için kulüp/dönem
- 🏟️ Sayı-sayı canlı maç merkezi: skor, momentum çubuğu, Türkçe anlatım, mola/set/maç sayısı anonsları
- ♟️ Taktik üstünlüğü sistemi (üçlü denge)
- 🧪 Takım kimyası ve koç bonusu
- 📊 14 takımlı çift devreli lig, canlı puan durumu ve fikstür
- 💾 Otomatik kayıt (localStorage), rekor takibi, sonucu panoya kopyalama
- 📱 Mobil uyumlu, bağımlılıksız saf HTML/CSS/JS

## Çalıştırma

Derleme gerektirmez. `index.html` dosyasını tarayıcıda aç ya da basit bir statik sunucu kullan:

```bash
python3 -m http.server 8000
# http://localhost:8000
```

## Dosya yapısı

```
index.html      Ekran iskeleti ve "nasıl oynanır" modalı
css/style.css   Tüm stiller (koyu tema, kulüp renklerine uyarlanır)
js/data.js      Kulüpler, efsane oyuncu havuzu, koçlar, taktikler, anlatım metinleri
js/engine.js    Kimya/güç hesabı, fikstür üretimi, maç simülasyonu (DOM bağımsız)
js/app.js       Ekranlar, çark, kadro kurma, sezon akışı, canlı maç merkezi
```

> Oyuncu–dönem eşleşmeleri ve reytingler eğlence amaçlıdır.
