# Ku xirka domain-ka Maqaar (tusaale: maqaar.so)

## 1. Iibso domain-ka
Ka iibso Namecheap, GoDaddy, Cloudflare ama bixiye .so ah. Hubi in aad geli karto **DNS settings**.

## 2. DNS records (bixiyaha domain-ka)

| Nooca | Magaca (Host) | Qiimaha (Value) |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | rijaal503-prog.github.io |

Haddii la weydiiyo TTL, dooro "Automatic" ama 3600.

## 3. GitHub Pages
1. GitHub → repo **maqaar** → **Settings** → **Pages**
2. **Custom domain**: qor domain-ka (tusaale `maqaar.so`) → **Save**
3. Sug ilaa DNS check uu cagaar noqdo (10 daqiiqo ilaa 24 saac)
4. Sax geli **Enforce HTTPS**

## 4. Waxa Claude beddelayo marka domain-ku shaqeeyo
- Firebase → Authentication → Settings → **Authorized domains** → ku dar domain-ka (Google login)
- Cloudflare worker `maqaar-pay` → variable **APP_URL** = `https://DOMAIN/` (lacag-bixinta)
- index.html: canonical, og:url, og:image, JSON-LD
- robots.txt iyo sitemap.xml
- Google Search Console: ku dar domain-ka, soo gudbi sitemap.xml
