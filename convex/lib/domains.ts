// Registrable-domain helpers (ported from the earlier CLI). Pure.

// Public suffixes with two labels that show up in top-site lists. Enough to find the registrable
// domain (www.bbc.co.uk -> bbc.co.uk) without shipping the full Public Suffix List.
const TWO_LEVEL = new Set(
  `co.uk org.uk ac.uk gov.uk me.uk ltd.uk co.jp ne.jp or.jp ac.jp go.jp com.au net.au org.au gov.au edu.au
   com.br gov.br org.br net.br com.cn gov.cn net.cn org.cn edu.cn com.tw gov.tw org.tw edu.tw com.hk com.sg gov.sg
   co.in gov.in org.in net.in ac.in co.kr or.kr go.kr co.za gov.za org.za com.mx gob.mx com.ar gob.ar com.tr gov.tr
   org.tr com.ua gov.ua com.pl net.pl co.id go.id ac.id com.my gov.my co.nz govt.nz co.il gov.il com.vn gov.vn
   com.eg com.sa gov.sa com.pk gov.pk com.ng com.ph gov.ph com.co gov.co com.pe gob.pe com.ve co.th go.th ac.th
   edu.sg edu.my edu.pk edu.vn com.bd com.np co.ke`
    .split(/\s+/)
    .filter(Boolean),
);

// Hosting suffixes where every subdomain belongs to a different owner (PSL "private" section).
// Needed so acme.mintlify.app is its own registrable domain, not mintlify.app.
const PRIVATE_SUFFIXES = [
  "github.io",
  "gitlab.io",
  "netlify.app",
  "vercel.app",
  "pages.dev",
  "workers.dev",
  "mintlify.app",
  "mintlify.dev",
  "readme.io",
  "gitbook.io",
  "readthedocs.io",
  "readthedocs.org",
  "document360.io",
  "stoplight.io",
  "redoc.ly",
  "notion.site",
  "herokuapp.com",
  "fly.dev",
  "onrender.com",
  "web.app",
  "firebaseapp.com",
  "azurewebsites.net",
  "blogspot.com",
  "js.org",
];

export function publicSuffix(domain: string): string {
  const h = domain.toLowerCase();
  for (const p of PRIVATE_SUFFIXES) if (h === p || h.endsWith("." + p)) return p;
  const parts = h.split(".");
  const last2 = parts.slice(-2).join(".");
  return parts.length > 2 && TWO_LEVEL.has(last2) ? last2 : parts[parts.length - 1];
}

/** www.shop.example.com -> example.com ; example.co.uk -> example.co.uk ; acme.mintlify.app -> acme.mintlify.app */
export function registrable(host: string): string {
  const h = host.toLowerCase().replace(/\.$/, "");
  const suf = publicSuffix(h);
  if (h === suf) return h; // the host *is* a suffix, e.g. gov.uk or readthedocs.io
  const rest = h.slice(0, h.length - suf.length - 1).split(".").filter(Boolean);
  if (!rest.length) return h;
  return `${rest[rest.length - 1]}.${suf}`;
}

/** google.co.uk -> google */
export function brand(domain: string): string {
  const r = registrable(domain);
  const suf = publicSuffix(r);
  return r === suf ? r : r.slice(0, r.length - suf.length - 1);
}

const HOST_RE = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/;

/**
 * Turns whatever a visitor typed ("https://www.Stripe.com/docs?x") into a registrable domain,
 * or null when it isn't a plausible public hostname.
 */
export function normalizeDomainInput(input: string): string | null {
  let s = input.trim().toLowerCase();
  if (!s) return null;
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  s = s.split(/[/?#]/)[0].replace(/:\d+$/, "").replace(/\.$/, "");
  if (s.includes("@")) s = s.split("@").pop()!;
  if (!HOST_RE.test(s)) return null;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(s)) return null;
  if (/\.(local|localhost|internal|lan|test|example|invalid|onion)$/.test(s)) return null;
  return registrable(s);
}

export const hostOf = (url: string): string => new URL(url).hostname.toLowerCase();
