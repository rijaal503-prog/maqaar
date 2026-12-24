import React from 'react';
import { tx } from '../lib/i18n';
import { Section } from '../components/ui';

type L = { en: string; so: string };
const PRIVACY: { h: L; p: L }[] = [
  { h: { en: 'What we collect', so: 'Waxa aan uruurinno' }, p: { en: 'Account details you give us (name, email, phone), and – once booking opens – appointment details. Doctors and clinics also provide professional details and verification documents.', so: 'Xogta akoonka aad na siiso (magac, email, telefoon), iyo – marka ballansigu furmo – xogta ballanta. Dhakhaatiirta iyo xarumaha caafimaadku waxay sidoo kale bixiyaan xog xirfadeed iyo dukumentiyo xaqiijin.' } },
  { h: { en: 'How we use it', so: 'Sida aan u isticmaalno' }, p: { en: 'To show listings, verify providers, manage appointments and contact you about them. We do not sell personal data.', so: 'Si aan u muujinno liisaska, u xaqiijinno bixiyeyaasha, u maamulno ballamaha oo kaala xiriirno. Xog shakhsi ah ma iibinno.' } },
  { h: { en: 'Health information', so: 'Xogta caafimaadka' }, p: { en: 'Anything you share with a doctor is visible only to you, that doctor and authorised Maqaar staff, and is protected by access rules in our database.', so: 'Wixii aad dhakhtar la wadaagto waxaa arki kara adiga, dhakhtarkaas iyo shaqaalaha Maqaar ee loo oggolaaday oo keliya, waxaana ilaaliya xeerarka xogtayada.' } },
  { h: { en: 'Your choices', so: 'Doorashadaada' }, p: { en: 'You can ask us to correct or delete your data at any time: info@maqaar.com', so: 'Waqti kasta waxaad na weydiin kartaa inaan saxno ama tirtirno xogtaada: info@maqaar.com' } },
];
const TERMS: { h: L; p: L }[] = [
  { h: { en: 'What Maqaar is', so: 'Waa maxay Maqaar' }, p: { en: 'Maqaar.com is a directory that helps you find dermatologists and skin clinics. We are not a medical provider and do not give medical advice.', so: 'Maqaar.com waa hage kaa caawiya helitaanka dhakhaatiirta maqaarka iyo xarumaha caafimaadka. Ma nihin bixiye caafimaad, talo caafimaadna ma bixinno.' } },
  { h: { en: 'Verification and listings', so: 'Xaqiijinta iyo liisaska' }, p: { en: 'A Verified badge means our team reviewed the provider’s documents. Paid or sponsored placements are always labeled and never buy verification or ratings. Prices marked "Estimated" may change; confirm with the provider.', so: 'Calaamadda "La xaqiijiyay" waxay ka dhigan tahay in kooxdayadu hubisay dukumentiyada bixiyaha. Meelaha lacagta lagu bixiyay had iyo jeer waa la calaamadeeyaa, laguma iibsan karo xaqiijin ama qiimayn. Qiimaha "Qiyaas" ah wuu isbeddeli karaa; la xaqiiji bixiyaha.' } },
  { h: { en: 'Reviews', so: 'Faallooyinka' }, p: { en: 'Only patients with a verified appointment can publish a review. We remove reviews that are fake, abusive or reveal private information.', so: 'Bukaan ballan la xaqiijiyay leh oo keliya ayaa faallo daabici kara. Waxaan tirtirnaa faallooyinka beenta ah, aflagaadada ah ama xog qarsoodi ah daaha ka qaada.' } },
  { h: { en: 'Emergencies', so: 'Xaaladaha degdegga' }, p: { en: 'Maqaar does not replace emergency care. In an emergency, go to the nearest hospital.', so: 'Maqaar ma beddelo gurmadka degdegga. Xaalad degdeg ah, tag isbitaalka kuugu dhow.' } },
];

export default function Legal({ kind }: { kind: 'privacy' | 'terms' }) {
  const rows = kind === 'privacy' ? PRIVACY : TERMS;
  return (
    <Section className="max-w-3xl">
      <h1 className="text-3xl font-extrabold tracking-tight">{kind === 'privacy' ? tx({ en: 'Privacy policy', so: 'Siyaasadda qarsoodiga', ar: 'سياسة الخصوصية', sw: 'Sera ya faragha', am: 'የግላዊነት ፖሊሲ', fr: 'Politique de confidentialité', tr: 'Gizlilik politikası' }) : tx({ en: 'Terms of use', so: 'Shuruudaha isticmaalka', ar: 'شروط الاستخدام', sw: 'Masharti ya matumizi', am: 'የአጠቃቀም ውሎች', fr: "Conditions d'utilisation", tr: 'Kullanım koşulları' })}</h1>
      <div className="mt-6 space-y-6">{rows.map((r, i) => <section key={i}><h2 className="text-lg font-bold">{tx(r.h)}</h2><p className="mt-1 text-navy-800">{tx(r.p)}</p></section>)}</div>
      <p className="mt-8 text-sm text-navy-600">info@maqaar.com</p>
    </Section>
  );
}
