// Maqaar 2.0 · interface translations (7 languages). Medical content is NOT machine-translated:
// articles stay in their reviewed language. Amharic, Swahili and Turkish strings need a native-speaker review.
export const LANGS = [
  { code: 'en', name: 'English', dir: 'ltr' },
  { code: 'so', name: 'Soomaali', dir: 'ltr' },
  { code: 'ar', name: 'العربية', dir: 'rtl' },
  { code: 'sw', name: 'Kiswahili', dir: 'ltr' },
  { code: 'am', name: 'አማርኛ', dir: 'ltr' },
  { code: 'fr', name: 'Français', dir: 'ltr' },
  { code: 'tr', name: 'Türkçe', dir: 'ltr' },
] as const;
export type Lang = typeof LANGS[number]['code'];
export const LANG_CODES = LANGS.map(l => l.code) as Lang[];

// [en, so, ar, sw, am, fr, tr]
type Row = [string, string, string, string, string, string, string];
const D: Record<string, Row> = {
  'nav.home': ['Home', 'Hoyga', 'الرئيسية', 'Nyumbani', 'መነሻ', 'Accueil', 'Ana sayfa'],
  'nav.doctors': ['Doctors', 'Dhakhaatiir', 'الأطباء', 'Madaktari', 'ሐኪሞች', 'Médecins', 'Doktorlar'],
  'nav.clinics': ['Clinics', 'Xarumaha caafimaadka', 'العيادات', 'Kliniki', 'ክሊኒኮች', 'Cliniques', 'Klinikler'],
  'nav.specialties': ['Specialties', 'Takhasusyada', 'التخصصات', 'Utaalamu', 'ስፔሻሊቲዎች', 'Spécialités', 'Uzmanlıklar'],
  'nav.prices': ['Prices', 'Qiimaha', 'الأسعار', 'Bei', 'ዋጋዎች', 'Tarifs', 'Fiyatlar'],
  'nav.reviews': ['Reviews', 'Faallooyin', 'التقييمات', 'Maoni', 'ግምገማዎች', 'Avis', 'Yorumlar'],
  'nav.about': ['About', 'Nagu saabsan', 'من نحن', 'Kuhusu', 'ስለ እኛ', 'À propos', 'Hakkımızda'],
  'nav.login': ['Log in', 'Gal', 'تسجيل الدخول', 'Ingia', 'ግባ', 'Connexion', 'Giriş'],
  'nav.signup': ['Sign up', 'Is-diiwaangeli', 'إنشاء حساب', 'Jisajili', 'ይመዝገቡ', "S'inscrire", 'Kayıt ol'],
  'nav.admin': ['Admin', 'Maamul', 'الإدارة', 'Utawala', 'አስተዳደር', 'Admin', 'Yönetim'],
  'nav.menu': ['Menu', 'Menu', 'القائمة', 'Menyu', 'ምናሌ', 'Menu', 'Menü'],
  'nav.language': ['Language', 'Luqadda', 'اللغة', 'Lugha', 'ቋንቋ', 'Langue', 'Dil'],

  'hero.title': ['Find the Right Skin Specialist, Anywhere.', 'Hel dhakhtarka maqaarka saxda ah, meel kasta.', 'اعثر على أخصائي الجلد المناسب، في أي مكان.', 'Pata mtaalamu sahihi wa ngozi, popote.', 'ትክክለኛውን የቆዳ ስፔሻሊስት በየትኛውም ቦታ ያግኙ።', 'Trouvez le bon spécialiste de la peau, partout.', 'Doğru cilt uzmanını her yerde bulun.'],
  'hero.sub': ['Discover trusted dermatologists, skin clinics and specialists across East Africa.', 'Hel dhakhaatiir maqaar, xarumo caafimaad iyo khubaro lagu kalsoonaan karo oo Bariga Afrika oo dhan ah.', 'اكتشف أطباء جلدية وعيادات ومتخصصين موثوقين في جميع أنحاء شرق أفريقيا.', 'Gundua madaktari wa ngozi, kliniki na wataalamu wanaoaminika kote Afrika Mashariki.', 'በምስራቅ አፍሪካ የታመኑ የቆዳ ሐኪሞችን፣ ክሊኒኮችን እና ስፔሻሊስቶችን ያግኙ።', "Découvrez des dermatologues, cliniques et spécialistes de confiance dans toute l'Afrique de l'Est.", "Doğu Afrika genelinde güvenilir dermatologları, cilt kliniklerini ve uzmanları keşfedin."],
  'search.q': ['Doctor, clinic or skin condition', 'Dhakhtar, xarun caafimaad ama xaalad maqaar', 'طبيب أو عيادة أو حالة جلدية', 'Daktari, kliniki au tatizo la ngozi', 'ሐኪም፣ ክሊኒክ ወይም የቆዳ ችግር', 'Médecin, clinique ou problème de peau', 'Doktor, klinik veya cilt sorunu'],
  'search.country': ['Country', 'Waddan', 'الدولة', 'Nchi', 'ሀገር', 'Pays', 'Ülke'],
  'search.city': ['City', 'Magaalo', 'المدينة', 'Jiji', 'ከተማ', 'Ville', 'Şehir'],
  'search.specialty': ['Specialty', 'Takhasus', 'التخصص', 'Utaalamu', 'ስፔሻሊቲ', 'Spécialité', 'Uzmanlık'],
  'search.find': ['Find Now', 'Raadi hadda', 'ابحث الآن', 'Tafuta sasa', 'አሁን ፈልግ', 'Rechercher', 'Şimdi bul'],
  'search.allCountries': ['All countries', 'Waddamada oo dhan', 'كل الدول', 'Nchi zote', 'ሁሉም ሀገራት', 'Tous les pays', 'Tüm ülkeler'],
  'search.allCities': ['All cities', 'Magaalooyinka oo dhan', 'كل المدن', 'Miji yote', 'ሁሉም ከተሞች', 'Toutes les villes', 'Tüm şehirler'],
  'search.allSpecialties': ['All specialties', 'Takhasusyada oo dhan', 'كل التخصصات', 'Utaalamu wote', 'ሁሉም ስፔሻሊቲዎች', 'Toutes les spécialités', 'Tüm uzmanlıklar'],

  'home.specialties': ['Browse by specialty', 'Ka raadi takhasus', 'تصفح حسب التخصص', 'Vinjari kwa utaalamu', 'በስፔሻሊቲ ይፈልጉ', 'Parcourir par spécialité', 'Uzmanlığa göre göz atın'],
  'home.featured': ['Dermatologists on Maqaar', 'Dhakhaatiirta maqaarka ee Maqaar', 'أطباء الجلدية على مقار', 'Madaktari wa ngozi kwenye Maqaar', 'በማቃር ላይ ያሉ የቆዳ ሐኪሞች', 'Dermatologues sur Maqaar', "Maqaar'daki dermatologlar"],
  'home.cities': ['Dermatologists by city', 'Dhakhaatiir magaalo kasta', 'أطباء الجلدية حسب المدينة', 'Madaktari wa ngozi kwa jiji', 'የቆዳ ሐኪሞች በከተማ', 'Dermatologues par ville', 'Şehre göre dermatologlar'],
  'home.how': ['How Maqaar works', 'Sida Maqaar u shaqeeyo', 'كيف يعمل مقار', 'Jinsi Maqaar inavyofanya kazi', 'ማቃር እንዴት ይሰራል', 'Comment fonctionne Maqaar', 'Maqaar nasıl çalışır'],
  'how.1t': ['Search', 'Raadi', 'ابحث', 'Tafuta', 'ይፈልጉ', 'Recherchez', 'Arayın'],
  'how.1d': ['Filter by country, city, specialty, language and price.', 'Ku shaandhee waddan, magaalo, takhasus, luqad iyo qiime.', 'صفِّ النتائج حسب الدولة والمدينة والتخصص واللغة والسعر.', 'Chuja kwa nchi, jiji, utaalamu, lugha na bei.', 'በሀገር፣ በከተማ፣ በስፔሻሊቲ፣ በቋንቋ እና በዋጋ ያጣሩ።', 'Filtrez par pays, ville, spécialité, langue et prix.', 'Ülke, şehir, uzmanlık, dil ve fiyata göre filtreleyin.'],
  'how.2t': ['Compare', 'Isbarbardhig', 'قارن', 'Linganisha', 'ያወዳድሩ', 'Comparez', 'Karşılaştırın'],
  'how.2d': ['See qualifications, verification status, prices and reviews from verified appointments.', 'Arag shahaadooyinka, xaqiijinta, qiimaha iyo faallooyinka ballamaha la xaqiijiyay.', 'اطلع على المؤهلات وحالة التحقق والأسعار وتقييمات المواعيد المؤكدة.', 'Angalia sifa, hali ya uthibitisho, bei na maoni ya miadi iliyothibitishwa.', 'ብቃቶችን፣ የማረጋገጫ ሁኔታን፣ ዋጋዎችን እና የተረጋገጡ ቀጠሮዎች ግምገማዎችን ይመልከቱ።', 'Consultez diplômes, statut de vérification, tarifs et avis de rendez-vous vérifiés.', 'Nitelikleri, doğrulama durumunu, fiyatları ve doğrulanmış randevu yorumlarını görün.'],
  'how.3t': ['Book', 'Ballanso', 'احجز', 'Weka miadi', 'ቀጠሮ ይያዙ', 'Réservez', 'Randevu alın'],
  'how.3d': ['Choose a time, in-clinic or online. Online booking opens in the next phase.', 'Dooro waqti, xarunta ama online. Ballansiga online wajiga xiga ayuu furmayaa.', 'اختر موعدًا في العيادة أو عبر الإنترنت. يفتح الحجز الإلكتروني في المرحلة القادمة.', 'Chagua muda, kliniki au mtandaoni. Uhifadhi mtandaoni unafunguliwa awamu ijayo.', 'ሰዓት ይምረጡ፣ በክሊኒክ ወይም በመስመር ላይ። የመስመር ላይ ቀጠሮ በሚቀጥለው ምዕራፍ ይከፈታል።', 'Choisissez un créneau, en cabinet ou en ligne. La réservation en ligne ouvre à la prochaine phase.', 'Klinikte veya çevrimiçi bir saat seçin. Çevrimiçi randevu bir sonraki aşamada açılacak.'],
  'home.pros': ['Are you a dermatologist or clinic?', 'Ma tahay dhakhtar maqaar ama xarun caafimaad?', 'هل أنت طبيب جلدية أو عيادة؟', 'Je, wewe ni daktari wa ngozi au kliniki?', 'የቆዳ ሐኪም ወይም ክሊኒክ ነዎት?', 'Vous êtes dermatologue ou clinique ?', 'Dermatolog veya klinik misiniz?'],
  'home.prosDesc': ['Create a verified profile, reach patients across East Africa and manage your appointments.', 'Samee bog la xaqiijiyay, gaar bukaannada Bariga Afrika, maamulna ballamahaaga.', 'أنشئ ملفًا موثقًا، وتواصل مع المرضى في شرق أفريقيا، وأدر مواعيدك.', 'Unda wasifu uliothibitishwa, fikia wagonjwa Afrika Mashariki na simamia miadi yako.', 'የተረጋገጠ መገለጫ ይፍጠሩ፣ በምስራቅ አፍሪካ ታካሚዎችን ያግኙ እና ቀጠሮዎችዎን ያስተዳድሩ።', "Créez un profil vérifié, touchez des patients dans toute l'Afrique de l'Est et gérez vos rendez-vous.", "Doğrulanmış bir profil oluşturun, Doğu Afrika'daki hastalara ulaşın ve randevularınızı yönetin."],
  'home.prosCta': ['List your practice', 'Ku dar xaruntaada', 'أضف عيادتك', 'Orodhesha huduma yako', 'ተቋምዎን ያስመዝግቡ', 'Inscrire mon cabinet', 'Muayenehanenizi ekleyin'],

  'sample.banner': ['Development preview: every profile shown is a clearly marked sample, not a real doctor or clinic.', 'Nuqul tijaabo ah: bog kasta oo halkan ku jira waa tusaale, ma aha dhakhtar ama xarun caafimaad dhab ah.', 'نسخة تجريبية: كل الملفات المعروضة أمثلة موضحة، وليست أطباء أو عيادات حقيقية.', 'Toleo la majaribio: kila wasifu unaoonyeshwa ni mfano, si daktari au kliniki halisi.', 'የሙከራ ቅጂ፡ የሚታዩት መገለጫዎች ሁሉ ናሙናዎች ናቸው፣ እውነተኛ ሐኪም ወይም ክሊኒክ አይደሉም።', "Aperçu de développement : chaque profil affiché est un exemple, pas un vrai médecin ni une vraie clinique.", 'Geliştirme önizlemesi: gösterilen her profil örnektir, gerçek bir doktor veya klinik değildir.'],
  'sample.badge': ['Sample', 'Tusaale', 'مثال', 'Mfano', 'ናሙና', 'Exemple', 'Örnek'],

  'p.verified': ['Verified', 'La xaqiijiyay', 'موثّق', 'Imethibitishwa', 'የተረጋገጠ', 'Vérifié', 'Doğrulanmış'],
  'p.pending': ['Verification pending', 'Xaqiijin sugaysa', 'التحقق قيد المراجعة', 'Uthibitisho unasubiri', 'ማረጋገጫ በመጠባበቅ ላይ', 'Vérification en cours', 'Doğrulama bekliyor'],
  'p.online': ['Online consultation', 'La-tashi online', 'استشارة عبر الإنترنت', 'Ushauri mtandaoni', 'የመስመር ላይ ምክክር', 'Consultation en ligne', 'Çevrimiçi muayene'],
  'p.inclinic': ['In clinic', 'Xarunta', 'في العيادة', 'Kliniki', 'በክሊኒክ', 'En cabinet', 'Klinikte'],
  'p.years': ['years experience', 'sano khibrad', 'سنوات خبرة', 'miaka ya uzoefu', 'ዓመት ልምድ', "ans d'expérience", 'yıl deneyim'],
  'p.reviews': ['reviews', 'faallo', 'تقييمات', 'maoni', 'ግምገማዎች', 'avis', 'yorum'],
  'p.noReviews': ['No reviews yet', 'Weli faallo ma jirto', 'لا توجد تقييمات بعد', 'Hakuna maoni bado', 'እስካሁን ግምገማ የለም', "Pas encore d'avis", 'Henüz yorum yok'],
  'p.from': ['From', 'Laga bilaabo', 'ابتداءً من', 'Kuanzia', 'ከ', 'À partir de', 'Başlangıç'],
  'p.initial': ['Initial consultation', 'La-tashiga koowaad', 'الاستشارة الأولى', 'Ushauri wa kwanza', 'የመጀመሪያ ምክክር', 'Première consultation', 'İlk muayene'],
  'p.followup': ['Follow-up', 'Dib-u-eegis', 'متابعة', 'Ufuatiliaji', 'ክትትል', 'Suivi', 'Kontrol'],
  'p.onlinePrice': ['Online consultation', 'La-tashi online', 'استشارة عبر الإنترنت', 'Ushauri mtandaoni', 'የመስመር ላይ ምክክር', 'Consultation en ligne', 'Çevrimiçi muayene'],
  'p.estimated': ['Estimated', 'Qiyaas', 'تقديري', 'Makadirio', 'ግምታዊ', 'Estimé', 'Tahmini'],
  'p.confirmed': ['Confirmed by provider', 'Bixiyaha ayaa xaqiijiyay', 'مؤكد من مقدم الخدمة', 'Imethibitishwa na mtoa huduma', 'በአገልግሎት ሰጪው የተረጋገጠ', 'Confirmé par le praticien', 'Sağlayıcı tarafından onaylandı'],
  'p.languages': ['Languages', 'Luqadaha', 'اللغات', 'Lugha', 'ቋንቋዎች', 'Langues', 'Diller'],
  'p.hours': ['Working hours', 'Saacadaha shaqada', 'ساعات العمل', 'Saa za kazi', 'የሥራ ሰዓት', 'Horaires', 'Çalışma saatleri'],
  'p.expertise': ['Areas of expertise', 'Waxa uu ku takhasusay', 'مجالات الخبرة', 'Maeneo ya utaalamu', 'የሙያ ዘርፎች', "Domaines d'expertise", 'Uzmanlık alanları'],
  'p.qualifications': ['Qualifications', 'Shahaadooyinka', 'المؤهلات', 'Sifa za kitaaluma', 'ብቃቶች', 'Diplômes', 'Nitelikler'],
  'p.experience': ['Experience', 'Khibradda', 'الخبرة', 'Uzoefu', 'ልምድ', 'Expérience', 'Deneyim'],
  'p.clinic': ['Clinic / hospital', 'Xarun caafimaad / isbitaal', 'العيادة / المستشفى', 'Kliniki / hospitali', 'ክሊኒክ / ሆስፒታል', 'Clinique / hôpital', 'Klinik / hastane'],
  'p.about': ['About', 'Ku saabsan', 'نبذة', 'Kuhusu', 'ስለ', 'À propos', 'Hakkında'],
  'p.location': ['Location', 'Goobta', 'الموقع', 'Mahali', 'አድራሻ', 'Adresse', 'Konum'],
  'p.book': ['Book appointment', 'Ballanso', 'احجز موعدًا', 'Weka miadi', 'ቀጠሮ ይያዙ', 'Prendre rendez-vous', 'Randevu al'],
  'p.nextAvail': ['Next available', 'Waqtiga xiga ee bannaan', 'أقرب موعد متاح', 'Nafasi inayofuata', 'ቀጣይ ነፃ ሰዓት', 'Prochaine disponibilité', 'İlk uygun zaman'],
  'p.bookSoon': ['Online booking opens in Phase 3. For now, contact the provider directly.', 'Ballansiga online wajiga 3aad ayuu furmayaa. Hadda si toos ah ula xiriir bixiyaha.', 'يفتح الحجز الإلكتروني في المرحلة الثالثة. تواصل مع مقدم الخدمة مباشرة حاليًا.', 'Uhifadhi mtandaoni unafunguliwa Awamu ya 3. Kwa sasa wasiliana moja kwa moja.', 'የመስመር ላይ ቀጠሮ በምዕራፍ 3 ይከፈታል። ለአሁን በቀጥታ ያነጋግሩ።', "La réservation en ligne ouvre en phase 3. Pour l'instant, contactez directement le praticien.", 'Çevrimiçi randevu 3. aşamada açılacak. Şimdilik doğrudan iletişime geçin.'],
  'p.ask': ['Ask a question', "Su'aal weydii", 'اطرح سؤالًا', 'Uliza swali', 'ጥያቄ ይጠይቁ', 'Poser une question', 'Soru sor'],
  'p.save': ['Save', 'Kaydi', 'حفظ', 'Hifadhi', 'አስቀምጥ', 'Enregistrer', 'Kaydet'],
  'p.saved': ['Saved', 'La kaydiyay', 'محفوظ', 'Imehifadhiwa', 'ተቀምጧል', 'Enregistré', 'Kaydedildi'],
  'p.compare': ['Compare', 'Isbarbardhig', 'قارن', 'Linganisha', 'አወዳድር', 'Comparer', 'Karşılaştır'],
  'p.inCompare': ['In comparison', 'Waa la isbarbardhigayaa', 'في المقارنة', 'Katika ulinganisho', 'በንጽጽር ውስጥ', 'En comparaison', 'Karşılaştırmada'],
  'p.viewProfile': ['View profile', 'Eeg bogga', 'عرض الملف', 'Tazama wasifu', 'መገለጫ ይመልከቱ', 'Voir le profil', 'Profili gör'],
  'p.services': ['Services & prices', 'Adeegyada & qiimaha', 'الخدمات والأسعار', 'Huduma na bei', 'አገልግሎቶች እና ዋጋዎች', 'Services et tarifs', 'Hizmetler ve fiyatlar'],
  'p.team': ['Dermatologists at this clinic', 'Dhakhaatiirta xaruntan', 'أطباء الجلدية في هذه العيادة', 'Madaktari wa ngozi kliniki hii', 'በዚህ ክሊኒክ ያሉ የቆዳ ሐኪሞች', 'Dermatologues de cette clinique', 'Bu klinikteki dermatologlar'],
  'p.contact': ['Contact', 'Xiriir', 'التواصل', 'Mawasiliano', 'ግንኙነት', 'Contact', 'İletişim'],
  'p.openHours': ['Opening hours', 'Saacadaha furan', 'ساعات العمل', 'Saa za kufungua', 'የሥራ ሰዓት', "Heures d'ouverture", 'Açılış saatleri'],
  'p.address': ['Address', 'Cinwaanka', 'العنوان', 'Anwani', 'አድራሻ', 'Adresse', 'Adres'],
  'p.consent': ['Shared with patient consent. Results vary; no outcome is guaranteed.', 'Waxaa lagu wadaagay ogolaanshaha bukaanka. Natiijadu way kala duwan tahay, wax lama dammaanad qaadayo.', 'تمت المشاركة بموافقة المريض. النتائج تختلف ولا توجد نتيجة مضمونة.', 'Imeshirikiwa kwa idhini ya mgonjwa. Matokeo hutofautiana; hakuna dhamana.', 'በታካሚው ፈቃድ የተጋራ። ውጤቶች ይለያያሉ፤ ምንም ዋስትና የለም።', 'Partagé avec le consentement du patient. Les résultats varient ; aucun résultat garanti.', 'Hasta onayıyla paylaşılmıştır. Sonuçlar değişir; garanti yoktur.'],
  'p.days': ['Mon–Sat', 'Isn–Sab', 'الإثنين–السبت', 'Jtt–Jmos', 'ሰኞ–ቅዳሜ', 'Lun–Sam', 'Pzt–Cmt'],
  'p.patients': ['Patient age group', 'Da\u2019da bukaannada', 'الفئة العمرية', 'Umri wa wagonjwa', 'የታካሚ ዕድሜ', 'Âge des patients', 'Hasta yaş grubu'],
  'p.adultsKids': ['Adults & children', 'Dadka waaweyn & carruurta', 'البالغون والأطفال', 'Watu wazima na watoto', 'አዋቂዎች እና ልጆች', 'Adultes et enfants', 'Yetişkin ve çocuk'],
  'p.adults': ['Adults', 'Dadka waaweyn', 'البالغون', 'Watu wazima', 'አዋቂዎች', 'Adultes', 'Yetişkin'],

  'f.filters': ['Filters', 'Shaandhee', 'التصفية', 'Vichujio', 'ማጣሪያዎች', 'Filtres', 'Filtreler'],
  'f.online': ['Online consultation', 'La-tashi online', 'استشارة عبر الإنترنت', 'Ushauri mtandaoni', 'የመስመር ላይ ምክክር', 'Consultation en ligne', 'Çevrimiçi muayene'],
  'f.verified': ['Verified only', 'Kuwa la xaqiijiyay', 'الموثّقون فقط', 'Waliothibitishwa tu', 'የተረጋገጡ ብቻ', 'Vérifiés uniquement', 'Yalnızca doğrulanmış'],
  'f.language': ['Language spoken', 'Luqadda uu ku hadlo', 'اللغة', 'Lugha inayozungumzwa', 'የሚናገሩት ቋንቋ', 'Langue parlée', 'Konuşulan dil'],
  'f.maxPrice': ['Max consultation price (USD)', 'Qiimaha ugu badan (USD)', 'أقصى سعر للاستشارة (USD)', 'Bei ya juu (USD)', 'ከፍተኛ ዋጋ (USD)', 'Prix max. (USD)', 'Azami muayene ücreti (USD)'],
  'f.available': ['Available this week', 'Bannaan toddobaadkan', 'متاح هذا الأسبوع', 'Anapatikana wiki hii', 'በዚህ ሳምንት ነፃ', 'Disponible cette semaine', 'Bu hafta müsait'],
  'f.any': ['Any', 'Mid kasta', 'أي', 'Yoyote', 'ማንኛውም', 'Tous', 'Hepsi'],
  'f.clear': ['Clear filters', 'Nadiifi', 'مسح التصفية', 'Futa vichujio', 'አጽዳ', 'Effacer', 'Temizle'],
  'f.results': ['results', 'natiijo', 'نتيجة', 'matokeo', 'ውጤቶች', 'résultats', 'sonuç'],
  'f.none': ['No matches. Try fewer filters or another city.', 'Wax lama helin. Yaree shaandheynta ama dooro magaalo kale.', 'لا توجد نتائج. جرّب تقليل التصفية أو مدينة أخرى.', 'Hakuna matokeo. Punguza vichujio au chagua jiji lingine.', 'ምንም አልተገኘም። ማጣሪያዎችን ይቀንሱ ወይም ሌላ ከተማ ይምረጡ።', "Aucun résultat. Essayez moins de filtres ou une autre ville.", 'Sonuç yok. Daha az filtre veya başka şehir deneyin.'],
  'f.sort': ['Sort', 'Kala sooc', 'ترتيب', 'Panga', 'ደርድር', 'Trier', 'Sırala'],
  'f.sortRel': ['Most relevant', 'Kuwa ugu habboon', 'الأكثر صلة', 'Zinazofaa zaidi', 'በጣም ተዛማጅ', 'Pertinence', 'En uygun'],
  'f.sortPrice': ['Lowest price', 'Qiimo jaban', 'الأقل سعرًا', 'Bei ya chini', 'ዝቅተኛ ዋጋ', 'Prix le plus bas', 'En düşük fiyat'],
  'f.sortRating': ['Highest rated', 'Qiimayn sare', 'الأعلى تقييمًا', 'Waliokadiriwa juu', 'ከፍተኛ ደረጃ', 'Mieux notés', 'En yüksek puan'],

  'cmp.title': ['Compare', 'Isbarbardhig', 'المقارنة', 'Linganisha', 'ንጽጽር', 'Comparer', 'Karşılaştır'],
  'cmp.bar': ['selected to compare', 'ayaa loo doortay isbarbardhig', 'محدد للمقارنة', 'zimechaguliwa kulinganisha', 'ለንጽጽር ተመርጠዋል', 'sélectionnés', 'karşılaştırma için seçildi'],
  'cmp.go': ['Compare now', 'Isbarbardhig hadda', 'قارن الآن', 'Linganisha sasa', 'አሁን አወዳድር', 'Comparer', 'Şimdi karşılaştır'],
  'cmp.empty': ['Add up to 3 doctors or clinics with “Compare”.', 'Ku dar ilaa 3 dhakhtar ama xarun caafimaad adigoo riixaya “Isbarbardhig”.', 'أضف حتى 3 أطباء أو عيادات عبر «قارن».', 'Ongeza hadi madaktari au kliniki 3 kwa “Linganisha”.', '“አወዳድር”ን በመጫን እስከ 3 ያክሉ።', "Ajoutez jusqu'à 3 médecins ou cliniques avec « Comparer ».", '“Karşılaştır” ile en fazla 3 ekleyin.'],
  'cmp.remove': ['Remove', 'Ka saar', 'إزالة', 'Ondoa', 'አስወግድ', 'Retirer', 'Kaldır'],

  'prices.title': ['Consultation prices', 'Qiimaha la-tashiga', 'أسعار الاستشارات', 'Bei za ushauri', 'የምክክር ዋጋዎች', 'Tarifs des consultations', 'Muayene fiyatları'],
  'prices.sub': ['Compare initial, follow-up and online consultation prices. Converted amounts are indicative.', 'Isbarbardhig qiimaha la-tashiga koowaad, dib-u-eegista iyo online. Lacagaha la beddelay waa qiyaas.', 'قارن أسعار الاستشارة الأولى والمتابعة والاستشارة عبر الإنترنت. المبالغ المحوّلة تقديرية.', 'Linganisha bei za ushauri wa kwanza, ufuatiliaji na mtandaoni. Viwango vilivyobadilishwa ni makadirio.', 'የመጀመሪያ፣ የክትትል እና የመስመር ላይ ምክክር ዋጋዎችን ያወዳድሩ። የተቀየሩት መጠኖች ግምታዊ ናቸው።', 'Comparez les tarifs de première consultation, de suivi et en ligne. Les conversions sont indicatives.', 'İlk, kontrol ve çevrimiçi muayene fiyatlarını karşılaştırın. Çevrilen tutarlar yaklaşıktır.'],
  'prices.currency': ['Show in', 'Ku muuji', 'العرض بـ', 'Onyesha kwa', 'በዚህ አሳይ', 'Afficher en', 'Göster'],
  'prices.rates': ['Indicative exchange rates set by Maqaar admin. Pay the provider in the currency they confirm.', 'Sarifka waa qiyaas uu dejiyay admin-ka Maqaar. Bixiyaha ku bixi lacagta uu xaqiijiyo.', 'أسعار صرف تقديرية يحددها مسؤول مقار. ادفع لمقدم الخدمة بالعملة التي يؤكدها.', 'Viwango vya makadirio vilivyowekwa na msimamizi wa Maqaar. Lipa kwa sarafu anayothibitisha mtoa huduma.', 'በማቃር አስተዳዳሪ የተቀመጡ ግምታዊ የምንዛሬ ተመኖች።', "Taux indicatifs fixés par l'admin Maqaar. Payez dans la devise confirmée par le praticien.", 'Maqaar yöneticisinin belirlediği yaklaşık kurlar. Sağlayıcının onayladığı para biriminde ödeyin.'],
  'prices.provider': ['Doctor / clinic', 'Dhakhtar / xarun caafimaad', 'الطبيب / العيادة', 'Daktari / kliniki', 'ሐኪም / ክሊኒክ', 'Médecin / clinique', 'Doktor / klinik'],

  'rev.title': ['Patient reviews', 'Faallooyinka bukaannada', 'تقييمات المرضى', 'Maoni ya wagonjwa', 'የታካሚዎች ግምገማዎች', 'Avis des patients', 'Hasta yorumları'],
  'rev.sub': ['Only patients with a verified appointment can leave a verified review. Reviews open with booking in the next phases.', 'Bukaanka ballan la xaqiijiyay leh oo keliya ayaa faallo xaqiijisan qori kara. Faallooyinku waxay furmayaan marka ballansigu furmo.', 'فقط المرضى الذين لديهم موعد مؤكد يمكنهم كتابة تقييم موثّق. تُفتح التقييمات مع الحجز في المراحل القادمة.', 'Wagonjwa wenye miadi iliyothibitishwa pekee wanaweza kutoa maoni yaliyothibitishwa.', 'የተረጋገጠ ቀጠሮ ያላቸው ታካሚዎች ብቻ የተረጋገጠ ግምገማ ይሰጣሉ።', 'Seuls les patients avec un rendez-vous vérifié peuvent laisser un avis vérifié.', 'Yalnızca doğrulanmış randevusu olan hastalar doğrulanmış yorum bırakabilir.'],

  'about.title': ['About Maqaar.com', 'Ku saabsan Maqaar.com', 'عن مقار', 'Kuhusu Maqaar.com', 'ስለ ማቃር', 'À propos de Maqaar.com', 'Maqaar.com hakkında'],
  'about.p1': ['Maqaar.com is the East Africa dermatology directory. We help patients find dermatologists, skin clinics, cosmetic dermatologists and hair transplant specialists they can trust.', 'Maqaar.com waa hagaha dhakhaatiirta maqaarka ee Bariga Afrika. Waxaan bukaannada ka caawinaa inay helaan dhakhaatiir maqaar, xarumo caafimaad iyo khubaro lagu kalsoonaan karo.', 'مقار هو دليل الأمراض الجلدية في شرق أفريقيا. نساعد المرضى على إيجاد أطباء جلدية وعيادات ومتخصصين موثوقين.', 'Maqaar.com ni saraka ya madaktari wa ngozi Afrika Mashariki. Tunasaidia wagonjwa kupata wataalamu wa kuaminika.', 'ማቃር የምስራቅ አፍሪካ የቆዳ ሕክምና ማውጫ ነው። ታካሚዎች ታማኝ ባለሙያዎችን እንዲያገኙ እንረዳለን።', "Maqaar.com est l'annuaire de dermatologie d'Afrique de l'Est. Nous aidons les patients à trouver des spécialistes de confiance.", "Maqaar.com, Doğu Afrika dermatoloji rehberidir. Hastaların güvenilir uzmanlar bulmasına yardımcı oluyoruz."],
  'about.p2': ['A Verified badge appears only after our team reviews identity, qualifications and professional registration. Paid listings never buy verification or better ratings.', 'Calaamadda "La xaqiijiyay" waxay soo baxdaa kaliya marka kooxdayadu hubiso aqoonsiga, shahaadooyinka iyo diiwaangelinta xirfadda. Lacag laguma iibsan karo xaqiijin ama qiimayn.', 'تظهر شارة التوثيق فقط بعد مراجعة الهوية والمؤهلات والتسجيل المهني. الإدراج المدفوع لا يشتري التوثيق أو تقييمًا أفضل.', 'Beji ya Imethibitishwa huonekana baada ya kukagua utambulisho, sifa na usajili wa kitaaluma.', 'የተረጋገጠ ምልክት የሚታየው ማንነት፣ ብቃት እና ምዝገባ ከተገመገመ በኋላ ብቻ ነው።', "Le badge Vérifié n'apparaît qu'après examen de l'identité, des diplômes et de l'inscription professionnelle.", 'Doğrulanmış rozeti yalnızca kimlik, nitelik ve mesleki kayıt incelendikten sonra görünür.'],

  'auth.login': ['Log in to Maqaar', 'Gal Maqaar', 'تسجيل الدخول إلى مقار', 'Ingia Maqaar', 'ወደ ማቃር ይግቡ', 'Connexion à Maqaar', "Maqaar'a giriş"],
  'auth.signup': ['Create your account', 'Samee akoonkaaga', 'أنشئ حسابك', 'Unda akaunti yako', 'መለያ ይፍጠሩ', 'Créer un compte', 'Hesabınızı oluşturun'],
  'auth.email': ['Email', 'Email', 'البريد الإلكتروني', 'Barua pepe', 'ኢሜይል', 'E-mail', 'E-posta'],
  'auth.password': ['Password', 'Furaha sirta', 'كلمة المرور', 'Nenosiri', 'የይለፍ ቃል', 'Mot de passe', 'Şifre'],
  'auth.name': ['Full name', 'Magaca oo buuxa', 'الاسم الكامل', 'Jina kamili', 'ሙሉ ስም', 'Nom complet', 'Ad soyad'],
  'auth.iam': ['I am a', 'Waxaan ahay', 'أنا', 'Mimi ni', 'እኔ', 'Je suis', 'Ben bir'],
  'auth.patient': ['Patient', 'Bukaan', 'مريض', 'Mgonjwa', 'ታካሚ', 'Patient', 'Hasta'],
  'auth.doctor': ['Doctor', 'Dhakhtar', 'طبيب', 'Daktari', 'ሐኪም', 'Médecin', 'Doktor'],
  'auth.company': ['Company / pharmacy', 'Shirkad / farmashiye', 'شركة / صيدلية', 'Kampuni / famasia', 'ኩባንያ / ፋርማሲ', 'Entreprise / pharmacie', 'Şirket / eczane'],
  'nav.products': ['Products', 'Alaabta', 'المنتجات', 'Bidhaa', 'ምርቶች', 'Produits', 'Ürünler'],
  'nav.conditions': ['Skin conditions', 'Cudurrada maqaarka', 'أمراض الجلد', 'Magonjwa ya ngozi', 'የቆዳ በሽታዎች', 'Maladies de peau', 'Cilt hastalıkları'],
  'auth.clinic': ['Clinic', 'Xarun caafimaad', 'عيادة', 'Kliniki', 'ክሊኒክ', 'Clinique', 'Klinik'],
  'auth.soon': ['Accounts open when the Maqaar database is connected (Phase 2). Nothing you type here is stored yet.', 'Akoonnadu waxay furmayaan marka xogta Maqaar la xiro (wajiga 2). Waxa aad halkan ku qorto weli lama kaydinayo.', 'تُفتح الحسابات عند ربط قاعدة بيانات مقار (المرحلة 2). لا يتم حفظ أي شيء حاليًا.', 'Akaunti zitafunguliwa hifadhidata ikiunganishwa (Awamu 2). Hakuna kinachohifadhiwa bado.', 'መለያዎች የሚከፈቱት የመረጃ ቋቱ ሲገናኝ ነው (ምዕራፍ 2)።', "Les comptes ouvriront à la connexion de la base de données (phase 2). Rien n'est encore enregistré.", 'Hesaplar veritabanı bağlandığında açılacak (2. aşama). Henüz hiçbir şey kaydedilmiyor.'],
  'auth.submit': ['Continue', 'Sii wad', 'متابعة', 'Endelea', 'ቀጥል', 'Continuer', 'Devam'],

  'adm.title': ['Admin dashboard', 'Guddiga maamulka', 'لوحة الإدارة', 'Dashibodi ya utawala', 'የአስተዳደር ዳሽቦርድ', "Tableau d'administration", 'Yönetim paneli'],
  'adm.note': ['Figures come from the data currently loaded. While Maqaar runs on sample data, every number below counts samples only.', 'Tirooyinku waxay ka yimaadaan xogta hadda la soo raray. Inta Maqaar ku shaqaynayo xog tusaale ah, tiro kastaa waa tusaale oo keliya.', 'الأرقام من البيانات المحمّلة حاليًا. أثناء العمل ببيانات تجريبية، كل الأرقام للأمثلة فقط.', 'Takwimu zinatoka kwenye data iliyopakiwa. Kwa sasa ni data ya mfano tu.', 'አሃዞቹ ከተጫነው መረጃ የመጡ ናቸው። አሁን ናሙና መረጃ ብቻ ነው።', "Les chiffres viennent des données chargées. Tant qu'il s'agit d'exemples, ils ne comptent que des exemples.", 'Rakamlar yüklü verilerden gelir. Şu an yalnızca örnek veriler sayılıyor.'],
  'adm.doctors': ['Doctors', 'Dhakhaatiir', 'الأطباء', 'Madaktari', 'ሐኪሞች', 'Médecins', 'Doktorlar'],
  'adm.clinics': ['Clinics', 'Xarumaha caafimaadka', 'العيادات', 'Kliniki', 'ክሊኒኮች', 'Cliniques', 'Klinikler'],
  'adm.patients': ['Patients', 'Bukaanno', 'المرضى', 'Wagonjwa', 'ታካሚዎች', 'Patients', 'Hastalar'],
  'adm.countries': ['Countries', 'Waddammo', 'الدول', 'Nchi', 'ሀገራት', 'Pays', 'Ülkeler'],
  'adm.appointments': ['Appointments', 'Ballamo', 'المواعيد', 'Miadi', 'ቀጠሮዎች', 'Rendez-vous', 'Randevular'],
  'adm.revenue': ['Revenue this month', 'Dakhliga bishan', 'إيرادات هذا الشهر', 'Mapato mwezi huu', 'የዚህ ወር ገቢ', 'Revenus du mois', 'Bu ayki gelir'],
  'adm.subs': ['Active subscriptions', 'Rukhsadaha firfircoon', 'الاشتراكات النشطة', 'Usajili hai', 'ንቁ ምዝገባዎች', 'Abonnements actifs', 'Aktif abonelikler'],
  'adm.verify': ['Verification queue', 'Liiska xaqiijinta', 'قائمة التحقق', 'Foleni ya uthibitisho', 'የማረጋገጫ ወረፋ', 'File de vérification', 'Doğrulama kuyruğu'],
  'adm.approve': ['Approve', 'Ansixi', 'اعتماد', 'Idhinisha', 'አጽድቅ', 'Approuver', 'Onayla'],
  'adm.reject': ['Reject', 'Diid', 'رفض', 'Kataa', 'ውድቅ አድርግ', 'Refuser', 'Reddet'],
  'adm.docs': ['Documents', 'Dukumentiyada', 'المستندات', 'Nyaraka', 'ሰነዶች', 'Documents', 'Belgeler'],
  'adm.demo': ['Demo only: changes here are not saved until the database is connected.', 'Tijaabo: isbeddellada halkan lama kaydinayo ilaa xogta la xiro.', 'تجريبي: لا تُحفظ التغييرات حتى ربط قاعدة البيانات.', 'Majaribio: mabadiliko hayahifadhiwi hadi hifadhidata iunganishwe.', 'ሙከራ፡ መረጃ ቋት እስኪገናኝ ለውጦች አይቀመጡም።', 'Démo : rien n’est enregistré avant la connexion de la base.', 'Demo: veritabanı bağlanana kadar değişiklikler kaydedilmez.'],
  'adm.geo': ['Countries & cities', 'Waddammada & magaalooyinka', 'الدول والمدن', 'Nchi na miji', 'ሀገራት እና ከተሞች', 'Pays et villes', 'Ülkeler ve şehirler'],
  'adm.langs': ['Languages', 'Luqadaha', 'اللغات', 'Lugha', 'ቋንቋዎች', 'Langues', 'Diller'],
  'adm.none': ['Nothing waiting.', 'Wax sugaya ma jiro.', 'لا شيء بانتظار المراجعة.', 'Hakuna kinachosubiri.', 'የሚጠብቅ የለም።', 'Rien en attente.', 'Bekleyen yok.'],

  'city.title': ['Dermatologists in', 'Dhakhaatiirta maqaarka ee', 'أطباء الجلدية في', 'Madaktari wa ngozi', 'የቆዳ ሐኪሞች በ', 'Dermatologues à', 'Dermatologlar:'],
  'city.empty': ['No dermatologists are listed here yet. Are you one? List your practice for free.', 'Weli halkan dhakhtar maqaar kuma qorna. Ma tahay mid? Bilaash isku diiwaangeli.', 'لا يوجد أطباء جلدية مدرجون هنا بعد. هل أنت طبيب؟ سجّل مجانًا.', 'Bado hakuna madaktari waliorodheshwa hapa. Jiandikishe bure.', 'እስካሁን እዚህ የተመዘገበ ሐኪም የለም። በነፃ ይመዝገቡ።', 'Aucun dermatologue listé ici pour le moment. Inscrivez-vous gratuitement.', 'Burada henüz dermatolog yok. Ücretsiz kaydolun.'],
  'online.title': ['Online dermatologists in East Africa', 'Dhakhaatiir maqaar online ah oo Bariga Afrika', 'أطباء جلدية عبر الإنترنت في شرق أفريقيا', 'Madaktari wa ngozi mtandaoni Afrika Mashariki', 'በምስራቅ አፍሪካ የመስመር ላይ የቆዳ ሐኪሞች', "Dermatologues en ligne en Afrique de l'Est", "Doğu Afrika'da çevrimiçi dermatologlar"],
  'hair.title': ['Hair transplant clinics in East Africa', 'Xarumaha caafimaadka beerista timaha ee Bariga Afrika', 'عيادات زراعة الشعر في شرق أفريقيا', 'Kliniki za upandikizaji nywele Afrika Mashariki', 'በምስራቅ አፍሪካ የፀጉር ንቅለ ተከላ ክሊኒኮች', "Cliniques de greffe de cheveux en Afrique de l'Est", "Doğu Afrika'da saç ekimi klinikleri"],
  'hair.sub': ['Hair restoration specialists and clinics. Before-and-after photos are shown only with patient consent; results are never guaranteed.', 'Khubarada iyo xarumaha caafimaadka soo celinta timaha. Sawirrada ka hor/ka dib waxaa la muujiyaa kaliya ogolaansho bukaan; natiijo lama dammaanad qaado.', 'متخصصو وعيادات استعادة الشعر. تُعرض صور قبل/بعد بموافقة المريض فقط؛ النتائج غير مضمونة.', 'Wataalamu na kliniki za kurejesha nywele. Picha hutumika kwa idhini ya mgonjwa tu.', 'የፀጉር መልሶ ማቋቋም ባለሙያዎች። ፎቶዎች በታካሚ ፈቃድ ብቻ።', 'Spécialistes et cliniques de restauration capillaire. Photos avant/après uniquement avec consentement.', 'Saç restorasyonu uzmanları ve klinikleri. Önce/sonra fotoğrafları yalnızca hasta onayıyla.'],

  'ft.emergency': ['Maqaar does not replace emergency medical care. In an emergency, go to the nearest hospital.', 'Maqaar ma beddelo gurmadka degdegga ah. Xaalad degdeg ah, tag isbitaalka kuugu dhow.', 'مقار لا يحل محل الرعاية الطارئة. في حالة الطوارئ توجّه إلى أقرب مستشفى.', 'Maqaar haichukui nafasi ya huduma ya dharura. Katika dharura, nenda hospitali iliyo karibu.', 'ማቃር የአደጋ ጊዜ ሕክምናን አይተካም። በአደጋ ጊዜ በአቅራቢያ ወዳለ ሆስፒታል ይሂዱ።', "Maqaar ne remplace pas les soins d'urgence. En cas d'urgence, rendez-vous à l'hôpital le plus proche.", 'Maqaar acil tıbbi bakımın yerini tutmaz. Acil durumda en yakın hastaneye gidin.'],
  'ft.privacy': ['Privacy', 'Qarsoodiga', 'الخصوصية', 'Faragha', 'ግላዊነት', 'Confidentialité', 'Gizlilik'],
  'ft.terms': ['Terms', 'Shuruudaha', 'الشروط', 'Masharti', 'ውሎች', 'Conditions', 'Koşullar'],
  'ft.contact': ['Contact', 'Xiriir', 'اتصل بنا', 'Wasiliana', 'ያግኙን', 'Contact', 'İletişim'],
  'ft.rights': ['All rights reserved.', 'Xuquuqda oo dhan way dhowran tahay.', 'جميع الحقوق محفوظة.', 'Haki zote zimehifadhiwa.', 'መብቱ በህግ የተጠበቀ ነው።', 'Tous droits réservés.', 'Tüm hakları saklıdır.'],
  'nf.title': ['Page not found', 'Bogga lama helin', 'الصفحة غير موجودة', 'Ukurasa haupatikani', 'ገጹ አልተገኘም', 'Page introuvable', 'Sayfa bulunamadı'],
  'nf.back': ['Back to home', 'Ku noqo hoyga', 'العودة للرئيسية', 'Rudi nyumbani', 'ወደ መነሻ ይመለሱ', "Retour à l'accueil", 'Ana sayfaya dön'],
  'all': ['See all', 'Eeg dhammaan', 'عرض الكل', 'Tazama zote', 'ሁሉንም ይመልከቱ', 'Voir tout', 'Tümünü gör'],
  'doctorsIn': ['doctors', 'dhakhtar', 'أطباء', 'madaktari', 'ሐኪሞች', 'médecins', 'doktor'],
};

let cur: Lang = 'en';
export const setLang = (l: Lang) => { cur = l; };
export const getLang = () => cur;
export const isRtl = (l: Lang = cur) => LANGS.find(x => x.code === l)?.dir === 'rtl';
const IDX: Record<Lang, number> = { en: 0, so: 1, ar: 2, sw: 3, am: 4, fr: 5, tr: 6 };
export const t = (k: string): string => { const r = D[k]; return r ? (r[IDX[cur]] || r[0]) : k; };
/** pick from a {en,so,...} map with English fallback */
export const tx = (m: Partial<Record<Lang, string>> | undefined): string => (m && (m[cur] || m.en)) || '';
export const detectLang = (): Lang => {
  try { const s = localStorage.getItem('mq2_lang') as Lang | null; if (s && LANG_CODES.includes(s)) return s; } catch { /* storage blocked */ }
  const n = (navigator.language || 'en').slice(0, 2) as Lang;
  return LANG_CODES.includes(n) ? n : 'en';
};
export const rememberLang = (l: Lang) => { try { localStorage.setItem('mq2_lang', l); } catch { /* storage blocked */ } };
