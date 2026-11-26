// Domains dropped before any fetch: CDN/infra, ad-tech and tracking, shorteners, user-content hosting,
// parking, and adult sites. Applied to the Snapshot list, Lookups and opt-ins (SPEC.md "Exclusions").
// Generated once from the earlier config/*.txt lists. Add more without a deploy as rows in the
// `blockedDomains` table from the Convex dashboard.

export const EXCLUDED_DOMAINS: Record<string, string> = {};

const groups: [reason: string, domains: string[]][] = [
  // CDN / edge / DNS / registry / certificate / device-cloud infrastructure and OS telemetry
  ["infra", [
    "amazonaws.com", "fbcdn.net", "gstatic.com", "googleapis.com", "akamai.net", "akamaiedge.net", "azure.com",
    "akadns.net", "domaincontrol.com", "googlevideo.com", "cloudfront.net", "aaplimg.com", "gtld-servers.net",
    "trafficmanager.net", "gwfb.net", "office.net", "apple-dns.net", "fastly.net", "whatsapp.net",
    "googleusercontent.com", "pv-cdn.net", "windows.net", "microsoftonline.com", "lsrelayaccess.com",
    "cloudflare.net", "windowsupdate.com", "gvt1.com", "gvt2.com", "edgekey.net", "a2z.com", "tiktokcdn.com",
    "tiktokv.com", "tiktokv.us", "tiktokv.eu", "tiktokcdn-us.com", "tiktokcdn-eu.com", "tiktokw.us",
    "tiktokpangle.us", "amazonvideo.com", "aws.dev", "3gppnetwork.org", "workers.dev", "h264.io",
    "cdninstagram.com", "edgesuite.net", "akam.net", "2mdn.net", "azurefd.net", "lencr.org",
    "root-servers.net", "aliyuncs.com", "amazon.dev", "fastly-edge.com", "yandex.net", "adobe.io",
    "registrar-servers.com", "static.microsoft", "ytimg.com", "nflxso.net", "akamaized.net", "tm-azurefd.net",
    "azurewebsites.net", "okcdn.ru", "jomodns.com", "crashlytics.com", "spo-msedge.net", "trbcdn.net",
    "ksyuncdn.com", "telekom.net", "firefox-portal-detection.com", "dotaplabs.net", "ax-msedge.net",
    "pki.goog", "awswaf.com", "omtrdc.net", "nflximg.com", "youtube-nocookie.com", "msedge.net", "hichina.com",
    "hcaptcha.com", "yccdn.ru", "azureedge.net", "avcdn.net", "ttdns2.com", "publicnode.com",
    "playstation.net", "app-measurement.com", "cdngslb.com", "wsdvs.com", "skyhigh.cloud", "xcal.tv",
    "adtrafficquality.google", "crcdn.pro", "sfx.ms", "msftconnecttest.com", "shifen.com", "akamaihd.net",
    "rbxcdn.com", "tbcache.com", "dnsmadeeasy.com", "supertms.com", "aliyuncsslbintl.com",
    "bytefcdn-oversea.com", "ttvnw.net", "alibabadns.com", "cdn-apple.com", "app-analytics-services.com",
    "yandexcloud.net", "alidns.com", "onelink.me", "online-metrix.net", "shopifysvc.com", "name-services.com",
    "ip-api.com", "ggpht.com", "nflxvideo.net", "jsdelivr.net", "wac-msedge.net", "namebrightdns.com",
    "media-amazon.com", "vercel-dns-016.com", "vercel-dns-017.com", "vercel-dns-3.com", "vkuserphoto.ru",
    "msftncsi.com", "cloudflareinsights.com", "byteoverseas.com", "douyincdn.com", "vedcdnlb.com",
    "volcfcdndvs.com", "imcmdb.net", "alicdn.com", "icanhazip.com", "heytapmobile.com", "heytapmobi.com",
    "heytapdl.com", "plex.direct", "licdn.com", "steamserver.net", "on.aws", "elasticbeanstalk.com",
    "twimg.com", "cdnbuild.net", "awsglobalaccelerator.com", "browser-intake-datadoghq.com", "live-video.net",
    "worldnic.com", "dns.google", "amazontrust.com", "allawnos.com", "impervadns.net",
    "samsungcloudsolution.com", "userapi.com", "adobe.net", "spotifycdn.com", "ibyteimg.com", "opendns.com",
    "bunnyinfra.net", "scdn.co", "tencent-cloud.net", "spov-msedge.net", "capcutapi.com", "adobedc.net",
    "myqcloud.com", "firetvcaptiveportal.com", "gcdn.co", "kwai-pro.com", "mzstatic.com", "statsigapi.net",
    "facebook.net", "eye4.cn", "nmrodam.com", "featureassets.org", "mangosip.ru", "prodregistryv2.org",
    "azure-dns.com", "gandi-ns.fr", "kwai.net", "dual-s-msedge.net", "footprintdns.com", "tplinkcloud.com",
    "dyndns.org", "wbx2.com", "bx-msedge.net", "myhuaweicloud.com", "usgovcloudapi.net", "icloud-content.com",
    "e2ro.com", "ipv4only.arpa", "dnspod.net", "squarespacedns.com", "ddnss.de", "immedia-semi.com",
    "wcdnga.com", "nr-data.net", "nease.net", "bdydns.com", "kaspersky-labs.com", "svc.ms", "sc-gw.com",
    "exp-tas.com", "discord.media", "rocket-cdn.com", "qlivecdn.com", "byteglb.com", "usercontent.goog",
    "samsungqbe.com", "whecloud.com", "cloudns.net", "ui-dns.com", "githubusercontent.com", "ks-cdn.com",
    "herokudns.com", "vidaahub.com", "bamgrid.com", "cdn20.com", "resolver.arpa", "edgecdn.ru", "gtm-a2b2.com",
    "msidentity.com", "t-msedge.net", "vkuser.net", "bytedns1.com", "zpath.net", "dnse0.com", "dnse2.com",
    "hstgr.net", "yahoodns.net", "t-s1-msedge.net", "alipaydns.com", "typekit.net", "vecdnlb.com",
    "xiaomi.net", "enacdn.net", "shopeemobile.com", "googlezip.net", "nel.goog", "incapdns.net", "ovscdns.com",
    "safebrowsing.apple", "share-dns.com", "ovh.net", "eeroup.com", "dbankcloud.com", "cdnhwc1.com",
    "cdnhwc2.com", "hihonorcloud.com", "samsungosp.com", "steamstatic.com", "fbsbx.com", "shalltry.com",
    "gpcloudservice.com", "cloudsink.net", "recaptcha.net", "azure-devices.net", "sc-cdn.net", "px-cloud.net",
    "nstld.com", "ngenix.net", "unpkg.com", "ssl-images-amazon.com", "ahacdn.me", "imgsmail.ru",
    "msftauth.net", "akamaitech.net", "amazonalexa.com", "go-mpulse.net", "cloudflarestorage.com", "ctecdn.cn",
    "mozilla.net", "mynetname.net", "a-msedge.net", "wswebcdn.com", "usgovtrafficmanager.net", "kwcdn.com",
    "amemv.com", "opera-api.com", "apple-cloudkit.com", "playfabapi.com", "konami.net", "sendgrid.net",
    "ezviz7.com", "hicloudcam.com", "ezvizlife.com", "ys7.com", "w2rt6byl5nf1opmc-a.com",
    "r2zb9by05ne1mdf3-a.com", "triplinkintl.com", "myfritz.net", "duckdns.org", "dns-parking.com",
    "cloudflare-dns.com", "gandi.net", "digicert.com", "nic.ru", "dnsowl.com", "globalsign.com",
    "verisign.com", "markmonitor.com", "ripn.net", "dyingbirds.com", "sussybaka.store", "ailawandorder.com",
    "pixiepuff.ru", "rings.solutions", "vtwenty.com", "dv.tech", "netcraze.io", "mhverifier.ru",
    "wpguardian.com", "wpguardian.io", "leiniao.com", "inkuai.com", "easebar.com", "iiko.it", "telecid.ru",
    "astrumu.io", "uk.com", "thenai.org", "agkn.com", "samsungcloud.com", "hicloud.com", "miui.com",
    "vivoglobal.com", "vivo.com.cn", "tubi.io", "trueconf.net", "spaceweb.pro", "quickconnect.to", "ipify.org",
    "nexthink.cloud", "sentinelone.net", "goskope.com", "jamfcloud.com", "office365.us", "cloud.microsoft",
    "xboxlive.com", "gamepass.com", "netflix.net", "pvp.net", "discordapp.com", "nintendo.net", "wp.com",
    "amagi.tv", "tencent.com", "yandex.com", "google.cn", "beian.gov.cn", "ntp.org", "lijit.com",
    "unrulymedia.com",
  ]],
  // Ad-tech, tracking, analytics, consent, monitoring and fraud-detection endpoints
  ["ad-tech/tracking", [
    "googletagmanager.com", "doubleclick.net", "googlesyndication.com", "appsflyersdk.com", "appsflyer.com",
    "google-analytics.com", "scorecardresearch.com", "criteo.com", "criteo.net", "googletagservices.com",
    "googleadservices.com", "casalemedia.com", "rubiconproject.com", "smartadserver.com", "branch.io",
    "dotomi.com", "adnxs.com", "taboola.com", "pubmatic.com", "adsafeprotected.com", "openx.net", "3lift.com",
    "adsrvr.org", "360yield.com", "rlcdn.com", "stackadapt.com", "doubleverify.com", "smaato.net",
    "inner-active.mobi", "bidswitch.net", "outbrain.com", "gumgum.com", "quantserve.com", "bidr.io", "attn.tv",
    "creativecdn.com", "1rx.io", "crwdcntrl.net", "liadm.com", "moloco.com", "33across.com", "teads.tv",
    "a-mo.net", "adform.net", "adjust.com", "adgrx.com", "cpmstar.com", "fwmrm.net", "company-target.com",
    "parklogic.com", "smilewanted.com", "seedtag.com", "flashtalking.com", "everesttech.net", "cootlogix.com",
    "eu-1-id5-sync.com", "app-ads-services.com", "yieldmo.com", "btloader.com", "presage.io", "turn.com",
    "onetag-sys.com", "mtgglobals.com", "applovin.com", "vungle.com", "inmobi.com", "adobedtm.com",
    "imrworldwide.com", "demdex.net", "media.net", "centinel-analytica.com", "forter.com", "cookielaw.org",
    "privacy-mgmt.com", "onetrust.com", "cookiedatabase.org", "clarity.ms", "hotjar.com", "mixpanel.com",
    "amplitude.com", "braze.com", "conviva.com", "launchdarkly.com", "addtoany.com", "list-manage.com",
    "mailchi.mp", "adriver.ru", "ad-tech.ru", "unruly.co", "sentry.io", "bugsnag.com", "newrelic.com",
    "dynatrace.com", "pendo.io", "contentsquare.net", "revenuecat.com", "statuspage.io", "optimizely.com",
  ]],
  // URL shorteners and short/link domains that only redirect elsewhere
  ["shortener", [
    "youtu.be", "goo.gl", "bit.ly", "t.co", "t.me", "wa.me", "forms.gle", "amzn.to", "g.co", "g.page",
    "share.google", "telegram.me", "discord.gg", "tinyurl.com", "shop.app",
  ]],
  // User-content hosting platforms (the apex is not the platform's own homepage)
  ["user-content hosting", [
    "github.io", "blogspot.com", "wixsite.com", "pages.dev", "vercel.app", "netlify.app", "herokuapp.com",
    "appspot.com", "myshopify.com", "mybluehost.me", "digitaloceanspaces.com", "run.app", "readthedocs.io",
    "weebly.com", "chatgpt.site", "service.gov.uk",
  ]],
  // Domain parking / aftermarket / placeholder
  ["parking", [
    "example.com", "afternic.com", "sedo.com", "hugedomains.com", "dropcatch.com", "expireddomains.com",
  ]],
  ["adult", [
    "xhamster.com", "xhamster46.desi", "stripchat.com", "xvideos.com", "pornhub.com", "chaturbate.com",
    "xnxx.com", "onlyfans.com", "erome.com", "pimpbunny.com", "spankbang.com", "livejasmin.com",
    "bongacams.com", "redtube.com", "youporn.com", "eporner.com",
  ]],
];
for (const [reason, ds] of groups) for (const d of ds) EXCLUDED_DOMAINS[d] = reason;

// Infra / ad-tech naming patterns, applied to the registrable domain.
export const INFRA_PATTERN =
  /(^|[.-])(cdn|dns|ntp)|cdn[0-9]*\.|msedge|azurefd|trafficmanager|azureedge|adsystem|adservice|adserver|syndication|analytics|telemetry|tagmanager|-dns|\.arpa$|^[a-z0-9]{16,}-a\.com$/;
export const ADULT_PATTERN =
  /(porn|xxx|xvideo|xnxx|xhamster|hentai|nsfw|onlyfans|chaturbate|stripchat|livejasmin|bongacams|erome|spankbang|redtube|youporn|brazzers|eporner|tnaflix|motherless|rule34|camsoda|myfreecams|fapello)/;

/** Why a registrable domain is excluded from the index, or null if it is allowed. */
export function exclusionReason(domain: string, extra?: ReadonlyMap<string, string>): string | null {
  const d = domain.toLowerCase();
  if (extra?.has(d)) return extra.get(d)!;
  if (EXCLUDED_DOMAINS[d]) return EXCLUDED_DOMAINS[d];
  if (ADULT_PATTERN.test(d)) return "adult";
  if (INFRA_PATTERN.test(d)) return "infra";
  return null;
}
