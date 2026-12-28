import React, { useEffect, useState } from 'react';
import { LuCheck, LuUpload, LuLogOut, LuClock, LuBadgeCheck, LuCircleAlert } from 'react-icons/lu';
import { t, tx, getLang, LANGS, type Lang } from '../lib/i18n';
import { href, navigate } from '../lib/router';
import { COUNTRIES, SPECIALTIES, countryById } from '../data/geo';
import ProviderHome from './ProviderHome';
import { MyPackages } from './Packages';
import { NotifyPrefs } from '../components/Bell';
import { useAuth, signIn, signUp, signOut, sendReset, setPassword, refreshProfile } from '../lib/auth';
import { rest, insert, patch, del, rpc, upload } from '../lib/supa';
import { loadLive } from '../lib/data';
import { A, Section, Field, inputCls, Btn, cx } from '../components/ui';
import CompanyEditor, { uploadImage } from './CompanyEditor';
import Portal from './Portal';
import { LuImagePlus, LuX } from 'react-icons/lu';

type M = Partial<Record<Lang, string>>;
const S = {
  signedInAs: { en: 'Signed in as', so: 'Waxaad ku gashay', ar: 'تم تسجيل الدخول باسم', sw: 'Umeingia kama', am: 'የገቡት እንደ', fr: 'Connecté en tant que', tr: 'Giriş yapan' },
  logout: { en: 'Log out', so: 'Ka bax', ar: 'تسجيل الخروج', sw: 'Toka', am: 'ውጣ', fr: 'Se déconnecter', tr: 'Çıkış' },
  account: { en: 'My account', so: 'Akoonkayga', ar: 'حسابي', sw: 'Akaunti yangu', am: 'የእኔ መለያ', fr: 'Mon compte', tr: 'Hesabım' },
  checkEmail: { en: 'Check your email and click the link to confirm your account.', so: 'Fiiri email-kaaga oo riix linkiga si aad u xaqiijiso akoonkaaga.', ar: 'تحقق من بريدك الإلكتروني واضغط على الرابط لتأكيد حسابك.', sw: 'Angalia barua pepe yako na ubofye kiungo kuthibitisha akaunti.', am: 'ኢሜይልዎን ይመልከቱ እና መለያዎን ለማረጋገጥ ሊንኩን ይጫኑ።', fr: 'Consultez votre e-mail et cliquez sur le lien pour confirmer votre compte.', tr: 'E-postanızı kontrol edin ve hesabınızı onaylamak için bağlantıya tıklayın.' },
  forgot: { en: 'Forgot password?', so: 'Furaha ma ilowday?', ar: 'نسيت كلمة المرور؟', sw: 'Umesahau nenosiri?', am: 'የይለፍ ቃል ረሱ?', fr: 'Mot de passe oublié ?', tr: 'Şifremi unuttum' },
  resetSent: { en: 'If that email has an account, a reset link is on its way.', so: 'Haddii email-kaas akoon leeyahay, link dib-u-dejin ah ayaa loo diray.', ar: 'إذا كان لهذا البريد حساب، فقد أُرسل رابط إعادة التعيين.', sw: 'Ikiwa barua pepe hiyo ina akaunti, kiungo kimetumwa.', am: 'መለያ ካለ፣ የዳግም ማስጀመሪያ ሊንክ ተልኳል።', fr: 'Si ce compte existe, un lien de réinitialisation a été envoyé.', tr: 'Bu e-postanın hesabı varsa sıfırlama bağlantısı gönderildi.' },
  resetHelp: { en: 'Enter your email and we will send you a link to choose a new password.', so: 'Geli email-kaaga, waxaan kuu soo diraynaa link aad ku doorato furo cusub.', ar: 'أدخل بريدك وسنرسل لك رابطًا لاختيار كلمة مرور جديدة.', sw: 'Weka barua pepe yako tutakutumia kiungo cha kuchagua nenosiri jipya.', am: 'ኢሜይልዎን ያስገቡ፣ አዲስ የይለፍ ቃል ለመምረጥ ሊንክ እንልካለን።', fr: 'Saisissez votre e-mail : nous vous enverrons un lien pour choisir un nouveau mot de passe.', tr: 'E-postanızı girin, yeni şifre için bağlantı gönderelim.' },
  sendLink: { en: 'Send reset link', so: 'Soo dir linkiga', ar: 'أرسل الرابط', sw: 'Tuma kiungo', am: 'ሊንክ ላክ', fr: 'Envoyer le lien', tr: 'Bağlantıyı gönder' },
  changePw: { en: 'Change password', so: 'Beddel furaha sirta', ar: 'تغيير كلمة المرور', sw: 'Badilisha nenosiri', am: 'የይለፍ ቃል ቀይር', fr: 'Changer le mot de passe', tr: 'Şifreyi değiştir' },
  newPw: { en: 'Choose a new password', so: 'Dooro furo cusub', ar: 'اختر كلمة مرور جديدة', sw: 'Chagua nenosiri jipya', am: 'አዲስ የይለፍ ቃል ይምረጡ', fr: 'Choisissez un nouveau mot de passe', tr: 'Yeni şifre seçin' },
  pwSaved: { en: 'Password updated.', so: 'Furaha waa la beddelay.', ar: 'تم تحديث كلمة المرور.', sw: 'Nenosiri limesasishwa.', am: 'የይለፍ ቃል ተቀይሯል።', fr: 'Mot de passe mis à jour.', tr: 'Şifre güncellendi.' },
  minPw: { en: 'At least 8 characters', so: 'Ugu yaraan 8 xaraf', ar: '8 أحرف على الأقل', sw: 'Angalau herufi 8', am: 'ቢያንስ 8 ቁምፊዎች', fr: 'Au moins 8 caractères', tr: 'En az 8 karakter' },
  noAccount: { en: 'No account yet?', so: 'Akoon ma lihid?', ar: 'ليس لديك حساب؟', sw: 'Huna akaunti?', am: 'መለያ የለዎትም?', fr: 'Pas encore de compte ?', tr: 'Hesabınız yok mu?' },
  haveAccount: { en: 'Already have an account?', so: 'Akoon ma leedahay?', ar: 'لديك حساب؟', sw: 'Una akaunti tayari?', am: 'መለያ አለዎት?', fr: 'Déjà un compte ?', tr: 'Zaten hesabınız var mı?' },
  patientHome: { en: 'Your saved doctors and clinics are kept on this device. Online booking opens in the next phase.', so: 'Dhakhaatiirta iyo xarumaha caafimaadka aad kaydsatay waxay ku jiraan qalabkan. Ballansiga online wajiga xiga ayuu furmayaa.', ar: 'الأطباء والعيادات المحفوظة على هذا الجهاز. يفتح الحجز الإلكتروني في المرحلة القادمة.', sw: 'Madaktari na kliniki ulizohifadhi ziko kwenye kifaa hiki.', am: 'ያስቀመጧቸው በዚህ መሣሪያ ላይ ናቸው።', fr: 'Vos favoris sont conservés sur cet appareil. La réservation en ligne arrive bientôt.', tr: 'Kaydettikleriniz bu cihazda saklanır.' },
  yourProfile: { en: 'Your public profile', so: 'Boggaaga dadweynaha', ar: 'ملفك العام', sw: 'Wasifu wako wa umma', am: 'የሕዝብ መገለጫዎ', fr: 'Votre profil public', tr: 'Herkese açık profiliniz' },
  save: { en: 'Save', so: 'Kaydi', ar: 'حفظ', sw: 'Hifadhi', am: 'አስቀምጥ', fr: 'Enregistrer', tr: 'Kaydet' },
  saved: { en: 'Saved.', so: 'Waa la kaydiyay.', ar: 'تم الحفظ.', sw: 'Imehifadhiwa.', am: 'ተቀምጧል።', fr: 'Enregistré.', tr: 'Kaydedildi.' },
  draft: { en: 'Draft – not visible to patients until Maqaar verifies your documents.', so: 'Qabyo – bukaannada uma muuqato ilaa Maqaar xaqiijiyo dukumentiyadaada.', ar: 'مسودة – لا تظهر للمرضى حتى يتحقق مقار من مستنداتك.', sw: 'Rasimu – haionekani hadi Maqaar ithibitishe nyaraka zako.', am: 'ረቂቅ – ሰነዶችዎ እስኪረጋገጡ ለታካሚዎች አይታይም።', fr: 'Brouillon – invisible tant que Maqaar n’a pas vérifié vos documents.', tr: 'Taslak – belgeleriniz doğrulanana kadar görünmez.' },
  live: { en: 'Published and verified – patients can find you.', so: 'Waa la daabacay oo la xaqiijiyay – bukaannadu way ku helayaan.', ar: 'منشور وموثّق – يمكن للمرضى العثور عليك.', sw: 'Imechapishwa na kuthibitishwa.', am: 'ታትሟል እና ተረጋግጧል።', fr: 'Publié et vérifié – les patients peuvent vous trouver.', tr: 'Yayında ve doğrulandı.' },
  pendingV: { en: 'Documents received – our team is reviewing them.', so: 'Dukumentiyada waa la helay – kooxdayadu way eegaysaa.', ar: 'تم استلام المستندات – فريقنا يراجعها.', sw: 'Nyaraka zimepokelewa – zinakaguliwa.', am: 'ሰነዶች ደርሰዋል – በመገምገም ላይ።', fr: 'Documents reçus – en cours de vérification.', tr: 'Belgeler alındı – inceleniyor.' },
  rejected: { en: 'Verification was not approved. Check your details and send clearer documents.', so: 'Xaqiijinta lama ansixin. Hubi xogtaada oo soo dir dukumentiyo cad.', ar: 'لم تتم الموافقة على التحقق. راجع بياناتك وأرسل مستندات أوضح.', sw: 'Uthibitisho haukuidhinishwa. Tuma nyaraka zilizo wazi zaidi.', am: 'ማረጋገጫው አልጸደቀም።', fr: 'Vérification refusée. Envoyez des documents plus lisibles.', tr: 'Doğrulama onaylanmadı.' },
  sendDocs: { en: 'Send documents for verification', so: 'Soo dir dukumentiyada xaqiijinta', ar: 'أرسل المستندات للتحقق', sw: 'Tuma nyaraka kwa uthibitisho', am: 'ሰነዶችን ለማረጋገጫ ይላኩ', fr: 'Envoyer les documents', tr: 'Doğrulama için belge gönder' },
  docsHelp: { en: 'PDF or photo, up to 10 MB each. Only Maqaar admins can open them.', so: 'PDF ama sawir, mid kasta ilaa 10 MB. Admin-ka Maqaar oo keliya ayaa furi kara.', ar: 'PDF أو صورة حتى 10 ميغابايت. لا يطلع عليها إلا مسؤولو مقار.', sw: 'PDF au picha, hadi MB 10. Wasimamizi wa Maqaar pekee wanaweza kuzifungua.', am: 'PDF ወይም ፎቶ፣ እስከ 10 MB።', fr: 'PDF ou photo, 10 Mo max. Seuls les admins Maqaar y ont accès.', tr: 'PDF veya fotoğraf, en fazla 10 MB.' },
  licence: { en: 'Medical licence / registration', so: 'Shatiga caafimaadka / diiwaangelinta', ar: 'الترخيص الطبي / التسجيل', sw: 'Leseni ya kitabibu / usajili', am: 'የሕክምና ፈቃድ', fr: "Licence / inscription à l'ordre", tr: 'Tıp lisansı / kayıt' },
  diploma: { en: 'Diploma or specialist certificate', so: 'Shahaadada ama warqadda takhasuska', ar: 'الشهادة أو شهادة التخصص', sw: 'Cheti cha taaluma', am: 'ዲፕሎማ ወይም የስፔሻሊቲ ሰርተፍኬት', fr: 'Diplôme ou certificat de spécialité', tr: 'Diploma veya uzmanlık belgesi' },
  facility: { en: 'Facility licence', so: 'Shatiga xarunta', ar: 'ترخيص المنشأة', sw: 'Leseni ya kituo', am: 'የተቋም ፈቃድ', fr: "Licence de l'établissement", tr: 'Tesis ruhsatı' },
  idDoc: { en: 'ID of the responsible person', so: 'Aqoonsiga qofka mas’uulka ah', ar: 'هوية الشخص المسؤول', sw: 'Kitambulisho cha mhusika', am: 'የኃላፊው መታወቂያ', fr: 'Pièce d’identité du responsable', tr: 'Sorumlu kişinin kimliği' },
  fName: { en: 'Name shown to patients', so: 'Magaca bukaannada loo muujinayo', ar: 'الاسم الظاهر للمرضى', sw: 'Jina linaloonyeshwa', am: 'ለታካሚዎች የሚታይ ስም', fr: 'Nom affiché', tr: 'Hastalara görünen ad' },
  fTitle: { en: 'Title (e.g. Consultant Dermatologist)', so: 'Darajada (tusaale: Consultant Dermatologist)', ar: 'المسمى (مثل استشاري جلدية)', sw: 'Cheo', am: 'ማዕረግ', fr: 'Titre', tr: 'Unvan' },
  fYears: { en: 'Years of experience', so: 'Sanadaha khibradda', ar: 'سنوات الخبرة', sw: 'Miaka ya uzoefu', am: 'የልምድ ዓመታት', fr: "Années d'expérience", tr: 'Deneyim yılı' },
  fAbout: { en: 'About you (shown on your profile)', so: 'Adiga kugu saabsan (boggaaga ayuu ka muuqanayaa)', ar: 'نبذة عنك', sw: 'Kukuhusu', am: 'ስለ እርስዎ', fr: 'À propos de vous', tr: 'Hakkınızda' },
  fQual: { en: 'Qualifications (one per line)', so: 'Shahaadooyinka (mid sadar kasta)', ar: 'المؤهلات (سطر لكل واحد)', sw: 'Sifa (moja kwa mstari)', am: 'ብቃቶች (በአንድ መስመር አንድ)', fr: 'Diplômes (un par ligne)', tr: 'Nitelikler (satır başına bir)' },
  fDays: { en: 'Working days', so: 'Maalmaha shaqada', ar: 'أيام العمل', sw: 'Siku za kazi', am: 'የሥራ ቀናት', fr: 'Jours de travail', tr: 'Çalışma günleri' },
  fFrom: { en: 'From', so: 'Laga bilaabo', ar: 'من', sw: 'Kuanzia', am: 'ከ', fr: 'De', tr: 'Başlangıç' },
  fTo: { en: 'To', so: 'Ilaa', ar: 'إلى', sw: 'Hadi', am: 'እስከ', fr: 'À', tr: 'Bitiş' },
  fPrice: { en: 'price (USD)', so: 'qiimaha (USD)', ar: 'السعر (USD)', sw: 'bei (USD)', am: 'ዋጋ (USD)', fr: 'prix (USD)', tr: 'ücret (USD)' },
  fClinicName: { en: 'Clinic name', so: 'Magaca xarunta caafimaadka', ar: 'اسم العيادة', sw: 'Jina la kliniki', am: 'የክሊኒክ ስም', fr: 'Nom de la clinique', tr: 'Klinik adı' },
  fPhone: { en: 'Phone', so: 'Telefoon', ar: 'الهاتف', sw: 'Simu', am: 'ስልክ', fr: 'Téléphone', tr: 'Telefon' },
  fHours: { en: 'Opening hours (e.g. Mon–Sat 08:00–18:00)', so: 'Saacadaha furan (tusaale: Isn–Sab 08:00–18:00)', ar: 'ساعات العمل', sw: 'Saa za kufungua', am: 'የሥራ ሰዓት', fr: "Heures d'ouverture", tr: 'Açılış saatleri' },
  fHair: { en: 'We offer hair transplant', so: 'Waxaan bixinaa beerista timaha', ar: 'نقدم زراعة الشعر', sw: 'Tunatoa upandikizaji nywele', am: 'የፀጉር ንቅለ ተከላ እንሰጣለን', fr: 'Nous proposons la greffe de cheveux', tr: 'Saç ekimi yapıyoruz' },
  confirmedPrice: { en: 'These are my confirmed prices', so: 'Kuwani waa qiimahayga la xaqiijiyay', ar: 'هذه أسعاري المؤكدة', sw: 'Hizi ni bei zangu zilizothibitishwa', am: 'እነዚህ የተረጋገጡ ዋጋዎቼ ናቸው', fr: 'Ce sont mes tarifs confirmés', tr: 'Bunlar onaylı fiyatlarım' },
  required: { en: 'Fill in the name, country and city.', so: 'Buuxi magaca, waddanka iyo magaalada.', ar: 'املأ الاسم والدولة والمدينة.', sw: 'Jaza jina, nchi na jiji.', am: 'ስም፣ ሀገር እና ከተማ ይሙሉ።', fr: 'Renseignez le nom, le pays et la ville.', tr: 'Ad, ülke ve şehri doldurun.' },
  adminLink: { en: 'Open admin dashboard', so: 'Fur guddiga maamulka', ar: 'افتح لوحة الإدارة', sw: 'Fungua dashibodi', am: 'ዳሽቦርድ ክፈት', fr: "Ouvrir l'administration", tr: 'Yönetim panelini aç' },
  viewPublic: { en: 'View public page', so: 'Eeg bogga dadweynaha', ar: 'عرض الصفحة العامة', sw: 'Tazama ukurasa', am: 'ገጹን ይመልከቱ', fr: 'Voir la page publique', tr: 'Herkese açık sayfayı gör' },
} satisfies Record<string, M>;
export const s = (k: keyof typeof S) => tx(S[k]);

