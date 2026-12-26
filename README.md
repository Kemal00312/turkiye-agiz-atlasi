# Türkiye Ağız Atlası — TÜBİTAK Araştırma Projesi

Türkçe Derleme Sözlüğü'nden derlenen kelimelerin Türkiye'nin 7 coğrafi bölgesindeki farklı anlamlarını ve söylenişlerini interaktif Türkiye haritası üzerinde keşfetmeye yarayan web uygulaması.

## Özellikler
- **İnteraktif 7 Bölge Türkiye Haritası:** Bölgeler başlangıçta kapalı (`?`) açılır, tıklandıkça o bölgedeki yöresel anlam veya söyleniş görüntülenir.
- **68 Hazır Kelime + Kalıcı Veritabanı:**
  - Canlı ortamda (**Vercel + Supabase PostgreSQL**) kalıcı bulut veritabanına bağlanır.
  - Yerel bilgisayarda internetsiz ortamda otomatik olarak `database/agiz_atlasi.db` (**SQLite**) ile çalışır.
- **Excel (.xlsx) ile Toplu Kelime Yükleme:** `TÜBİTAK.xlsx` sütun formatında tek seferde onlarca kelime yüklenebilir, önizlenebilir ve veritabanına kalıcı olarak kaydedilebilir.
- **Yeni Eklenen Kelimeler (İlk 10):** Yeni eklenen en güncel 10 kelime ana sayfada özel bölümde öne çıkarılır; tüm yeni kelimeler sistemde kalıcı olarak listelenir.

## Yerel Çalıştırma
- Windows'ta `Uygulamayi_Baslat.bat` dosyasına çift tıklayın veya terminalde `node server.js` çalıştırın.
- Tarayıcıda `http://localhost:3000` adresini açın.

## Vercel + Supabase Canlı Yayın
1. Bu depoyu [Vercel](https://vercel.com) üzerinden **Add New → Project** diyerek içe aktarın.
2. **Environment Variables** bölümüne `DATABASE_URL` anahtarıyla Supabase bağlantı adresini ekleyin.
   - **Önemli:** Vercel IPv4 kullandığı için Supabase panelindeki **Connect → Transaction Pooler / Session Pooler** bağlantı adresini kullanmanız önerilir.
3. **Deploy** butonuna basın; ilk açılışta `words` tablosu ve 68 temel kelime Supabase üzerinde otomatik oluşturulur.
