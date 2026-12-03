# Maqaar: sida loo dhigo internetka, taleefan keliya

Maqaar waa **website app** ka shaqeeya Android iyo iPhone labadaba.
Kombiyuutar, developer iyo store looma baahna.

## Faylasha (5)
| Fayl | Waa maxay |
|---|---|
| `index.html` | App-ka oo dhan |
| `manifest.webmanifest` | Wuxuu u oggolaanayaa in app-ka lagu daro shaashadda taleefanka |
| `icon-192.png`, `icon-512.png` | Icon-ka Android |
| `apple-touch-icon.png` | Icon-ka iPhone |

---

## Talaabada 1: GitHub Pages (bilaash)
1. Taleefanka, Chrome ama Safari ku fur **github.com**, kadib samee koonto (Sign up).
2. Riix **+**, kadib **New repository**.
   - Repository name: `maqaar`
   - Dooro **Public**, kadib riix **Create repository**.
3. Riix **uploading an existing file**, kadib dooro 5-ta fayl. Marka hore zip-ka fur:
   - Android: app-ka **Files** gudihiisa, zip-ka riix → **Extract**.
   - iPhone: app-ka **Files** gudihiisa, zip-ka riix, wuu furmayaa.
4. Hoos u deg, kadib riix **Commit changes**.
5. Riix **Settings**, kadib **Pages**:
   - Source: **Deploy from a branch**
   - Branch: **main**, folder **/ (root)**, kadib riix **Save**.
6. Sug 1–2 daqiiqo, kadib dib u cusbooneysii bogga. Link-gaagu wuxuu noqonayaa:
   **`https://MAGACAAGA.github.io/maqaar/`**

Hadda app-ku wuxuu u shaqaynayaa **tusaale ahaan**: xog tusaale ah, ballamahana kaliya taleefanka ayay ku kaydsan yihiin.

## Talaabada 2: Firebase (xogta dhabta ah)
1. Samee mashruuca Firebase (Authentication: Anonymous + Email/Password, Firestore, iyo Rules), sida aan ku sharxay wada-hadalka.
2. Koobi `firebaseConfig`.
3. GitHub-ka, fur `index.html`, kadib riix ✏️ (Edit). Raadi qaybta `const firebaseConfig = {`, kadib **BEDDEL** ku beddel qiyamkaaga. Ugu dambayn riix **Commit changes**.
   *(Ama config-ga ii soo dir, `index.html` cusub ayaan kuu diyaarinayaa.)*
4. Sug 1–2 daqiiqo. Calaamadda jaalaha ah ee "Nooca tusaalaha" way ka baxaysaa. Hadda ballamuhu waa dhab.

## Talaabada 3: koontada maamulka
1. Firebase → Authentication → **Add user**: geli email-kaaga iyo furaha sirta ah, kadib koobi **User UID**-ga.
2. Firestore → **Start collection**: magaca ka dhig `admins`, Document ID-ga ka dhig UID-ga, kadib ku dar field ah `role` = `admin`, kadib **Save**.
3. App-ka, tab-ka **Maamul**, ku gal email-kaas.
4. Riix **Ku dar tusaalayaal (tijaabo)**, ama **+ Ku dar** si aad xarumaha dhabta ah u geliso.

## Talaabada 4: ku dar shaashadda taleefanka
- **Android (Chrome):** fur link-ga, riix ⋮, kadib **Add to Home screen** ama **Install app**.
- **iPhone (Safari):** fur link-ga, riix ⬆️ (Share), kadib **Add to Home Screen**.

Icon-ka Maqaar ayaa ka muuqanaya shaashadda, app-kuna wuxuu u furmayaa sida app dhab ah.

---

## Haddii wax khaldamaan
- **"Firebase lama gaari karo"**: hubi in config-ga si sax ah loo koobiyeeyay, kadibna in Anonymous la daaray.
- **Maamulka lama geli karo**: hubi in Document ID-ga `admins` uu yahay UID-ga saxda ah, ee aan ahayn email-ka.
- **Ballanta lama diro**: hubi in Rules-ka la daabacay (Publish).

## Xeerka Maqaar
Ha ku darin xarun, dukaan ama shirkad iibisa kareemo cadayn ah, kuwaas oo ay ku jiraan meerkuri, steroids xoog leh, ama hydroquinone aan dhakhtar qorin.
Magacyada tusaalaha waa been abuur. Tirtir ka hor inta aadan daabicin.
