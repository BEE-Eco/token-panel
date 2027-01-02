# Token Paneli

Tarayıcıda çalışan token üretme ve yönetme paneli. Solana, Ethereum, Base, BNB Chain, Tron ve bunların deneme ağlarını destekler. Kendi sunucusu yoktur: sayfalar GitHub Pages'te durur, işlemler kullanıcının cüzdanından onaylanır.

## Sayfalar

| Dosya | Ne yapar |
|---|---|
| `index.html` | Panelin kendisi. İçeriği şifrelidir, panel şifresiyle açılır. Solana ekranları buradadır. |
| `satis.html` | Satış Botu. Test, onaylı ve onaysız çalışır. |
| `bot.html` | Bot Ustası. İçeriği şifrelidir. |
| `token.html` | Alıcının gördüğü token sayfası: canlı fiyat, satın alma, cüzdana ekleme. |
| `al.html` | Solana satış linkinin ödeme sayfası. Ödeme ve devir tek işlemdedir. |

## Panel ekranları

`index.html` açılınca `kolay-uret.js` yüklenir, diğerlerini o sırayla ekler. Ortak işlevler `window.tpKolay` içindedir.

| Dosya | Ne yapar |
|---|---|
| `kolay-uret.js` | Tek formla token üretme, cüzdan bağlantısı, token listesi, Tron'da referans tokenın özelliklerini çekme |
| `tek-kisilik.js` | Tek Kişilik Lansman (Uniswap, PancakeSwap, SunSwap V3) |
| `egri-lansman.js` | Eğrili Lansman: Ethereum, Base ve BNB'de Doppler, Tron'da SunPump |
| `flap.js` | Flap Lansman: BNB Chain'de flap.sh üzerinden token oluşturma |
| `kapi.js` | Menüdeki Kapalı Satış: token oluşturma ve alım satımı kapalı bekleyen, sonra kalıcı açılan havuz. Kapalıyken yalnızca muaf cüzdanlar alıp satar: kuran baştan muaftır, diğerlerini listeyi yöneten cüzdan ekler ve çıkarır. Muaf olmayan, açılıştan sonra da yalnızca havuzdan aldığı kadarını ve yöneticinin verdiği satış payını satabilir. Yönetim başka cüzdana devredilebilir. Al / Sat düğmeleri PancakeSwap Universal Router'ı kullanır. BNB Chain ve BNB deneme ağında çalışır. Kontrat denetlenmedi: gerçek ağda ekran bunu yazar ve onay ister |
| `acik-havuz.js` | Menüdeki Açık Havuz: herkesin alıp satabildiği token ve PancakeSwap V2 havuzu. Havuzun parası BNB ya da USDT'dir, USDT'de ilk fiyat tek düğmeyle 1 token = 1 USDT yapılabilir. Hediye token havuza satılamaz, kuran küçük bir satış payı verebilir. Payların toplam yüzdesi (0-20) token kurulmadan önce seçilir. BNB Chain ve BNB deneme ağında çalışır. Kontrat denetlenmedi: gerçek ağda ekran bunu yazar ve onay ister |
| `tron-havuz.js` | Havuz Planlayıcı'nın Tron ekranı: cüzdandaki hazır tokena SunSwap V2, V3 ya da V4 havuzu (TRX ya da USDT ile; V3 ve V4'te yalnızca tokenla da; V4'te dilimli eğri ve topluca geri çekme, al / sat). Nile deneme ağında hepsi açıktır. Gerçek ağda yalnızca hediye kuralsız V4 açıktır ve bir havuza en çok 100 USDT ya da 300 TRX konur; sınırlar dosyadaki `YER` içindedir |
| `sahip.js` | Tokenlerim'deki Sahipler: kimde ne kadar token var, süzme, CSV indirme, Toplu Gönderim'e aktarma. Yalnızca okur |
| `al-sat.js` | Tokenlerim'deki Al / Sat: Ethereum, Base, BNB ve Tron'da ağın borsasındaki V2 ve V3 havuzlarının en iyi fiyatı, Solana'da Jupiter. Tron'da panelden kurulan V4 havuzu Havuz Planlayıcı'da açılır |
| `sol-referans.js` | Solana Token Üret'te referans tokenın özelliklerini forma doldurma |
| `transfer.js`, `toplu.js` | Token transferi ve toplu gönderim |
| `yak.js`, `basim.js`, `isim.js`, `kolaylik.js` | Yakma, sonradan basma, isim değiştirme, kolaylıklı tokenların yönetimi |
| `dogrula.js` | Kaynak kodu doğrulama (Sourcify, Etherscan, TronScan) |
| `karsilik.js` | Karşılık Göstergesi |
| `izle.js` | Canlı fiyat ve işlemler: Tokenlerim'deki "Canlı izle" ve token sayfası |
| `logo.js` | Logoları tarayıcıda saklama ve en hızlı sunucudan getirme (`token.html` de kullanır) |
| `menu.js` | Menüdeki satırların sırası, Gönder ve Satış ekranlarının sekmeleri |
| `zemin.js` | Buz mavisi zemin: bütün ekranların açık renkleri tek yerden |
| `sohbet-sil.js` | Sohbet ekranında silinen sohbeti GitHub'dan da siler |
| `sohbet-yayin.js` | Sohbet kartındaki "Yayına al": testi geçen değişikliği onayla yayına alır |
| `yedek.js` | Kayıtları indirme ve geri yükleme |
| `cuzdan.js` | WalletConnect ve telefonda cüzdan bağlama |
| `entegre.js` | Panel ile Satış Botu arasındaki token listesi |
| `adres-ara.js` | Tron'da istenen harflerle adres arama (arka planda) |
| `test-iste.js` | Deneme ağları için test parası |