const WD = [1, 2, 3, 4, 5, 6, 0];
const dayName = (d: number) => new Date(2024, 0, 7 + d).toLocaleDateString(getLang(), { weekday: 'short' });
const slugify = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) + '-' + Math.random().toString(36).slice(2, 6);

function Msg({ ok, children }: { ok?: boolean; children: React.ReactNode }) {
  return <p role="status" className={cx('rounded-xl p-3 text-sm', ok ? 'bg-ok-50 text-ok-600' : 'bg-rose-50 text-rose-700')}>{children}</p>;
}

/* ───────── Login / sign-up / reset ───────── */
export function AuthPage({ mode, as }: { mode: 'login' | 'signup'; as?: string }) {
  const lang = getLang(); const a = useAuth();
  const [role, setRole] = useState(as === 'doctor' || as === 'clinic' || as === 'company' ? as : 'patient');
  const [f, setF] = useState({ name: '', email: '', pw: '' });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [info, setInfo] = useState('');
  const [forgot, setForgot] = useState(false);
  useEffect(() => { if (as === 'doctor' || as === 'clinic' || as === 'company') setRole(as); }, [as]);
  useEffect(() => { if (a.ready && a.session && !a.recovery) navigate(href(lang, 'account'), true); }, [a.ready, a.session]);
  const back = `https://maqaar.com${href(lang, "account")}`;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setInfo(''); setBusy(true);
    try {
      if (forgot) { await sendReset(f.email, back); setInfo(s('resetSent')); }
      else if (mode === 'login') await signIn(f.email, f.pw);
      else { if (f.pw.length < 8) throw new Error(s('minPw')); const r = await signUp(f.email, f.pw, { full_name: f.name, role, lang }, back); if (r === 'check-email') setInfo(s('checkEmail')); }
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <Section className="max-w-md">
      <h1 className="text-2xl font-extrabold">{forgot ? s('forgot') : mode === 'login' ? t('auth.login') : t('auth.signup')}</h1>
      <form className="mt-6 grid gap-4" onSubmit={submit}>
        {mode === 'signup' && !forgot && <>
          <fieldset><legend className="mb-1 text-sm font-medium">{t('auth.iam')}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{(['patient', 'doctor', 'clinic', 'company'] as const).map(r => (
              <label key={r} className={cx('cursor-pointer rounded-xl border px-3 py-2 text-center text-sm font-semibold', role === r ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-brand-200')}>
                <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />{t('auth.' + r)}</label>))}</div></fieldset>
          <Field label={t('auth.name')}><input required className={inputCls} autoComplete="name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
        </>}
        <Field label={t('auth.email')}><input required type="email" className={inputCls} autoComplete="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
        {!forgot && <div>
          <Field label={t('auth.password')}><input required type="password" minLength={mode === 'signup' ? 8 : undefined} className={inputCls} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.pw} onChange={e => setF({ ...f, pw: e.target.value })} /></Field>
          {mode === 'signup' && <span className="mt-1 block text-xs text-navy-600">{s('minPw')}</span>}
          {mode === 'login' && <button type="button" onClick={() => { setForgot(true); setErr(''); setInfo(''); }} className="mt-2 text-sm font-semibold text-brand-700 underline underline-offset-2 hover:text-brand-800">{s('forgot')}</button>}
        </div>}
        {forgot && <p className="-mt-2 text-sm text-navy-600">{s('resetHelp')}</p>}
        <Btn disabled={busy}>{busy ? '…' : forgot ? s('sendLink') : mode === 'login' ? t('nav.login') : t('nav.signup')}</Btn>
        {err && <Msg>{err}</Msg>}{info && <Msg ok>{info}</Msg>}
      </form>
      <div className="mt-6 grid gap-2 text-sm">
        {forgot && <button type="button" onClick={() => { setForgot(false); setErr(''); setInfo(''); }} className="justify-self-start font-semibold text-brand-700 hover:underline">← {t('nav.login')}</button>}
        <p className="text-navy-600">{mode === 'login' ? s('noAccount') : s('haveAccount')} <A to={href(lang, mode === 'login' ? 'signup' : 'login')} className="font-semibold text-brand-700 hover:underline">{mode === 'login' ? t('nav.signup') : t('nav.login')}</A></p>
      </div>
    </Section>
  );
}

function NewPassword({ open: o0 = true }: { open?: boolean }) {
  const [o, setO] = useState(o0);
  const [pw, setPw] = useState(''); const [m, setM] = useState<[boolean, string] | null>(null);
  if (!o) return <button onClick={() => setO(true)} className="mt-6 text-sm font-semibold text-brand-700 underline underline-offset-2">{s('changePw')}</button>;
  return (
    <form className="mt-6 grid max-w-sm gap-3 rounded-2xl border border-brand-100 p-4" onSubmit={async e => { e.preventDefault(); try { await setPassword(pw); setM([true, s('pwSaved')]); } catch (x) { setM([false, (x as Error).message]); } }}>
      <Field label={s('newPw')}><input type="password" minLength={8} required className={inputCls} autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /></Field>
      <Btn>{t('auth.submit')}</Btn>{m && <Msg ok={m[0]}>{m[1]}</Msg>}
    </form>
  );
}

/* ───────── Account ───────── */
export default function Account() {
  const lang = getLang(); const a = useAuth();
  useEffect(() => { if (a.ready && !a.session) navigate(href(lang, 'login'), true); }, [a.ready, a.session]);
  if (!a.ready || !a.session) return <Section><p className="text-navy-600">…</p></Section>;
  const role = a.profile?.role || 'patient';
  return (
    <Section>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-3xl font-extrabold tracking-tight">{s('account')}</h1>
          <p className="mt-1 text-sm text-navy-600">{s('signedInAs')} <b className="text-navy-900">{a.session.user.email}</b> · {role === 'admin' ? 'Admin' : t('auth.' + role)}</p></div>
        <div className="flex gap-2">
          {role === 'admin' && <A to={href(lang, 'admin')} className="rounded-full bg-navy-900 px-4 py-2 text-sm font-semibold text-white">{s('adminLink')}</A>}
          <Btn variant="ghost" onClick={() => signOut().then(() => navigate(href(lang)))}><LuLogOut className="size-4" />{s('logout')}</Btn>
        </div>
      </div>
      <NewPassword key={a.recovery ? 'r' : 'n'} open={a.recovery} />
      {(role === 'doctor' || role === 'clinic') && <ProviderHome kind={role} userId={a.session.user.id} />}
      {role !== 'doctor' && role !== 'clinic' && <DashLink />}

      {(role === 'doctor' || role === 'clinic') && <div id="editor" className="scroll-mt-24"><ProviderEditor kind={role} userId={a.session.user.id} defaultName={a.profile?.full_name || ''} /></div>}
      {role === 'company' && <CompanyEditor userId={a.session.user.id} defaultName={a.profile?.full_name || ''} />}
      {role === 'doctor' || role === 'clinic' ? <details className="mt-10 rounded-2xl border border-brand-100 bg-white p-5"><summary className="cursor-pointer font-semibold">{tx({ en: 'My own appointments as a patient', so: 'Ballamahayga anigoo bukaan ah' })}</summary><Portal /></details> : <Portal />}
      <MyPackages />
      <NotifyPrefs userId={a.session.user.id} />
    </Section>
  );
}

function DashLink() {
  const lang = getLang(); const [n, setN] = useState(0);
  useEffect(() => { rest<any[]>('org_members?active=eq.true&select=id').then(r => setN(r.length)).catch(() => setN(0)); }, []);
  const a = useAuth(); const role = a.profile?.role;
  if (!n && role !== 'doctor' && role !== 'clinic') return null;
  return <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-navy-900 p-5 text-white">
    <div><b className="text-lg">{tx({ en: 'Clinic dashboard', so: 'Dashboard-ka xarunta' })}</b><p className="text-sm text-white/75">{tx({ en: 'Appointments, patient records, billing, inventory and staff.', so: 'Ballamo, diiwaanka bukaannada, lacagaha, bakhaarka iyo shaqaalaha.' })}</p></div>
    <A to={href(lang, 'dashboard', 'overview')} className="rounded-full bg-white px-5 py-2.5 font-semibold text-brand-700">{tx({ en: 'Open dashboard', so: 'Fur dashboard-ka' })}</A></div>;
}

/* ───────── Provider profile editor + verification ───────── */
interface Form {
  id?: string; slug?: string; status?: string; verification?: string;
  name: string; title: string; country: string; city: string; years: string; about: string; qual: string;
  specs: string[]; langs: string[]; online: boolean; kids: boolean; inClinic: boolean;
  pInit: string; pFollow: string; pOnline: string; confirmed: boolean;
  days: number[]; from: string; to: string;
  address: string; phone: string; whatsapp: string; hours: string; hair: boolean;
  photo: string; photos: string[];
}
const empty = (name: string): Form => ({ name, title: '', country: '', city: '', years: '', about: '', qual: '', specs: [], langs: [], online: false, kids: false, inClinic: true, pInit: '', pFollow: '', pOnline: '', confirmed: false, days: [1, 2, 3, 4, 5], from: '09:00', to: '17:00', address: '', phone: '', whatsapp: '', hours: '', hair: false, photo: '', photos: [] });

function ProviderEditor({ kind, userId, defaultName }: { kind: 'doctor' | 'clinic'; userId: string; defaultName: string }) {
  const lang = getLang();
  const [f, setF] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<[boolean, string] | null>(null);
  const load = async () => {
    try {
      if (kind === 'doctor') {
        const r = await rest<any[]>(`doctors?user_id=eq.${userId}&select=id,slug,status,verification,full_name,photo_url,phone,whatsapp,title,country_id,city_id,years_experience,about,qualifications,online,in_clinic,sees_children,doctor_specialties(specialty_id),doctor_languages(lang),services(kind,price,price_status),availability(weekday,start_time,end_time)`);
        const d = r[0]; if (!d) return setF(empty(defaultName));
        const sv = (k: string) => d.services.find((x: any) => x.kind === k)?.price ?? '';
        setF({ ...empty(''), photo: d.photo_url || '', id: d.id, slug: d.slug, status: d.status, verification: d.verification, name: d.full_name, title: d.title || '', phone: d.phone || '', whatsapp: d.whatsapp || '', country: d.country_id, city: d.city_id, years: String(d.years_experience ?? ''), about: (d.about?.[lang] || Object.values(d.about || {})[0] || '') as string, qual: (d.qualifications || []).join('\n'),
          specs: d.doctor_specialties.map((x: any) => x.specialty_id), langs: d.doctor_languages.map((x: any) => x.lang), online: d.online, inClinic: d.in_clinic, kids: d.sees_children,
          pInit: String(sv('initial')), pFollow: String(sv('followup')), pOnline: String(sv('online')), confirmed: d.services.some((x: any) => x.price_status === 'confirmed'),
          days: d.availability.length ? [...new Set<number>(d.availability.map((x: any) => x.weekday))] : [1, 2, 3, 4, 5],
          from: d.availability[0]?.start_time?.slice(0, 5) || '09:00', to: d.availability[0]?.end_time?.slice(0, 5) || '17:00' });
      } else {
        const r = await rest<any[]>(`clinics?owner_id=eq.${userId}&select=id,slug,status,verification,name,logo_url,photos,about,country_id,city_id,address,phone,whatsapp,hours,hair_transplant,clinic_specialties(specialty_id),services(kind,price,price_status)`);
        const c = r[0]; if (!c) return setF(empty(defaultName));
        setF({ ...empty(''), photo: c.logo_url || '', photos: c.photos || [], id: c.id, slug: c.slug, status: c.status, verification: c.verification, name: c.name, about: (c.about?.[lang] || Object.values(c.about || {})[0] || '') as string, country: c.country_id, city: c.city_id, address: c.address || '', phone: c.phone || '', whatsapp: c.whatsapp || '', hours: typeof c.hours === 'string' ? c.hours : '', hair: c.hair_transplant,
          specs: c.clinic_specialties.map((x: any) => x.specialty_id), pInit: String(c.services.find((x: any) => x.kind === 'initial')?.price ?? ''), confirmed: c.services.some((x: any) => x.price_status === 'confirmed') });
      }
    } catch (x) { setMsg([false, (x as Error).message]); setF(empty(defaultName)); }
  };
  useEffect(() => { load(); }, [kind, userId]);
  if (!f) return <p className="mt-8 text-navy-600">…</p>;
  const up = (p: Partial<Form>) => setF({ ...f, ...p });
  const tog = (k: 'specs' | 'langs', v: string) => up({ [k]: f[k].includes(v) ? f[k].filter(x => x !== v) : [...f[k], v] } as Partial<Form>);
  const cities = f.country ? countryById(f.country)?.cities || [] : [];

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null);
    if (!f.name.trim() || !f.country || !f.city) return setMsg([false, s('required')]);
    setBusy(true);
    try {
      const ps = f.confirmed ? 'confirmed' : 'estimated';
      if (kind === 'doctor') {
        const row = { full_name: f.name.trim(), title: f.title.trim() || null, country_id: f.country, city_id: f.city, years_experience: f.years ? +f.years : null, about: { [lang]: f.about.trim() }, qualifications: f.qual.split('\n').map(x => x.trim()).filter(Boolean), online: f.online, in_clinic: f.inClinic, sees_children: f.kids, photo_url: f.photo || null, phone: f.phone.trim() || null, whatsapp: f.whatsapp.trim() || null };
        let id = f.id;
        if (!id) id = (await insert('doctors?select=id', { ...row, user_id: userId, slug: slugify(f.name) }))[0].id;
        else await patch('doctors', `id=eq.${id}&select=id`, row);
        await del('doctor_specialties', `doctor_id=eq.${id}`); if (f.specs.length) await insert('doctor_specialties', f.specs.map(x => ({ doctor_id: id, specialty_id: x })));
        await del('doctor_languages', `doctor_id=eq.${id}`); if (f.langs.length) await insert('doctor_languages', f.langs.map(x => ({ doctor_id: id, lang: x })));
        await del('services', `doctor_id=eq.${id}`);
        const sv = [['initial', f.pInit, t('p.initial')], ['followup', f.pFollow, t('p.followup')], ['online', f.online ? f.pOnline : '', t('p.onlinePrice')]].filter(x => x[1] !== '' && !isNaN(+x[1]));
        if (sv.length) await insert('services', sv.map(([k, p, n]) => ({ doctor_id: id, kind: k, name: n, price: +p, currency: 'USD', price_status: ps })));
        await del('availability', `doctor_id=eq.${id}`);
        if (f.days.length) await insert('availability', f.days.map(d => ({ doctor_id: id, weekday: d, start_time: f.from, end_time: f.to, mode: 'clinic' })));
      } else {
        const row = { name: f.name.trim(), about: { [lang]: f.about.trim() }, country_id: f.country, city_id: f.city, address: f.address.trim() || null, phone: f.phone.trim() || null, whatsapp: f.whatsapp.trim() || null, hours: f.hours.trim() || null, hair_transplant: f.hair, logo_url: f.photo || null, photos: f.photos };
        let id = f.id;
        if (!id) id = (await insert('clinics', { ...row, owner_id: userId, slug: slugify(f.name) }))[0].id;
        else await patch('clinics', `id=eq.${id}`, row);
        await del('clinic_specialties', `clinic_id=eq.${id}`); if (f.specs.length) await insert('clinic_specialties', f.specs.map(x => ({ clinic_id: id, specialty_id: x })));
        await del('services', `clinic_id=eq.${id}&kind=eq.initial`);
        if (f.pInit !== '' && !isNaN(+f.pInit)) await insert('services', { clinic_id: id, kind: 'initial', name: t('p.initial'), price: +f.pInit, currency: 'USD', price_status: ps });
      }
      setMsg([true, s('saved')]); await load(); loadLive();
    } catch (x) { setMsg([false, (x as Error).message]); } finally { setBusy(false); }
  };

  const status = f.status === 'published' && f.verification === 'verified' ? ['ok', s('live'), LuBadgeCheck] : f.verification === 'pending' ? ['wait', s('pendingV'), LuClock] : f.verification === 'rejected' ? ['bad', s('rejected'), LuCircleAlert] : f.id ? ['wait', s('draft'), LuClock] : null;

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
      <form onSubmit={save} className="grid gap-5 rounded-3xl border border-brand-100 p-5 sm:p-6">
        <h2 className="text-xl font-bold">{s('yourProfile')}</h2>
        <div className="flex flex-wrap items-center gap-4">
          {f.photo ? <img src={f.photo} alt="" className={cx('size-24 border border-brand-100 bg-white', kind === 'doctor' ? 'rounded-full object-cover' : 'rounded-2xl object-contain')} /> : <div className={cx('grid size-24 place-items-center bg-brand-50 text-brand-300', kind === 'doctor' ? 'rounded-full' : 'rounded-2xl')}><LuImagePlus className="size-8" /></div>}
          <label className="cursor-pointer rounded-full border border-brand-200 px-4 py-2 text-sm font-semibold hover:bg-brand-50">{kind === 'doctor' ? tx({ en: 'Profile photo', so: 'Sawirka profile-ka', ar: 'الصورة الشخصية', fr: 'Photo de profil', sw: 'Picha ya wasifu', tr: 'Profil fotoğrafı', am: 'የመገለጫ ፎቶ' }) : 'Logo'}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={async ev => { const fl = ev.target.files?.[0]; if (!fl) return; try { up({ photo: await uploadImage(userId, fl, kind === 'doctor' ? 'photo' : 'logo') }); } catch (x) { setMsg([false, (x as Error).message]); } }} /></label>
          {kind === 'doctor' && <span className="max-w-xs text-xs text-navy-600">{tx({ en: 'A clear, professional photo of yourself. JPG/PNG, up to 5 MB.', so: 'Sawir cad oo xirfadeed oo adiga ah. JPG/PNG, ilaa 5 MB.' })}</span>}
        </div>
        {kind === 'clinic' && <fieldset><legend className="mb-2 text-sm font-medium">{tx({ en: 'Clinic photos (up to 6, no patient faces without consent)', so: 'Sawirrada xarunta caafimaadka (ilaa 6, wejiga bukaan la’aan oggolaansho)' })}</legend>
          <div className="flex flex-wrap gap-2">
            {f.photos.map(u => <div key={u} className="relative"><img src={u} alt="" className="size-24 rounded-xl object-cover" /><button type="button" onClick={() => up({ photos: f.photos.filter(x => x !== u) })} className="absolute -end-2 -top-2 rounded-full bg-white p-1 shadow" aria-label="Remove"><LuX className="size-3.5" /></button></div>)}
            {f.photos.length < 6 && <label className="grid size-24 cursor-pointer place-items-center rounded-xl border border-dashed border-brand-200 text-brand-500 hover:bg-brand-50"><LuImagePlus className="size-6" /><input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={async ev => { const fl = ev.target.files?.[0]; if (!fl) return; try { const u = await uploadImage(userId, fl, 'clinic'); up({ photos: [...f.photos, u] }); } catch (x) { setMsg([false, (x as Error).message]); } }} /></label>}
          </div></fieldset>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={kind === 'doctor' ? s('fName') : s('fClinicName')}><input required className={inputCls} value={f.name} onChange={e => up({ name: e.target.value })} /></Field>
          {kind === 'doctor' && <Field label={s('fTitle')}><input className={inputCls} value={f.title} onChange={e => up({ title: e.target.value })} /></Field>}
          <Field label={tx({ en: 'Phone patients can call (shown publicly)', so: 'Lambarka bukaanku wici karaan (dadweyne ayaa arka)' })}><input className={inputCls} type="tel" dir="ltr" placeholder="+252 61 ..." value={f.phone} onChange={e => up({ phone: e.target.value })} /></Field>
          <Field label={tx({ en: 'WhatsApp number (if different)', so: 'Lambarka WhatsApp (haddii uu ka duwan yahay)' })}><input className={inputCls} type="tel" dir="ltr" placeholder="+252 61 ..." value={f.whatsapp} onChange={e => up({ whatsapp: e.target.value })} /></Field>
          <Field label={t('search.country')}><select required className={inputCls} value={f.country} onChange={e => up({ country: e.target.value, city: '' })}><option value="">—</option>{COUNTRIES.map(c => <option key={c.id} value={c.id}>{tx(c.name)}</option>)}</select></Field>
          <Field label={t('search.city')}><select required className={inputCls} value={f.city} onChange={e => up({ city: e.target.value })}><option value="">—</option>{cities.map(c => <option key={c.id} value={c.id}>{tx(c.name)}</option>)}</select></Field>
          {kind === 'doctor' ? <Field label={s('fYears')}><input type="number" min={0} max={60} className={inputCls} value={f.years} onChange={e => up({ years: e.target.value })} /></Field>
            : <Field label={t('p.address')}><input className={inputCls} value={f.address} onChange={e => up({ address: e.target.value })} /></Field>}
          {kind === 'clinic' && <Field label={s('fHours')}><input className={inputCls} value={f.hours} onChange={e => up({ hours: e.target.value })} /></Field>}
        </div>
        <fieldset><legend className="mb-2 text-sm font-medium">{t('nav.specialties')}</legend>
          <div className="flex flex-wrap gap-2">{SPECIALTIES.map(sp => <button type="button" key={sp.id} onClick={() => tog('specs', sp.id)} aria-pressed={f.specs.includes(sp.id)} className={cx('rounded-full border px-3 py-1.5 text-sm', f.specs.includes(sp.id) ? 'border-brand-500 bg-brand-50 font-semibold text-brand-700' : 'border-brand-200')}>{f.specs.includes(sp.id) && <LuCheck className="me-1 inline size-3.5" />}{tx(sp.name)}</button>)}</div></fieldset>
        {kind === 'doctor' && <fieldset><legend className="mb-2 text-sm font-medium">{t('p.languages')}</legend>
          <div className="flex flex-wrap gap-2">{LANGS.map(l => <button type="button" key={l.code} onClick={() => tog('langs', l.code)} aria-pressed={f.langs.includes(l.code)} className={cx('rounded-full border px-3 py-1.5 text-sm', f.langs.includes(l.code) ? 'border-brand-500 bg-brand-50 font-semibold text-brand-700' : 'border-brand-200')}>{l.name}</button>)}</div></fieldset>}
        <Field label={s('fAbout')}><textarea rows={4} className={inputCls} value={f.about} onChange={e => up({ about: e.target.value })} /></Field>
        {kind === 'doctor' && <Field label={s('fQual')}><textarea rows={3} className={inputCls} value={f.qual} onChange={e => up({ qual: e.target.value })} /></Field>}
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={`${t('p.initial')} – ${s('fPrice')}`}><input type="number" min={0} step="0.5" className={inputCls} value={f.pInit} onChange={e => up({ pInit: e.target.value })} /></Field>
          {kind === 'doctor' && <Field label={`${t('p.followup')} – ${s('fPrice')}`}><input type="number" min={0} step="0.5" className={inputCls} value={f.pFollow} onChange={e => up({ pFollow: e.target.value })} /></Field>}
          {kind === 'doctor' && f.online && <Field label={`${t('p.onlinePrice')} – ${s('fPrice')}`}><input type="number" min={0} step="0.5" className={inputCls} value={f.pOnline} onChange={e => up({ pOnline: e.target.value })} /></Field>}
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-brand-600" checked={f.confirmed} onChange={e => up({ confirmed: e.target.checked })} />{s('confirmedPrice')}</label>
          {kind === 'doctor' && <>
            <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-brand-600" checked={f.online} onChange={e => up({ online: e.target.checked })} />{t('p.online')}</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-brand-600" checked={f.inClinic} onChange={e => up({ inClinic: e.target.checked })} />{t('p.inclinic')}</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-brand-600" checked={f.kids} onChange={e => up({ kids: e.target.checked })} />{t('p.adultsKids')}</label>
          </>}
          {kind === 'clinic' && <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-brand-600" checked={f.hair} onChange={e => up({ hair: e.target.checked })} />{s('fHair')}</label>}
        </div>
        {kind === 'doctor' && <fieldset className="grid gap-3"><legend className="mb-1 text-sm font-medium">{s('fDays')}</legend>
          <div className="flex flex-wrap gap-2">{WD.map(d => <button type="button" key={d} onClick={() => up({ days: f.days.includes(d) ? f.days.filter(x => x !== d) : [...f.days, d] })} aria-pressed={f.days.includes(d)} className={cx('w-14 rounded-xl border py-2 text-sm', f.days.includes(d) ? 'border-brand-500 bg-brand-50 font-semibold text-brand-700' : 'border-brand-200')}>{dayName(d)}</button>)}</div>
          <div className="flex gap-3"><Field label={s('fFrom')}><input type="time" className={inputCls} value={f.from} onChange={e => up({ from: e.target.value })} /></Field><Field label={s('fTo')}><input type="time" className={inputCls} value={f.to} onChange={e => up({ to: e.target.value })} /></Field></div>
        </fieldset>}
        <div className="flex flex-wrap items-center gap-3"><Btn disabled={busy}>{busy ? '…' : s('save')}</Btn>{msg && <Msg ok={msg[0]}>{msg[1]}</Msg>}</div>
      </form>

      <aside className="grid content-start gap-4">
        {status && <div className={cx('flex gap-3 rounded-2xl p-4 text-sm', status[0] === 'ok' ? 'bg-ok-50 text-ok-600' : status[0] === 'bad' ? 'bg-rose-50 text-rose-700' : 'bg-warn-50 text-warn-700')}>
          {React.createElement(status[2] as typeof LuClock, { className: 'mt-0.5 size-5 shrink-0' })}<span>{status[1] as string}</span></div>}
        {f.status === 'published' && f.slug && <A to={href(lang, kind, f.slug)} className="text-sm font-semibold text-brand-700 hover:underline">{s('viewPublic')}</A>}
        {f.id && (f.verification === 'unverified' || f.verification === 'rejected') && <VerifyUpload kind={kind} id={f.id} userId={userId} onDone={load} />}
        {f.id && <ProviderReviews field={kind === 'doctor' ? 'doctor_id' : 'clinic_id'} id={f.id} />}
      </aside>
    </div>
  );
}

