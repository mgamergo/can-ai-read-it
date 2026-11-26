// Generated from lists/companies-curated.csv by scripts/curated-list.mjs. Don't edit by hand.
// group "top" = the Top 1k; "notable" = added by hand (Notable Sites). rank = traffic rank, when known.
export type CuratedRow = { domain: string; industry: string; group: "top" | "notable"; rank?: number };

const RAW = `
google.com|Consumer Tech & Hardware|t|1
cloudflare.com|Cloud, Hosting & Infrastructure|t|2
amazonaws.com|Cloud, Hosting & Infrastructure|t|3
facebook.com|Social, Communication & Messaging|t|4
microsoft.com|Consumer Tech & Hardware|t|8
youtube.com|Media, Entertainment & Streaming|t|10
apple.com|Consumer Tech & Hardware|t|11
instagram.com|Social, Communication & Messaging|t|13
linkedin.com|Social, Communication & Messaging|t|16
azure.com|Cloud, Hosting & Infrastructure|t|17
twitter.com|Social, Communication & Messaging|t|18
office.com|SaaS & Productivity|t|25
amazon.com|E-commerce & Retail|t|27
github.com|Developer Tools & Platforms|t|33
wikipedia.org|Media, Entertainment & Streaming|t|38
netflix.com|Media, Entertainment & Streaming|t|40
x.com|Social, Communication & Messaging|t|47
pinterest.com|Social, Communication & Messaging|t|54
zoom.us|SaaS & Productivity|t|59
adobe.com|SaaS & Productivity|t|60
tiktok.com|Social, Communication & Messaging|t|62
digicert.com|Cybersecurity & Identity|t|64
whatsapp.com|Social, Communication & Messaging|t|66
gandi.net|Cloud, Hosting & Infrastructure|t|68
spotify.com|Media, Entertainment & Streaming|t|76
epicgames.com|Gaming|t|77
roblox.com|Gaming|t|81
vimeo.com|Media, Entertainment & Streaming|t|82
qq.com|Social, Communication & Messaging|t|86
intuit.com|Fintech & Payments|t|90
sentry.io|Data, Databases & Analytics|t|102
europa.eu|Government & Public Sector|t|107
chatgpt.com|AI & Machine Learning|t|108
reddit.com|Social, Communication & Messaging|t|111
webex.com|SaaS & Productivity|t|119
samsung.com|Consumer Tech & Hardware|t|121
openai.com|AI & Machine Learning|t|122
nih.gov|Healthcare & Life Sciences|t|128
dropbox.com|SaaS & Productivity|t|130
outlook.com|SaaS & Productivity|t|133
apache.org|Developer Tools & Platforms|t|135
archive.org|Media, Entertainment & Streaming|t|143
tumblr.com|Social, Communication & Messaging|t|147
nytimes.com|News & Publishing|t|151
shopify.com|E-commerce & Retail|t|152
ubuntu.com|Developer Tools & Platforms|t|158
telegram.org|Social, Communication & Messaging|t|159
cnn.com|News & Publishing|t|165
vk.com|Social, Communication & Messaging|t|167
snapchat.com|Social, Communication & Messaging|t|168
telekom.net|Telecom & Networking|t|171
paypal.com|Fintech & Payments|t|176
w3.org|Developer Tools & Platforms|t|177
discord.com|Social, Communication & Messaging|t|178
godaddy.com|Cloud, Hosting & Infrastructure|t|188
soundcloud.com|Media, Entertainment & Streaming|t|191
theguardian.com|News & Publishing|t|192
ebay.com|E-commerce & Retail|t|196
kaspersky.com|Cybersecurity & Identity|t|197
hcaptcha.com|Cybersecurity & Identity|t|199
unity3d.com|Gaming|t|200
comcast.net|Telecom & Networking|t|201
medium.com|Media, Entertainment & Streaming|t|203
wikimedia.org|Media, Entertainment & Streaming|t|207
bbc.com|News & Publishing|t|211
vk.ru|Social, Communication & Messaging|t|213
oracle.com|Cloud, Hosting & Infrastructure|t|215
amplitude.com|Data, Databases & Analytics|t|217
namecheap.com|Cloud, Hosting & Infrastructure|t|219
forbes.com|News & Publishing|t|221
stripe.com|Fintech & Payments|t|224
nist.gov|Government & Public Sector|t|230
twitch.tv|Media, Entertainment & Streaming|t|231
mit.edu|Education|t|232
xiaomi.com|Consumer Tech & Hardware|t|233
charter.net|Telecom & Networking|t|238
bbc.co.uk|News & Publishing|t|239
salesforce.com|SaaS & Productivity|t|250
sourceforge.net|Developer Tools & Platforms|t|253
cpanel.net|Cloud, Hosting & Infrastructure|t|264
hubspot.com|SaaS & Productivity|t|265
who.int|Healthcare & Life Sciences|t|267
imdb.com|Media, Entertainment & Streaming|t|268
datadoghq.com|Data, Databases & Analytics|t|273
canva.com|SaaS & Productivity|t|275
slack.com|SaaS & Productivity|t|276
ibm.com|Cloud, Hosting & Infrastructure|t|280
hp.com|Consumer Tech & Hardware|t|281
reuters.com|News & Publishing|t|282
www.gov.uk|Government & Public Sector|t|288
zendesk.com|SaaS & Productivity|t|289
booking.com|Travel, Mobility & Automotive|t|295
steampowered.com|Gaming|t|296
jsdelivr.net|Developer Tools & Platforms|t|298
grammarly.com|AI & Machine Learning|t|302
launchpad.net|Developer Tools & Platforms|t|306
anthropic.com|AI & Machine Learning|t|312
debian.org|Developer Tools & Platforms|t|319
php.net|Developer Tools & Platforms|t|324
avast.com|Cybersecurity & Identity|t|326
weibo.com|Social, Communication & Messaging|t|330
harvard.edu|Education|t|334
okta.com|Cybersecurity & Identity|t|336
paloaltonetworks.com|Cybersecurity & Identity|t|338
wsj.com|News & Publishing|t|340
clarity.ms|Data, Databases & Analytics|t|341
dynatrace.com|Data, Databases & Analytics|t|342
etsy.com|E-commerce & Retail|t|343
autodesk.com|SaaS & Productivity|t|344
ea.com|Gaming|t|349
tradingview.com|Fintech & Payments|t|350
nvidia.com|Consumer Tech & Hardware|t|351
gnu.org|Developer Tools & Platforms|t|354
bsky.app|Social, Communication & Messaging|t|357
alibaba.com|E-commerce & Retail|t|358
cdc.gov|Healthcare & Life Sciences|t|359
dell.com|Consumer Tech & Hardware|t|366
xboxlive.com|Gaming|t|368
un.org|Government & Public Sector|t|369
checkpoint.com|Cybersecurity & Identity|t|371
aliyun.com|Cloud, Hosting & Infrastructure|t|376
stanford.edu|Education|t|382
claude.ai|AI & Machine Learning|t|392
nasa.gov|Government & Public Sector|t|393
plesk.com|Cloud, Hosting & Infrastructure|t|394
name.com|Cloud, Hosting & Infrastructure|t|397
taobao.com|E-commerce & Retail|t|398
bloomberg.com|News & Publishing|t|399
gitlab.com|Developer Tools & Platforms|t|400
washingtonpost.com|News & Publishing|t|404
visualstudio.com|Developer Tools & Platforms|t|405
mi.com|Consumer Tech & Hardware|t|407
atlassian.net|Developer Tools & Platforms|t|411
aliexpress.com|E-commerce & Retail|t|415
myqcloud.com|Cloud, Hosting & Infrastructure|t|422
temu.com|E-commerce & Retail|t|424
substack.com|Media, Entertainment & Streaming|t|425
steamcommunity.com|Gaming|t|426
line.me|Social, Communication & Messaging|t|428
mcafee.com|Cybersecurity & Identity|t|438
dailymotion.com|Media, Entertainment & Streaming|t|440
indeed.com|Education|t|441
bluehost.com|Cloud, Hosting & Infrastructure|t|442
duolingo.com|Education|t|446
intel.com|Consumer Tech & Hardware|t|447
braze.com|Marketing, Ads & Growth|t|449
trendmicro.com|Cybersecurity & Identity|t|460
mybluehost.me|Cloud, Hosting & Infrastructure|t|461
gmail.com|SaaS & Productivity|t|462
shein.com|E-commerce & Retail|t|469
goodreads.com|Media, Entertainment & Streaming|t|470
walmart.com|E-commerce & Retail|t|472
huawei.com|Consumer Tech & Hardware|t|473
ietf.org|Developer Tools & Platforms|t|476
hostgator.com|Cloud, Hosting & Infrastructure|t|477
cnbc.com|News & Publishing|t|478
myhuaweicloud.com|Cloud, Hosting & Infrastructure|t|488
businessinsider.com|News & Publishing|t|490
oraclecloud.com|Cloud, Hosting & Infrastructure|t|491
eventbrite.com|Media, Entertainment & Streaming|t|493
foxnews.com|News & Publishing|t|494
scribd.com|Media, Entertainment & Streaming|t|501
indiatimes.com|News & Publishing|t|506
npr.org|News & Publishing|t|507
klaviyo.com|Marketing, Ads & Growth|t|508
statista.com|Data, Databases & Analytics|t|509
shop.app|E-commerce & Retail|t|511
playstation.com|Gaming|t|515
docker.com|Developer Tools & Platforms|t|517
mysql.com|Data, Databases & Analytics|t|529
cursor.sh|AI & Machine Learning|t|536
sophos.com|Cybersecurity & Identity|t|541
stackoverflow.com|Developer Tools & Platforms|t|543
cornell.edu|Education|t|550
eset.com|Cybersecurity & Identity|t|554
threads.com|Social, Communication & Messaging|t|555
atlassian.com|Developer Tools & Platforms|t|556
fandom.com|Media, Entertainment & Streaming|t|558
ft.com|News & Publishing|t|562
wired.com|News & Publishing|t|568
mediatek.com|Consumer Tech & Hardware|t|578
chinamobile.com|Telecom & Networking|t|579
time.com|News & Publishing|t|582
rakuten.co.jp|E-commerce & Retail|t|586
noaa.gov|Government & Public Sector|t|587
twc.com|Telecom & Networking|t|593
tripadvisor.com|Travel, Mobility & Automotive|t|597
supercell.com|Gaming|t|599
intercom.io|SaaS & Productivity|t|602
target.com|E-commerce & Retail|t|603
hotjar.com|Data, Databases & Analytics|t|605
jquery.com|Developer Tools & Platforms|t|606
dreamhost.com|Cloud, Hosting & Infrastructure|t|608
techcrunch.com|News & Publishing|t|611
digitalocean.com|Cloud, Hosting & Infrastructure|t|612
optimizely.com|Data, Databases & Analytics|t|620
box.com|SaaS & Productivity|t|631
ikea.com|E-commerce & Retail|t|632
meta.com|Social, Communication & Messaging|t|639
loc.gov|Government & Public Sector|t|640
usatoday.com|News & Publishing|t|642
verisign.com|Cybersecurity & Identity|t|645
berkeley.edu|Education|t|649
fontawesome.com|Developer Tools & Platforms|t|652
supabase.co|Data, Databases & Analytics|t|655
hicloud.com|Cloud, Hosting & Infrastructure|t|660
globalsign.com|Cybersecurity & Identity|t|665
primevideo.com|Media, Entertainment & Streaming|t|666
rfc-editor.org|Developer Tools & Platforms|t|667
amazon.in|E-commerce & Retail|t|668
sentinelone.net|Cybersecurity & Identity|t|669
fda.gov|Healthcare & Life Sciences|t|671
cambridge.org|Education|t|672
redhat.com|Developer Tools & Platforms|t|675
uber.com|Travel, Mobility & Automotive|t|679
kick.com|Media, Entertainment & Streaming|t|682
surveymonkey.com|Marketing, Ads & Growth|t|683
spectrum.com|Telecom & Networking|t|694
bandcamp.com|Media, Entertainment & Streaming|t|695
itch.io|Gaming|t|697
deepseek.com|AI & Machine Learning|t|700
bugsnag.com|Data, Databases & Analytics|t|705
binance.com|Fintech & Payments|t|706
airbnb.com|Travel, Mobility & Automotive|t|707
asus.com|Consumer Tech & Hardware|t|713
zoho.com|SaaS & Productivity|t|723
python.org|Developer Tools & Platforms|t|726
newrelic.com|Data, Databases & Analytics|t|730
auth0.com|Cybersecurity & Identity|t|741
homedepot.com|E-commerce & Retail|t|747
bestbuy.com|E-commerce & Retail|t|755
ovh.net|Cloud, Hosting & Infrastructure|t|758
apnews.com|News & Publishing|t|759
service-now.com|SaaS & Productivity|t|762
mailchimp.com|Marketing, Ads & Growth|t|763
linode.com|Cloud, Hosting & Infrastructure|t|765
cnet.com|News & Publishing|t|767
statuspage.io|Developer Tools & Platforms|t|768
marriott.com|Travel, Mobility & Automotive|t|773
viber.com|Social, Communication & Messaging|t|774
lenovo.com|Consumer Tech & Hardware|t|775
nintendo.com|Gaming|t|779
instructure.com|Education|t|794
recaptcha.net|Cybersecurity & Identity|t|799
pendo.io|Data, Databases & Analytics|t|808
disneyplus.com|Media, Entertainment & Streaming|t|814
mixpanel.com|Data, Databases & Analytics|t|818
usps.com|Government & Public Sector|t|835
theverge.com|News & Publishing|t|840
readthedocs.io|Developer Tools & Platforms|t|854
flipkart.com|E-commerce & Retail|t|865
agoda.com|Travel, Mobility & Automotive|t|870
bankofamerica.com|Fintech & Payments|t|872
figma.com|Developer Tools & Platforms|t|880
lg.com|Consumer Tech & Hardware|t|898
coupang.com|E-commerce & Retail|t|902
paramountplus.com|Media, Entertainment & Streaming|t|904
princeton.edu|Education|t|909
docker.io|Developer Tools & Platforms|t|911
latimes.com|News & Publishing|t|912
jetbrains.com|Developer Tools & Platforms|t|914
state.gov|Government & Public Sector|t|924
character.ai|AI & Machine Learning|t|925
mayoclinic.org|Healthcare & Life Sciences|t|930
twilio.com|Marketing, Ads & Growth|t|943
lowes.com|E-commerce & Retail|t|949
max.com|Media, Entertainment & Streaming|t|958
hilton.com|Travel, Mobility & Automotive|t|965
jd.com|E-commerce & Retail|t|971
blizzard.com|Gaming|t|972
perplexity.ai|AI & Machine Learning|t|977
huggingface.co|AI & Machine Learning|t|983
costco.com|E-commerce & Retail|t|986
pandora.com|Media, Entertainment & Streaming|t|990
intercom.com|SaaS & Productivity|t|1002
t-mobile.com|Telecom & Networking|t|1008
whitehouse.gov|Government & Public Sector|t|1015
wise.com|Fintech & Payments|t|1016
ox.ac.uk|Education|t|1030
letterboxd.com|Media, Entertainment & Streaming|t|1035
ovhcloud.com|Cloud, Hosting & Infrastructure|t|1048
moneycontrol.com|Fintech & Payments|t|1051
theatlantic.com|News & Publishing|t|1057
healthline.com|Healthcare & Life Sciences|t|1061
split.io|Data, Databases & Analytics|t|1062
posthog.com|Data, Databases & Analytics|t|1064
nypost.com|News & Publishing|t|1070
webmd.com|Healthcare & Life Sciences|t|1094
amd.com|Consumer Tech & Hardware|t|1095
yale.edu|Education|t|1103
tesla.com|Travel, Mobility & Automotive|t|1105
letsencrypt.org|Cybersecurity & Identity|t|1130
postgresql.org|Data, Databases & Analytics|t|1133
vivo.com|Consumer Tech & Hardware|t|1138
myntra.com|E-commerce & Retail|t|1169
fortune.com|News & Publishing|t|1171
indiamart.com|E-commerce & Retail|t|1190
stackexchange.com|Developer Tools & Platforms|t|1203
cloud.com|Cloud, Hosting & Infrastructure|t|1205
meesho.com|E-commerce & Retail|t|1220
kernel.org|Developer Tools & Platforms|t|1224
makemytrip.com|Travel, Mobility & Automotive|t|1236
coursera.org|Education|t|1250
att.com|Telecom & Networking|t|1254
kakao.com|Social, Communication & Messaging|t|1262
riotgames.com|Gaming|t|1287
naukri.com|Education|t|1294
irs.gov|Government & Public Sector|t|1306
economist.com|News & Publishing|t|1332
gst.gov.in|Government & Public Sector|t|1352
bookmyshow.com|Media, Entertainment & Streaming|t|1374
coinbase.com|Fintech & Payments|t|1390
capitalone.com|Fintech & Payments|t|1408
mercadolibre.com|E-commerce & Retail|t|1409
uidai.gov.in|Government & Public Sector|t|1459
epfindia.gov.in|Government & Public Sector|t|1505
1mg.com|Healthcare & Life Sciences|t|1519
goodreturns.in|Fintech & Payments|t|1522
aajtak.in|News & Publishing|t|1526
cam.ac.uk|Education|t|1528
redbus.in|Travel, Mobility & Automotive|t|1538
indianrail.gov.in|Government & Public Sector|t|1540
screener.in|Fintech & Payments|t|1575
shopsy.in|E-commerce & Retail|t|1630
ndtv.com|News & Publishing|t|1655
threads.net|Social, Communication & Messaging|t|1785
qcloud.com|Cloud, Hosting & Infrastructure|t|1787
newsweek.com|News & Publishing|t|1800
bitdefender.com|Cybersecurity & Identity|t|1803
rapid7.com|Cybersecurity & Identity|t|1805
akamai.com|Cloud, Hosting & Infrastructure|t|1815
deezer.com|Media, Entertainment & Streaming|t|1827
arstechnica.com|News & Publishing|t|1846
newyorker.com|News & Publishing|t|1852
hulu.com|Media, Entertainment & Streaming|t|1858
snowflake.com|Data, Databases & Analytics|t|1861
cmu.edu|Education|t|1865
zdnet.com|News & Publishing|t|1882
peacocktv.com|Media, Entertainment & Streaming|t|1892
ticketmaster.com|Media, Entertainment & Streaming|t|1904
elastic.co|Data, Databases & Analytics|t|1918
hetzner.com|Cloud, Hosting & Infrastructure|t|1921
norton.com|Cybersecurity & Identity|t|1931
kraken.com|Fintech & Payments|t|1935
segment.io|Data, Databases & Analytics|t|1937
udemy.com|Education|t|1961
1password.com|Cybersecurity & Identity|t|1962
crowdstrike.com|Cybersecurity & Identity|t|1973
broadcom.com|Consumer Tech & Hardware|t|1985
wechat.com|Social, Communication & Messaging|t|1988
mongodb.com|Data, Databases & Analytics|t|1992
npmjs.com|Developer Tools & Platforms|t|1993
fastcompany.com|News & Publishing|t|2009
customer.io|Marketing, Ads & Growth|t|2023
sony.com|Consumer Tech & Hardware|t|2025
segment.com|Data, Databases & Analytics|t|2032
bitbucket.org|Developer Tools & Platforms|t|2038
sap.com|SaaS & Productivity|t|2074
squareup.com|Fintech & Payments|t|2079
notion.so|SaaS & Productivity|t|2093
engadget.com|News & Publishing|t|2099
ahrefs.com|Marketing, Ads & Growth|t|2110
nodejs.org|Developer Tools & Platforms|t|2115
railway.app|Cloud, Hosting & Infrastructure|t|2121
verizon.com|Telecom & Networking|t|2130
roche.com|Healthcare & Life Sciences|t|2135
semrush.com|Marketing, Ads & Growth|t|2143
ycombinator.com|Developer Tools & Platforms|t|2147
unity.com|Gaming|t|2150
adp.com|SaaS & Productivity|t|2157
americanexpress.com|Fintech & Payments|t|2166
messenger.com|Social, Communication & Messaging|t|2175
web.dev|Developer Tools & Platforms|t|2176
asana.com|SaaS & Productivity|t|2185
hbomax.com|Media, Entertainment & Streaming|t|2188
ihg.com|Travel, Mobility & Automotive|t|2198
signal.org|Social, Communication & Messaging|t|2213
mastercard.com|Fintech & Payments|t|2223
constantcontact.com|Marketing, Ads & Growth|t|2225
bunny.net|Cloud, Hosting & Infrastructure|t|2249
grafana.com|Data, Databases & Analytics|t|2250
doordash.com|Food, Grocery & Delivery|t|2253
hpe.com|Consumer Tech & Hardware|t|2254
xbox.com|Gaming|t|2262
metamask.io|Fintech & Payments|t|2263
axios.com|News & Publishing|t|2272
klarna.com|Fintech & Payments|t|2300
khanacademy.org|Education|t|2302
wpengine.com|Cloud, Hosting & Infrastructure|t|2305
politico.com|News & Publishing|t|2307
lastpass.com|Cybersecurity & Identity|t|2327
schwab.com|Fintech & Payments|t|2331
pypi.org|Developer Tools & Platforms|t|2338
cursor.com|AI & Machine Learning|t|2348
expedia.com|Travel, Mobility & Automotive|t|2356
cpanel.com|Cloud, Hosting & Infrastructure|t|2378
groww.in|Fintech & Payments|t|2410
inc.com|News & Publishing|t|2413
crunchyroll.com|Media, Entertainment & Streaming|t|2418
affirm.com|Fintech & Payments|t|2440
audible.com|Media, Entertainment & Streaming|t|2455
ford.com|Travel, Mobility & Automotive|t|2465
tenable.com|Cybersecurity & Identity|t|2467
okx.com|Fintech & Payments|t|2483
starbucks.com|Food, Grocery & Delivery|t|2490
instacart.com|Food, Grocery & Delivery|t|2492
zscaler.com|Cybersecurity & Identity|t|2500
fidelity.com|Fintech & Payments|t|2521
canonical.com|Developer Tools & Platforms|t|2531
githubcopilot.com|AI & Machine Learning|t|2543
vanguard.com|Fintech & Payments|t|2552
databricks.com|Data, Databases & Analytics|t|2558
powerbi.com|Data, Databases & Analytics|t|2579
wayfair.com|E-commerce & Retail|t|2583
evernote.com|SaaS & Productivity|t|2585
hyatt.com|Travel, Mobility & Automotive|t|2592
mastodon.social|Social, Communication & Messaging|t|2600
tmall.com|E-commerce & Retail|t|2614
digilocker.gov.in|Government & Public Sector|t|2627
pw.live|Education|t|2631
malwarebytes.com|Cybersecurity & Identity|t|2666
medlineplus.gov|Healthcare & Life Sciences|t|2689
webflow.com|Developer Tools & Platforms|t|2701
phantom.app|Fintech & Payments|t|2702
robinhood.com|Fintech & Payments|t|2706
rockstargames.com|Gaming|t|2728
accor.com|Travel, Mobility & Automotive|t|2775
tidal.com|Media, Entertainment & Streaming|t|2776
hindustantimes.com|News & Publishing|t|2800
ryanair.com|Travel, Mobility & Automotive|t|2822
redis.io|Data, Databases & Analytics|t|2828
airtable.com|SaaS & Productivity|t|2829
clickup.com|SaaS & Productivity|t|2843
pinduoduo.com|E-commerce & Retail|t|2859
indianexpress.com|News & Publishing|t|2863
minecraft.net|Gaming|t|2895
go.dev|Developer Tools & Platforms|t|2907
vercel.com|Cloud, Hosting & Infrastructure|t|2918
visa.com|Fintech & Payments|t|2936
venturebeat.com|News & Publishing|t|2947
ubisoft.com|Gaming|t|2985
lovable.app|AI & Machine Learning|t|2994
tableau.com|Data, Databases & Analytics|t|2996
mojang.com|Gaming|t|3000
freshdesk.com|SaaS & Productivity|t|3007
thehindu.com|News & Publishing|t|3016
rottentomatoes.com|Media, Entertainment & Streaming|t|3024
ubereats.com|Food, Grocery & Delivery|t|3025
fortinet.com|Cybersecurity & Identity|t|3033
unrealengine.com|Gaming|t|3036
caltech.edu|Education|t|3041
snapcraft.io|Developer Tools & Platforms|t|3057
nokia.com|Consumer Tech & Hardware|t|3111
wellsfargo.com|Fintech & Payments|t|3113
crunchbase.com|Data, Databases & Analytics|t|3185
docusign.com|SaaS & Productivity|t|3194
usa.gov|Government & Public Sector|t|3199
glassdoor.com|Education|t|3205
elevenlabs.io|AI & Machine Learning|t|3210
delta.com|Travel, Mobility & Automotive|t|3234
fullstory.com|Data, Databases & Analytics|t|3238
monday.com|SaaS & Productivity|t|3241
iterable.com|Marketing, Ads & Growth|t|3251
vrbo.com|Travel, Mobility & Automotive|t|3259
chase.com|Fintech & Payments|t|3289
clerk.com|Cybersecurity & Identity|t|3297
walgreens.com|Healthcare & Life Sciences|t|3302
gog.com|Gaming|t|3320
aa.com|Travel, Mobility & Automotive|t|3331
moz.com|Marketing, Ads & Growth|t|3360
postman.com|Developer Tools & Platforms|t|3367
theregister.com|News & Publishing|t|3402
bybit.com|Fintech & Payments|t|3422
mcdonalds.com|Food, Grocery & Delivery|t|3436
spacex.com|Travel, Mobility & Automotive|t|3441
jio.com|Telecom & Networking|t|3471
toyota.com|Travel, Mobility & Automotive|t|3479
granola.ai|AI & Machine Learning|t|3481
hootsuite.com|Marketing, Ads & Growth|t|3507
adyen.com|Fintech & Payments|t|3511
smartsheet.com|SaaS & Productivity|t|3556
bitwarden.com|Cybersecurity & Identity|t|3573
gitbook.io|Developer Tools & Platforms|t|3574
united.com|Travel, Mobility & Automotive|t|3620
lovable.dev|AI & Machine Learning|t|3635
bt.com|Telecom & Networking|t|3636
hotels.com|Travel, Mobility & Automotive|t|3663
qualcomm.com|Consumer Tech & Hardware|t|3693
activision.com|Gaming|t|3713
gatech.edu|Education|t|3718
avg.com|Cybersecurity & Identity|t|3730
netlify.com|Cloud, Hosting & Infrastructure|t|3765
razorpay.com|Fintech & Payments|t|3772
x.ai|AI & Machine Learning|t|3776
dev.to|Developer Tools & Platforms|t|3785
openrouter.ai|AI & Machine Learning|t|3798
telefonica.com|Telecom & Networking|t|3826
citi.com|Fintech & Payments|t|3844
edx.org|Education|t|3857
msi.com|Consumer Tech & Hardware|t|3863
coca-cola.com|Food, Grocery & Delivery|t|3874
replit.com|AI & Machine Learning|t|3889
indiatoday.in|News & Publishing|t|3896
venmo.com|Fintech & Payments|t|3906
gamma.app|AI & Machine Learning|t|3923
neon.tech|Data, Databases & Analytics|t|3938
similarweb.com|Marketing, Ads & Growth|t|3968
cvs.com|Healthcare & Life Sciences|t|3973
thenextweb.com|News & Publishing|t|3995
mercedes-benz.com|Travel, Mobility & Automotive|t|4030
economictimes.com|Fintech & Payments|t|4057
southwest.com|Travel, Mobility & Automotive|t|4076
hotstar.com|Media, Entertainment & Streaming|t|4078
news18.com|News & Publishing|t|4098
etrade.com|Fintech & Payments|t|4099
propublica.org|News & Publishing|t|4132
gm.com|Travel, Mobility & Automotive|t|4136
sproutsocial.com|Marketing, Ads & Growth|t|4164
britishairways.com|Travel, Mobility & Automotive|t|4173
growthbook.io|Data, Databases & Analytics|t|4183
higgsfield.ai|AI & Machine Learning|t|4203
buffer.com|Marketing, Ads & Growth|t|4273
creditkarma.com|Fintech & Payments|t|4287
opencode.ai|AI & Machine Learning|t|4310
livemint.com|News & Publishing|t|4314
plausible.io|Data, Databases & Analytics|t|4317
hyundai.com|Travel, Mobility & Automotive|t|4321
easyjet.com|Travel, Mobility & Automotive|t|4327
supabase.com|Data, Databases & Analytics|t|4336
codepen.io|Developer Tools & Platforms|t|4341
gohugo.io|Developer Tools & Platforms|t|4433
eclipse.org|Developer Tools & Platforms|t|4446
producthunt.com|Developer Tools & Platforms|t|4473
kia.com|Travel, Mobility & Automotive|t|4487
opensea.io|Fintech & Payments|t|4495
hashicorp.com|Developer Tools & Platforms|t|4530
freshworks.com|SaaS & Productivity|t|4581
kaggle.com|Data, Databases & Analytics|t|4600
qualys.com|Cybersecurity & Identity|t|4629
greenhouse.io|SaaS & Productivity|t|4654
crypto.com|Fintech & Payments|t|4685
midjourney.com|AI & Machine Learning|t|4695
lilly.com|Healthcare & Life Sciences|t|4730
oppo.com|Consumer Tech & Hardware|t|4767
kubernetes.io|Developer Tools & Platforms|t|4838
jal.co.jp|Travel, Mobility & Automotive|t|4860
dominos.com|Food, Grocery & Delivery|t|4928
zomato.com|Food, Grocery & Delivery|t|4943
lufthansa.com|Travel, Mobility & Automotive|t|4945
framer.com|Developer Tools & Platforms|t|4962
marketo.com|Marketing, Ads & Growth|t|5015
realme.com|Consumer Tech & Hardware|t|5062
blinkit.com|Food, Grocery & Delivery|t|5086
revolut.com|Fintech & Payments|t|5095
byd.com|Travel, Mobility & Automotive|t|5098
dashlane.com|Cybersecurity & Identity|t|5189
emirates.com|Travel, Mobility & Automotive|t|5235
tailwindcss.com|Developer Tools & Platforms|t|5269
jpmorgan.com|Fintech & Payments|t|5301
n8n.io|AI & Machine Learning|t|5349
lyft.com|Travel, Mobility & Automotive|t|5390
airtel.in|Telecom & Networking|t|5413
monster.com|Education|t|5419
runwayml.com|AI & Machine Learning|t|5420
vuejs.org|Developer Tools & Platforms|t|5453
ana.co.jp|Travel, Mobility & Automotive|t|5497
priceline.com|Travel, Mobility & Automotive|t|5505
meta.ai|AI & Machine Learning|t|5508
kayak.com|Travel, Mobility & Automotive|t|5523
heroku.com|Cloud, Hosting & Infrastructure|t|5665
sendgrid.com|Marketing, Ads & Growth|t|5669
rivian.com|Travel, Mobility & Automotive|t|5694
zee5.com|Media, Entertainment & Streaming|t|5707
acer.com|Consumer Tech & Hardware|t|5711
mistral.ai|AI & Machine Learning|t|5740
vultr.com|Cloud, Hosting & Infrastructure|t|5793
expo.dev|Developer Tools & Platforms|t|5822
workday.com|SaaS & Productivity|t|5825
kucoin.com|Fintech & Payments|t|5842
sonyliv.com|Media, Entertainment & Streaming|t|5843
stubhub.com|Media, Entertainment & Streaming|t|5900
honda.com|Travel, Mobility & Automotive|t|5913
ziprecruiter.com|Education|t|5929
coda.io|SaaS & Productivity|t|5985
afterpay.com|Fintech & Payments|t|6011
goldmansachs.com|Fintech & Payments|t|6030
codecademy.com|Developer Tools & Platforms|t|6092
kiro.dev|AI & Machine Learning|t|6093
blackrock.com|Fintech & Payments|t|6122
rust-lang.org|Developer Tools & Platforms|t|6131
motorola.com|Consumer Tech & Hardware|t|6133
basecamp.com|SaaS & Productivity|t|6134
z.ai|AI & Machine Learning|t|6243
statsig.com|Data, Databases & Analytics|t|6246
zepto.co.in|Food, Grocery & Delivery|t|6254
servicenow.com|SaaS & Productivity|t|6255
orange.com|Telecom & Networking|t|6271
ajio.com|E-commerce & Retail|t|6281
morganstanley.com|Fintech & Payments|t|6296
incometax.gov.in|Government & Public Sector|t|6305
goindigo.in|Travel, Mobility & Automotive|t|6374
bamboohr.com|SaaS & Productivity|t|6436
byjus.com|Education|t|6519
qwen.ai|AI & Machine Learning|t|6540
freecodecamp.org|Developer Tools & Platforms|t|6571
goibibo.com|Travel, Mobility & Automotive|t|6583
splunk.com|Data, Databases & Analytics|t|6586
jnj.com|Healthcare & Life Sciences|t|6622
practo.com|Healthcare & Life Sciences|t|6633
otter.ai|AI & Machine Learning|t|6680
irctc.co.in|Travel, Mobility & Automotive|t|6688
swiggy.com|Food, Grocery & Delivery|t|6798
jetbrains.ai|AI & Machine Learning|t|6880
qatarairways.com|Travel, Mobility & Automotive|t|6937
ixigo.com|Travel, Mobility & Automotive|t|7037
bigbasket.com|Food, Grocery & Delivery|t|7084
vodafone.com|Telecom & Networking|t|7113
pfizer.com|Healthcare & Life Sciences|t|7124
nestle.com|Food, Grocery & Delivery|t|7125
crates.io|Developer Tools & Platforms|t|7173
lever.co|SaaS & Productivity|t|7214
grubhub.com|Food, Grocery & Delivery|t|7222
navi.com|Fintech & Payments|t|7281
linuxfoundation.org|Developer Tools & Platforms|t|7332
react.dev|Developer Tools & Platforms|t|7384
vedantu.com|Education|t|7421
angelone.in|Fintech & Payments|t|7431
npci.org.in|Fintech & Payments|t|7506
looker.com|Data, Databases & Analytics|t|7613
linear.app|Developer Tools & Platforms|t|7646
telekom.com|Telecom & Networking|t|7647
cash.app|Fintech & Payments|t|7662
plaid.com|Fintech & Payments|t|7719
arm.com|Consumer Tech & Hardware|t|7875
krisp.ai|AI & Machine Learning|t|7892
icicidirect.com|Fintech & Payments|t|7969
croma.com|E-commerce & Retail|t|7995
alibabacloud.com|Cloud, Hosting & Infrastructure|t|8014
singaporeair.com|Travel, Mobility & Automotive|t|8024
phonepe.com|Fintech & Payments|t|8030
canvaslms.com|Education|t|8049
civitai.com|AI & Machine Learning|t|8072
humblebundle.com|Gaming|t|8097
nykaafashion.com|E-commerce & Retail|t|8229
paytm.com|Fintech & Payments|t|8287
jenkins.io|Developer Tools & Platforms|t|8452
onlinesbi.sbi|Fintech & Payments|t|8505
openart.ai|AI & Machine Learning|t|8547
fastly.com|Cloud, Hosting & Infrastructure|t|8585
reliancedigital.in|E-commerce & Retail|t|8799
glean.com|AI & Machine Learning|t|8854
datacamp.com|Education|t|8857
seaart.ai|AI & Machine Learning|t|8904
alaskaair.com|Travel, Mobility & Automotive|t|9291
checkout.com|Fintech & Payments|t|9352
suno.ai|AI & Machine Learning|t|9399
browserstack.com|Developer Tools & Platforms|t|9661
codeium.com|AI & Machine Learning|t|9669
pg.com|Food, Grocery & Delivery|t|9997
mail.ru|Social, Communication & Messaging|t|24
dzen.ru|Social, Communication & Messaging|t|34
bing.com|Consumer Tech & Hardware|t|45
skype.com|SaaS & Productivity|t|57
icloud.com|Cloud, Hosting & Infrastructure|t|58
wordpress.org|SaaS & Productivity|t|65
yahoo.com|Consumer Tech & Hardware|t|72
opera.com|Consumer Tech & Hardware|t|80
baidu.com|Social, Communication & Messaging|t|88
workers.dev|Cloud, Hosting & Infrastructure|t|89
mozilla.org|Consumer Tech & Hardware|t|93
f5.com|Cloud, Hosting & Infrastructure|t|97
wordpress.com|SaaS & Productivity|t|99
t-online.de|Telecom & Networking|t|103
ui.com|Cloud, Hosting & Infrastructure|t|109
yandex.ru|Consumer Tech & Hardware|t|110
windows.com|Consumer Tech & Hardware|t|126
android.com|Developer Tools & Platforms|t|138
meraki.com|Cloud, Hosting & Infrastructure|t|154
pages.dev|Cloud, Hosting & Infrastructure|t|162
forter.com|Cybersecurity & Identity|t|173
flickr.com|Social, Communication & Messaging|t|180
doi.org|News & Publishing|t|190
brave.com|Consumer Tech & Hardware|t|194
mts.ru|Telecom & Networking|t|204
roku.com|Consumer Tech & Hardware|t|205
criteo.com|Marketing, Ads & Growth|t|214
sciencedirect.com|News & Publishing|t|220
cisco.com|Cloud, Hosting & Infrastructure|t|229
researchgate.net|News & Publishing|t|237
applovin.com|Marketing, Ads & Growth|t|251
linktr.ee|Social, Communication & Messaging|t|271
launchdarkly.com|Developer Tools & Platforms|t|272
nature.com|News & Publishing|t|287
ozon.ru|E-commerce & Retail|t|291
springer.com|News & Publishing|t|308
wiley.com|News & Publishing|t|311
espn.com|Media, Entertainment & Streaming|t|327
unisys.com|SaaS & Productivity|t|335
naver.com|Social, Communication & Messaging|t|347
branch.io|Marketing, Ads & Growth|t|352
bilibili.com|Media, Entertainment & Streaming|t|353
appsflyer.com|Marketing, Ads & Growth|t|355
ok.ru|Social, Communication & Messaging|t|356
tp-link.com|Consumer Tech & Hardware|t|362
netease.com|Consumer Tech & Hardware|t|367
weebly.com|SaaS & Productivity|t|374
wps.com|SaaS & Productivity|t|386
issuu.com|Media, Entertainment & Streaming|t|389
go.com|Media, Entertainment & Streaming|t|396
yandex.com|Consumer Tech & Hardware|t|409
duckduckgo.com|Consumer Tech & Hardware|t|416
aol.com|Consumer Tech & Hardware|t|417
calendly.com|Developer Tools & Platforms|t|419
taboola.com|Marketing, Ads & Growth|t|420
163.com|Consumer Tech & Hardware|t|421
unsplash.com|Developer Tools & Platforms|t|423
arxiv.org|Developer Tools & Platforms|t|437
openstreetmap.org|Developer Tools & Platforms|t|452
yahoo.co.jp|Consumer Tech & Hardware|t|456
pixabay.com|Developer Tools & Platforms|t|463
speedtest.net|Cloud, Hosting & Infrastructure|t|465
markmonitor.com|Cloud, Hosting & Infrastructure|t|468
force.com|SaaS & Productivity|t|471
sina.com.cn|Consumer Tech & Hardware|t|481
pubmatic.com|Marketing, Ads & Growth|t|485
selectel.ru|Cloud, Hosting & Infrastructure|t|492
quora.com|Social, Communication & Messaging|t|497
teamviewer.com|Cloud, Hosting & Infrastructure|t|502
blogger.com|Consumer Tech & Hardware|t|520
inmobi.com|Marketing, Ads & Growth|t|521
firefox.com|Consumer Tech & Hardware|t|531
mozilla.com|Consumer Tech & Hardware|t|535
tandfonline.com|News & Publishing|t|538
mega.co.nz|Cloud, Hosting & Infrastructure|t|539
fast.com|Cloud, Hosting & Infrastructure|t|546
oup.com|News & Publishing|t|548
behance.net|Developer Tools & Platforms|t|553
sohu.com|Consumer Tech & Hardware|t|557
timeweb.ru|Cloud, Hosting & Infrastructure|t|563
ca.gov|Government & Public Sector|t|564
goskope.com|Cybersecurity & Identity|t|566
dailymail.com|News & Publishing|t|571
deviantart.com|Social, Communication & Messaging|t|574
slideshare.net|SaaS & Productivity|t|575
squarespace.com|SaaS & Productivity|t|580
wix.com|SaaS & Productivity|t|594
ieee.org|News & Publishing|t|596
mdpi.com|News & Publishing|t|604
unesco.org|Government & Public Sector|t|609
ring.com|Consumer Tech & Hardware|t|616
onetrust.com|Cybersecurity & Identity|t|617
sagepub.com|News & Publishing|t|619
doubleverify.com|Marketing, Ads & Growth|t|622
iso.org|Government & Public Sector|t|626
avito.ru|E-commerce & Retail|t|634
merriam-webster.com|News & Publishing|t|635
telegraph.co.uk|News & Publishing|t|636
ups.com|Travel, Mobility & Automotive|t|638
service.gov.uk|Government & Public Sector|t|646
nike.com|E-commerce & Retail|t|653
jotform.com|Developer Tools & Platforms|t|656
tencent.com|Consumer Tech & Hardware|t|659
bitrix24.ru|SaaS & Productivity|t|661
elpais.com|News & Publishing|t|664
tubi.io|Media, Entertainment & Streaming|t|670
britannica.com|News & Publishing|t|673
beget.ru|Cloud, Hosting & Infrastructure|t|674
free.fr|Telecom & Networking|t|676
cbsnews.com|News & Publishing|t|680
spiegel.de|News & Publishing|t|681
shopee.com.br|E-commerce & Retail|t|685
lemonde.fr|News & Publishing|t|690
fb.com|Social, Communication & Messaging|t|692
outbrain.com|Marketing, Ads & Growth|t|696
deepl.com|AI & Machine Learning|t|702
cookielaw.org|Cybersecurity & Identity|t|711
wildberries.ru|E-commerce & Retail|t|724
craigslist.org|E-commerce & Retail|t|727
jamfcloud.com|Cybersecurity & Identity|t|728
anydesk.com|Cloud, Hosting & Infrastructure|t|735
mediafire.com|Cloud, Hosting & Infrastructure|t|740
wattpad.com|Media, Entertainment & Streaming|t|742
shopee.co.id|E-commerce & Retail|t|743
dailymail.co.uk|News & Publishing|t|749
bild.de|News & Publishing|t|750
independent.co.uk|News & Publishing|t|751
sberbank.ru|Fintech & Payments|t|753
cloudinary.com|Developer Tools & Platforms|t|756
agora.io|Developer Tools & Platforms|t|760
arcgis.com|SaaS & Productivity|t|766
nikkei.com|News & Publishing|t|769
welt.de|News & Publishing|t|777
zillow.com|Travel, Mobility & Automotive|t|783
mckinsey.com|SaaS & Productivity|t|790
moloco.com|Marketing, Ads & Growth|t|791
imgur.com|Social, Communication & Messaging|t|803
people.com|Media, Entertainment & Streaming|t|819
adjust.com|Marketing, Ads & Growth|t|823
deloitte.com|SaaS & Productivity|t|850
pexels.com|Developer Tools & Platforms|t|861
academia.edu|News & Publishing|t|864
worldbank.org|Government & Public Sector|t|868
qualtrics.com|SaaS & Productivity|t|903
corriere.it|News & Publishing|t|922
pbs.org|News & Publishing|t|929
youku.com|Media, Entertainment & Streaming|t|939
hm.com|E-commerce & Retail|t|951
odoo.com|SaaS & Productivity|t|952
sofascore.com|Media, Entertainment & Streaming|t|970
threema.ch|Social, Communication & Messaging|t|985
oecd.org|Government & Public Sector|t|988
quizlet.com|Education|t|995
xing.com|Social, Communication & Messaging|t|996
xiaohongshu.com|Social, Communication & Messaging|t|999
nationalgeographic.com|Media, Entertainment & Streaming|t|1004
nextcloud.com|Cloud, Hosting & Infrastructure|t|1010
flashscore.com|Media, Entertainment & Streaming|t|1038
garmin.com|Consumer Tech & Hardware|t|1055
redfin.com|Travel, Mobility & Automotive|t|1060
douyin.com|Social, Communication & Messaging|t|1065
ipinfo.io|Developer Tools & Platforms|t|1067
battle.net|Gaming|t|1085
canada.ca|Government & Public Sector|t|1102
typeform.com|Developer Tools & Platforms|t|1104
cbc.ca|News & Publishing|t|1108
plos.org|News & Publishing|t|1129
siemens.com|Consumer Tech & Hardware|t|1150
pluto.tv|Media, Entertainment & Streaming|t|1152
mlb.com|Media, Entertainment & Streaming|t|1184
rightmove.co.uk|Travel, Mobility & Automotive|t|1215
jstor.org|News & Publishing|t|1249
cricbuzz.com|Media, Entertainment & Streaming|t|1256
abc.net.au|News & Publishing|t|1258
polybuzz.ai|AI & Machine Learning|t|1267
aljazeera.com|News & Publishing|t|1297
zhihu.com|Social, Communication & Messaging|t|1308
daum.net|Social, Communication & Messaging|t|1310
sectigo.com|Cloud, Hosting & Infrastructure|t|1320
fedoraproject.org|Developer Tools & Platforms|t|1391
dw.com|News & Publishing|t|1403
cardekho.com|E-commerce & Retail|t|1452
eff.org|Cybersecurity & Identity|t|1488
fedex.com|Travel, Mobility & Automotive|t|1531
acm.org|News & Publishing|t|1569
dribbble.com|Developer Tools & Platforms|t|1641
trello.com|Developer Tools & Platforms|t|1768
trustarc.com|Cybersecurity & Identity|t|1799
vmware.com|Cloud, Hosting & Infrastructure|t|1823
investing.com|Fintech & Payments|t|1836
moodle.org|SaaS & Productivity|t|1844
w3schools.com|Developer Tools & Platforms|t|1849
bigcommerce.com|SaaS & Productivity|t|1860
dhl.com|Travel, Mobility & Automotive|t|1878
mapbox.com|Developer Tools & Platforms|t|1884
hostinger.com|Cloud, Hosting & Infrastructure|t|1890
marketwatch.com|Fintech & Payments|t|1903
ionos.de|Cloud, Hosting & Infrastructure|t|1924
git-scm.com|Developer Tools & Platforms|t|1932
clevelandclinic.org|Healthcare & Life Sciences|t|1941
vinted.com|E-commerce & Retail|t|1944
mega.nz|Cloud, Hosting & Infrastructure|t|1946
toasttab.com|SaaS & Productivity|t|1980
freebsd.org|Developer Tools & Platforms|t|1989
logitech.com|Consumer Tech & Hardware|t|1991
scopely.io|Gaming|t|2017
egnyte.com|SaaS & Productivity|t|2022
ssl.com|Cybersecurity & Identity|t|2041
ign.com|Gaming|t|2064
symantec.com|Cybersecurity & Identity|t|2114
island.io|Cybersecurity & Identity|t|2127
jumpcloud.com|Cloud, Hosting & Infrastructure|t|2134
elastic-cloud.com|Data, Databases & Analytics|t|2152
pwc.com|SaaS & Productivity|t|2191
nest.com|Consumer Tech & Hardware|t|2208
shodan.io|Developer Tools & Platforms|t|2212
bytedance.com|Consumer Tech & Hardware|t|2218
cookiebot.com|Cybersecurity & Identity|t|2280
miro.com|Developer Tools & Platforms|t|2297
onetrust.io|Cybersecurity & Identity|t|2309
hoyoverse.com|Gaming|t|2333
sardine.ai|Cybersecurity & Identity|t|2377
home-assistant.io|Developer Tools & Platforms|t|2382
ey.com|SaaS & Productivity|t|2420
scw.cloud|Cloud, Hosting & Infrastructure|t|2430
splunkcloud.com|Data, Databases & Analytics|t|2435
wetransfer.com|Cloud, Hosting & Infrastructure|t|2448
accenture.com|SaaS & Productivity|t|2546
rudderstack.com|Data, Databases & Analytics|t|2617
nexon.com|Gaming|t|2635
slashdot.org|Developer Tools & Platforms|t|2648
archlinux.org|Developer Tools & Platforms|t|2657
woocommerce.com|SaaS & Productivity|t|2785
loom.com|Developer Tools & Platforms|t|2796
npmjs.org|Developer Tools & Platforms|t|2805
kpmg.com|SaaS & Productivity|t|2817
zynga.com|Gaming|t|2830
alchemer.com|SaaS & Productivity|t|2832
centos.org|Developer Tools & Platforms|t|2849
prezi.com|SaaS & Productivity|t|2855
gamespot.com|Gaming|t|2869
zapier.com|AI & Machine Learning|t|2977
mathworks.com|SaaS & Productivity|t|2998
cloudflarestatus.com|Cloud, Hosting & Infrastructure|t|3077
backblaze.com|Cloud, Hosting & Infrastructure|t|3079
citrix.com|Cloud, Hosting & Infrastructure|t|3108
snowflakecomputing.com|Data, Databases & Analytics|t|3183
ably.io|Developer Tools & Platforms|t|3279
adidas.com|E-commerce & Retail|t|3358
zara.com|E-commerce & Retail|t|3380
uniqlo.com|E-commerce & Retail|t|3427
macys.com|E-commerce & Retail|t|3449
geeksforgeeks.org|Developer Tools & Platforms|t|3486
xero.com|SaaS & Productivity|t|3553
blackboard.com|SaaS & Productivity|t|3589
onenote.com|SaaS & Productivity|t|3591
clinicaltrials.gov|Healthcare & Life Sciences|t|3685
cribl.cloud|Data, Databases & Analytics|t|3687
gap.com|E-commerce & Retail|t|3734
epam.com|SaaS & Productivity|t|3738
tesco.com|Food, Grocery & Delivery|t|3773
hopkinsmedicine.org|Healthcare & Life Sciences|t|3790
mercari.com|E-commerce & Retail|t|3812
mariadb.org|Data, Databases & Analytics|t|3828
opsgenie.com|Cloud, Hosting & Infrastructure|t|3830
opensuse.org|Developer Tools & Platforms|t|3843
capitaloneshopping.com|Fintech & Payments|t|3884
poshmark.com|E-commerce & Retail|t|3914
zoho.eu|SaaS & Productivity|t|3916
business-standard.com|Fintech & Payments|t|3921
todoist.com|SaaS & Productivity|t|3931
kit.com|SaaS & Productivity|t|4020
ubs.com|Fintech & Payments|t|4035
db.com|Fintech & Payments|t|4118
mailerlite.com|SaaS & Productivity|t|4160
seekingalpha.com|Fintech & Payments|t|4174
ghost.org|SaaS & Productivity|t|4234
gitlab.io|Developer Tools & Platforms|t|4253
paylocity.com|SaaS & Productivity|t|4291
bcg.com|SaaS & Productivity|t|4323
sas.com|Data, Databases & Analytics|t|4388
leetcode.com|Developer Tools & Platforms|t|4412
readthedocs.org|Developer Tools & Platforms|t|4427
openoffice.org|SaaS & Productivity|t|4437
tally.so|Developer Tools & Platforms|t|4441
packagist.org|Developer Tools & Platforms|t|4460
sqlite.org|Data, Databases & Analytics|t|4476
cargurus.com|E-commerce & Retail|t|4500
libreoffice.org|SaaS & Productivity|t|4516
depop.com|E-commerce & Retail|t|4633
sephora.com|E-commerce & Retail|t|4648
obsidian.md|Developer Tools & Platforms|t|4829
capgemini.com|SaaS & Productivity|t|4846
westernunion.com|Fintech & Payments|t|4872
nordstrom.com|E-commerce & Retail|t|4892
wolfram.com|SaaS & Productivity|t|4904
bitrix24.com|SaaS & Productivity|t|4946
lululemon.com|E-commerce & Retail|t|4997
pcloud.com|Cloud, Hosting & Infrastructure|t|5002
verywellhealth.com|Healthcare & Life Sciences|t|5004
autotrader.com|E-commerce & Retail|t|5005
cars.com|E-commerce & Retail|t|5019
zappos.com|E-commerce & Retail|t|5051
remitly.com|Fintech & Payments|t|5172
codeforces.com|Developer Tools & Platforms|t|5213
ionos.com|Cloud, Hosting & Infrastructure|t|5245
overleaf.com|SaaS & Productivity|t|5259
louisvuitton.com|E-commerce & Retail|t|5296
tripo3d.ai|AI & Machine Learning|t|5352
sainsburys.co.uk|Food, Grocery & Delivery|t|5382
getcomposer.org|Developer Tools & Platforms|t|5495
ulta.com|E-commerce & Retail|t|5504
usbank.com|Fintech & Payments|t|5543
pythonhosted.org|Developer Tools & Platforms|t|5584
credit-agricole.fr|Fintech & Payments|t|5677
drift.com|SaaS & Productivity|t|5813
beehiiv.com|SaaS & Productivity|t|5844
smashingmagazine.com|Developer Tools & Platforms|t|5882
shopee.com|E-commerce & Retail|t|5969
appdynamics.com|Data, Databases & Analytics|t|5980
zoho.in|SaaS & Productivity|t|5988
td.com|Fintech & Payments|t|6053
puma.com|E-commerce & Retail|t|6108
esri.com|SaaS & Productivity|t|6151
cal.com|Developer Tools & Platforms|t|6412
techsmith.com|SaaS & Productivity|t|6418
goodrx.com|Healthcare & Life Sciences|t|6467
sofi.com|Fintech & Payments|t|6567
logmein.com|SaaS & Productivity|t|6570
freshservice.com|SaaS & Productivity|t|6775
make.com|SaaS & Productivity|t|6834
lazada.com|E-commerce & Retail|t|6933
chanel.com|E-commerce & Retail|t|6949
dior.com|E-commerce & Retail|t|7504
muse.ai|AI & Machine Learning|t|7562
carwale.com|E-commerce & Retail|t|7580
gitbook.com|Developer Tools & Platforms|t|7602
turboscribe.ai|AI & Machine Learning|t|7718
ericsson.com|Telecom & Networking|t|8093
gucci.com|E-commerce & Retail|t|8565
patagonia.com|E-commerce & Retail|t|9183
anyscale.com|AI & Machine Learning|n|
assemblyai.com|AI & Machine Learning|n|
bolt.new|AI & Machine Learning|n|
braintrust.dev|AI & Machine Learning|n|
browserbase.com|AI & Machine Learning|n|
cerebras.ai|AI & Machine Learning|n|
cognition.ai|AI & Machine Learning|n|
cohere.com|AI & Machine Learning|n|
confident-ai.com|AI & Machine Learning|n|
coreweave.com|AI & Machine Learning|n|
crewai.com|AI & Machine Learning|n|
daytona.io|AI & Machine Learning|n|
deepeval.com|AI & Machine Learning|n|
deepgram.com|AI & Machine Learning|n|
descript.com|AI & Machine Learning|n|
dify.ai|AI & Machine Learning|n|
e2b.dev|AI & Machine Learning|n|
fal.ai|AI & Machine Learning|n|
firecrawl.dev|AI & Machine Learning|n|
fireworks.ai|AI & Machine Learning|n|
groq.com|AI & Machine Learning|n|
helicone.ai|AI & Machine Learning|n|
heygen.com|AI & Machine Learning|n|
hume.ai|AI & Machine Learning|n|
ideogram.ai|AI & Machine Learning|n|
kagi.com|AI & Machine Learning|n|
krea.ai|AI & Machine Learning|n|
langchain.com|AI & Machine Learning|n|
langfuse.com|AI & Machine Learning|n|
langsmith.com|AI & Machine Learning|n|
leonardo.ai|AI & Machine Learning|n|
llamaindex.ai|AI & Machine Learning|n|
lumalabs.ai|AI & Machine Learning|n|
mem0.ai|AI & Machine Learning|n|
modal.com|AI & Machine Learning|n|
phind.com|AI & Machine Learning|n|
pika.art|AI & Machine Learning|n|
pinecone.io|AI & Machine Learning|n|
poe.com|AI & Machine Learning|n|
promptfoo.dev|AI & Machine Learning|n|
qdrant.tech|AI & Machine Learning|n|
replicate.com|AI & Machine Learning|n|
runpod.io|AI & Machine Learning|n|
scale.com|AI & Machine Learning|n|
sourcegraph.com|AI & Machine Learning|n|
stability.ai|AI & Machine Learning|n|
synthesia.io|AI & Machine Learning|n|
tabnine.com|AI & Machine Learning|n|
tavily.com|AI & Machine Learning|n|
together.ai|AI & Machine Learning|n|
v0.dev|AI & Machine Learning|n|
weaviate.io|AI & Machine Learning|n|
wandb.ai|AI & Machine Learning|n|
windsurf.com|AI & Machine Learning|n|
yellow.ai|AI & Machine Learning|n|
angular.dev|Developer Tools & Platforms|n|
astro.build|Developer Tools & Platforms|n|
biomejs.dev|Developer Tools & Platforms|n|
bun.sh|Developer Tools & Platforms|n|
circleci.com|Developer Tools & Platforms|n|
codesandbox.io|Developer Tools & Platforms|n|
convex.dev|Developer Tools & Platforms|n|
cypress.io|Developer Tools & Platforms|n|
deno.com|Developer Tools & Platforms|n|
docusaurus.io|Developer Tools & Platforms|n|
drizzle.team|Developer Tools & Platforms|n|
electronjs.org|Developer Tools & Platforms|n|
eslint.org|Developer Tools & Platforms|n|
flutter.dev|Developer Tools & Platforms|n|
gitpod.io|Developer Tools & Platforms|n|
graphql.org|Developer Tools & Platforms|n|
hashnode.com|Developer Tools & Platforms|n|
inngest.com|Developer Tools & Platforms|n|
lambdatest.com|Developer Tools & Platforms|n|
livekit.io|Developer Tools & Platforms|n|
mintlify.com|Developer Tools & Platforms|n|
nextjs.org|Developer Tools & Platforms|n|
nuxt.com|Developer Tools & Platforms|n|
playwright.dev|Developer Tools & Platforms|n|
pnpm.io|Developer Tools & Platforms|n|
prettier.io|Developer Tools & Platforms|n|
prisma.io|Developer Tools & Platforms|n|
radix-ui.com|Developer Tools & Platforms|n|
raycast.com|Developer Tools & Platforms|n|
reactnative.dev|Developer Tools & Platforms|n|
remix.run|Developer Tools & Platforms|n|
resend.com|Developer Tools & Platforms|n|
ruby-lang.org|Developer Tools & Platforms|n|
selenium.dev|Developer Tools & Platforms|n|
ui.shadcn.com|Developer Tools & Platforms|n|
stackblitz.com|Developer Tools & Platforms|n|
storybook.js.org|Developer Tools & Platforms|n|
strapi.io|Developer Tools & Platforms|n|
svelte.dev|Developer Tools & Platforms|n|
tanstack.com|Developer Tools & Platforms|n|
tauri.app|Developer Tools & Platforms|n|
temporal.io|Developer Tools & Platforms|n|
trigger.dev|Developer Tools & Platforms|n|
trpc.io|Developer Tools & Platforms|n|
turbo.build|Developer Tools & Platforms|n|
typescriptlang.org|Developer Tools & Platforms|n|
vitejs.dev|Developer Tools & Platforms|n|
vitest.dev|Developer Tools & Platforms|n|
warp.dev|Developer Tools & Platforms|n|
workos.com|Developer Tools & Platforms|n|
yarnpkg.com|Developer Tools & Platforms|n|
zed.dev|Developer Tools & Platforms|n|
appwrite.io|Cloud, Hosting & Infrastructure|n|
betterstack.com|Cloud, Hosting & Infrastructure|n|
checkly.com|Cloud, Hosting & Infrastructure|n|
coolify.io|Cloud, Hosting & Infrastructure|n|
dokploy.com|Cloud, Hosting & Infrastructure|n|
fly.io|Cloud, Hosting & Infrastructure|n|
localstack.cloud|Cloud, Hosting & Infrastructure|n|
min.io|Cloud, Hosting & Infrastructure|n|
northflank.com|Cloud, Hosting & Infrastructure|n|
pagerduty.com|Cloud, Hosting & Infrastructure|n|
pulumi.com|Cloud, Hosting & Infrastructure|n|
railway.com|Cloud, Hosting & Infrastructure|n|
render.com|Cloud, Hosting & Infrastructure|n|
sst.dev|Cloud, Hosting & Infrastructure|n|
terraform.io|Cloud, Hosting & Infrastructure|n|
airbyte.com|Data, Databases & Analytics|n|
algolia.com|Data, Databases & Analytics|n|
clickhouse.com|Data, Databases & Analytics|n|
cockroachlabs.com|Data, Databases & Analytics|n|
confluent.io|Data, Databases & Analytics|n|
getdbt.com|Data, Databases & Analytics|n|
fivetran.com|Data, Databases & Analytics|n|
hasura.io|Data, Databases & Analytics|n|
meilisearch.com|Data, Databases & Analytics|n|
metabase.com|Data, Databases & Analytics|n|
planetscale.com|Data, Databases & Analytics|n|
timescale.com|Data, Databases & Analytics|n|
tinybird.co|Data, Databases & Analytics|n|
turso.tech|Data, Databases & Analytics|n|
typesense.org|Data, Databases & Analytics|n|
umami.is|Data, Databases & Analytics|n|
upstash.com|Data, Databases & Analytics|n|
semgrep.dev|Cybersecurity & Identity|n|
sentinelone.com|Cybersecurity & Identity|n|
snyk.io|Cybersecurity & Identity|n|
socket.dev|Cybersecurity & Identity|n|
sonarqube.org|Cybersecurity & Identity|n|
stytch.com|Cybersecurity & Identity|n|
hcltech.com|SaaS & Productivity|n|
infosys.com|SaaS & Productivity|n|
shiprocket.in|SaaS & Productivity|n|
tcs.com|SaaS & Productivity|n|
techmahindra.com|SaaS & Productivity|n|
wipro.com|SaaS & Productivity|n|
sharechat.com|Social, Communication & Messaging|n|
boat-lifestyle.com|Consumer Tech & Hardware|n|
oneplus.com|Consumer Tech & Hardware|n|
jiomart.com|E-commerce & Retail|n|
lenskart.com|E-commerce & Retail|n|
nykaa.com|E-commerce & Retail|n|
tatacliq.com|E-commerce & Retail|n|
acko.com|Fintech & Payments|n|
axisbank.com|Fintech & Payments|n|
bharatpe.com|Fintech & Payments|n|
cashfree.com|Fintech & Payments|n|
chargebee.com|Fintech & Payments|n|
cleartax.in|Fintech & Payments|n|
cred.club|Fintech & Payments|n|
fi.money|Fintech & Payments|n|
hdfcbank.com|Fintech & Payments|n|
icicibank.com|Fintech & Payments|n|
instamojo.com|Fintech & Payments|n|
juspay.io|Fintech & Payments|n|
kotakbank.com|Fintech & Payments|n|
lemonsqueezy.com|Fintech & Payments|n|
mobikwik.com|Fintech & Payments|n|
paddle.com|Fintech & Payments|n|
payu.in|Fintech & Payments|n|
polar.sh|Fintech & Payments|n|
policybazaar.com|Fintech & Payments|n|
setu.co|Fintech & Payments|n|
smallcase.com|Fintech & Payments|n|
sbi.co.in|Fintech & Payments|n|
upstox.com|Fintech & Payments|n|
zerodha.com|Fintech & Payments|n|
jiocinema.com|Media, Entertainment & Streaming|n|
inc42.com|News & Publishing|n|
yourstory.com|News & Publishing|n|
airindia.com|Travel, Mobility & Automotive|n|
cleartrip.com|Travel, Mobility & Automotive|n|
olacabs.com|Travel, Mobility & Automotive|n|
urbancompany.com|Travel, Mobility & Automotive|n|
apna.co|Education|n|
internshala.com|Education|n|
scaler.com|Education|n|
unacademy.com|Education|n|
upgrad.com|Education|n|
wellfound.com|Education|n|
apollo247.com|Healthcare & Life Sciences|n|
netmeds.com|Healthcare & Life Sciences|n|
pharmeasy.in|Healthcare & Life Sciences|n|
dream11.com|Gaming|n|
myvi.in|Telecom & Networking|n|
`;

export const CURATED_LIST: readonly CuratedRow[] = RAW.trim()
  .split("\n")
  .map((line): CuratedRow => {
    const [domain, industry, g, rank] = line.split("|");
    return { domain, industry, group: g === "t" ? "top" : "notable", ...(rank ? { rank: Number(rank) } : {}) };
  });
