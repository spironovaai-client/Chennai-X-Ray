# Chennai Mobile X-Ray

A server-rendered healthcare website for Chennai Mobile X-Ray, developed by Spironova AI LLP. It includes 13 public pages, a filterable gallery, Chennai service-area enquiries, click-to-call, and WhatsApp appointment requests.

The booking form validates details in the browser and opens WhatsApp with a prepared message. The visitor sends the message and the team confirms the appointment separately. The website has no appointment storage, patient accounts or uploads. Cloudflare Web Analytics can be enabled for aggregate traffic and performance reporting.

## Local development

Use Python 3.10 or newer. The Docker image uses Python 3.12. Node.js is required only to rebuild frontend assets or run browser tests.

```sh
python -m venv .venv
```

Activate the environment.

- macOS and Linux use `source .venv/bin/activate`.
- Windows PowerShell uses `.\.venv\Scripts\Activate.ps1`.
- Windows Command Prompt uses `.venv\Scripts\activate.bat`.

```sh
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```

Open [the local website](http://127.0.0.1:8000/). On macOS, use a newer installer-provided Python if the system command resolves to Python 3.9.

## Stack and files

- `app/` contains FastAPI routes, configuration, security headers, and gzip middleware.
- `templates/` contains the Jinja2 pages and reusable templates. Navigation, forms and FAQs use server-rendered markup.
- `data/` contains editable business details, services, coverage areas, FAQs, and testimonials.
- `static/` contains Bootstrap 5.3, custom CSS, vanilla JavaScript, GSAP with ScrollTrigger and SplitText, Lenis, Lucide/custom SVGs, and self-hosted Manrope, Plus Jakarta Sans and Noto Sans Tamil.
- `tests/` contains route and Chromium browser tests. `screenshots/` contains desktop, tablet and phone captures of the home and booking pages.

The minified assets are included alongside their sources. Run `npm ci` and `npm run build` after modifying source CSS or JavaScript. The Bootstrap CSS build includes the framework components used on the site. Pages and core links remain available when JavaScript is disabled. The booking form then offers direct phone and WhatsApp links.

## Configuration and content

Copy `.env.example` to `.env` for local overrides. A hosting provider can set the same variables.

| Variable | Use |
| --- | --- |
| `APP_ENV` | Set to `production` for host validation, HSTS and static asset caching. The default is development. |
| `SITE_URL` | Use the final public HTTPS origin. This populates canonical URLs, structured data, social metadata and the sitemap. |
| `BUSINESS_PHONE` | Public phone number in international format. It supplies the display text and click-to-call link. |
| `WHATSAPP_NUMBER` | International digits only. The supplied number is `919080768526`. |
| `TRUSTED_HOSTS` | Comma-separated hostname allowlist for production. By default it uses the canonical hostname. |

Update `data/business.json` to change the published business and professional profile. Update services, coverage and FAQs in their respective JSON files. Imaging categories in `app/routes/pages.py` are enquiry options and remain subject to suitability and availability. Update textual page sections in the corresponding template.

To add a testimonial, add an object with `quote`, `display_name` and `verified: true` to `data/testimonials.json` after receiving a genuine review and approval to publish it. The homepage only shows verified entries and hides the section when there are none.

### Images

The original supplied PNG is available at `static/images/branding/logo.png`. The web logo, favicon and social card preserve the original design. The hero, family-care, recovery and portable-equipment images are illustrative. Rishi’s profile uses a neutral radiography illustration.

For approved replacement photography, export AVIF and WebP versions at 576 × 450 and 1152 × 900 pixels using the existing filenames. The homepage hero also has a 768 × 600 version. Update the image descriptions in `app/routes/pages.py` and captions in the relevant templates to match the replacements. Update the gallery listing when adding or removing assets. Only use patient or team photography with approval to publish.

The built-in image generation tool produced the homepage hero delivered as `static/images/hero/doorstep-visit-*` in AVIF and WebP.

#### Homepage hero prompt

> Use case photorealistic-natural. Asset for the right half of a premium healthcare homepage for a doorstep digital X-ray service in Chennai. Landscape 4:3 polished editorial photograph, image fills its own frame, no text space required. Natural candid moment of a silver-haired elderly South Indian woman with thin glasses and a soft warm cream shawl over a pale muted teal sari, comfortably seated slightly reclined on the left-middle on a beige linen home sofa, talking warmly with a South Indian radiography professional in navy blue scrubs on the center-right. Professional holding a flat dark rectangular digital detector away from the patient, both at ease. A realistic compact off-white portable medical X-ray unit with a compact support stand in the right foreground or midground, inactive and reasonably visible without blocking either face. Contemporary lived-in Chennai home, muted warm neutral wood or light walls, linen curtains, small green plant, daylight from a tall window, premium magazine home-healthcare editorial, natural skin and fabrics, restrained contrast, gentle navy and neutral earth accents. Compose all faces and equipment well inside frame, allow a modest empty strip of sofa foreground at bottom for a website badge overlay. No clinic or hospital scenery, no close-up of procedure, no brand, no labels, no graphics, no printed text, no watermark.

The previous built-in image generation prompts are condensed below.

| Saved assets | Prompt |
| --- | --- |
| `static/images/hero/home-visit-*` | Candid premium Chennai home-healthcare photo, elderly South Indian man reclining in a sunlit home, professional in navy scrubs checking a detector, compact portable X-ray unit on a stand, realistic texture, no text or logos. |
| `static/images/services/family-care-*` | Bright Chennai home, elderly South Indian woman in a light blue sari, daughter holding her hand and healthcare professional listening, filtered daylight and soft blue accents, no text or logos. |
| `static/images/services/recovery-*` | Elderly South Indian man resting on a bed, home nurse in blue scrubs adjusting a pillow, warm daylight in a modern Chennai home, no text or logos. |
| `static/images/equipment/portable-imaging-*` | Realistic generic portable radiography unit and digital detector in a quiet navy product-photography studio, light-blue edge lighting, no people, text, logos or technical labels. |

The photo assets are accompanied by original project SVGs for the Chennai skyline, portable van, digital detector and neutral radiography profile. Vendor notices are included in `static/vendor/` and font licences in `static/fonts/`. [GSAP Standard License](https://gsap.com/standard-license/)

## Homepage intro

The silent 3.2-second intro shows the van driving toward a house. It plays once automatically in each tab and opens in a compact card on phones. Click the logo in the header or footer, or use [the intro preview](http://127.0.0.1:8000/?intro=1), to replay it. The Skip button and Escape lead directly to the homepage. Reduced-motion settings and links to homepage sections open the page directly.

The desktop and mobile MP4s, with their poster frames, are in `static/video/`. To regenerate them, install FFmpeg and the Playwright Chromium browser, then run `npm run render:intro`. Use `npm run render:intro -- --mobile` to render the phone version alone. The renderer uses the transparent HD van at `static/images/branding/intro-van-hd.png`, created from the original logo with the built-in image generation tool. The desktop MP4 is 1920 × 1080 and the mobile MP4 is 1080 × 810.

#### Intro van prompt

> Use case: background-extraction. The supplied original Chennai Mobile X-Ray logo PNG is the EDIT TARGET. Extract ONLY the exact side-view white-and-blue X-ray van illustration from the upper half of the logo and present it as a sharp high-definition isolated sprite for web motion graphics. Keep the van facing RIGHT and preserve the original silhouette, proportions, blue stripe treatment, white cab, bright cyan-framed dark blue hand X-ray panel, blue medical cross on the cab, two original wheels, and red roof beacon. Preserve the reference artwork as faithfully as possible. This is a cutout of the existing design, with the vehicle artwork as the single subject. Remove all company text, tagline, card, waves, entire pale background and the ground shadow. Output genuinely transparent alpha, including all space around and beneath the vehicle. Keep crisp antialiased edges without a white halo and contain the entire van with a small clear margin. Large horizontal composition, no labels, no added letters or marks, no road, no drop shadow, no scenery.

## Testing

With the virtual environment activated, run the route and browser checks.

```sh
python -m pip install -r requirements-dev.txt
python -m pytest
npm ci
npx playwright install chromium
npm test
```

Playwright can reuse a running app on port 8000 or start one automatically. Its browser tests intercept WhatsApp navigation and use synthetic form entries. Screenshots are refreshed on each full run. The axe checks cover the homepage, booking, gallery and contact views. Lighthouse can be run separately against a production-equivalent environment for final deploy verification.

## Cloudflare Free with GitHub

The Cloudflare build renders the existing pages, clean URLs, sitemap and custom 404 into `dist`. It includes the intro videos and browser-based WhatsApp booking, including preselected service and X-ray type links. Python runs during the build. Cloudflare serves the published files as static assets.

Push the source and lockfiles to the connected GitHub repository. The generated `dist` folder is ignored by Git and rebuilt from the connected branch.

| Setting | Cloudflare Pages | Cloudflare Workers Builds |
| --- | --- | --- |
| Git repository | Connect your GitHub repository | Connect your GitHub repository |
| Root directory | Repository root | Repository root |
| Production branch | Your production branch, usually `main` | Your production branch, usually `main` |
| Framework preset | None | — |
| Build command | `npm run build:cloudflare` | `npm run build:cloudflare` |
| Output directory | `dist` | `dist` from `wrangler.jsonc` |
| Deploy command | Pages manages the deployment | `npx wrangler deploy` |

Use the settings for your existing Pages or Workers project. For an existing Worker with a different name, match `name` in `wrangler.jsonc` to that Worker. Set `SITE_URL` as a build variable if the public HTTPS domain differs from the default in `data/business.json`. For Workers Builds, set it under the Git build settings. [Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Workers Builds settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)

To build and preview the Cloudflare output locally on macOS or Linux, use Python 3.10 or newer on `PATH`.

```sh
npm ci
npm run build:cloudflare
npx wrangler dev
```

### Visitor analytics

- **Pages**. Open your Pages project in **Workers & Pages**, choose **Metrics**, and enable **Web Analytics**. Deploy again so Cloudflare can add its beacon. Leave `CF_WEB_ANALYTICS_TOKEN` unset when using automatic injection. [Enable Web Analytics on Pages](https://developers.cloudflare.com/pages/how-to/web-analytics/)
- **Workers**. Add your public hostname in **Web Analytics**, choose the JavaScript snippet setup, and copy the public `token` value from the snippet into the Git build variable `CF_WEB_ANALYTICS_TOKEN`. Redeploy to include it. Use one installation method per site. [Set up Web Analytics](https://developers.cloudflare.com/web-analytics/get-started/)

Open **Web Analytics** in the Cloudflare dashboard, select your site and date range, and check **Visits** and **Page views**. Visits count entries to the site, so a repeat visitor can contribute multiple visits. Data starts after installation and depends on the browser sending its analytics beacon. The `observability.logs` setting controls Worker logging separately. [Cloudflare Web Analytics metrics](https://developers.cloudflare.com/web-analytics/data-metrics/high-level-metrics/)

## FastAPI and Docker hosting

Run the app behind the hosting provider's HTTPS reverse proxy. Set production environment variables on the host. The proxy must forward the original `Host` header, canonicalize the hostname, terminate TLS and redirect plain HTTP to HTTPS. If your platform needs Uvicorn directly, use the command below and bind the service to private infrastructure.

```sh
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2 --no-access-log
```

For Docker, build and run the included non-root image.

```sh
docker build -t chennai-mobile-xray .
docker run --env-file .env -p 127.0.0.1:8000:8000 chennai-mobile-xray
```

For a VPS, a Caddy configuration can terminate HTTPS and proxy the canonical domain.

```caddyfile
mobilexraychennai.com {
    reverse_proxy 127.0.0.1:8000
}

www.mobilexraychennai.com {
    redir https://mobilexraychennai.com{uri} permanent
}
```

Point the domain's DNS records to the hosting platform or VPS, following its domain instructions. Confirm TLS and the `www` redirect, open `/robots.txt` and `/sitemap.xml` on the canonical domain, and submit the sitemap through the owner's Search Console account if available.

Before publishing, have the client review healthcare and radiation-safety requirements, operational policies, the privacy policy, public business claims and professional credentials. Confirm the live WhatsApp recipient and complete a consented end-to-end appointment test. [AERB diagnostic radiology guidance](https://www.aerb.gov.in/english/i-am-a-radiographer/diagnostic-radiology)