## Kontratlar

Kaynak kod ve derlenmiş hali aynı JSON dosyasındadır. Kaynak `girdi.sources` altındadır.

| Dosya | Kontrat |
|---|---|
| `kolay-uret-kontrat.json` | Sabit arzlı token |
| `basim-kontrat.json` | Sonradan basılabilen token |
| `isim-kontrat.json` | Adı değiştirilebilen token |
| `sureli-kontrat.json` | Adı belirlenen sürede bir kez değişen token |
| `kolayli-kontrat.json`, `kolayli-basim-kontrat.json` | Kontrattan satış ve ücretsiz transfer gibi kolaylıkları olan tokenlar |
| `tek-kisilik-kontrat.json` | Tek Kişilik Lansman |
| `toplu-kontrat.json` | Toplu gönderim |
| `satis-kapisi-kontrat.json` | Kapalı Satış'ın kilidi (PancakeSwap Infinity hook'u) |
| `acik-havuz-kontrat.json` | Açık Havuz tokenı |
| `hediye-kapisi-kontrat.json` | Tron Havuz Planlayıcı'nın hediye kuralı (SunSwap V4 hook'u). Kuran muaftır. Denetlenmedi |
| `fiyat-sor.sol` | Ağa kurulmaz, Al / Sat'ın fiyatını deneme çağrısıyla sorar |
| `havuz-kontrol.sol` | Ağa kurulmaz, havuzu deneme çağrısıyla sınar |

## Kayıtlar ve yedek

Token listesi, lansmanlar ve işlem geçmişi yalnızca kullanılan tarayıcıda durur. **Tokenlerim** sayfasının altındaki **Kayıt yedeği** kutusundan indirilir ve geri yüklenir.

- Dosya panel şifresiyle şifrelidir. Şifre değişirse eski yedek eski şifreyle açılır.
- Pinata, Etherscan, RPC ve cüzdan bağlantısı bilgileri yedeğe girmez.
- Süren işlemler yedeğe girmez. Eski bir yedek aynı gönderimi yeniden başlatmasın diye böyledir.
- Geri yükleme hiçbir kaydı silmez. Aynı kayıt iki yerde de varsa tarayıcıdaki kalır.
- Satış Botu'nun cüzdan yedeği ayrıdır, `satis.html` içinden alınır.

Yeni bir kayıt türü eklenirse `yedek.js` içindeki `LISTE` ya da `NESNE` listesine de yazılmalıdır.

## Diğer dosyalar

- `kutuphane/`: `.github/kutuphane` içinden derlenen kütüphaneler. Elle değiştirilmez, test kaynağıyla karşılaştırır.
- `ethers-6.13.4.min.js`, `wc.js`, `metamask-tron.js`, `klasik.js`, `egri-doppler.js`: derlenmiş hazır kod.
- `meta/`: token logoları ve bilgileri. **Silme:** yayındaki tokenlar bu adresleri kullanıyor olabilir.
- `simge/`, `manifest.webmanifest`, `sw.js`: ana ekrana ekleme ve internetsiz açılış.

## Değişiklik yapma

1. Yeni bir dal açıp değişikliği yap. `main` dalına giren her şey yayına çıkar.
2. `kolay-uret.js` içinden yüklenen bir dosya değiştiyse oradaki `?v=` sayısını artır.
3. Pull request aç. **Panel testi** paneli gerçek tarayıcıda, internete kapalı dener. Geçmeden birleştirme.

Testi bilgisayarda çalıştırmak için (Chrome gerekir):

```sh
cd .github/test && npm ci --ignore-scripts && cd ../..
node .github/test/panel-testi.mjs .
```

`SITE_PASSWORD_INDEX` ortam değişkeni yoksa panelin içi denenmez.

## GitHub Actions

| İş akışı | Ne yapar |
|---|---|
| Panel testi | Her pull request'te ve `main` dalında çalışır |
| Sohbet AI | Paneldeki Sohbet ekranından gelen isteği pull request'e çevirir |
| Sohbet yayin | Sohbet AI'ın testi geçmiş değişikliğini, panelde onaylanınca yayına alır |
| Sohbet sil | Silinen sohbetin çalışma kaydını, açık dalını ve durum geçmişini siler |
| Panel şifresini değiştir | `index.html` dosyasını yeni şifreyle şifreler, sonucu ayrı bir dala koyar |

`sohbet-status` dalını Sohbet ekranı kullanır, silinmemelidir. Şifreler ve API anahtarları yalnızca GitHub Secrets'ta durur, depoya yazılmaz.
