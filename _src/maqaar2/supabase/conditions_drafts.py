# Generates supabase/conditions_drafts.sql – DRAFT articles (status='draft') for doctor review before publishing.
import json

A = [
 ("acne", "acne", {"en": "Acne", "so": "Finanka (Acne)"},
  {"en": "Blocked pores that cause spots, blackheads and sometimes painful lumps. Very common and treatable.",
   "so": "Daloolada maqaarka oo xirma oo keena finan, dhibco madow iyo mararka qaar burooyin xanuun leh. Aad bay u badan tahay, waana la daaweyn karaa."},
  {"en": """## What it is
Acne happens when hair follicles get blocked with oil and dead skin. Bacteria and inflammation then cause red spots, pus-filled spots or deeper painful lumps (nodules).

## Common signs
- Blackheads and whiteheads
- Red or pus-filled spots on the face, chest or back
- Dark marks left after spots heal, especially on darker skin

## What helps
- Wash twice a day with a gentle cleanser; do not scrub hard
- Use non-greasy (non-comedogenic) moisturiser and sunscreen
- Do not squeeze spots – this causes scars and dark marks
- Avoid oily hair products near the forehead

## When to see a doctor
See a dermatologist if spots are painful or deep, leave scars or dark marks, or have not improved after 2–3 months of good skin care. Prescription treatments work well and are safer than products bought without advice.""",
   "so": """## Waa maxay
Finanku waxay dhacaan marka daloolada timaha ee maqaarka ay xirmaan saliid iyo maqaar dhintay. Bakteeriya iyo barar ayaa markaas keena finan cas, finan malax leh ama burooyin hoose oo xanuun leh.

## Calaamadaha caadiga ah
- Dhibco madow iyo kuwo cad
- Finan cas ama malax leh oo wajiga, laabta ama dhabarka ah
- Calaamado madow oo hara marka finanku bogsadaan, gaar ahaan maqaarka madow

## Waxa caawiya
- Wajiga ku dhaq laba jeer maalintii nadiifiye jilicsan; ha xoqin
- Isticmaal qoyaan-siiye iyo ka-hortag qorraxeed aan saliid lahayn
- Ha tuujin finanka – waxay keenaan nabaro iyo calaamado madow
- Ka fogee alaabta timaha ee saliidda leh foolka agtiisa

## Goorta dhakhtar loo tago
U tag dhakhtarka maqaarka haddii finanku xanuun badan yihiin ama hoos u dheer yihiin, ay reebaan nabaro ama calaamado madow, ama aysan soo fiicnaan 2–3 bilood kadib. Daawooyinka dhakhtarku qoro si fiican ayay u shaqeeyaan, waana ka badbaado badan yihiin alaab aan talo lagu iibsan."""}),
 ("eczema", "eczema", {"en": "Eczema (atopic dermatitis)", "so": "Eczema (cambaarka maqaarka)"},
  {"en": "Dry, itchy, inflamed skin that comes and goes. Common in children; it is not contagious.",
   "so": "Maqaar qalalan, cuncun leh oo barara oo yimaada oo taga. Carruurta ayaa ugu badan; ma faafo."},
  {"en": """## What it is
Eczema is a long-term condition where the skin barrier is weak, so skin loses water and reacts easily. It often runs in families with asthma or hay fever.

## Common signs
- Very itchy, dry, rough patches
- On babies: cheeks and outer arms and legs; in older children and adults: elbow and knee creases, hands, neck
- On darker skin patches may look brown, purple or grey rather than red

## What helps
- Moisturise the whole body at least twice a day, and after every wash
- Short lukewarm baths; use soap-free washes
- Cotton clothes; avoid perfumed products
- Keep nails short to reduce damage from scratching

## When to see a doctor
See a doctor if the skin is weeping, crusting or very painful (it may be infected), if sleep is disturbed by itch, or if moisturisers alone are not enough. Do not use strong steroid creams bought without a prescription.""",
   "so": """## Waa maxay
Eczema waa xaalad muddo dheer socota oo darbiga maqaarku daciif yahay, sidaa darteed maqaarku biyo ayuu lumiyaa oo si fudud ayuu u falceliyaa. Inta badan waxay ku jirtaa qoysaska leh neef ama xasaasiyadda sanka.

## Calaamadaha caadiga ah
- Meelo qalalan, qallafsan oo aad u cuncuna
- Ilmaha yaryar: dhabanada iyo dibadda gacmaha iyo lugaha; carruurta waaweyn iyo dadka waaweyn: laalaabka xusulka iyo jilibka, gacmaha, qoorta
- Maqaarka madow meelaha waxay u ekaan karaan bunni, guduud ama cawl halkii ay ka ahaan lahaayeen cas

## Waxa caawiya
- Jirka oo dhan qoyaan sii ugu yaraan laba jeer maalintii iyo dhaq kasta kadib
- Qubeys gaaban oo biyo diirran; isticmaal dhaqe aan saabuun ahayn
- Dhar suuf ah; ka fogee alaabta udgoonka leh
- Ciddiyaha gaabi si xoqiddu u yaraato

## Goorta dhakhtar loo tago
U tag dhakhtar haddii maqaarku biyo ka imanayaan, qolof yeesho ama aad u xanuunsado (waxaa laga yaabaa inuu caabuq yahay), haddii cuncunku hurdada kaa celiyo, ama qoyaan-siiyeyaashu aysan ku filnayn. Ha isticmaalin kareemo steroid xooggan oo aan warqad dhakhtar lagu iibsan."""}),
 ("psoriasis", "psoriasis", {"en": "Psoriasis", "so": "Psoriasis"},
  {"en": "Thick, scaly patches caused by an overactive immune system. Not contagious; good treatments exist.",
   "so": "Meelo qaro weyn oo qolof leh oo uu keeno habdhiska difaaca oo xad-dhaaf u shaqeeya. Ma faafo; daaweyn wanaagsan ayaa jirta."},
  {"en": """## What it is
Psoriasis is a long-term immune condition that makes skin cells grow too fast. It can also affect nails and joints.

## Common signs
- Raised, well-defined patches with silvery or white scale, often on elbows, knees, scalp and lower back
- On darker skin, patches may look purple, grey or dark brown
- Pitted or thickened nails; sometimes joint pain and stiffness

## What helps
- Regular moisturising softens scale
- Stress, smoking, alcohol and some infections can trigger flares

## When to see a doctor
Psoriasis needs a proper diagnosis. A dermatologist can offer creams, light therapy or tablets/injections for more severe disease. See a doctor promptly if you also have swollen or painful joints.""",
   "so": """## Waa maxay
Psoriasis waa xaalad difaaceed muddo dheer socota oo ka dhigta unugyada maqaarka inay si aad u dhakhso ah u koraan. Waxay sidoo kale saameyn kartaa ciddiyaha iyo kala-goysyada.

## Calaamadaha caadiga ah
- Meelo kor u kacsan oo xuduud cad leh, qolof lacageed ama cad leh, inta badan xusulka, jilibka, madaxa iyo hoos dhabarka
- Maqaarka madow meeluhu waxay u ekaan karaan guduud, cawl ama bunni madow
- Ciddiyo godad leh ama qaro weynaaday; mararka qaar xanuun iyo adkaansho kala-goysyada

## Waxa caawiya
- Qoyaan-siin joogto ah ayaa jilcisa qolofta
- Walwalka, sigaarka, khamriga iyo caabuqyada qaar ayaa kicin kara

## Goorta dhakhtar loo tago
Psoriasis waxay u baahan tahay baaritaan sax ah. Dhakhtarka maqaarku wuxuu bixin karaa kareemo, daaweyn iftiin, ama kiniiniyo/irbado haddii ay daran tahay. Si degdeg ah dhakhtar ugu tag haddii aad sidoo kale leedahay kala-goysyo bararsan ama xanuun leh."""}),
 ("vitiligo", "pigmentation", {"en": "Vitiligo", "so": "Baraska (Vitiligo)"},
  {"en": "White patches where the skin has lost its colour. Not contagious and not caused by food.",
   "so": "Meelo cad oo maqaarku midabkiisii lumiyay. Ma faafo, cuntona ma keento."},
  {"en": """## What it is
Vitiligo happens when the cells that make skin colour (melanocytes) stop working in some areas. It is thought to be an autoimmune condition. It is not infectious and is not caused by eating fish with milk or other foods.

## Common signs
- Milky-white patches, often around the eyes, mouth, hands, feet or joints
- White hair in affected areas

## What helps
- Sun protection on white patches – they burn easily
- Treatments can bring colour back for many people, especially if started early

## When to see a doctor
See a dermatologist to confirm the diagnosis and discuss creams or light therapy. Avoid "cures" sold without medical advice. Vitiligo can affect how people feel; support is part of care.""",
   "so": """## Waa maxay
Baraska wuxuu dhacaa marka unugyada sameeya midabka maqaarka (melanocytes) ay meelaha qaar ka joojiyaan shaqada. Waxaa loo malaynayaa inuu yahay xaalad uu jirku iskiis isu weeraro. Ma faafo, mana keeno cunidda kalluun iyo caano ama cunto kale.

## Calaamadaha caadiga ah
- Meelo cad oo caano u eg, inta badan indhaha, afka, gacmaha, cagaha ama kala-goysyada agtooda
- Timo cad oo ka soo baxa meelaha ay saameysay

## Waxa caawiya
- Ka ilaali qorraxda meelaha cad – si fudud ayay u gubtaan
- Daaweyntu dad badan midabka way u soo celin kartaa, gaar ahaan haddii goor hore la bilaabo

## Goorta dhakhtar loo tago
U tag dhakhtarka maqaarka si loo xaqiijiyo oo laga wada hadlo kareemo ama daaweyn iftiin. Ka fogow "daawooyin" aan talo caafimaad lahayn. Baraska wuxuu saameyn karaa dareenka qofka; taageerada waa qayb ka mid ah daryeelka."""}),
 ("melasma-dark-spots", "pigmentation", {"en": "Melasma and dark spots", "so": "Melasma iyo barafyada madow"},
  {"en": "Brown patches on the face or dark marks after spots or injury. Sun protection is the key treatment.",
   "so": "Meelo bunni ah oo wajiga ah ama calaamado madow oo ka hara finan ama dhaawac. Ka-hortagga qorraxda ayaa ah daaweynta ugu muhiimsan."},
  {"en": """## What it is
Melasma causes brown or grey-brown patches on the cheeks, forehead or upper lip. Hormones (pregnancy, contraceptive pills) and sunlight make it worse. Dark marks can also follow acne, eczema, burns or cuts (post-inflammatory hyperpigmentation).

## What helps
- Daily broad-spectrum sunscreen (SPF 30 or more), reapplied outdoors, plus a hat
- Gentle skin care; avoid scrubbing and harsh products
- A dermatologist can prescribe safe treatments

## Important: skin-lightening products
Many creams sold to lighten skin contain mercury or strong steroids. These can cause permanent skin damage, kidney problems and worse pigmentation. Never use a cream that does not list its ingredients. Ask a doctor or pharmacist first.""",
   "so": """## Waa maxay
Melasma waxay keentaa meelo bunni ah ama bunni-cawl ah oo dhabanada, foolka ama bushimaha sare ah. Hormoonnada (uurka, kiniinnada uur-ka-hortagga) iyo qorraxda ayaa sii xumeeya. Calaamado madow ayaa sidoo kale ka dhalan kara finan, eczema, gubasho ama jarid.

## Waxa caawiya
- Maalin kasta ka-hortag qorraxeed (SPF 30 ama ka badan), dib u mari markaad bannaanka joogto, iyo koofiyad
- Daryeel maqaar oo jilicsan; ka fogow xoqidda iyo alaabta adag
- Dhakhtarka maqaarku wuxuu qori karaa daaweyn ammaan ah

## Muhiim: alaabta maqaarka cadeysa
Kareemo badan oo loo iibiyo cadeynta maqaarka waxay ku jiraan meerkuri ama steroid xooggan. Kuwani waxay keeni karaan dhaawac maqaar oo joogto ah, dhibaatooyin kelyaha ah iyo midab sii xumaada. Waligaa ha isticmaalin kareem aan qorin waxa ku jira. Marka hore weydii dhakhtar ama farmashiiste."""}),
 ("fungal-infections", "general-dermatology", {"en": "Fungal skin infections (ringworm, tinea)", "so": "Caabuqyada fangaska ee maqaarka (shiliq)"},
  {"en": "Itchy, ring-shaped or scaly patches caused by fungi. Common in hot, humid climates.",
   "so": "Meelo cuncun leh, giraan u eg ama qolof leh oo uu keeno fangas. Aad ugu badan cimilada kulul ee qoyan."},
  {"en": """## What it is
Fungi can infect the skin, scalp, groin, feet and nails. They spread through skin contact, shared towels, combs and damp floors.

## Common signs
- Ring-shaped, itchy patches with a clearer centre
- Itchy, peeling skin between the toes
- Scaly patches and hair loss on the scalp, especially in children

## What helps
- Keep skin dry, especially skin folds and between toes
- Do not share towels, combs or caps
- Antifungal creams from a pharmacy help many body infections

## When to see a doctor
Scalp and nail infections need tablets from a doctor. Do not use steroid or "mixed" creams on suspected fungus – they can make it spread and look different. See a doctor if it is not better after 2 weeks of treatment.""",
   "so": """## Waa maxay
Fangasku wuxuu caabuqi karaa maqaarka, madaxa, gumaarka, cagaha iyo ciddiyaha. Wuxuu ku faafaa taabashada maqaarka, shukumaanno, shanlo la wadaago iyo dhulka qoyan.

## Calaamadaha caadiga ah
- Meelo giraan u eg oo cuncun leh, bartamahana nadiif yahay
- Maqaar cuncun leh oo qolfoobaya faraha lugaha dhexdooda
- Meelo qolof leh iyo timo daadasho madaxa ah, gaar ahaan carruurta

## Waxa caawiya
- Maqaarka qallaji, gaar ahaan laalaabka iyo faraha lugaha dhexdooda
- Ha wadaagin shukumaanno, shanlo ama koofiyado
- Kareemada fangaska ee farmashiyaha ayaa caawisa caabuqyo badan oo jirka ah

## Goorta dhakhtar loo tago
Caabuqa madaxa iyo ciddiyaha waxay u baahan yihiin kiniiniyo dhakhtar. Ha marin kareem steroid ah ama "isku-dhafan" meel looga shakiyo fangas – way faafin karaan oo muuqaalkooda bedeli karaan. U tag dhakhtar haddii aysan fiicnaan 2 toddobaad oo daaweyn ah kadib."""}),
 ("scabies", "general-dermatology", {"en": "Scabies", "so": "Cambaarta (Scabies)"},
  {"en": "Intense itching, worse at night, caused by tiny mites. Spreads by close contact; the whole household is treated.",
   "so": "Cuncun aad u daran oo habeenkii sii xumaada, oo ay keenaan cayayaan aad u yaryar. Waxay ku faafaan taabasho dhow; qoyska oo dhan ayaa la daaweeyaa."},
  {"en": """## What it is
Scabies is caused by mites that burrow into the skin. It spreads through prolonged skin contact and shared bedding or clothes.

## Common signs
- Severe itch, worse at night
- Small bumps or lines between fingers, on wrists, waist, armpits and genitals
- Several family members itching at the same time

## Treatment
Treatment is a prescribed cream or tablet. Everyone in the household and close contacts must be treated on the same day, even without itch. Wash bedding, towels and clothes in hot water, or seal them in a bag for 3 days.

## When to see a doctor
See a doctor for diagnosis and treatment, and urgently if skin becomes infected, or for babies, elderly people or anyone with crusted thick skin.""",
   "so": """## Waa maxay
Cambaarta waxaa keena cayayaan aad u yaryar oo maqaarka gala. Waxay ku faafaan taabasho maqaar oo dheer iyo sariir ama dhar la wadaago.

## Calaamadaha caadiga ah
- Cuncun daran oo habeenkii sii xumaada
- Burooyin yaryar ama xariiqyo faraha dhexdooda, curcurka, dhexda, kilkilaha iyo xubnaha taranka
- Dhowr qof oo qoyska ka mid ah oo isku mar cuncumaya

## Daaweynta
Daaweyntu waa kareem ama kiniin dhakhtar qoro. Qof kasta oo guriga ku jira iyo kuwa dhow waa in isku maalin la daaweeyaa, xitaa haddii aysan cuncumin. Ku dhaq gogosha, shukumaannada iyo dharka biyo kulul, ama 3 maalmood ku xir bac.

## Goorta dhakhtar loo tago
U tag dhakhtar si loo ogaado loona daaweeyo, si degdeg ahna haddii maqaarku caabuqo, ama ilmo yar, qof waayeel ah ama qof maqaar qaro weyn oo qolof leh yeeshay."""}),
 ("hives-urticaria", "skin-allergy", {"en": "Hives (urticaria)", "so": "Finanka xasaasiyadda (Hives)"},
  {"en": "Raised, itchy welts that appear and fade within hours. Usually harmless, but can be part of a serious allergy.",
   "so": "Barar kor u kacsan oo cuncun leh oo soo baxa oo saacado gudahood ku baaba'a. Inta badan khatar ma aha, laakiin waxay noqon kartaa qayb ka mid ah xasaasiyad culus."},
  {"en": """## What it is
Hives are itchy, raised welts caused by histamine released in the skin. Triggers include infections, medicines, foods, insect stings, heat, pressure or stress – often no cause is found.

## What helps
- Non-drowsy antihistamines from a pharmacy help most people
- Note possible triggers (new medicines, foods)

## Emergency
Get emergency help immediately if hives come with swelling of the lips, tongue or throat, difficulty breathing, wheezing, dizziness or fainting. This can be anaphylaxis.

## When to see a doctor
See a doctor if hives last more than 6 weeks, keep coming back, or leave bruises.""",
   "so": """## Waa maxay
Finanka xasaasiyaddu waa barar cuncun leh oo kor u kaca oo uu keeno histamine maqaarka laga sii daayo. Waxa kicin kara waxaa ka mid ah caabuqyo, daawooyin, cuntooyin, qaniinyada cayayaanka, kulayl, cadaadis ama walwal – inta badan sabab lama helo.

## Waxa caawiya
- Antihistamine aan hurdo keenin oo farmashiyaha laga helo ayaa dadka intooda badan caawisa
- Qor waxyaabaha suurtagalka ah ee kiciyay (daawo cusub, cunto)

## Xaalad degdeg ah
Isla markiiba raadso gargaar degdeg ah haddii finanka ay la socdaan barar bushimaha, carrabka ama cunaha, neefsasho adag, xiiqdo, wareer ama suuxdin. Tani waxay noqon kartaa anaphylaxis.

## Goorta dhakhtar loo tago
U tag dhakhtar haddii finanku ka badan yihiin 6 toddobaad, soo noqnoqdaan, ama ka tagaan nabarro madow."""}),
 ("hair-loss", "hair-scalp", {"en": "Hair loss", "so": "Timo daadashada"},
  {"en": "Thinning, bald patches or shedding. Many causes – from tight hairstyles to illness – and many are treatable.",
   "so": "Timo khafiifta, meelo bidaar ah ama daadasho. Sababo badan ayaa jira – laga bilaabo timo adag oo la xiro ilaa jirro – qaar badanna waa la daaweyn karaa."},
  {"en": """## Common types
- Shedding 2–3 months after illness, childbirth, surgery or stress (usually recovers)
- Pattern hair loss in men and women
- Alopecia areata: round, smooth bald patches
- Traction alopecia: hair loss at the edges from tight braids, weaves or extensions
- Scalp infections and scarring conditions

## What helps
- Loosen tight hairstyles and limit chemical relaxers and heat
- Eat a balanced diet; low iron and thyroid problems can cause shedding

## When to see a doctor
See a dermatologist early if the scalp is itchy, painful, scaly or scarred, if hair loss is sudden or patchy, or if it worries you. Some scarring types are permanent unless treated quickly. Hair transplant is only for selected stable cases after proper assessment.""",
   "so": """## Noocyada caadiga ah
- Daadasho 2–3 bilood kadib jirro, dhalmo, qalliin ama walwal (inta badan way soo noqotaa)
- Timo daadasho qaab gaar ah oo ragga iyo dumarka ku dhacda
- Alopecia areata: meelo bidaar ah oo wareegsan oo siman
- Traction alopecia: timo ka daata cidhifyada sababo la xiriira tidcyo adag, weave ama extensions
- Caabuqyada madaxa iyo xaaladaha nabarrada reeba

## Waxa caawiya
- Debci timaha adag ee la xiro, yaree kiimikada timaha toosisa iyo kulaylka
- Cun cunto dheellitiran; birta oo yar iyo dhibaatooyinka qanjirka thyroid-ka ayaa keeni kara daadasho

## Goorta dhakhtar loo tago
Goor hore u tag dhakhtarka maqaarka haddii madaxu cuncumo, xanuuno, qolof yeesho ama nabarro yeesho, haddii daadashadu degdeg tahay ama meelo-meelo tahay, ama ay ku walwalisay. Noocyada nabarrada qaar waa joogto haddii aan si degdeg ah loo daaweyn. Beerista timaha waxay ku habboon tahay oo keliya xaalado la doortay oo deggan kadib qiimeyn sax ah."""}),
 ("sun-protection", "skin-cancer", {"en": "Sun protection and skin checks", "so": "Ka-hortagga qorraxda iyo hubinta maqaarka"},
  {"en": "Everyone's skin can be damaged by the sun. Simple habits prevent dark marks, early ageing and skin cancer.",
   "so": "Maqaar kasta qorraxdu way dhaawici kartaa. Caadooyin fudud ayaa ka hortaga calaamadaha madow, gabowga hore iyo kansarka maqaarka."},
  {"en": """## Why it matters
Darker skin has more natural protection but can still burn, darken unevenly and – less often – develop skin cancer. In people with albinism, sun protection is essential from birth.

## Everyday protection
- Broad-spectrum sunscreen SPF 30+ on exposed skin; reapply every 2 hours outdoors
- Wide-brimmed hats, long sleeves and sunglasses
- Seek shade around midday

## Check your skin
See a doctor about any spot that is new, growing, bleeding, changing colour or shape, or a sore that does not heal within 4 weeks. On darker skin, also check palms, soles and under the nails.""",
   "so": """## Sababta ay muhiim u tahay
Maqaarka madow wuxuu leeyahay ilaalin dabiici ah oo badan, laakiin weli wuu guban karaa, si aan siman ahayn u madoobaan karaa, mararka qaarna kansar maqaar yeelan karaa. Dadka leh albinism, ka-hortagga qorraxdu waa lagama maarmaan tan iyo dhalashada.

## Ilaalinta maalinlaha ah
- Ka-hortag qorraxeed SPF 30+ ku mari maqaarka bannaan; dib u mari 2-dii saacadoodba mar markaad bannaanka joogto
- Koofiyado ballaaran, gacmo dheer iyo muraayadaha qorraxda
- Hoos u gal hadh duhurka agtiisa

## Hubi maqaarkaaga
U tag dhakhtar barafyo kasta oo cusub, kordhaya, dhiigaya, midab ama qaab beddelaya, ama nabar aan 4 toddobaad ku bogsan. Maqaarka madow, sidoo kale hubi calaacasha, cagaha hoostooda iyo ciddiyaha hoostooda."""}),
]

out = ["-- DRAFT skin-condition articles (EN + SO) for doctor review. status='draft' – nothing here is public.",
       "-- Re-running does not overwrite articles that already exist."]
def q(o): return "'" + json.dumps(o, ensure_ascii=False).replace("'", "''") + "'::jsonb"
for slug, spec, name, summary, body in A:
    out.append(f"insert into public.conditions (slug, name, summary, body, specialty_id, status) values ('{slug}', {q(name)}, {q(summary)}, {q(body)}, '{spec}', 'draft') on conflict (slug) do nothing;")
open('supabase/conditions_drafts.sql', 'w').write("\n".join(out) + "\n")
print(len(A), 'drafts')