function ProviderReviews({ field, id }: { field: string; id: string }) {
  const [rows, setRows] = useState<any[] | null>(null); const [rep, setRep] = useState<Record<string, string>>({});
  const load = () => rest<any[]>(`reviews?${field}=eq.${id}&select=id,rating,body,reply,status,created_at&order=created_at.desc`).then(setRows).catch(() => setRows([]));
  useEffect(() => { load(); }, [id]);
  if (!rows?.length) return null;
  return <div className="grid gap-2 rounded-2xl border border-brand-100 p-4 text-sm">
    <h3 className="font-bold">{tx({ en: 'Patient reviews', so: 'Faallooyinka bukaannada' })}</h3>
    {rows.map(r => <div key={r.id} className="border-t border-brand-50 pt-2"><span className="text-amber-400">{'★'.repeat(r.rating)}</span> <span className="text-xs text-navy-600">{r.status}</span>{r.body && <p>{r.body}</p>}
      {r.reply ? <p className="mt-1 rounded bg-brand-50 p-1.5 text-xs">{r.reply}</p> : <div className="mt-1 flex gap-1"><input className="min-w-0 flex-1 rounded-lg border border-brand-200 px-2 py-1 text-xs" placeholder={tx({ en: 'Public reply', so: 'Jawaab dadweyne' })} value={rep[r.id] || ''} onChange={e => setRep({ ...rep, [r.id]: e.target.value })} /><button className="rounded-full bg-brand-600 px-3 text-xs font-semibold text-white" onClick={async () => { await rpc('reply_review', { p_review: r.id, p_reply: rep[r.id] || '' }).catch(() => {}); load(); }}>{tx({ en: 'Reply', so: 'Jawaab' })}</button></div>}</div>)}
  </div>;
}

