// TÜBİTAK Araştırma Projesi - Türkçe Derleme Sözlüğü 68 Kelimelik Veri Seti
// Kaynak: TÜBİTAK.xlsx (Sayfa1, 68 kelime × 7 coğrafi bölge)
const INITIAL_WORDS = [
  {
    id: 'gocek',
    word: 'Göcek',
    category: 'anlam',
    regions: {
      marmara: 'Kilit takmak için kapıya çakılan halka',
      ege: 'İplik makarası',
      akdeniz: 'Yapıcılıkta tahtaları birbirine tutturmak için kullanılan araç',
      ic_anadolu: 'Sebze bahçelerinde açılan aralıklı çukur',
      karadeniz: 'Küfe',
      guneydogu_anadolu: 'Taze meyve',
      dogu_anadolu: 'Bir karış boyunda büyümüş ekin'
    }
  },
  {
    id: 'zavrak',
    word: 'Zavrak',
    category: 'anlam',
    regions: {
      marmara: 'Hıyar',
      ege: 'Pencere',
      akdeniz: 'Tahta parmaklık',
      ic_anadolu: 'Havuç',
      karadeniz: 'Kızılcık',
      guneydogu_anadolu: '',
      dogu_anadolu: 'Ufak bakır leğen'
    }
  },
  {
    id: 'uskure',
    word: 'Üsküre',
    category: 'anlam',
    regions: {
      marmara: 'Üstü deri kaplı çalgı',
      ege: 'Bezir çırasının altına konulan kap',
      akdeniz: 'Marangoz rendesi',
      ic_anadolu: 'Topraktan yapılmış çorba tası',
      karadeniz: 'Ateş küreği',
      guneydogu_anadolu: 'Bakır tas',
      dogu_anadolu: 'Bakır tas'
    }
  },
  {
    id: 'olcermek',
    word: 'Ölçermek',
    category: 'anlam',
    regions: {
      marmara: '',
      ege: 'Bir konu ya da iş için düşüncelerini söyleyerek yol göstermek',
      akdeniz: 'Sönmeye yüz tutmuş ateşi alevlendirmek',
      ic_anadolu: 'Benzetmek',
      karadeniz: 'Harman döverken dışarıya taşan sapları dövenin altına atmak',
      guneydogu_anadolu: 'Bulgur döverken taşan bulgurları taşın altına atmak',
      dogu_anadolu: 'Bir şeyi alt üst etmek'
    }
  },
  {
    id: 'avkalamak',
    word: 'Avkalamak',
    category: 'anlam',
    regions: {
      marmara: 'Çalkalamak',
      ege: 'Isırmak',
      akdeniz: 'Örselemek, hırpalamak',
      ic_anadolu: 'Yakalamak, tutmak',
      karadeniz: 'Çocuğu hırpalayarak sevmek',
      guneydogu_anadolu: 'Karıştırmak',
      dogu_anadolu: 'Sıkıştırmak'
    }
  },
  {
    id: 'yanic-yengec',
    word: 'Yanıç (Yengeç)',
    category: 'soylenis',
    regions: {
      marmara: 'Yankıç',
      ege: 'Yanbüce',
      akdeniz: 'Yanımyanuç',
      ic_anadolu: 'Yanıçböcü',
      karadeniz: 'Yanıyengeç',
      guneydogu_anadolu: 'Topal, yan yan yürüyen',
      dogu_anadolu: 'Yankeş, Yankılıncı'
    }
  },
  {
    id: 'alyanak',
    word: 'Alyanak',
    category: 'anlam',
    regions: {
      marmara: 'Kafasının yan tarafları kırmızı kefal balığı',
      ege: 'Kırmızı kabuklu bir çeşit üzüm',
      akdeniz: 'İnce kabuklu, tatlı ve kırmızı renkli bir kiraz',
      ic_anadolu: 'Bir çeşit zerdali',
      karadeniz: 'Ayşe kadın fasulyesi',
      guneydogu_anadolu: 'Bir yanı kırmızı renkli elma',
      dogu_anadolu: 'Bir çeşit zerdali'
    }
  },
  {
    id: 'patates',
    word: 'Patates',
    category: 'soylenis',
    regions: {
      marmara: 'Kartopu',
      ege: 'Kortop',
      akdeniz: 'Kertol',
      ic_anadolu: 'Karnup',
      karadeniz: 'Kastil',
      guneydogu_anadolu: '',
      dogu_anadolu: 'Kartol'
    }
  },
  {
    id: 'arilik',
    word: 'Arılık',
    category: 'anlam',
    regions: {
      marmara: 'Arı kovanının bulunduğu yer',
      ege: 'Alışverişte pay olarak verilen para',
      akdeniz: 'Bir hayır işine yapılan yardım',
      ic_anadolu: 'Fal baktırırken peşin verilen para',
      karadeniz: 'Temizlenmiş ve yıkanmış buğday',
      guneydogu_anadolu: 'Doğum, sünnet gibi durumlarda verilen bahşiş',
      dogu_anadolu: 'Arı kovanlarının bulunduğu yer'
    }
  },
  {
    id: 'ardilmak',
    word: 'Ardılmak',
    category: 'anlam',
    regions: {
      marmara: 'Atılmak',
      ege: 'Abanmak, yaslanmak, dayanmak',
      akdeniz: 'Yüz üstü kapanmak',
      ic_anadolu: 'Kaçarken dönüp karşı koymak',
      karadeniz: 'Uzanmak',
      guneydogu_anadolu: 'Asılmak, tutunmak, takılmak, tırmanmak, çıkmak',
      dogu_anadolu: ''
    }
  },
  {
    id: 'sinik',
    word: 'Sınık',
    category: 'anlam',
    regions: {
      marmara: 'Soluk, renksiz',
      ege: 'Gönlü olan, istekli',
      akdeniz: 'İçi boş, çürük, işe yaramaz',
      ic_anadolu: 'Göz tokluluğu',
      karadeniz: 'Derviş',
      guneydogu_anadolu: 'Kırık, çıkık',
      dogu_anadolu: 'Kırgın, dargın'
    }
  },
  {
    id: 'taslamak',
    word: 'Taslamak',
    category: 'anlam',
    regions: {
      marmara: 'Sorumsuzca yiyip içip eğlenmek',
      ege: 'Yakıştırmak',
      akdeniz: 'Gizlice izlemek, gözetlemek',
      ic_anadolu: 'Birine darılmak, yüz çevirmek',
      karadeniz: 'Temizlenmiş ve yıkanmış buğday',
      guneydogu_anadolu: '',
      dogu_anadolu: 'Yapılacak bir işi aklından geçirmek'
    }
  },
  {
    id: 'yalabik',
    word: 'Yalabık',
    category: 'anlam',
    regions: {
      marmara: 'İki yüzlü, kaypak',
      ege: 'Cilalı, parlak',
      akdeniz: 'Güzel, yakışıklı',
      ic_anadolu: 'Kavgada üstün gelen',
      karadeniz: 'Tüysüz delikanlı',
      guneydogu_anadolu: '',
      dogu_anadolu: 'Şimşek'
    }
  },
  {
    id: 'gobelek',
    word: 'Göbelek',
    category: 'anlam',
    regions: {
      marmara: 'İçi kıymalı bir çeşit börek',
      ege: 'Palamut ya da meşenin göbeği, kozalağın içi',
      akdeniz: 'Sığırları rahatsız eden bir çeşit sinek',
      ic_anadolu: 'Meyve ağaçlarını kurutan bir çeşit hastalık, yenilen bir mantar',
      karadeniz: 'Küçük ve şişman köpek yavrusu',
      guneydogu_anadolu: 'Yenilen bir çeşit mantar',
      dogu_anadolu: 'Yenilen bir çeşit mantar'
    }
  },
  {
    id: 'ilmek',
    word: 'İlmek',
    category: 'anlam',
    regions: {
      marmara: 'Dokunmak, değmek, rastlamak',
      ege: 'Süt, yoğurt, çamur gibi sulu şeylerin üzerinde meydana gelen sert tabaka',
      akdeniz: 'Birine sataşmak, çatmak',
      ic_anadolu: 'Göze takılmak, ilişmek',
      karadeniz: 'Yırtmak, parçalamak',
      guneydogu_anadolu: '',
      dogu_anadolu: 'Fırsat'
    }
  },
  {
    id: 'deger-vermek',
    word: 'Değer Vermek',
    category: 'soylenis',
    regions: {
      marmara: 'Mağsimak',
      ege: 'Meelsimek',
      akdeniz: 'Mesimek',
      ic_anadolu: 'Mağsimek',
      karadeniz: 'Meğelsemek',
      guneydogu_anadolu: 'Mesimek',
      dogu_anadolu: 'Mehersimek'
    }
  },
  {
    id: 'yekinmek',
    word: 'Yekinmek',
    category: 'anlam',
    regions: {
      marmara: 'Çekinmek',
      ege: 'Tutkuyla davranmak',
      akdeniz: 'Ikınmak, bir şeye güç harcamak',
      ic_anadolu: 'İtmek',
      karadeniz: 'Zorlana zorlana',
      guneydogu_anadolu: 'Bir eylem yapmaya davranmak',
      dogu_anadolu: 'Vurmaya çabalamak'
    }
  },
  {
    id: 'tencere',
    word: 'Tencere',
    category: 'soylenis',
    regions: {
      marmara: 'Herani',
      ege: 'Heren',
      akdeniz: 'Haren',
      ic_anadolu: 'Herene',
      karadeniz: 'Harranu',
      guneydogu_anadolu: 'Harana',
      dogu_anadolu: 'Haran'
    }
  },
  {
    id: 'ibik',
    word: 'İbik',
    category: 'anlam',
    regions: {
      marmara: 'Köşe, kenar, uç',
      ege: 'İbriğin dar ağzı',
      akdeniz: 'Burun',
      ic_anadolu: 'Düğme',
      karadeniz: 'Söz getirip götüren, laf taşıyan kişi',
      guneydogu_anadolu: '',
      dogu_anadolu: 'Çavuş kuşu'
    }
  },
  {
    id: 'alimini-almak',
    word: 'Alımını Almak',
    category: 'anlam',
    regions: {
      marmara: 'Bir şeyin veya bir işin huyunu, kolayını almak; alışmak',
      ege: 'Hevesini almak',
      akdeniz: 'Hak ettiği cezayı görmek',
      ic_anadolu: 'Bir işte başarısızlığa uğramak, zarar etmek',
      karadeniz: 'Dert, hastalık kazanmak',
      guneydogu_anadolu: 'Hak ettiği cezayı görmek',
      dogu_anadolu: 'Hak ettiği cezayı görmek'
    }
  },
  {
    id: 'kabran',
    word: 'Kabran',
    category: 'anlam',
    regions: {
      marmara: 'Kon yılanı',
      ege: 'Arı kovanı',
      akdeniz: 'Tahta tekne, yalak',
      ic_anadolu: 'İki üç kiloluk, içine yağ, pekmez vb. konulan, yuvarlak, tahta kutu',
      karadeniz: 'İki üç kiloluk, içine yağ, pekmez vb. konulan, yuvarlak, tahta kutu',
      guneydogu_anadolu: 'Tembel, haylaz',
      dogu_anadolu: ''
    }
  },
  {
    id: 'gogermek',
    word: 'Göğermek',
    category: 'anlam',
    regions: {
      marmara: 'Küflenmek',
      ege: 'Kalaysız, bakır kapların oksitlenmesi',
      akdeniz: 'Vurma ya da çarpma sonucunda vücudun herhangi bir yerinin morarması',
      ic_anadolu: 'Çok acıkmak',
      karadeniz: 'Sabahleyin ortalığın aydınlanması, şafak sökmesi',
      guneydogu_anadolu: 'Sabahleyin ortalığın aydınlanması, şafak sökmesi',
      dogu_anadolu: 'Çocuk yetiştirmek, büyütmek'
    }
  },
  {
    id: 'yufka-ceviren-tahta-arac',
    word: 'Sacta Pişirilen Yufkaları Çeviren Tahta Araç',
    category: 'soylenis',
    regions: {
      marmara: '',
      ege: 'Evreç',
      akdeniz: 'Evleç',
      ic_anadolu: 'Evirecek',
      karadeniz: 'Evrekaç',
      guneydogu_anadolu: 'Evriyeç',
      dogu_anadolu: 'Evregeç'
    }
  },
  {
    id: 'mirik',
    word: 'Mırık',
    category: 'anlam',
    regions: {
      marmara: 'Samanlık',
      ege: 'Soysuz, aşağılık aile',
      akdeniz: 'Cıvık',
      ic_anadolu: 'Sünnetçi',
      karadeniz: 'Domates',
      guneydogu_anadolu: 'Buğday ve arpanın ucundaki kılçıklar',
      dogu_anadolu: 'Bulanık su'
    }
  },
  {
    id: 'delegec-agackakan',
    word: 'Delegeç (Ağaçkakan)',
    category: 'soylenis',
    regions: {
      marmara: 'Delese',
      ege: 'Deligon',
      akdeniz: 'Dekdelek',
      ic_anadolu: 'Dakdaka',
      karadeniz: 'Deddelek',
      guneydogu_anadolu: 'Deleme, Değirme',
      dogu_anadolu: 'Deleğen'
    }
  },
  {
    id: 'eke',
    word: 'Eke',
    category: 'anlam',
    regions: {
      marmara: 'Tecrübeli usta',
      ege: 'Yaşı küçük olduğu hâlde sözleri büyük olan',
      akdeniz: 'Kurnaz, açıkgöz insan',
      ic_anadolu: 'Zeki, çok bilgili',
      karadeniz: 'Büyük, yetişkin, yaşlı, kart, olgun insan veya hayvan',
      guneydogu_anadolu: 'Çok konuşan, geveze, ukala',
      dogu_anadolu: 'Küçük kardeş'
    }
  },
  {
    id: 'zortu',
    word: 'Zortu',
    category: 'anlam',
    regions: {
      marmara: 'Güzel, çok güzel, iyi',
      ege: 'Güzel çocuk',
      akdeniz: 'Kapı sürgüsü',
      ic_anadolu: 'Güçlü, dayanıklı',
      karadeniz: 'Yürekli, cesur',
      guneydogu_anadolu: 'Zorba',
      dogu_anadolu: 'İnandırıcı konuşan, girgin'
    }
  },
  {
    id: 'alim',
    word: 'Alım',
    category: 'anlam',
    regions: {
      marmara: 'Pamuk ipliği',
      ege: 'Eğrilmek üzere hazırlanmış bir miktar yün',
      akdeniz: 'Pekmez kaynatılan tava veya kazanın ölçüsü',
      ic_anadolu: 'Ceza, kötülüğe karşılık',
      karadeniz: 'Genişlik, hacim',
      guneydogu_anadolu: '',
      dogu_anadolu: ''
    }
  },
  {
    id: 'taze-kuru-fasulye',
    word: 'Taze ya da Kuru Fasulye',
    category: 'soylenis',
    regions: {
      marmara: 'Lülez',
      ege: 'Lovlaz',
      akdeniz: 'Loğaz',
      ic_anadolu: 'Lüles',
      karadeniz: 'Lölez',
      guneydogu_anadolu: 'Lavlaz',
      dogu_anadolu: 'Leyvaz'
    }
  },
  {
    id: 'farimak',
    word: 'Farımak',
    category: 'anlam',
    regions: {
      marmara: 'Hâlsiz düşmek, yorulmak',
      ege: 'Bütün kuvvetini harcamak',
      akdeniz: 'Kaynar bir şeyin soğuması',
      ic_anadolu: 'Vazgeçmek, caymak',
      karadeniz: 'Uslanmak, kötü huylardan vazgeçmek',
      guneydogu_anadolu: 'Bıkmak, usanmak',
      dogu_anadolu: 'Yıpranmak, eskimek'
    }
  },
  {
    id: 'celermek',
    word: 'Çelermek',
    category: 'anlam',
    regions: {
      marmara: 'Hastalıktan kalkmak, iyileşmek',
      ege: 'Ekinlerin yeşermesi',
      akdeniz: 'Sinirlenerek gözlerini açıp bağırmak',
      ic_anadolu: 'Salınarak yürüyüp kendini göstermek',
      karadeniz: 'Kanın pıhtılaşması',
      guneydogu_anadolu: '',
      dogu_anadolu: 'Vurulan yerin yara olması'
    }
  },
  {
    id: 'dutak',
    word: 'Dutak',
    category: 'anlam',
    regions: {
      marmara: '',
      ege: 'Ona, buna sataşan',
      akdeniz: 'Öfke, kin, hiddet',
      ic_anadolu: 'Keser, testere',
      karadeniz: 'Yazının düzgün olması için kâğıdın altına konulan kitap',
      guneydogu_anadolu: '',
      dogu_anadolu: 'Sapanı elle tutarak idare etmeye yarayan çatallı ağaç'
    }
  },
  {
    id: 'mismil',
    word: 'Mısmıl',
    category: 'anlam',
    regions: {
      marmara: 'İyi, güzel, sağlam',
      ege: 'Temiz, derli toplu',
      akdeniz: 'Adamakıllı, tam, eksiksiz yapılan iş',
      ic_anadolu: 'Düzgün, düzenli',
      karadeniz: 'Eti yenilen, murdar olmayan',
      guneydogu_anadolu: 'Örf ve inanca uygun davranan',
      dogu_anadolu: 'Temiz, derli toplu'
    }
  },
  {
    id: 'havuc',
    word: 'Havuç',
    category: 'soylenis',
    regions: {
      marmara: 'Pürçekli',
      ege: 'Pirçekli',
      akdeniz: 'Pürçekli',
      ic_anadolu: 'Püçikli',
      karadeniz: 'Picekli',
      guneydogu_anadolu: 'Pürçülük',
      dogu_anadolu: 'Pirçikli'
    }
  },
  {
    id: 'tombak',
    word: 'Tombak',
    category: 'anlam',
    regions: {
      marmara: 'Tek taşlı, değersiz yüzük',
      ege: 'Toparlak, küre biçiminde',
      akdeniz: 'Tombul, toparlak, tıknaz',
      ic_anadolu: 'Bilye, zıpzıp',
      karadeniz: 'Kayısı',
      guneydogu_anadolu: '',
      dogu_anadolu: ''
    }
  },
  {
    id: 'ogmek',
    word: 'Öğmek',
    category: 'anlam',
    regions: {
      marmara: 'Kömürün yavaş yavaş yanarak kor durumuna gelmesi',
      ege: 'Bir şeyi emmek',
      akdeniz: 'Yağ vb. şeylerin döküldüğü yer ya da kumaşın içine geçmek',
      ic_anadolu: 'Birisini izlemek',
      karadeniz: 'Karıştırmak',
      guneydogu_anadolu: 'Kusmak',
      dogu_anadolu: 'Namaz kılmak'
    }
  },
  {
    id: 'aynali',
    word: 'Aynalı',
    category: 'anlam',
    regions: {
      marmara: 'Tek fişekli martin',
      ege: 'İnce ziynet altını',
      akdeniz: 'Sevdalı, aşık',
      ic_anadolu: 'Alnında beyazlık bulunan at veya sığır',
      karadeniz: 'Fiyakalı, süslü',
      guneydogu_anadolu: 'Bir çeşit kilim',
      dogu_anadolu: 'Saçsız, kel'
    }
  },
  {
    id: 'burma',
    word: 'Burma',
    category: 'anlam',
    regions: {
      marmara: 'Burularak yapılan bir çeşit börek',
      ege: 'Musluk',
      akdeniz: 'Çeşme oluğu',
      ic_anadolu: 'Yaşken burulup kurutulan ot',
      karadeniz: 'Bir hamur tatlısı',
      guneydogu_anadolu: 'Eğrilmek için bükülmüş yün',
      dogu_anadolu: 'Yonca, yonca veya ot demeti'
    }
  },
  {
    id: 'gomec',
    word: 'Gömeç',
    category: 'anlam',
    regions: {
      marmara: 'Yağda kızarmış, sıcak ekmek',
      ege: 'Bir çeşit papatya',
      akdeniz: 'Bir çeşit erik',
      ic_anadolu: 'Yuvarlaklaşma, çörekleme',
      karadeniz: 'Mezar',
      guneydogu_anadolu: 'Ebegümeci',
      dogu_anadolu: 'Bal peteği'
    }
  },
  {
    id: 'yardam',
    word: 'Yardam',
    category: 'anlam',
    regions: {
      marmara: 'Başkasıyla yarışmaya düşkün',
      ege: 'Kılavuz, yardımcı',
      akdeniz: 'Oranlama, gözle ölçme',
      ic_anadolu: 'Beceri, yatkınlık',
      karadeniz: 'Deney',
      guneydogu_anadolu: 'Gösteriş',
      dogu_anadolu: 'Kılık, giyiniş'
    }
  },
  {
    id: 'ulak',
    word: 'Ulak',
    category: 'anlam',
    regions: {
      marmara: 'Tren',
      ege: 'Saça takılan ek saç ya da bağ',
      akdeniz: 'Güçlü, iri yarı adam',
      ic_anadolu: 'Her zaman el atında bulunan kişi',
      karadeniz: 'Postacı, haberci',
      guneydogu_anadolu: '',
      dogu_anadolu: 'Kadın saç beliklerinden her biri'
    }
  },
  {
    id: 'haylamak',
    word: 'Haylamak',
    category: 'anlam',
    regions: {
      marmara: 'Koşmak, kovalamak',
      ege: 'Bakmak',
      akdeniz: 'Kışkırtmak',
      ic_anadolu: 'Kınamak',
      karadeniz: 'Bağırıp çağırıp haykırmak',
      guneydogu_anadolu: 'Seğirtmek',
      dogu_anadolu: 'Hayvanı idare etmek, kovalamak'
    }
  },
  {
    id: 'ongun',
    word: 'Ongun',
    category: 'anlam',
    regions: {
      marmara: 'Kurtulmuş, onmuş',
      ege: 'Bayındır',
      akdeniz: 'Tapılan kişi',
      ic_anadolu: 'Bayrak',
      karadeniz: 'Kutlu, uğurlu, beğenilen',
      guneydogu_anadolu: 'Verimli bal',
      dogu_anadolu: ''
    }
  },
  {
    id: 'ugu-baykus',
    word: 'Uğu (Baykuş)',
    category: 'soylenis',
    regions: {
      marmara: 'Ü',
      ege: 'Üğü',
      akdeniz: 'Uğkuş',
      ic_anadolu: 'Uğukuşu',
      karadeniz: '',
      guneydogu_anadolu: '',
      dogu_anadolu: ''
    }
  },
  {
    id: 'cirik',
    word: 'Cırık',
    category: 'anlam',
    regions: {
      marmara: 'Şımarık',
      ege: 'Büyüyememiş, gelişmemiş',
      akdeniz: 'Turunçgillerden, kavuna benzeyen, güzel kokulu, yenilmeyen bir meyve',
      ic_anadolu: 'Serçeye benzeyen bir kuş',
      karadeniz: 'Yırtık, yarık',
      guneydogu_anadolu: 'Sır saklayamayan',
      dogu_anadolu: 'Obur, çok yiyen'
    }
  },
  {
    id: 'kostebek',
    word: 'Köstebek',
    category: 'soylenis',
    regions: {
      marmara: 'Kösnü',
      ege: 'Korgemele',
      akdeniz: 'Korküstübek',
      ic_anadolu: 'Körsepek',
      karadeniz: 'Körso',
      guneydogu_anadolu: 'Kaslo',
      dogu_anadolu: 'Körköpek'
    }
  },
  {
    id: 'cakildak',
    word: 'Çakıldak',
    category: 'anlam',
    regions: {
      marmara: 'Pis, kirli, dağınık',
      ege: 'Kabuğuyla kurutulmuş fasulye',
      akdeniz: 'Börülce',
      ic_anadolu: 'Sakız kabağı',
      karadeniz: 'Tahıl ve meyve çokluğu',
      guneydogu_anadolu: '',
      dogu_anadolu: ''
    }
  },
  {
    id: 'partal',
    word: 'Partal',
    category: 'anlam',
    regions: {
      marmara: 'Abartılmış söz, yalan',
      ege: 'Düşünmeden söylenmiş, kırıcı, seviyesiz söz',
      akdeniz: 'Sakıncalı söz söyleyen, patavatsız kişi',
      ic_anadolu: 'Kurtların yediği koyun artığı',
      karadeniz: 'Giyinişi düzensiz ve uygunsuz olan kişi',
      guneydogu_anadolu: 'Ev eşyası',
      dogu_anadolu: 'Göbeklenmiş lahana'
    }
  },
  {
    id: 'papatya',
    word: 'Papatya',
    category: 'soylenis',
    regions: {
      marmara: 'Babilya',
      ege: 'Bubesçik',
      akdeniz: 'Babahça',
      ic_anadolu: 'Bombiliboçça',
      karadeniz: 'Boğaz çiçeği',
      guneydogu_anadolu: '',
      dogu_anadolu: ''
    }
  },
  {
    id: 'oturak',
    word: 'Oturak',
    category: 'anlam',
    regions: {
      marmara: 'İş göremeyen, beceriksiz',
      ege: 'Kötürüm',
      akdeniz: 'Düğün günü sadece erkeklere yapılan yemekli eğlenti',
      ic_anadolu: 'Minder',
      karadeniz: 'Zamanı geldiği hâlde yürüyemeyen çocuk',
      guneydogu_anadolu: 'Lazımlık',
      dogu_anadolu: 'Eski eşya satan bit pazarı tüccarı'
    }
  },
  {
    id: 'cagildak-caglayan',
    word: 'Cağıldak (Çağlayan)',
    category: 'soylenis',
    regions: {
      marmara: 'Çağlar',
      ege: 'Coğıldak',
      akdeniz: 'Çağşak',
      ic_anadolu: 'Çırakman',
      karadeniz: 'Carcar',
      guneydogu_anadolu: 'Çağrak',
      dogu_anadolu: 'Cağlam'
    }
  },
  {
    id: 'firik',
    word: 'Firik',
    category: 'anlam',
    regions: {
      marmara: '',
      ege: 'Daha ötmeye başlamamış horoz',
      akdeniz: 'Çerez olarak yenilen tahıl kavurgası',
      ic_anadolu: 'Geliz',
      karadeniz: 'Olgunlaşmaya başlayan tahıl',
      guneydogu_anadolu: 'Turfanda',
      dogu_anadolu: 'Nemini kaybetmiş tarla'
    }
  },
  {
    id: 'dugulcek-kar-tanesi',
    word: 'Düğülcek (Kar Tanesi)',
    category: 'soylenis',
    regions: {
      marmara: 'Düğcek',
      ege: 'Düğülce',
      akdeniz: 'Dığılcık',
      ic_anadolu: 'Döğürcek',
      karadeniz: 'Dövülcek',
      guneydogu_anadolu: '',
      dogu_anadolu: 'Düvürcük'
    }
  },
  {
    id: 'balkimak',
    word: 'Balkımak',
    category: 'anlam',
    regions: {
      marmara: 'Meyvenin olgunlaşması',
      ege: 'Suyun halkalanması, dalgalanması',
      akdeniz: 'Şimşek çakması',
      ic_anadolu: 'Uykuya yatmak',
      karadeniz: 'Parlamak, göz alıcı olmak',
      guneydogu_anadolu: 'Kesik kesik ağrımak, sancımak',
      dogu_anadolu: 'Parlamak, göz alıcı olmak'
    }
  },
  {
    id: 'dehlemek-gozetlemek',
    word: 'Dehlemek (Gözetlemek)',
    category: 'soylenis',
    regions: {
      marmara: 'Değetlemek',
      ege: 'Dehetlemek',
      akdeniz: 'Deremek',
      ic_anadolu: 'Değnemek',
      karadeniz: 'Deneklemek',
      guneydogu_anadolu: 'Değemek',
      dogu_anadolu: 'Dehetdemek'
    }
  },
  {
    id: 'elbiz',
    word: 'Elbiz',
    category: 'anlam',
    regions: {
      marmara: '',
      ege: 'Örümcek ağı',
      akdeniz: 'Örümcek',
      ic_anadolu: 'Verimli olmayan toprak',
      karadeniz: 'Sümüklü böcek',
      guneydogu_anadolu: 'Şeytan, düşman',
      dogu_anadolu: 'Bir çeşit zararlı ot'
    }
  },
  {
    id: 'selek',
    word: 'Şelek',
    category: 'anlam',
    regions: {
      marmara: 'İç çamaşırı',
      ege: 'Taneleri olmamış üzüm salkımı',
      akdeniz: 'Taneleri olmamış üzüm salkımı',
      ic_anadolu: 'Boynuzunun biri kesik hayvan',
      karadeniz: 'Sırtta taşınan yük',
      guneydogu_anadolu: 'Meyvenin yenmeyen orta bölümü',
      dogu_anadolu: 'Şaşı'
    }
  },
  {
    id: 'salyangoz',
    word: 'Salyangoz',
    category: 'soylenis',
    regions: {
      marmara: 'Kaklık',
      ege: 'Koklangöz',
      akdeniz: 'Koklukozu',
      ic_anadolu: 'Koskos',
      karadeniz: '',
      guneydogu_anadolu: '',
      dogu_anadolu: ''
    }
  },
  {
    id: 'yalki',
    word: 'Yalkı',
    category: 'anlam',
    regions: {
      marmara: 'İnce, zayıf',
      ege: 'Tek tüfek',
      akdeniz: 'Tek başına çekincesiz, çocuksuz kadın',
      ic_anadolu: 'Yağlı çörek',
      karadeniz: 'Yalnızlık',
      guneydogu_anadolu: 'Ters',
      dogu_anadolu: 'Başıboş, sahipsiz'
    }
  },
  {
    id: 'yegin',
    word: 'Yeğin',
    category: 'anlam',
    regions: {
      marmara: 'Hafif',
      ege: 'Hızlı, çalışkan',
      akdeniz: 'Üstün, yenmiş',
      ic_anadolu: 'Aklı az, hafif davranışlı',
      karadeniz: 'Uygun, yerinde',
      guneydogu_anadolu: '',
      dogu_anadolu: 'Hafif'
    }
  },
  {
    id: 'tulu-dombalak-seftali',
    word: 'Tulu Dombalak (Şeftali)',
    category: 'soylenis',
    regions: {
      marmara: 'Tülüdombalak',
      ege: 'Turlutombak',
      akdeniz: 'Tulu topalak',
      ic_anadolu: 'Tulu dombak',
      karadeniz: 'Tulu tombalak',
      guneydogu_anadolu: 'Tulu tümbek',
      dogu_anadolu: 'Tulu dombelek'
    }
  },
  {
    id: 'vala',
    word: 'Vala',
    category: 'anlam',
    regions: {
      marmara: '',
      ege: 'İpekten dokunmuş, ince başörtüsü',
      akdeniz: '',
      ic_anadolu: 'İpekten dokunan yorgan, yatak yüzü',
      karadeniz: 'İnce, telli etek',
      guneydogu_anadolu: 'Yufka',
      dogu_anadolu: 'İnce, renkli kumaş'
    }
  },
  {
    id: 'barak',
    word: 'Barak',
    category: 'anlam',
    regions: {
      marmara: 'Karışık, karışık renkli',
      ege: 'Çok tüylü köpek',
      akdeniz: 'Küçük köpek, fino',
      ic_anadolu: 'Köpek, iri köpek',
      karadeniz: 'Yeşillenmiş sazlık',
      guneydogu_anadolu: 'Sırtı çok tüylü av köpeği',
      dogu_anadolu: 'Çok tüylü köpek'
    }
  },
  {
    id: 'sakimak',
    word: 'Şakımak',
    category: 'anlam',
    regions: {
      marmara: 'Ağaçta bal bal çiçek açmak',
      ege: 'Çok konuşmak, çenesi düşük olmak',
      akdeniz: 'Çok okumak',
      ic_anadolu: 'Bir yeri ağrımak',
      karadeniz: 'Aydınlanmak',
      guneydogu_anadolu: 'Kömürün ateş alarak yanması',
      dogu_anadolu: 'Paylamak'
    }
  },
  {
    id: 'yasanlamak',
    word: 'Yasanlamak',
    category: 'anlam',
    regions: {
      marmara: '',
      ege: 'Bir işi yapmayı tasarlamak',
      akdeniz: 'Gizlice gözetlemek',
      ic_anadolu: 'Nişanlanmak, sözlenmek',
      karadeniz: 'Sözlü, nişanlı olmak',
      guneydogu_anadolu: '',
      dogu_anadolu: 'Serilmek, devrilmek, uzanmak'
    }
  },
  {
    id: 'somek',
    word: 'Sömek',
    category: 'anlam',
    regions: {
      marmara: 'Yeni sürülen tarlada çıkan filizler',
      ege: 'Taze mısır',
      akdeniz: 'Toplu mısır',
      ic_anadolu: 'Masuraya sarılmış iplik',
      karadeniz: 'Büyük burunlu kimse',
      guneydogu_anadolu: 'Sivri şeyler',
      dogu_anadolu: 'Taneleri alınmış mısır koçanı'
    }
  },
  {
    id: 'ilgin',
    word: 'Ilgın',
    category: 'anlam',
    regions: {
      marmara: 'Dere ve çay kıyılarında biten, sepet örmeye yarayan bir çeşit söğüt ağacı',
      ege: 'Kavurucu sıcak',
      akdeniz: 'Serap',
      ic_anadolu: 'Yavaş ve hafif esen rüzgâr',
      karadeniz: 'Gözü korkmuş kişi',
      guneydogu_anadolu: 'Serap',
      dogu_anadolu: ''
    }
  },
  {
    id: 'hayat',
    word: 'Hayat',
    category: 'anlam',
    regions: {
      marmara: 'Avlu',
      ege: 'Koridor',
      akdeniz: 'Eski ev',
      ic_anadolu: 'Balkon',
      karadeniz: 'Salon, hol',
      guneydogu_anadolu: 'Sofa',
      dogu_anadolu: 'Sofa'
    }
  }
];

if (typeof window !== 'undefined') {
  window.INITIAL_WORDS = INITIAL_WORDS;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = INITIAL_WORDS;
}
