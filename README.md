# Spotify Premium Klonu - Mobil Uygulama Proje Ödevi

Bu proje, **Öğr. Gör. Sena TINKIR** tarafından verilen React Native proje ödevi kriterlerine tam uyumlu olarak geliştirilmiş, gerçek müzik çalma yeteneğine ve şarkıyla eş zamanlı kayan şarkı sözlerine sahip premium bir **Spotify Klonu** uygulamasıdır.

Uygulama; alt sekme navigasyonu (Bottom Tabs), çentik uyumlu (Safe Area) tam ekran oynatıcı, parmakla sürüklenebilir ilerleme çubuğu (Slider/Scrubbing), karıştır/tekrarla modları, arama filtresi ve kullanıcı profili sayfalarını barındırır.

---

## 🎓 Proje Künyesi
- **Ödev Sahibi:** Berkay
- **Ders:** Mobil Programlama / React Native Proje Ödevi
- **Öğretim Görevlisi:** Öğr. Gör. Sena TINKIR
- **Uygulama Adı:** Spotify Clone (Premium)

---

## 🛠️ Kullanılan Teknolojiler
1. **Çekirdek:** React Native (Expo SDK 54)
2. **Programlama Dili:** JavaScript (ES6+)
3. **Navigasyon:** `@react-navigation/native` & `@react-navigation/bottom-tabs` (Tab Navigasyon)
4. **Ses Oynatma:** `expo-av` (Gerçek zamanlı ses akışı ve kontrolü)
5. **İlerleme Barı:** `@react-native-community/slider` (Kaydırılabilir şarkı ilerlemesi)
6. **Grafik & İkonlar:** `@expo/vector-icons` (Ionicons)

---

## 📋 Ödev Gereksinimlerinin Karşılanma Tablosu

| # | Hoca Kriteri | Spotify Uygulaması Nasıl Karşıladı? |
|:-:|:---|:---|
| **1** | **Expo ile proje oluşturma** | Proje `npx create-expo-app` ile başlatılmış ve gerekli paketler Expo CLI üzerinden kurulmuştur. |
| **2** | **2-3 Ekran** | **HomeScreen** (Şarkı Listesi), **SearchScreen** (Arama/Filtreleme) ve **ProfileScreen** (Kullanıcı Kitaplığı) olmak üzere 3 ana sekme ve **PlayerScreen** (Detaylı Müzik Çalar Modali) bulunmaktadır. |
| **3** | **Stack veya Tab navigasyon** | `@react-navigation/bottom-tabs` kullanılarak sekmeli arayüz kurulmuş, detay çalar ise full-screen modal olarak bağlanmıştır. |
| **4** | **FlatList veya ScrollView** | Şarkı listeleri (Ana ekran, arama ekranı ve profil son çalınanlar) **FlatList** ile; şarkı sözleri ise akıcı kaydırma için **ScrollView** ile yapılmıştır. |
| **5** | **useState kullanımı** | Ses çalma durumu, seçili şarkı, anlık süre (milisaniye), arama filtresi, karıştırma/tekrarlama ve beğenme durumları için `useState` kullanılmıştır. |
| **6** | **StyleSheet** | Tüm bileşen stilleri `StyleSheet.create()` kullanılarak tanımlanmıştır. Satır içi stillerden kaçınılmıştır. |
| **7** | **Bileşen ayrımı (Components)** | `components/` klasöründe `SongItem.js`, `MiniPlayer.js` ve `PlayerControls.js` modüler bileşenleri bulunmaktadır. |

---

## 📁 Proje Dosya Yapısı
```text
react-native-proje-odevi/
├── components/              # Modüler Alt Bileşenler
│   ├── SongItem.js          # Çalma listesindeki şarkı satırı
│   ├── MiniPlayer.js        # Ekranın altında yüzen mini oynatıcı çubuğu
│   └── PlayerControls.js    # Oynat/Durdur, İleri/Geri, Karıştır, Tekrarla tuş grubu
├── screens/                 # Ana Ekranlar
│   ├── HomeScreen.js        # Playlist kapak resmi ve çalma listesi ekranı
│   ├── SearchScreen.js      # Şarkı arama ve dinamik filtreleme ekranı
│   ├── ProfileScreen.js     # Kullanıcı kütüphanesi ve istatistik ekranı (Berkay)
│   └── PlayerScreen.js      # Çentik uyumlu tam ekran çalar ve kayan şarkı sözleri
├── data/                    # Veri Modülleri
│   └── songsData.js         # Şarkı listesi, albüm kapakları, iTunes ses linkleri ve sözler
├── App.js                   # Giriş noktası, Global Ses Yönetimi ve Tab Navigasyon
├── app.json                 # Geliştirici ve karanlık mod ayarları
└── README.md                # Kurulum ve teslim kılavuzu (Bu dosya)
```

---

## 🚀 Kurulum ve Çalıştırma Adımları

Uygulamayı çalıştırmak için aşağıdaki adımları terminalde uygulayın:

### 1. Bağımlılıkları Yükleme
```bash
npm install
```

### 2. Uygulamayı Başlatma
```bash
npx expo start
```

### 3. Emülatörde veya Telefondaki Expo Go'da Açma
- **Android için:** Android Emulator açıksa terminalde `a` tuşuna basın.
- **iOS için:** iOS Simulator açıksa `i` tuşuna basın.
- **Mobilde Test:** Telefonunuza **Expo Go** uygulamasını yükleyip terminalde açılan QR kodu kameranızla okutun.

---

## 📸 Ekran Görüntüleri ve Sunum
> [Önemli] Ödev tesliminde Word dosyasının içerisine aşağıdaki ekran görüntülerinin eklenmesi gerekmektedir.

### 1. Kurulum Aşaması
* `npm install` komutunun çıktısı.
* `npx expo start` ekranı ve QR kodunun çıktısı.

### 2. Uygulama Ekranları
* **Çalma Listesi Arayüzü (HomeScreen):** Şarkıların listelendiği, üstte kapak resminin olduğu ekran.
* **Yüzen Mini Oynatıcı:** Alt kısımda müzik çalarken görünen mini çubuk ve üstündeki yeşil ilerleme çizgisi.
* **Detaylı Çalar Ekranı (PlayerScreen):** Albüm kapağı, kalp butonu, kaydırılabilir ilerleme barı ve ses kontrol tuşları.
* **Eş Zamanlı Şarkı Sözleri (Lyrics):** Şarkı çalarken o saniyeye ait sözlerin parladığı ve ekranın otomatik kaydığı an.
* **Arama Sekmesi (SearchScreen):** Şarkıların isme göre filtrelendiği ekran.
* **Profil Sekmesi (ProfileScreen):** Berkay'ın profil adı, çalma listesi/takipçi istatistikleri ve son çalanlar listesi.

### 3. Orijinal Referans Görseli (Spotify)
* Telefonunuzdan aldığınız orijinal Spotify uygulaması ekran görüntüsü.