function VerifyUpload({ kind, id, userId, onDone }: { kind: 'doctor' | 'clinic'; id: string; userId: string; onDone: () => void }) {
  const slots: [string, string][] = kind === 'doctor' ? [['licence', s('licence')], ['diploma', s('diploma')]] : [['facility_licence', s('facility')], ['id', s('idDoc')]];
  const [files, setFiles] = useState<Record<string, File | undefined>>({});
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const send = async () => {
    setErr(''); setBusy(true);
    try {
      const docs = [];
      for (const [k] of slots) {
        const fl = files[k]; if (!fl) continue;
        if (fl.size > 10 * 1024 * 1024) throw new Error(`${fl.name}: > 10 MB`);
        const ext = (fl.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
        docs.push({ kind: k, path: await upload('verification', `${userId}/${Date.now()}-${k}.${ext}`, fl) });
      }
      await rpc('submit_verification', { p_doctor: kind === 'doctor' ? id : null, p_clinic: kind === 'clinic' ? id : null, p_docs: docs });
      onDone();
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="grid gap-3 rounded-2xl border border-brand-100 p-4">
      <h3 className="font-bold">{s('sendDocs')}</h3>
      <p className="text-xs text-navy-600">{s('docsHelp')}</p>
      {slots.map(([k, label]) => (
        <label key={k} className="grid gap-1 text-sm"><span className="font-medium">{label}</span>
          <input type="file" accept="application/pdf,image/*" onChange={e => setFiles({ ...files, [k]: e.target.files?.[0] })} className="text-sm file:me-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:font-semibold file:text-brand-700" /></label>
      ))}
      <Btn onClick={send} disabled={busy || !files[slots[0][0]]}><LuUpload className="size-4" />{busy ? '…' : s('sendDocs')}</Btn>
      {err && <Msg>{err}</Msg>}
    </div>
  );
}

export { refreshProfile };
