import { SHADOW_TAG } from "../edge-elements";
import type { EdgeCase, Outcome } from "../edges";

const edge = (
  name: string,
  html: string,
  expect: Record<string, Outcome>,
  why: string
): EdgeCase => ({ expect, html, name, why });

const GIF = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

const SR_ONLY =
  "position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0";

const LABEL_IN_NAME: EdgeCase[] = [
  edge(
    "trade signs in the visible words (kimboaustralia.com)",
    '<a id="a" href="#s" aria-label="Shop Kimbo Espresso Machines">Kimbo™ Espresso Machines</a><a id="b" href="#t" aria-label="Kimbo® pods">Kimbo pods</a><a id="c" href="#u" aria-label="Kimbo pods">Kimbo℠ pods ©</a><a id="d" href="#v" aria-label="Kimbo™ pods">Kimbo™ capsules</a><a id="e" href="#w" aria-label="Open atm list">Kimbo™ list</a><h3><a id="f" href="#x" aria-labelledby="f g" style="text-transform:uppercase">Kimbo™ Rolling Sharpener</a></h3><span id="g">Sale</span>',
    {
      "#a": "none",
      "#b": "none",
      "#c": "none",
      "#d": "certain",
      "#e": "certain",
      "#f": "none",
    },
    "nobody says the trade sign, so it may be missing on either side, other words may not"
  ),
  edge(
    "name joins the visible words",
    '<button id="a" aria-label="Login">Log in</button>',
    { "#a": "none" },
    "Login and Log in are the same word spelled two ways, speech input may still match"
  ),
  edge(
    "submit value replaced by aria-label",
    '<input id="a" type="submit" value="Submit order" aria-label="Send">',
    { "#a": "certain" },
    "WCAG 2.5.3: the visible value is the label and the name does not contain it"
  ),
  edge(
    "hidden submit values, which nobody reads",
    '<input id="a" type="submit" value="Submit" aria-label="Search" style="text-indent:-9999px"><input id="b" type="submit" value="Submit" aria-label="Search" style="font-size:0"><input id="c" type="submit" value="Submit" aria-label="Search" style="color:transparent"><input id="d" type="submit" value="Submit" aria-label="Search" style="position:absolute;width:1px;height:1px;padding:0;border:0;overflow:hidden"><input id="e" type="submit" value="Submit" aria-label="Search" style="position:absolute;left:-9999px"><input id="f" type="submit" value="Submit" aria-label="Search" style="box-sizing:border-box;padding:40px 0 0;width:40px;height:40px;overflow:hidden;border:0"><input id="g" type="submit" value="Submit" aria-label="Search" style="padding:0 0 0 40px;box-sizing:border-box;width:40px;height:40px;overflow:hidden;border:0"><input id="h" type="submit" value="Submit" aria-label="Search" style="width:40px;height:40px;line-height:200px;overflow:hidden;border:0">',
    {
      "#a": "none",
      "#b": "none",
      "#c": "none",
      "#d": "none",
      "#e": "none",
      "#f": "none",
      "#g": "none",
      "#h": "none",
    },
    "WCAG 2.5.3 is about words people see"
  ),
  edge(
    "links in a one pixel box, in a wrapper with no height and off the page",
    '<div style="position:absolute;width:1px;height:1px;overflow:hidden"><a id="a" href="#m" aria-label="Main">Skip ahead</a></div><div style="height:0"><a id="b" href="#n" aria-label="Main" style="position:absolute">Skip ahead</a></div><a id="c" href="#o" aria-label="Main" style="position:absolute;left:-9999px">Skip ahead</a>',
    { "#a": "none", "#b": "certain", "#c": "none" },
    "the first is hidden, the wrapper of the second does not clip, the third stands off the page"
  ),
  edge(
    "controls that show their current value or state",
    '<button id="a" aria-haspopup="listbox" aria-label="Select language">English</button><button id="b" aria-expanded="false" aria-label="Sort by">Newest first</button><button id="c" aria-pressed="true" aria-label="Email news">Enabled</button><button id="d" role="switch" aria-checked="true" aria-label="Email news">Enabled</button>',
    { "#a": "none", "#b": "none", "#c": "none", "#d": "none" },
    "the words are the value, not a label that identifies the control"
  ),
  edge(
    "the same words in another spelling",
    '<a id="a" href="#t" aria-label="Terms &amp; Conditions">Terms and Conditions</a><button id="b" aria-label="Çıkış">ÇIKIŞ</button><button id="c" aria-label="Fenster schließen">Schliessen</button><button id="d" aria-label="Cœur ouvert">Coeur</button><a id="e" href="#u" aria-label="Terms, Conditions">Terms and Conditions</a><a id="f" href="#v" aria-label="Ueber uns">Über uns</a><a id="g" href="#w" aria-label="Disney+ home">Disney Plus</a>',
    {
      "#a": "none",
      "#b": "none",
      "#c": "none",
      "#d": "none",
      "#e": "certain",
      "#f": "none",
      "#g": "none",
    },
    "an ampersand reads as and, and these letters have two spellings"
  ),
  edge(
    "button in a card with rounded corners cut by clip-path",
    '<div style="clip-path:inset(0 round 12px)"><button id="a" aria-label="Open the form">Contact sales</button></div><div style="clip-path:inset(50%)"><button id="b" aria-label="Open the form">Contact sales</button></div>',
    { "#a": "certain", "#b": "none" },
    "the first shape hides nothing, the second hides everything"
  ),
  edge(
    "words cut short with a dot (w3.org)",
    '<a id="a" href="#t" aria-label="Assistive Technology">Asst. Tech.</a><a id="b" href="#u" aria-label="Contact sales">Asst. Tech.</a><a id="c" href="#v" aria-label="Open the article">Read more.</a>',
    { "#a": "none", "#b": "certain", "#c": "certain" },
    "the first shortens the words of its name"
  ),
  edge(
    "one letter cut off by a hyphen or an apostrophe",
    '<a id="a" href="/m" aria-label="Mens running shoes">Men\'s Shoes</a><a id="b" href="/e" aria-label="Send an email to us now">Send e-mail now</a><button id="c" aria-label="Cannot sign in">Can’t sign in?</button>',
    { "#a": "none", "#b": "none", "#c": "none" },
    "the letter belongs to the word beside it, so it is no article"
  ),
  edge(
    "label with an article in it (trinityhealthmichigan.org)",
    '<a id="a" href="/s" aria-label="Search services">Find a Service</a><a id="b" href="/s" aria-label="Find services">Find a service</a><a id="c" href="/q" aria-label="Get quote">Get a quote</a><button id="d" aria-label="New document">N new page</button><button id="e" aria-label="Second option">Pick plan B</button><button id="f" aria-label="Bottle size">Big L bottle</button>',
    {
      "#a": "certain",
      "#b": "certain",
      "#c": "none",
      "#d": "none",
      "#e": "none",
      "#f": "none",
    },
    "one small letter between two words is an article, any other lone letter may be a key, a mark or a size"
  ),
  edge(
    "words set apart by a margin instead of a space",
    '<button id="a" aria-label="Sort by newest first">Sort<span style="margin-left:8px">newest</span></button><button id="b" aria-label="Sort by newest first"><span style="margin-right:8px">Sort</span>newest</button>',
    { "#a": "none", "#b": "none" },
    "both words are in the name"
  ),
  edge(
    "short word a style sheet sets in capitals",
    '<button id="a" style="text-transform:uppercase" aria-label="Change language">en</button><button id="b" style="text-transform:uppercase" aria-label="Purchase">Buy now</button><button id="c" aria-label="Change language"><span style="text-transform:uppercase">en</span></button>',
    { "#a": "none", "#b": "certain", "#c": "none" },
    "it looks like an abbreviation, as EN does"
  ),
  edge(
    "button that says only OK (epfl.ch)",
    '<button id="a" aria-label="dismiss cookie message">OK</button><button id="b" style="text-transform:uppercase" aria-label="Subscribe">Ok</button><button id="c" aria-label="OK, got it">OK</button><button id="d" aria-label="Change language">EN</button><button id="e" style="display:flex" aria-label="Subscribe"><span>OK</span></button><button id="f" style="display:flex" aria-label="Change language"><span>EN</span></button><button id="g" aria-label="Okay, close">OK</button><button id="h" aria-label="同意してOK">OK</button><button id="i" aria-label="クッキーの使用にOKする">OK</button><button id="j" aria-label="O.K., close">OK</button><button id="k" aria-label="ОК">OK</button><button id="l" aria-label="btnOK">OK</button><a id="m" href="/o" aria-label="Share on Odnoklassniki">OK</a><a id="n" href="/p" aria-label="Одноклассники">OK</a><a id="o" href="/q" aria-label="Directions to Tulsa in Oklahoma">Tulsa, OK</a><button id="p" aria-label="Look at the book">OK</button><button id="q" aria-label="btnOk">OK</button><button id="r" aria-label="O K">OK</button><button id="s" aria-label="ΟΚ">OK</button><button id="t" aria-label="Zamknij okno">OK</button><button id="u" aria-label="Oké, sluiten">OK</button><button id="v" aria-label="OKButton">OK</button><button id="w" aria-label="btnOkClose">OK</button><button id="x" aria-label="BOOK NOW">OK</button><button id="y" aria-label="Окей">OK</button>',
    {
      "#a": "certain",
      "#b": "certain",
      "#c": "none",
      "#d": "none",
      "#e": "certain",
      "#f": "none",
      "#g": "none",
      "#h": "none",
      "#i": "none",
      "#j": "none",
      "#k": "none",
      "#l": "none",
      "#m": "none",
      "#n": "none",
      "#o": "none",
      "#p": "certain",
      "#q": "none",
      "#r": "none",
      "#s": "none",
      "#t": "certain",
      "#u": "none",
      "#v": "none",
      "#w": "none",
      "#x": "certain",
      "#y": "none",
    },
    "wesco.fr too: OK is a word people say, not an abbreviation"
  ),
  edge(
    "label with an abbreviation and other words the name lacks",
    '<button id="a" aria-label="Poll Widget">SEBI reforms</button><a id="b" href="/s" aria-label="Learn more about the offer">SHOP NOW today</a><button id="c" aria-label="Frequently asked questions page">FAQ page</button><button id="d" aria-label="New York Times">NY Times</button>',
    { "#a": "certain", "#b": "certain", "#c": "none", "#d": "none" },
    "cnbctv18.com: the name may spell an abbreviation out, but it has to hold the other words"
  ),
  edge(
    "button that lays out its only words in a box (logi.com)",
    '<a id="a" href="/p" aria-label="Learn about the offer" style="display:inline-flex"><span>Shop now</span></a><button id="b" aria-label="Purchase"><span style="display:block;padding:0 8px">Buy now</span></button><a id="c" href="/q" aria-label="Shop now: keyboards" style="display:inline-flex"><span>Shop now</span></a><a id="d" href="/r" aria-label="Inbox" style="display:inline-flex"><span>Inbox</span><span>unread</span></a><button id="e" aria-label="Inbox" style="display:inline-flex"><span style="background:#b00">unread</span></button><button id="f" aria-label="Inbox" style="display:inline-flex"><span style="font-size:9px">unread</span></button>',
    {
      "#a": "certain",
      "#b": "certain",
      "#c": "none",
      "#d": "none",
      "#e": "review",
      "#f": "review",
    },
    "words alone in the control are its label, and words drawn like a badge may be a value"
  ),
  edge(
    "nnn.co.jp and kupat.co.il words the name says in another way or another language",
    '<a id="a" href="/v" aria-label="動画ニュース一覧">新着動画</a><button id="b" aria-label="book-tickets" style="width:200px">לרכישה</button><button id="c" aria-label="カートを見る">カート</button><button id="d" aria-label="חיפוש באתר">חיפוש</button><button id="e" aria-label="search">検索 3</button><button id="f" aria-label="search">한국어 검색</button><button id="g" aria-label="ค้นหาสินค้า">ค้นหา</button><button id="h" aria-label="חיפוש">קנייה</button><button id="i" aria-label="Search">検索</button><button id="j" aria-label="Search">검색</button><button id="k" aria-label="Search">ค้นหา</button><a id="l" href="/n" aria-label="記事を読む">来年四月から全国の小学校で新しい教科書を使った授業が始まります</a>',
    {
      "#a": "review",
      "#b": "review",
      "#c": "none",
      "#d": "none",
      "#e": "none",
      "#f": "review",
      "#g": "none",
      "#h": "certain",
      "#i": "review",
      "#j": "review",
      "#k": "review",
      "#l": "none",
    },
    "japanese, chinese, korean and thai don't always put a space between words, so only a name that holds none of the text as written gets a question, and a whole headline is content, not a label"
  ),
  edge(
    "nic.design button with its words and an arrow icon",
    '<a id="a" href="/p" aria-label="Visit Airbnb.design" style="display:inline-flex;gap:8px"><span>Visit Site</span><svg aria-hidden="true" width="16" height="16"></svg></a><a id="b" href="/p" aria-label="Visit Airbnb.design" style="display:inline-flex"><div style="display:flex;padding:8px"><span>Visit Site</span><svg aria-hidden="true" width="16" height="16"></svg></div></a><button id="c" aria-label="Visit site: Airbnb.design" style="display:inline-flex;gap:8px"><span>Visit Site</span><svg aria-hidden="true" width="16" height="16"></svg></button><button id="d" aria-label="Visit Airbnb.design" style="display:inline-flex;gap:8px"><span>Visit Site</span><span><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="16" height="16"></span></button>',
    { "#a": "certain", "#b": "certain", "#c": "none", "#d": "certain" },
    "words that open like the name are its label, whatever icon stands beside them"
  ),
  edge(
    "words beside an icon that may be a status or a value",
    '<button id="a" aria-label="Notifications" style="display:inline-flex;gap:8px"><svg aria-hidden="true" width="16" height="16"></svg><span>Fresh</span></button><button id="b" aria-label="Notifications, new" style="display:inline-flex;gap:8px"><svg aria-hidden="true" width="16" height="16"></svg><span>New messages</span></button><button id="c" aria-label="Choose date range" style="display:inline-flex;gap:8px"><svg aria-hidden="true" width="16" height="16"></svg><span>Last seven days</span></button><button id="d" aria-label="Shopping cart" style="display:inline-flex;gap:8px"><svg aria-hidden="true" width="16" height="16"></svg><span>Three items inside</span></button><button id="e" aria-label="New notifications" style="display:inline-flex;gap:8px"><svg aria-hidden="true" width="16" height="16"></svg><span>New messages</span></button>',
    {
      "#a": "review",
      "#b": "review",
      "#c": "review",
      "#d": "review",
      "#e": "review",
    },
    "the icon can be what the name describes, and a person can tell"
  ),
  edge(
    "fixpart.fr account link whose words are a paragraph beside an icon",
    '<div role="link" tabindex="0" id="a" aria-label="Compte" style="display:inline-flex;gap:8px"><svg aria-hidden="true" width="20" height="20"></svg><p style="margin:0">Connexion</p></div><a id="b" href="/p" aria-label="Compte" style="display:inline-flex;gap:8px"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="40" height="40"><span>Connexion</span></a><a id="c" href="/p" aria-label="Compte" style="display:inline-flex;gap:8px"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="41" height="41"><span>Connexion</span></a><a id="d" href="/p" aria-label="Compte" style="display:inline-flex;gap:8px"><span style="width:60px;height:60px;background:linear-gradient(#ddd,#eee)"></span><p style="margin:0">Connexion</p></a><a id="e" href="/p" aria-label="Compte" style="display:inline-flex;gap:8px"><h3 style="margin:0">Connexion</h3><p style="margin:0">Commandes</p></a><a id="f" href="/p" aria-label="Compte" style="display:inline-flex;position:relative"><p style="margin:0;position:absolute">Connexion</p>&nbsp;</a><a id="g" href="/p" aria-label="Compte" style="display:inline-flex;height:200px"><p style="margin:0">Connexion</p></a><a id="h" href="/p" aria-label="Connexion au compte" style="display:inline-flex"><p style="margin:0">Connexion</p></a><button id="i" aria-expanded="false" aria-label="Compte" style="display:inline-flex"><p style="margin:0">Connexion</p></button>',
    {
      "#a": "review",
      "#b": "review",
      "#c": "none",
      "#d": "none",
      "#e": "none",
      "#f": "none",
      "#g": "none",
      "#h": "none",
      "#i": "none",
    },
    "one line of words in a control with nothing bigger than an icon is likely its label"
  ),
  edge(
    "word that a font of its own draws as one glyph",
    '<button id="a" aria-label="Close" style="display:inline-flex;font-family:Arial"><i style="font:24px/1 serif;letter-spacing:-0.4em">cancel</i></button><button id="b" aria-label="Close" style="display:inline-flex;font-family:Arial"><i style="font:24px/1 serif">cancel</i></button>',
    { "#a": "none", "#b": "review" },
    "a word much narrower than its letters is an icon, not words people read"
  ),
  edge(
    "photo and icon links whose picture has no size before it loads",
    '<a id="a" href="/p" aria-label="Nike Air Max" style="display:inline-block"><img alt="" loading="lazy"><span style="display:block">Sold out</span></a><a id="b" href="/p" aria-label="Compte" style="display:inline-flex"><img alt="" loading="lazy" width="24" height="24"><span>Connexion</span></a><a id="c" href="/p" aria-label="Compte" style="display:inline-flex"><img alt="" loading="lazy" style="display:none"><span>Connexion</span></a>',
    { "#a": "none", "#b": "review", "#c": "certain" },
    "a photo makes the words a badge, so the check waits for its size"
  ),
  edge(
    "a badge in a card with a picture",
    '<a id="a" href="/p" aria-label="Nike Air Max 90" style="display:block;width:200px"><div><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="200" height="200" style="display:block"><span>Only two left</span></div></a><a id="b" href="/p" aria-label="Nike Air Max 90" style="display:block;width:200px"><div><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="200" height="200" style="display:block"><span>Nike Air Max 90</span><span>Only two left</span></div></a>',
    { "#a": "none", "#b": "none" },
    "the text can be a badge on the card, and the picture carries the label"
  ),
  edge(
    "status words over a product picture",
    '<a id="a" href="/p" aria-label="Nike Air Max" style="display:block;position:relative;width:200px;height:200px"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="200" height="200"><span style="position:absolute;top:8px;left:8px">Limited</span></a><a id="b" href="/q" aria-label="Nike Air Max" style="display:flex;width:200px;height:200px;background-image:linear-gradient(#ddd,#eee)"><span>Sold out</span></a><button id="c" aria-label="Notifications" style="display:inline-flex"><svg aria-hidden="true" width="16" height="16"></svg><span>Fresh</span></button><a id="d" href="/r" aria-label="Nike Air Max" style="display:block;position:relative;width:200px;height:200px"><span style="position:absolute;top:8px;left:8px">Limited</span></a>',
    { "#a": "none", "#b": "none", "#c": "review", "#d": "none" },
    "the picture is what names the control for people who see it"
  ),
  edge(
    "text the control draws in no color",
    '<button id="a" aria-label="Purchase" style="color:transparent">Buy now</button><button id="b" aria-label="Purchase" style="-webkit-text-fill-color:transparent">Buy now</button><button id="c" aria-label="Purchase" style="font-size:0">Buy now</button><button id="d" aria-label="Purchase">Buy now</button>',
    { "#a": "none", "#b": "none", "#c": "none", "#d": "certain" },
    "nobody sees the words, so nobody says them"
  ),
  edge(
    "accolade.com link named after what its icon hints at",
    '<a id="a" href="/login" target="_blank" aria-label="Opens in a new tab"><svg width="13" height="13" role="presentation"></svg> Member Login</a><a id="b" href="/login" aria-label="Member Login, opens in a new tab"><svg width="13" height="13" role="presentation"></svg> Member Login</a><a id="c" href="/login" aria-label="Opens in a new tab"><svg width="13" height="13"></svg> Member Login</a>',
    { "#a": "certain", "#b": "none", "#c": "certain" },
    "an icon draws no words, with or without a mark"
  ),
  edge(
    "devfolio.co footer link that hides its overflow, which does nothing on an inline box",
    '<p><a id="a" href="mailto:hello@example.com" aria-label="Copy email address" style="overflow:hidden">Contact us</a> <a id="b" href="mailto:hello@example.com" aria-label="Copy email address" style="display:inline-block;overflow:hidden;width:30px;white-space:nowrap">Contact us</a></p>',
    { "#a": "certain", "#b": "none" },
    "the words of an inline link stay on the page"
  ),
  edge(
    "privadovpn.com slider tabs with an unnamed graphic before the words",
    '<button id="a" aria-label="Slide 1"><svg role="img" width="24" height="24"></svg> Ad blocker</button><button id="b" aria-label="Slide 1"><svg role="img" aria-label="Slide 1" width="24" height="24"></svg> Ad blocker</button><button id="c" aria-label="Slide 1"><svg role="img" width="24" height="24"><title>Slide 1</title></svg> Ad blocker</button>',
    { "#a": "certain", "#b": "review", "#c": "review" },
    "a graphic without a name says nothing, a named one may be the label"
  ),
  edge(
    "husqvarna-motorcycles.com cookie notice link with a line break before its words",
    '<style>#a::before{content:"\\a ";white-space:pre}#b::before{content:"Open"}#c::after{content:"\\201c a"}</style><a id="a" href="/p" aria-label="More information, opens in a new tab">Cookie policy</a><a id="b" href="/p" aria-label="More information, opens in a new tab">Cookie policy</a><a id="c" href="/p" aria-label="More information, opens in a new tab">Cookie policy</a>',
    { "#a": "certain", "#b": "none", "#c": "none" },
    "the browser writes the line break as an escape, which is no letter"
  ),
  edge(
    "applitools.com link that is a whole sentence",
    '<p><a id="a" href="/p" aria-label="More information about your privacy">Please read our cookie policy for a more detailed description.</a> <a id="b" href="/p" aria-label="Privacy: please read our cookie policy for a more detailed description">Please read our cookie policy for a more detailed description.</a> <a id="c" href="/p" aria-label="More information about your privacy" style="display:block">Please read our cookie policy for a more detailed description.</a> <a id="d" href="/p" aria-label="More information about your privacy"><span>Please read our cookie policy</span> <span>for a more detailed description.</span></a></p>',
    { "#a": "certain", "#b": "none", "#c": "none", "#d": "none" },
    "a link in a line of text is named by all of its words, a block may be a teaser"
  ),
  edge(
    "long link that says the name in other words, or shows only part of itself",
    '<p><a id="a" href="/p" aria-label="Please read our cookie policy for a more detailled description">Please read our cookie policy for a more detailed description.</a></p><p style="width:130px;height:24px;overflow:hidden"><a id="b" href="/p" aria-label="How the storm hit">How the storm hit the coast and what people did after it was over</a></p>',
    { "#a": "none", "#b": "none" },
    "one odd word in a sentence is a spelling, and a cut line shows fewer words than the text holds"
  ),
  edge(
    "long link in a card that cuts its text",
    '<div style="width:220px;height:24px;overflow:hidden"><p style="margin:0"><a id="a" href="/p" aria-label="How the storm hit">How the storm hit the coast and what people did after it was over</a></p></div><div style="width:220px;overflow:hidden"><p style="margin:0"><a id="b" href="/p" aria-label="Weather report">How the storm hit the coast and what people did after it was over</a></p></div>',
    { "#a": "none", "#b": "certain" },
    "a box further up can cut the lines too, and one that shows them all changes nothing"
  ),
  edge(
    "link that wraps at the bottom of an app shell whose page scrolls",
    '<div style="height:200px;overflow:hidden;display:flex"><div style="flex:1;overflow-y:auto"><div style="height:180px"></div><p style="margin:0;width:110px;font:16px/20px Arial"><a id="a" href="/p" aria-label="Learn about our offer">Compare pricing plans</a></p><div style="height:400px"></div></div></div><div style="height:200px;overflow:hidden;display:flex"><div style="flex:1;overflow-y:scroll"><div style="height:180px"></div><p style="margin:0;width:110px;font:16px/20px Arial"><a id="b" href="/p" aria-label="Learn about our offer">Compare pricing plans</a></p><div style="height:400px"></div></div></div>',
    { "#a": "certain", "#b": "certain" },
    "scrolling shows the second line, so the shell does not cut the label"
  ),
  edge(
    "bold badge beside drawn bars",
    '<button id="a" aria-label="Open navigation"><span style="display:block;width:20px;height:2px;background:#222"></span><span style="font-weight:700">Beta</span></button>',
    { "#a": "review" },
    "bars drawn with a fill are an icon, so the words may be a badge"
  ),
  edge(
    "nbank.de button whose label has its own weight, beside a sign as on meteoweb.eu",
    '<button id="a" aria-label="Akzeptieren Sie alle cookies"><span style="font-weight:300;display:inline-flex">Alle Cookies auswählen</span></button><a id="b" href="/v" aria-label="Visualizza tutti i video"><span style="font-weight:700">Vedi tutti</span> <span style="color:rgb(0,0,255)">›</span></a><a id="c" href="/v" aria-label="Inbox"><span style="font-weight:700">Messages</span> <span style="color:rgb(0,0,255)">3</span></a>',
    { "#a": "certain", "#b": "certain", "#c": "none" },
    "the only words in a control are its label in any weight"
  ),
  edge(
    "scoutnetwork.io link with a contraction",
    '<a id="a" href="mailto:a@b.c" aria-label="Email ScoutNetwork partnerships">Let’s talk</a><a id="b" href="/t" aria-label="Let us talk">Let’s talk</a><a id="c" href="/j" aria-label="We are hiring now">We’re hiring now</a>',
    { "#a": "certain", "#b": "none", "#c": "none" },
    "the words around the contraction decide, never its halves"
  ),
  edge(
    "cohere.ai button that sets its only words in larger type",
    '<style>.b{display:flex;width:fit-content;font-size:16px;padding:12px 24px}.b span{font-size:18px}.b::before{content:"";position:absolute;inset:0;background:linear-gradient(#ddd,#eee);opacity:0}.p{position:relative}.p::before{opacity:1;z-index:-1}</style><a id="a" class="b" href="/n" aria-label="Learn more about North Code"><span>Explore now</span></a><a id="b" class="b" href="/n" aria-label="North Code: explore now"><span>Explore now</span></a><a id="c" class="b" href="/n" aria-label="North Code"><span style="font-size:10px">Explore now</span></a><a id="d" class="b" href="/n" aria-label="North Code"><svg width="16" height="16"></svg><span>Explore now</span></a><a id="e" class="b p" href="/n" aria-label="North Code"><span>Explore now</span></a>',
    {
      "#a": "certain",
      "#b": "none",
      "#c": "review",
      "#d": "review",
      "#e": "review",
    },
    "larger words alone in a button are its label, a layer shown only on hover changes nothing, and small words may be a badge"
  ),
  edge(
    "bootform.com button that holds a code sample instead of a label",
    '<button id="a" aria-label="Generate a form">{your-uuid}</button><button id="b" aria-label="Copy the command">fetch https://example.com</button><button id="c" aria-label="Generate a form">Your uuid</button>',
    { "#a": "none", "#b": "none", "#c": "certain" },
    "nobody says code out loud to press a button"
  ),
  edge(
    "link with an arrow typed as an angle bracket beside its words",
    '<a id="a" href="/x" aria-label="Annual report">Read more &gt;</a><a id="b" href="/x" aria-label="Annual report">Learn more <span>&gt;&gt;</span></a><a id="c" href="/x" aria-label="Go home">&lt; Back</a><button id="d" aria-label="Generate a form"><span>&lt;</span><span>form</span><span>&gt;</span></button><button id="e" aria-label="Generate a form">total = price</button><a id="f" href="/x" aria-label="Annual report">&gt; Read more</a><a id="g" href="/x" aria-label="Annual report">-&gt; Read more</a><a id="h" href="/x" aria-label="Go home">&lt; Back &gt;</a><a id="i" href="/x" aria-label="Annual report">Read more &gt; &gt;</a><button id="j" aria-label="Copy the command">&lt;Button variant</button>',
    {
      "#a": "certain",
      "#b": "certain",
      "#c": "certain",
      "#d": "none",
      "#e": "none",
      "#f": "certain",
      "#g": "certain",
      "#h": "certain",
      "#i": "certain",
      "#j": "none",
    },
    "an arrow at one end of a label is no code"
  ),
  edge(
    "attekmi.com menu buttons all named Close, with an arrow after the word",
    `<style>.i{font:16px "Font Awesome 6 Free";display:inline-block;width:16px;height:16px}</style><button id="a" aria-label="Close">Solutions <span><svg width="100%" height="100%" style="display:block;width:8px;height:8px"></svg></span></button><a id="b" href="/demo" aria-label="open demo popup form">Enroll now<svg width="24" height="24"><path d="M4 4h16v16z"/></svg></a><span id="c" role="button" tabindex="0" aria-label="Learn about features">product <i class="i"></i></span><button id="d" aria-label="Order online"><svg width="96" height="24"></svg> Same day</button><button id="e" aria-label="Order online"><svg width="24" height="24"><title>Order online</title></svg> Same day</button><button id="f" aria-label="Order online"><svg role="img" aria-label="Order" width="24" height="24"></svg> Same day</button><button id="g" aria-label="Order online"><img src="${GIF}" width="24" height="24"> Same day</button>`,
    {
      "#a": "certain",
      "#b": "certain",
      "#c": "certain",
      "#d": "none",
      "#e": "review",
      "#f": "review",
      "#g": "certain",
    },
    "a small icon without a name leaves the words as the label, a wide or a named one may be the label itself"
  ),
  edge(
    "state words beside an icon that css draws",
    '<style>.i{width:16px;height:16px}.k::after{content:"";width:6px;height:6px;border:1px solid}</style><button id="a" aria-label="Notifications" style="display:inline-flex"><span class="i" style="background-color:currentColor;mask:linear-gradient(#000,#000)"></span><span>Fresh</span></button><button id="b" aria-label="Server status" style="display:flex"><i style="width:8px;height:8px;background:#0a0"></i><span>Online</span></button><button id="c" aria-label="Notifications" style="display:inline-flex"><i style="width:0;height:0;border:8px solid transparent;border-left-color:#000"></i><span>Paused</span></button><button id="d" class="k" aria-label="Notifications" style="display:inline-flex"><span>Paused</span></button><button id="e" aria-label="Purchase" style="display:inline-flex"><span>Buy now</span><i class="i" hidden></i></button>',
    {
      "#a": "review",
      "#b": "review",
      "#c": "review",
      "#d": "review",
      "#e": "certain",
    },
    "the icon may be what names the control, so only a lone text is surely its label"
  ),
  edge(
    "link stretched over a photo that lies beside it",
    '<div style="position:relative;width:200px;height:200px"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="200" height="200"><a id="a" href="/p" aria-label="Nike Air Max" style="position:absolute;inset:0;display:flex"><span>Limited</span></a></div><div style="background:linear-gradient(#ddd,#eee)"><a id="b" href="/q" aria-label="Nike Air Max" style="display:flex;width:200px;height:200px"><span>Limited</span></a></div><div style="position:relative;width:120px;height:60px"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="120" height="60"><a id="c" href="/r" aria-label="Nike Air Max" style="position:absolute;inset:0;display:flex"><span>Limited</span></a></div>',
    { "#a": "none", "#b": "none", "#c": "none" },
    "the words are a badge on the card, and the photo is outside the link"
  ),
  edge(
    "initials and sizes in a box of their own",
    '<a id="d" href="/u" aria-label="John Smith" style="display:inline-flex"><span>JoSm</span></a><a id="e" href="/f" aria-label="Flights between Los Angeles and San Francisco">From LAX to SFO</a><a id="a" href="/u" aria-label="John Smith" style="display:inline-flex"><span>Js</span></a><button id="b" aria-label="Large" style="display:inline-flex"><span>Lg</span></button><a id="c" href="/f" aria-label="Flights between Los Angeles and San Francisco">LAX to SFO</a>',
    { "#a": "none", "#b": "none", "#c": "none", "#d": "none", "#e": "none" },
    "they stand for words of the name"
  ),
  edge(
    "reset value replaced by aria-label",
    '<input id="a" type="reset" value="Clear form" aria-label="Erase">',
    { "#a": "certain" },
    "WCAG 2.5.3: the visible value is the label and the name does not contain it"
  ),
  edge(
    "aria-label replaces visible text",
    '<button id="a" aria-label="Shut">Close</button>',
    { "#a": "certain" },
    "ACT 2ee8b8 failed example 1"
  ),
  edge(
    "link aria-label drops visible words",
    '<a id="a" href="/p" aria-label="Pricing details">Learn more</a>',
    { "#a": "certain" },
    "ACT 2ee8b8: visible text not contained in name"
  ),
  edge(
    "aria-labelledby text differs",
    '<button id="a" aria-labelledby="t">Buy</button><span id="t">Purchase</span>',
    { "#a": "certain" },
    "ACT 2ee8b8 failed example with labelledby"
  ),
  edge(
    "role checkbox with mismatched label",
    '<div id="a" role="checkbox" aria-checked="false" tabindex="0" aria-label="Accept terms">Subscribe</div>',
    { "#a": "certain" },
    "ACT 2ee8b8 applies to checkbox (name from content widget)"
  ),
  edge(
    "visible text marked aria-hidden is still visible",
    '<button id="a" aria-label="Search"><span aria-hidden="true">Find</span></button>',
    { "#a": "none" },
    "WCAG 2.5.3 understanding: hidden text may be an icon ligature, so the rule stays quiet"
  ),
  edge(
    "aria-label extends the visible text",
    '<button id="a" aria-label="Close dialog">Close</button>',
    { "#a": "none" },
    "ACT 2ee8b8 passed example"
  ),
  edge(
    "case and punctuation differences",
    '<button id="a" aria-label="next page">Next…</button>',
    { "#a": "none" },
    "ACT 2ee8b8: case-insensitive, punctuation ignored"
  ),
  edge(
    "icon button with aria-label and hidden svg",
    '<button id="a" aria-label="Settings"><svg aria-hidden="true" width="16" height="16"></svg></button>',
    { "#a": "none" },
    "no visible text, inapplicable"
  ),
  edge(
    "sr-only text in content",
    `<button id="a" aria-label="Toggle theme"><svg aria-hidden="true" width="16" height="16"></svg><span style="${SR_ONLY}">Switch</span></button>`,
    { "#a": "none" },
    "sr-only text is not visible, so no visible label"
  ),
  edge(
    "display:none piece of content",
    '<button id="a" aria-label="Save"><span>Save</span><span style="display:none">Draft</span></button>',
    { "#a": "none" },
    "hidden text is not visible inner text"
  ),
  edge(
    "symbol-only content",
    '<button id="a" aria-label="Close">×</button>',
    { "#a": "none" },
    "ACT 2ee8b8 note: non-text symbols are not words"
  ),
  edge(
    "new tab hint after visible text",
    '<a id="a" href="https://x.test" aria-label="GitHub (opens in new tab)">GitHub</a>',
    { "#a": "none" },
    "name contains visible label"
  ),
  edge(
    "Radix tab with matching aria-label",
    '<div role="tablist"><button id="a" type="button" role="tab" aria-selected="true" data-state="active" aria-label="Account settings">Account</button></div>',
    { "#a": "none" },
    "contains visible label"
  ),
  edge(
    "hidden control",
    '<div hidden><button id="a" aria-label="Shut">Close</button></div><div aria-hidden="true"><button id="b" tabindex="-1" aria-label="Shut">Close</button></div>',
    { "#a": "none", "#b": "none" },
    "ACT 2ee8b8 applies to elements in accessibility tree"
  ),
  edge(
    "non widget role with aria-label",
    '<div id="a" role="region" aria-label="Sidebar">Menu</div>',
    { "#a": "none" },
    "ACT 2ee8b8 applies only to widget roles supporting name from content"
  ),
  edge(
    "words reordered",
    '<button id="a" aria-label="cart add to">Add to cart</button>',
    { "#a": "none" },
    "order mismatch: speech still recognises in many tools; rule defers"
  ),
  edge(
    "hyphen split word",
    '<button id="a" aria-label="email us">E-mail us</button>',
    { "#a": "none" },
    "ACT 2ee8b8 is fuzzy about punctuation inside words"
  ),
  edge(
    "digits in visible text",
    '<a id="a" href="?p=2" aria-label="Go to page two">2</a>',
    { "#a": "none" },
    "WCAG 2.5.3 understanding: numerals spoken differently, not definite"
  ),
  edge(
    "aria-label on input with visible label element",
    '<label for="a">Subscribe</label><input id="a" type="checkbox" aria-label="Opt in">',
    { "#a": "none" },
    "ACT 2ee8b8 uses visible inner text only; label element case is out of scope"
  ),
  edge(
    "MUI icon button",
    '<button id="a" aria-label="open drawer" class="MuiIconButton-root"><svg class="MuiSvgIcon-root" focusable="false" aria-hidden="true" data-testid="MenuIcon" width="24" height="24"></svg></button>',
    { "#a": "none" },
    "no visible text"
  ),
  edge(
    "microsoft.com card link whose name says another thing than the button text",
    '<a id="a" href="/surface" aria-label="Discover Surface Laptop"><span>Shop now</span></a><a id="b" href="/surface" aria-label="Shop now for Surface Laptop"><span>Shop now</span></a>',
    { "#a": "certain", "#b": "none" },
    "WCAG 2.5.3: the words on the control are not in its name"
  ),
  edge(
    "text faded out until hover",
    '<a id="a" href="/p" aria-label="Blue mug"><span style="opacity:0">Quick view</span></a>',
    { "#a": "none" },
    "text at opacity 0 is not a visible label"
  ),
  edge(
    "counter, card and glyph parts that may not be the label",
    '<button id="a" aria-label="Inbox">Inbox <b>unread</b></button><a id="b" href="/p" aria-label="Read: Title"><h3>Title</h3><p>Excerpt words here</p></a><button id="c" aria-label="Frequently asked questions">FAQ</button>',
    { "#a": "none", "#b": "none", "#c": "none" },
    "a person has to tell the label from the rest, so the rule stays quiet"
  ),
];

const NAME: EdgeCase[] = [
  edge(
    "newsman.app language link with a blank space and a title",
    '<a id="a" href="/ro" title="Romanian"><span>&nbsp;</span></a><a id="b" href="/ro" title="Romanian"><span></span></a><a id="c" href="/ro"><span>&nbsp;</span></a>',
    { "#a": "review", "#b": "none", "#c": "certain" },
    "a no-break space counts as content, so the title turns into a description"
  ),
  edge(
    "kombo.co button around a field with a placeholder",
    '<button id="a"><input placeholder="Return date" readonly></button><button id="b"><input readonly></button>',
    { "#a": "none", "#b": "certain" },
    "browsers name the button by the placeholder of its empty field"
  ),
  edge(
    "wikifactory.com card link that holds only a video",
    '<a id="a" href="/p"><video muted>Your browser does not support the video tag.</video></a><a id="b" href="/p"><video muted aria-label="Projects">Your browser does not support the video tag.</video></a>',
    { "#a": "certain", "#b": "none" },
    "browsers that play video never show the text inside the element"
  ),
  edge(
    "twilio.com tab whose svg has a title and role=presentation",
    '<button id="a" role="tab"><svg role="presentation" width="20" height="20"><title>Python logo</title><path d="M2 2h16v16H2z"/></svg></button><button id="b" role="tab"><svg role="presentation" width="20" height="20"><path d="M2 2h16v16H2z"/></svg></button><button id="c" role="tab"><svg role="presentation" aria-hidden="true" width="20" height="20"><title>Python logo</title></svg></button>',
    { "#a": "review", "#b": "certain", "#c": "certain" },
    "Chrome names the tab from the title, the accname text skips a presentational svg"
  ),
  edge(
    "postgresql.org search button with an icon font glyph",
    '<style>.fa-search::before{content:"\\f002"}</style><button id="a" type="submit"><i class="fa-search"></i></button><button id="b" type="submit"><i class="fa-search"></i> Search</button>',
    { "#a": "certain", "#b": "none" },
    "the name is one private use character. WCAG 2.2 defines a name as text and text as something in human language"
  ),
  edge(
    "sanskritdocuments.org links whose only content is a picture from the stylesheet",
    `<style>a::after{content:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'/%3E")}.named::after{content:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'/%3E") / "PDF"}.worded::after{content:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'/%3E") " PDF"}</style><a id="a" href="/p.pdf"> </a><a id="b" class="named" href="/q.pdf"> </a><a id="c" class="worded" href="/r.pdf"> </a><a id="d" href="/s.pdf" title="PDF"> </a>`,
    { "#a": "certain", "#b": "none", "#c": "none", "#d": "none" },
    "a picture in content has no text unless the stylesheet gives it some after a slash"
  ),
  edge(
    "icon font buttons that may still say something",
    '<style>.i::before{content:"\\f002"}.apple::before{content:"\\f8ff"}.alt::before{content:"\\f002" / "Search"}.many::before{content:"\\e001\\e002\\e003"}</style><button id="a" title="Search"><i class="i"></i></button><button id="b" aria-describedby="t"><i class="i"></i></button><span id="t">Search</span><button id="c"><i class="i" title="Search"></i></button><button id="d"><i class="apple"></i></button><button id="e"><i class="alt"></i></button><button id="f"><i class="many"></i></button>',
    {
      "#a": "review",
      "#b": "review",
      "#c": "review",
      "#d": "review",
      "#e": "none",
      "#f": "review",
    },
    "a title or a description is announced, VoiceOver reads U+F8FF as Apple, and longer runs may be a script set in private use characters"
  ),
  edge(
    "fields labeled by an icon that also have a title or a placeholder",
    '<style>.i::before{content:"\\f002"}</style><label for="a"><i class="i"></i></label><input id="a" type="search" placeholder="Search products"><label for="b"><i class="i"></i></label><input id="b" title="Search"><label for="c"><i class="i"></i></label><select id="c" title="Currency"><option>EUR</option></select>',
    { "#a": "review", "#b": "review", "#c": "review" },
    "browsers expose the title as a description and may read the placeholder"
  ),
  edge(
    "kids-world.dk size select whose label holds only a chevron",
    '<style>.i::after{content:"\\f107"}</style><label class="i"><select id="a"><option>98 cm</option></select></label><label class="i">Size <select id="b"><option>98 cm</option></select></label><label class="i"><select id="c" aria-describedby="t"><option>98 cm</option></select></label><span id="t">Size</span><label class="i"><select id="d" title="Size"><option>98 cm</option></select></label><label for="e"><i class="i" title="Size"></i></label><input id="e"><label for="f"><i class="i"></i><svg width="10" height="10" role="presentation"><title>Search</title></svg></label><input id="f">',
    {
      "#a": "certain",
      "#b": "none",
      "#c": "review",
      "#d": "review",
      "#e": "review",
      "#f": "review",
    },
    "the select has no other name, and a private use character is not text in a human language"
  ),
  edge(
    "links with an icon font glyph beside a picture that has not loaded",
    '<style>.i::before{content:"\\e001"}</style><a id="a" href="/v"><img alt="Film trailer" loading="lazy" style="visibility:hidden"><i class="i"></i></a><a id="b" href="/w"><div class="lazy" style="width:100px;height:50px"></div><i class="i"></i></a>',
    { "#a": "review", "#b": "review" },
    "the picture may name the link once it arrives"
  ),
  edge(
    "private use character written straight into the button",
    '<button id="a">&#xf002;</button><a id="b" href="/x">&#xf002;</a><button id="c">&#xf002; Search</button><button id="d">&#xf002;<span>Search</span></button><a id="e" href="/y">&#xf002;<img alt="Search" src="x.png"></a>',
    {
      "#a": "certain",
      "#b": "certain",
      "#c": "none",
      "#d": "none",
      "#e": "none",
    },
    "the same glyph says the same nothing as one drawn by a stylesheet"
  ),
  edge(
    "primeng.dev dialog host that is empty while the dialog is closed",
    '<p-dialog id="a" role="alertdialog"></p-dialog><div id="b" role="dialog"><p>Saved</p></div><div id="c" role="dialog" style="width:200px;height:80px"></div>',
    { "#a": "none", "#b": "review", "#c": "review" },
    "a host without a box or content shows no dialog"
  ),
  edge(
    "coss.com code button that shows on hover",
    '<style>button{width:36px;height:36px;opacity:0}div:hover button,div:focus-within button{opacity:1}</style><div><button id="a"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m16 18 6-6-6-6"/></svg></button><button id="b"></button><button id="c" aria-label="View code"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m16 18 6-6-6-6"/></svg></button></div><div style="opacity:0"><button id="d"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m16 18 6-6-6-6"/></svg></button></div>',
    { "#a": "certain", "#b": "review", "#c": "none", "#d": "review" },
    "screen readers reach the button before the pointer shows its icon, an empty one may lie over a visible control"
  ),
  edge(
    "checkboxes in a closed filter panel (ditur.dk)",
    '<div style="opacity:0;max-height:0;overflow:hidden"><p><input type="checkbox" id="a"><span>Gold</span></p><p><input type="checkbox" id="b"><span>Silver</span></p></div><div style="position:relative">Choose a file<div style="position:absolute;inset:0;opacity:0"><input type="file" id="c"></div></div>',
    { "#a": "certain", "#b": "certain", "#c": "review" },
    "a panel that fades in hides its text and controls together, while a lone clear field may lie over a visible one"
  ),
  edge(
    "links in a section that waits at opacity 0 until it scrolls into view (popularlibros.com)",
    '<style>section{opacity:0}.card{position:relative;width:148px;height:80px}.card a::after{content:"";position:absolute;inset:0}</style><section><div class="card">La Lista<a id="a" href="/la-lista"></a></div><button id="b" style="width:60px;height:30px;background:#fc0"></button></section><section style="position:absolute;top:0;left:0"><div class="card">La Lista<a id="c" href="/la-lista"></a></div></section><section style="float:left"><div class="card">La Lista<a id="d" href="/la-lista"></a></div></section><section><div class="card"><a id="e" href="/la-lista"></a></div></section><section><div class="card">La Lista<a id="f" href="/la-lista" style="opacity:0"></a></div></section><div style="position:fixed;bottom:0;right:0;pointer-events:none"><div style="position:relative;opacity:0">In your basket<button id="g" style="width:40px;height:40px"></button></div></div>',
    {
      "#a": "certain",
      "#b": "certain",
      "#c": "review",
      "#d": "review",
      "#e": "review",
      "#f": "review",
      "#g": "review",
    },
    "bizneo.com and kinto.co.jp too: a section in the flow keeps its own place, so it covers no visible control, while a closed dialog (dille-kamille.de) lies over the page"
  ),
  edge(
    "checkbox at opacity 0 under a drawn box (skapiec.pl)",
    '<style>input{position:absolute;opacity:0}i{display:inline-block;width:20px;height:20px;border:1px solid #333}</style><div><p><input type="checkbox" id="a"><label for="a"></label><i></i></p><a href="/bosch">Bosch (3)</a></div><div><p><input type="radio" id="b"><i role="radio" tabindex="0" aria-checked="false" aria-label="Bosch"></i></p></div><div><p><input type="checkbox" id="c" tabindex="-1"><i></i></p></div><div><p><input type="checkbox" id="d"><label for="d">Bosch</label></p></div><div><p><input type="checkbox" id="e" style="pointer-events:none"><i></i></p></div><div style="opacity:0"><p><input type="checkbox" id="f"><i></i></p></div><form><p><input type="checkbox" id="g"><i></i></p><input name="querySelector" aria-label="Query"></form>',
    {
      "#a": "certain",
      "#b": "review",
      "#c": "review",
      "#d": "none",
      "#e": "review",
      "#f": "review",
      "#g": "review",
    },
    "the drawn box has no role, so the checkbox itself is the control people reach, and its label is empty"
  ),
  edge(
    "closed modal at opacity 0",
    '<div style="opacity:0;pointer-events:none;position:fixed;inset:0"><div role="dialog" id="a"><button aria-label="Close"><svg viewBox="0 0 9 9"><path d="M0 0h9v9z"/></svg></button><button id="b"><svg viewBox="0 0 9 9"><path d="M0 0h9v9z"/></svg></button><a href="#x" id="c"></a><a href="#y">Go</a></div></div><div style="position:relative">Choose a file<div style="position:absolute;inset:0;opacity:0"><input type="file" id="d"><input type="text" style="display:none"><span tabindex="0"></span><button disabled>x</button></div></div><div style="opacity:0"><span role="switch" tabindex="0" id="e" aria-checked="false"></span><button>Save</button></div>',
    {
      "#a": "none",
      "#b": "certain",
      "#c": "review",
      "#d": "review",
      "#e": "certain",
    },
    "nobody opened the dialog yet, a script may still fill an empty link, and nothing else in the clear layer over the file button can be used"
  ),
  edge(
    "printoteka.pl icon font link that shows on hover",
    '<style>.fa-go::before{content:"\\f0a9"}a{display:block;width:80px;height:40px;opacity:0}</style><a id="a" href="#top"><i class="fa-go"></i></a><a id="b" href="#best" aria-label="Best"><i class="fa-go"></i></a>',
    { "#a": "review", "#b": "none" },
    "a hidden link still takes focus, and its name is one private use character"
  ),
  edge(
    "catchdoms.com copy button named only by a css tooltip",
    '<style>.tip::after{content:attr(data-tooltip);position:absolute}.off::after{display:none}.off:focus::after{display:block}.veiled::after{visibility:hidden}.clear::after{opacity:0}</style><button id="a" class="tip off" data-tooltip="Copy"></button><button id="b" class="tip veiled" data-tooltip="Copy"></button><button id="c" class="tip clear" data-tooltip="Copy"></button><button id="d" class="tip off" data-tooltip="Copy" aria-label="Copy"></button><button id="e" class="tip off"></button>',
    {
      "#a": "review",
      "#b": "review",
      "#c": "none",
      "#d": "none",
      "#e": "certain",
    },
    "Chrome reads the text of a pseudo-element only while it is rendered, and see-through text is"
  ),
  edge(
    "yallakora.com carousel arrow that an icon font draws from a letter",
    '<style>.next::before{content:"j";font-family:ykIcons}.close::before{content:"x"}</style><button id="a" class="next"></button><button id="b" class="next" aria-label="Next"></button><button id="c" class="close"></button><a id="d" href="#x"><i class="next"></i></a>',
    { "#a": "review", "#b": "none", "#c": "none", "#d": "review" },
    "the name is the letter j, which the icon font draws as an arrow"
  ),
  edge(
    "guydemarle.com link that a font of its own draws from a letter",
    '<style>@font-face{font-family:Clubgd;src:url("data:font/woff2,none")}.pic::before{content:"a";font-family:clubgd}.plain::before{content:"a";font-family:Georgia}</style><a id="a" href="#x"><i class="pic"></i></a><a id="b" href="#x" class="pic"></a><a id="c" href="#x"><i class="plain"></i></a><a id="d" href="#x" aria-label="Add to a menu"><i class="pic"></i></a>',
    {
      "#a": "review",
      "#b": "review",
      "#c": "none",
      "#d": "none",
    },
    "a loaded font that sets no words on the page draws an icon, not the letter a"
  ),
  edge(
    "count and close buttons drawn as one character in the page's own text font",
    '<style>@font-face{font-family:Mont;src:url("data:font/woff2,none")}h2,.count::after,.close::before{font-family:Mont}.count::after{content:"3"}.close::before{content:"x"}</style><h2>Your cart</h2><button id="a"><i class="count"></i></button><button id="b" class="close"></button>',
    { "#a": "none", "#b": "none" },
    "the page sets its headings in this font, so it draws the characters as they are"
  ),
  {
    expect: { "#a": "none" },
    html: '<span id="l">Close</span><button id="a"></button>',
    name: "button labeled through ariaLabelledByElements",
    setup: (root) => {
      const button = root.querySelector("#a");

      if (button) {
        Reflect.set(button, "ariaLabelledByElements", [
          root.querySelector("#l"),
        ]);
      }
    },
    why: "element reflection leaves aria-labelledby empty, and Chromium and Firefox still name the button Close",
  },
  edge(
    "empty button",
    '<button id="a"></button>',
    { "#a": "certain" },
    "ACT 97a4e1 failed example 1: button with no name"
  ),
  edge(
    "icon-only button with bare svg",
    '<button id="a"><svg width="16" height="16"><path d="M0 0h16v16z"/></svg></button>',
    { "#a": "certain" },
    "ACT 97a4e1: svg without a name gives the button no name"
  ),
  edge(
    "link wrapping an image without alt",
    '<a id="a" href="/home"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="10" height="10"></a>',
    { "#a": "certain" },
    "ACT c487ae: img without alt contributes nothing, link has no name"
  ),
  edge(
    "whitespace aria-label",
    '<button id="a" aria-label="   "></button>',
    { "#a": "certain" },
    "accname 1.2 step 2C: whitespace-only aria-label is skipped"
  ),
  edge(
    "aria-labelledby to a missing id",
    '<button id="a" aria-labelledby="nope"></button>',
    { "#a": "certain" },
    "accname 1.2 step 2B: unresolved ids add nothing"
  ),
  edge(
    "unlabeled text input",
    '<input id="a" type="text">',
    { "#a": "certain" },
    "ACT e086e5 failed example: textbox with no name"
  ),
  edge(
    "unlabeled select",
    '<select id="a"><option>one</option></select>',
    { "#a": "certain" },
    "ACT e086e5: combobox (select) needs a name; option text is not its name"
  ),
  edge(
    "unlabeled textarea",
    '<textarea id="a"></textarea>',
    { "#a": "certain" },
    "ACT e086e5"
  ),
  edge(
    "unlabeled checkbox",
    '<input id="a" type="checkbox">',
    { "#a": "certain" },
    "ACT e086e5 / 4.1.2: checkbox needs a name"
  ),
  edge(
    "span role=button without content",
    '<span id="a" role="button" tabindex="0"></span>',
    { "#a": "certain" },
    "ACT 97a4e1: role=button with no name"
  ),
  edge(
    "link with icon-font span only",
    '<a id="a" href="/home"><span class="fa fa-home"></span></a>',
    { "#a": "certain" },
    "ACT c487ae: empty span gives no name"
  ),
  edge(
    "input type=button without value",
    '<input id="a" type="button">',
    { "#a": "certain" },
    "HTML-AAM input type=button: no value means no name"
  ),
  edge(
    "button role=presentation is still a button",
    '<button id="a" role="presentation"></button>',
    { "#a": "certain" },
    "ARIA 1.2 presentational roles conflict resolution: focusable element ignores role=presentation, so it stays an unnamed button"
  ),
  edge(
    "svg link with no name",
    '<svg width="20" height="20"><a id="a" href="#x"><circle cx="10" cy="10" r="8"/></a></svg>',
    { "#a": "certain" },
    "SVG-AAM a with href maps to link; ACT c487ae applies"
  ),
  edge(
    "button with text",
    '<button id="a">Save</button>',
    { "#a": "none" },
    "accname 2F name from content"
  ),
  edge(
    "icon button with aria-label",
    '<button id="a" aria-label="Close"><svg aria-hidden="true" width="16" height="16"></svg></button>',
    { "#a": "none" },
    "accname 2C"
  ),
  edge(
    "shadcn icon button with sr-only text",
    `<button id="a" class="inline-flex"><svg aria-hidden="true" width="16" height="16"></svg><span class="sr-only" style="${SR_ONLY}">Toggle theme</span></button>`,
    { "#a": "none" },
    "accname 2F: clipped text is still in the accessibility tree"
  ),
  edge(
    "name from title",
    '<button id="a" title="Close"><svg width="16" height="16"></svg></button>',
    { "#a": "none" },
    "accname 2I tooltip attribute"
  ),
  edge(
    "link name from img alt",
    '<a id="a" href="/"><img alt="Home" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="10" height="10"></a>',
    { "#a": "none" },
    "accname 2F recursion into img alt"
  ),
  edge(
    "label for input",
    '<label for="a">Email</label><input id="a" type="email">',
    { "#a": "none" },
    "HTML-AAM label element"
  ),
  edge(
    "wrapping label",
    '<label>Email <input id="a" type="email"></label>',
    { "#a": "none" },
    "HTML-AAM implicit label"
  ),
  edge(
    "placeholder names a textbox",
    '<input id="a" type="text" placeholder="Search">',
    { "#a": "none" },
    "HTML-AAM 4.1.1: placeholder is the last name source"
  ),
  edge(
    "submit button default label",
    '<input id="a" type="submit"><input id="b" type="reset">',
    { "#a": "none", "#b": "none" },
    "HTML-AAM: submit and reset take the UA default label"
  ),
  edge(
    "aria-labelledby to a hidden element",
    '<button id="a" aria-labelledby="h"></button><span id="h" hidden>Close</span>',
    { "#a": "none" },
    "accname 1.2 step 2B: referenced hidden content is used"
  ),
  edge(
    "aria-labelledby list with one missing id",
    '<button id="a" aria-labelledby="gone t"></button><span id="t">Delete</span>',
    { "#a": "none" },
    "accname 2B: each resolved id contributes"
  ),
  edge(
    "MUI select combo aria-labelledby",
    '<label id="lbl">Age</label><div id="a" role="combobox" tabindex="0" aria-expanded="false" aria-labelledby="lbl a">Ten</div>',
    { "#a": "none" },
    "accname 2B with self reference"
  ),
  edge(
    "hidden controls",
    '<div style="display:none"><button id="a"></button></div><button id="b" style="visibility:hidden"></button><button id="c" hidden></button><div aria-hidden="true"><button id="d" tabindex="-1"></button></div><div inert><button id="e"></button></div>',
    { "#a": "none", "#b": "none", "#c": "none", "#d": "none", "#e": "none" },
    "ACT 97a4e1 applicability: only elements in the accessibility tree"
  ),
  edge(
    "anchor without href",
    '<a id="a"></a>',
    { "#a": "none" },
    "HTML-AAM: a without href is generic"
  ),
  edge(
    "input type=hidden",
    '<input id="a" type="hidden">',
    { "#a": "none" },
    "not rendered, no role"
  ),
  edge(
    "button inside template",
    '<template id="a"><button></button></template>',
    { "#a": "none" },
    "template content is inert and not rendered"
  ),
  edge(
    "math content",
    '<math id="a"><mi>x</mi></math>',
    { "#a": "none" },
    "math needs no name for 4.1.2"
  ),
  edge(
    "open dialog without name",
    '<dialog id="a" open>hi</dialog>',
    { "#a": "review" },
    "ARIA dialog name required, rule defers by design"
  ),
  edge(
    "progress without name",
    '<progress id="a" value="3" max="10"></progress>',
    { "#a": "review" },
    "rule defers status indicators by design"
  ),
  edge(
    "custom element host with role button and shadow text",
    `<${SHADOW_TAG} id="a" role="button" tabindex="0" data-shadow="<span>Save</span>"></${SHADOW_TAG}>`,
    { "#a": "safe" },
    "accname 2F walks the shadow tree, so the host is named Save"
  ),
  edge(
    "slotted label text in shadow button",
    `<${SHADOW_TAG} data-shadow="<slot></slot>"><button id="a">Save</button></${SHADOW_TAG}>`,
    { "#a": "none" },
    "light DOM button with text"
  ),
  edge(
    "Radix select trigger with label",
    '<label id="l" for="a">Fruit</label><button id="a" type="button" role="combobox" aria-controls="x" aria-expanded="false" data-state="closed"><span>Select a fruit</span></button>',
    { "#a": "none" },
    "HTML-AAM: button is labelable, label for names it"
  ),
  edge(
    "disabled empty button",
    '<button id="a" disabled></button>',
    { "#a": "certain" },
    "ACT 97a4e1 applicability includes disabled buttons, they stay in the accessibility tree"
  ),
  edge(
    "justnails.pl: a button inside the label of a search field",
    '<label><button id="a"></button><input aria-label="Search"></label><label><button id="b"></button><input title="Search"></label><label><button id="c"></button><textarea placeholder="Note"></textarea></label><label><button id="d"></button><input value="shoes"></label><label><button id="e"></button><input></label><label><button id="f"></button><select><option value=""></option></select></label>',
    {
      "#a": "none",
      "#b": "none",
      "#c": "none",
      "#d": "none",
      "#e": "certain",
      "#f": "certain",
    },
    "accname 2C and 2E: the label names the button, and a field embedded in the label gives its value, or its own name in Chrome"
  ),
];

const IMAGE_ALT: EdgeCase[] = [
  edge(
    "redis.io placeholder img with no source",
    '<img id="a" width="20" height="20"><img id="b" src="" width="20" height="20">',
    { "#a": "review", "#b": "review" },
    "nothing is drawn until a script sets the source"
  ),
  edge(
    "img without alt",
    '<img id="a" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="20" height="20">',
    { "#a": "certain" },
    "ACT 23a2a8 failed example 1"
  ),
  edge(
    "role=img without name",
    '<div id="a" role="img" style="width:20px;height:20px"></div>',
    { "#a": "certain" },
    "ACT 23a2a8: role img needs a name"
  ),
  edge(
    "svg role=img without title",
    '<svg id="a" role="img" width="20" height="20"><circle cx="10" cy="10" r="8"/></svg>',
    { "#a": "certain" },
    "ACT 7d6734 failed example"
  ),
  edge(
    "img with whitespace aria-label and no alt",
    '<img id="a" aria-label="  " src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="20" height="20">',
    { "#a": "certain" },
    "accname 2C whitespace ignored"
  ),
  edge(
    "image input without alt",
    '<input id="a" type="image" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">',
    { "#a": "certain" },
    "ACT 59796f failed example"
  ),
  edge(
    "img with aria-labelledby to missing id",
    '<img id="a" aria-labelledby="nope" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="20" height="20">',
    { "#a": "certain" },
    "accname 2B unresolved, no alt"
  ),
  edge(
    "focusable img role=presentation",
    '<img id="a" role="presentation" tabindex="0" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="20" height="20">',
    { "#a": "certain" },
    "ARIA 1.2 presentational conflict resolution: focusable, so role is ignored and img has no name (ACT 23a2a8)"
  ),
  edge(
    "img with alt text",
    '<img id="a" alt="Logo" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">',
    { "#a": "none" },
    "ACT 23a2a8 passed"
  ),
  edge(
    "decorative img alt empty",
    '<img id="a" alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><img id="b" alt src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">',
    { "#a": "none", "#b": "none" },
    "ACT 23a2a8 inapplicable: alt empty is presentational"
  ),
  edge(
    "disabled image button with role=none",
    '<input id="a" type="image" disabled role="none" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="20" height="20">',
    { "#a": "none" },
    "it takes no focus, so the presentational role stands and there is no image to name"
  ),
  edge(
    "img role=none and presentation",
    '<img id="a" role="none" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><img id="b" role="presentation" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">',
    { "#a": "none", "#b": "none" },
    "ACT 23a2a8 inapplicable"
  ),
  edge(
    "hidden imgs",
    '<img id="a" aria-hidden="true" src="x.png"><img id="b" hidden src="x.png"><div style="display:none"><img id="c" src="x.png"></div><div inert><img id="d" src="x.png" width="9" height="9"></div><img id="e" style="visibility:hidden" src="x.png">',
    { "#a": "none", "#b": "none", "#c": "none", "#d": "safe", "#e": "none" },
    "ACT 23a2a8: not in accessibility tree; inert removes from tree in Chromium"
  ),
  edge(
    "img named by title / aria-label / labelledby",
    '<img id="a" title="Logo" src="x.png" width="9" height="9"><img id="b" aria-label="Logo" src="x.png" width="9" height="9"><span id="t">Chart</span><img id="c" aria-labelledby="t" src="x.png" width="9" height="9">',
    { "#a": "none", "#b": "none", "#c": "none" },
    "accname 2B, 2C, 2I"
  ),
  edge(
    "svg role=img with title",
    '<svg id="a" role="img" width="20" height="20"><title>Logo</title></svg>',
    { "#a": "none" },
    "SVG-AAM title child names it"
  ),
  edge(
    "decorative svg without role",
    '<svg id="a" width="20" height="20"><circle cx="10" cy="10" r="8"/></svg><svg id="b" aria-hidden="true" width="20" height="20"></svg>',
    { "#a": "none", "#b": "none" },
    "ACT 7d6734 applies only to explicit roles img, graphics-*"
  ),
  edge(
    "emoji span role=img aria-label",
    '<span id="a" role="img" aria-label="party">🎉</span>',
    { "#a": "none" },
    "accname 2C"
  ),
  edge(
    "image input with alt",
    '<input id="a" type="image" alt="Search" src="x.png">',
    { "#a": "none" },
    "ACT 59796f passed"
  ),
  edge(
    "image input with value only",
    '<input id="a" type="image" value="Go" src="x.png">',
    { "#a": "review" },
    "rule defers: some browsers use value"
  ),
  edge(
    "img inside button",
    '<button><img id="a" src="x.png" width="9" height="9"></button>',
    { "#a": "none" },
    "ARIA button has presentational children, img not in tree (ACT 23a2a8 inapplicable)"
  ),
  edge(
    "img inside template",
    '<template id="a"><img src="x.png"></template>',
    { "#a": "none" },
    "template content not rendered"
  ),
  edge(
    "svg image element",
    '<svg width="20" height="20"><image id="a" href="x.png" width="20" height="20"/></svg>',
    { "#a": "safe" },
    "SVG-AAM: image without role is not in ACT 23a2a8 applicability"
  ),
  edge(
    "img with whitespace alt",
    '<img id="a" alt=" " src="x.png" width="9" height="9">',
    { "#a": "safe" },
    "HTML-AAM treats whitespace alt variously; not a definite failure"
  ),
  edge(
    "img inside link without alt",
    '<a href="/"><img id="a" src="x.png" width="9" height="9"></a>',
    { "#a": "certain" },
    "ACT 23a2a8: link does not have presentational children"
  ),
  edge(
    "img in shadow host slot",
    `<${SHADOW_TAG} data-shadow="<slot></slot>"><img id="a" alt="Logo" src="x.png"></${SHADOW_TAG}>`,
    { "#a": "none" },
    "slotted img with alt"
  ),
];

const ARIA_ATTR: EdgeCase[] = [
  edge(
    "misspelt aria-labeledby",
    '<button id="a" aria-labeledby="x">Go</button>',
    { "#a": "certain" },
    "ACT 5f99a7 failed: not defined in ARIA"
  ),
  edge(
    "aria-lable",
    '<div id="a" aria-lable="x"></div>',
    { "#a": "certain" },
    "ACT 5f99a7"
  ),
  edge(
    "aria-role",
    '<div id="a" aria-role="button"></div>',
    { "#a": "certain" },
    "ACT 5f99a7"
  ),
  edge(
    "unknown aria on svg",
    '<svg id="a" aria-labeledby="x" width="9" height="9"></svg>',
    { "#a": "certain" },
    "ACT 5f99a7 applies to SVG too"
  ),
  edge(
    "unknown aria on custom element",
    `<${SHADOW_TAG} id="a" aria-foo="1"></${SHADOW_TAG}>`,
    { "#a": "certain" },
    "ACT 5f99a7: any HTML element"
  ),
  edge(
    "valid attributes",
    '<button id="a" aria-label="x" aria-describedby="y" aria-pressed="false">Go</button>',
    { "#a": "none" },
    "defined in ARIA 1.2"
  ),
  edge(
    "ARIA 1.3 attributes",
    '<div id="a" aria-description="d" aria-braillelabel="b" aria-brailleroledescription="r"></div>',
    { "#a": "none" },
    "defined in ARIA 1.3 / 1.2 (description)"
  ),
  edge(
    "deprecated but defined",
    '<div id="a" aria-grabbed="false" aria-dropeffect="none"></div>',
    { "#a": "none" },
    "deprecated in 1.1, still defined"
  ),
  edge(
    "uppercase attribute names",
    '<div id="a" ARIA-LABEL="x" Aria-Hidden="true"></div>',
    { "#a": "none" },
    "HTML parser lowercases attribute names"
  ),
  edge(
    "data-aria and aria_label",
    '<div id="a" data-aria-label="x" aria_label="y"></div>',
    { "#a": "none" },
    "not aria- attributes"
  ),
  edge(
    "hidden element with unknown aria",
    '<div id="a" hidden aria-lable="x"></div>',
    { "#a": "safe" },
    "ACT 5f99a7 covers any element, but a hidden element has no effect on AT, so silence is acceptable"
  ),
  edge(
    "inside template",
    '<template id="a"><div aria-lable="x"></div></template>',
    { "#a": "none" },
    "template content not checked"
  ),
  edge(
    "aria-errormessage and aria-keyshortcuts",
    '<input id="a" aria-errormessage="e" aria-keyshortcuts="Alt+S" aria-label="x">',
    { "#a": "none" },
    "defined in ARIA 1.2"
  ),
];

const ARIA_VALUE: EdgeCase[] = [
  edge(
    "aria-hidden yes",
    '<div id="a" aria-hidden="yes"></div>',
    { "#a": "certain" },
    "ACT 6a7281: token not in true/false/undefined"
  ),
  edge(
    "aria-live rude",
    '<div id="a" aria-live="rude"></div>',
    { "#a": "certain" },
    "ACT 6a7281"
  ),
  edge(
    "aria-valuenow with unit",
    '<div id="a" role="slider" aria-valuenow="5px" tabindex="0" aria-label="v"></div>',
    { "#a": "certain" },
    "ACT 6a7281: number type"
  ),
  edge(
    "aria-level non integer",
    '<div id="a" role="heading" aria-level="two">x</div>',
    { "#a": "certain" },
    "ACT 6a7281: integer type"
  ),
  edge(
    "aria-checked yes",
    '<div id="a" role="checkbox" aria-checked="yes" tabindex="0">x</div>',
    { "#a": "certain" },
    "ACT 6a7281: tristate"
  ),
  edge(
    "aria-relevant with bad token",
    '<div id="a" aria-live="polite" aria-relevant="additions changes"></div>',
    { "#a": "certain" },
    "ACT 6a7281: token list"
  ),
  edge(
    "uppercase values",
    '<div id="a" aria-hidden="TRUE"></div><div id="b" aria-live="Polite"></div>',
    { "#a": "none", "#b": "none" },
    "ARIA 1.2 8.2: token values are ASCII case-insensitive in UAs"
  ),
  edge(
    "empty and whitespace values",
    '<div id="a" aria-expanded=""></div><div id="b" aria-busy="  "></div>',
    { "#a": "none", "#b": "none" },
    "ARIA 1.2: empty value is treated as not set"
  ),
  edge(
    "undefined token",
    '<div id="a" aria-expanded="undefined" aria-pressed="undefined"></div>',
    { "#a": "none" },
    "ARIA 1.2 allows undefined"
  ),
  edge(
    "mixed tristate",
    '<div id="a" role="checkbox" aria-checked="mixed" tabindex="0">x</div>',
    { "#a": "none" },
    "tristate"
  ),
  edge(
    "number with spaces and exponent",
    '<div id="a" role="slider" aria-valuenow=" 1e2 " aria-valuemin="-1.5" tabindex="0" aria-label="v"></div>',
    { "#a": "none" },
    "valid floating point numbers"
  ),
  edge(
    "idref to missing id",
    '<div id="a" aria-activedescendant="nope" aria-controls="x y"></div>',
    { "#a": "none" },
    "ACT 6a7281: idref values need not resolve"
  ),
  edge(
    "aria-invalid unknown",
    '<input id="a" aria-label="x" aria-invalid="yes">',
    { "#a": "review" },
    "rule defers: UAs read unknown as true"
  ),
  edge(
    "aria-current unknown",
    '<a id="a" href="/" aria-current="yes">x</a>',
    { "#a": "review" },
    "rule defers"
  ),
  edge(
    "aria-current tokens",
    '<a id="a" href="/" aria-current="page">x</a><a id="b" href="/" aria-current="false">y</a>',
    { "#a": "none", "#b": "none" },
    "ARIA 1.2 aria-current values"
  ),
  edge(
    "aria-haspopup tokens",
    '<button id="a" aria-haspopup="dialog">x</button><button id="b" aria-haspopup="listbox">y</button>',
    { "#a": "none", "#b": "none" },
    "ARIA 1.2"
  ),
  edge(
    "aria-sort other",
    '<table><tr><th id="a" aria-sort="other">x</th></tr></table>',
    { "#a": "none" },
    "ARIA 1.2"
  ),
  edge(
    "aria-colcount -1",
    '<div id="a" role="grid" aria-colcount="-1"></div>',
    { "#a": "none" },
    "ARIA 1.2 allows -1 for unknown count"
  ),
  edge(
    "radix data-state does not matter",
    '<button id="a" aria-expanded="true" data-state="open">x</button>',
    { "#a": "none" },
    "valid"
  ),
];

const ARIA_PROHIBITED: EdgeCase[] = [
  edge(
    "inputs with no corresponding role and aria-label",
    '<input id="a" type="color" aria-label="Tint"><input id="b" type="date" aria-label="Start"><input id="c" type="file" aria-label="Photo"><input id="d" type="week" aria-label="Week" aria-roledescription="week picker">',
    { "#a": "none", "#b": "none", "#c": "none", "#d": "none" },
    "ARIA in HTML input type=color, date, file, week: no role, global aria-* attributes allowed; they are labelable controls, not generic"
  ),
  edge(
    "header and footer of an article with aria-label",
    '<article><header id="a" aria-label="Post">x</header><footer id="b" aria-label="Meta">x</footer></article>',
    { "#a": "none", "#b": "none" },
    "ARIA in HTML and the HTML-AAM drafts give a scoped header and footer different roles"
  ),
  edge(
    "div with aria-label",
    '<div id="a" aria-label="Card">x</div>',
    { "#a": "certain" },
    "ARIA 1.2 generic: name prohibited"
  ),
  edge(
    "span with aria-labelledby",
    '<span id="t">T</span><span id="a" aria-labelledby="t">x</span>',
    { "#a": "certain" },
    "ARIA 1.2 generic"
  ),
  edge(
    "paragraph with aria-label",
    '<p id="a" aria-label="Intro">x</p>',
    { "#a": "certain" },
    "ARIA 1.2 paragraph: name prohibited"
  ),
  edge(
    "tags that ARIA in HTML lets nobody name",
    '<fieldset><legend id="b" aria-label="Pick a plan">Plan</legend><input type="radio" aria-label="Pro"></fieldset><figure><figcaption id="c" aria-label="Chart">Sales</figcaption></figure><kbd id="d" aria-label="Command K">⌘K</kbd><abbr id="e" aria-label="For example">e.g.</abbr><var id="g" aria-label="x">x</var><cite id="h" aria-label="x">x</cite><mark id="i" aria-label="match">x</mark>',
    {
      "#b": "certain",
      "#c": "certain",
      "#d": "certain",
      "#e": "certain",
      "#g": "certain",
      "#h": "certain",
      "#i": "certain",
    },
    "ARIA in HTML: Naming Prohibited on abbr, cite, figcaption, kbd, legend, mark and var"
  ),
  edge(
    "picture with aria-label (mediasetinfinity.es)",
    '<picture id="a" aria-label="Honesty House"><img alt="" src="data:,"></picture><a href="/house"><picture id="b" aria-label="Honesty House"><img alt="" src="data:,"></picture></a>',
    { "#a": "certain", "#b": "none" },
    "ARIA in HTML allows only aria-hidden on picture, but inside a link the label still feeds the name of the link"
  ),
  edge(
    "label with aria-label, which the name of its field reads",
    '<label id="a" for="f" aria-label="Email address">Email</label><input id="f" type="email">',
    { "#a": "none" },
    "ARIA in HTML prohibits a name on label only when it is exposed as generic, and HTML-AAM maps it to its own role"
  ),
  edge(
    "the same tags with a role that takes a name, or inside a button",
    '<kbd id="a" role="img" aria-label="Command K">⌘K</kbd><figure><figcaption id="b" role="group" aria-label="Chart">Sales</figcaption></figure><button>Search <kbd id="c" aria-label="Command K">⌘K</kbd></button><time id="d" aria-label="Friday">2026-11-20</time><dfn id="e" aria-label="x">x</dfn>',
    { "#a": "none", "#b": "none", "#c": "none", "#d": "none", "#e": "none" },
    "a role replaces the native semantics, and ARIA 1.2 allows a name on time and definition"
  ),
  edge(
    "icon i with aria-label",
    '<i id="a" class="fa fa-star" aria-label="Favourite"></i>',
    { "#a": "certain" },
    "HTML-AAM i maps to generic: name prohibited"
  ),
  edge(
    "code and strong with aria-label",
    '<code id="a" aria-label="x">y</code><strong id="b" aria-label="x">y</strong>',
    { "#a": "certain", "#b": "certain" },
    "ARIA 1.2 code, strong: name prohibited"
  ),
  edge(
    "a without href",
    '<a id="a" aria-label="x">y</a>',
    { "#a": "certain" },
    "HTML-AAM: a without href is generic"
  ),
  edge(
    "draft-only name prohibited roles with aria-label",
    '<div id="a" role="term" aria-label="value">y</div><div id="b" role="time" aria-label="value">y</div><div id="c" role="mark" aria-label="value">y</div><div id="d" role="suggestion" aria-labelledby="t">y</div><span id="t">T</span>',
    { "#a": "review", "#b": "review", "#c": "review", "#d": "review" },
    "WAI-ARIA 1.2 allows a name on term and time, mark and suggestion only exist in the ARIA 1.3 draft that prohibits it, so drafts only give review (axe aria-allowed-attr pass65)"
  ),
  edge(
    "caption, deletion and superscript roles with aria-label",
    '<div id="a" role="caption" aria-label="x">y</div><div id="b" role="deletion" aria-label="x">y</div><div id="c" role="superscript" aria-label="x">y</div>',
    { "#a": "certain", "#b": "certain", "#c": "certain" },
    "WAI-ARIA 1.2 caption, deletion, superscript: name prohibited"
  ),
  edge(
    "role=generic explicit",
    '<div id="a" role="generic" aria-label="x">y</div>',
    { "#a": "certain" },
    "ARIA 1.2 generic"
  ),
  edge(
    "role presentation with label",
    '<div id="a" role="presentation" aria-label="x">y</div>',
    { "#a": "certain" },
    "ARIA 1.2 conflict resolution leaves generic, which prohibits the name"
  ),
  edge(
    "named roles",
    '<div id="a" role="group" aria-label="x">y</div><nav id="b" aria-label="Main">y</nav><section id="c" aria-label="s">y</section><span id="d" role="img" aria-label="x">y</span>',
    { "#a": "none", "#b": "none", "#c": "none", "#d": "none" },
    "names allowed"
  ),
  edge(
    "table cell and list item",
    '<table><tr><td id="a" aria-label="x">y</td></tr></table><ul><li id="b" aria-label="x">y</li></ul>',
    { "#a": "none", "#b": "none" },
    "cell, listitem allow names"
  ),
  edge(
    "focusable div with aria-label",
    '<div id="a" tabindex="0" aria-label="x">y</div>',
    { "#a": "certain" },
    "ARIA 1.2 5.2.5: authors MUST NOT specify a prohibited property; generic prohibits aria-label whether or not it is focusable"
  ),
  edge(
    "empty aria-label on div",
    '<div id="a" aria-label="">y</div>',
    { "#a": "safe" },
    "an empty aria-label names nothing; not a definite failure"
  ),
  edge(
    "hidden div with aria-label",
    '<div id="a" hidden aria-label="x">y</div>',
    { "#a": "safe" },
    "not in the accessibility tree, no effect on AT"
  ),
  edge(
    "custom element with aria-label",
    `<${SHADOW_TAG} id="a" aria-label="x"></${SHADOW_TAG}>`,
    { "#a": "safe" },
    "custom element role unknown"
  ),
  edge(
    "radix tooltip content",
    '<div id="a" role="tooltip" aria-label="x" data-state="delayed-open">y</div>',
    { "#a": "none" },
    "tooltip allows name"
  ),
  edge(
    "svg g with aria-label",
    '<svg width="9" height="9"><g id="a" aria-label="x"><circle r="3"/></g></svg>',
    { "#a": "none" },
    "SVG-AAM: g with a name maps to group"
  ),
  edge(
    "region named by an image in the referenced heading",
    '<div id="a" role="region" aria-labelledby="t">Sales data</div><h2 id="t"><img alt="Sales" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="10" height="10"></h2>',
    { "#a": "none" },
    "AccName 1.2 takes the img alt text through aria-labelledby, so the region has a name and ARIA 1.2 region allows aria-labelledby"
  ),
  edge(
    "region labeled by a missing id",
    '<div id="a" role="region" aria-labelledby="nope">x</div>',
    { "#a": "none" },
    "the author declared a region, the broken reference is container-name's finding; the generic fallback is a user agent mapping"
  ),
];

const ARIA_REQUIRED: EdgeCase[] = [
  edge(
    "role checkbox without aria-checked",
    '<div id="a" role="checkbox" tabindex="0">x</div>',
    { "#a": "certain" },
    "ACT 4e8ab6 failed example"
  ),
  edge(
    "Radix-like switch without aria-checked",
    '<button id="a" type="button" role="switch" data-state="unchecked">x</button>',
    { "#a": "certain" },
    "ACT 4e8ab6: button has no native checked state"
  ),
  edge(
    "role slider without aria-valuenow",
    '<div id="a" role="slider" tabindex="0" aria-label="v"></div>',
    { "#a": "certain" },
    "ARIA 1.2 slider required aria-valuenow"
  ),
  edge(
    "role combobox without aria-expanded",
    '<div id="a" role="combobox" tabindex="0" aria-label="c"></div>',
    { "#a": "certain" },
    "ARIA 1.2 combobox requires aria-expanded"
  ),
  edge(
    "input role=combobox without aria-expanded",
    '<input id="a" role="combobox" aria-label="c">',
    { "#a": "certain" },
    "ARIA 1.2: input has no native expanded state, so aria-expanded is required (ACT 4e8ab6)"
  ),
  edge(
    "role radio with empty aria-checked",
    '<div id="a" role="radio" aria-checked="" tabindex="0">x</div>',
    { "#a": "certain" },
    "ARIA 1.2: empty value is not set"
  ),
  edge(
    "complete roles",
    '<div id="a" role="checkbox" aria-checked="false" tabindex="0">x</div><div id="b" role="slider" aria-valuenow="3" tabindex="0" aria-label="v"></div><button id="c" role="switch" aria-checked="true" data-state="checked">x</button>',
    { "#a": "none", "#b": "none", "#c": "none" },
    "ACT 4e8ab6 passed"
  ),
  edge(
    "native input with explicit role",
    '<input id="a" type="checkbox" role="switch" aria-label="x"><input id="b" type="range" role="slider" aria-label="x">',
    { "#a": "none", "#b": "none" },
    "ACT 4e8ab6 passed: native checked / value state"
  ),
  edge(
    "heading without level",
    '<div id="a" role="heading">x</div>',
    { "#a": "review" },
    "ARIA 1.2 heading has implicit level 2; rule defers"
  ),
  edge(
    "h2 with role heading",
    '<h2 id="a" role="heading">x</h2>',
    { "#a": "none" },
    "native level"
  ),
  edge(
    "role option without aria-selected",
    '<div role="listbox" aria-label="l"><div id="a" role="option">x</div></div>',
    { "#a": "none" },
    "aria-selected not required in ARIA 1.2"
  ),
  edge(
    "uppercase role",
    '<div id="a" role="CHECKBOX" tabindex="0">x</div>',
    { "#a": "certain" },
    "role tokens compared case-insensitively by UAs; still a checkbox without state"
  ),
  edge(
    "fallback role list",
    '<div id="a" role="switch checkbox" aria-checked="false" tabindex="0">x</div>',
    { "#a": "none" },
    "first valid role switch, aria-checked set"
  ),
  edge(
    "presentation fallback",
    '<div id="a" role="none checkbox">x</div>',
    { "#a": "none" },
    "first valid role is none"
  ),
  edge(
    "heading tags with a widget role",
    '<h2 id="a" role="checkbox" tabindex="0">Remember me</h2><h3 id="b" role="switch" tabindex="0">Dark mode</h3><h4 id="c" role="slider" tabindex="0" aria-label="v">5</h4>',
    { "#a": "certain", "#b": "certain", "#c": "certain" },
    "HTML-AAM: h1-h6 supply only aria-level, so the checked and value states stay required (axe aria-required-attr)"
  ),
  edge(
    "native headings with role heading",
    '<h1 id="a" role="heading">x</h1><h4 id="b" role="heading">x</h4><h6 id="c" role="heading">x</h6>',
    { "#a": "none", "#b": "none", "#c": "none" },
    "HTML-AAM: h1-h6 map aria-level from the tag name"
  ),
  edge(
    "text fields with a checked role",
    '<input id="a" type="text" role="checkbox" aria-label="x"><textarea id="b" role="switch" aria-label="x"></textarea><input id="c" type="button" role="switch" value="Wi-Fi"><select id="d" role="radio" aria-label="x"><option>a</option></select>',
    { "#a": "certain", "#b": "certain", "#c": "certain", "#d": "certain" },
    "HTML-AAM: only checkbox and radio inputs map a checked state (axe aria-required-attr fails these)"
  ),
  edge(
    "checkbox and radio inputs with checked roles",
    '<input id="a" type="checkbox" role="checkbox" aria-label="x"><input id="b" type="checkbox" role="menuitemcheckbox" aria-label="x"><input id="c" type="radio" role="menuitemradio" aria-label="x"><input id="d" type="radio" role="radio" aria-label="x"><input id="e" type="checkbox" switch role="switch" aria-label="x">',
    { "#a": "none", "#b": "none", "#c": "none", "#d": "none", "#e": "none" },
    "HTML-AAM: checkbox and radio inputs map aria-checked from checkedness; ARIA in HTML: authors should not set aria-checked on them"
  ),
  edge(
    "MUI switch input",
    '<span class="MuiSwitch-root"><span class="MuiSwitch-switchBase"><input id="a" class="MuiSwitch-input PrivateSwitchBase-input" type="checkbox" role="switch" aria-label="Notifications"></span></span>',
    { "#a": "none" },
    "native checked state on a checkbox input with role switch"
  ),
  edge(
    "Radix checkbox and Headless UI switch",
    '<button id="a" type="button" role="checkbox" aria-checked="false" data-state="unchecked" value="on">x</button><button id="b" role="switch" type="button" aria-checked="false" tabindex="0">x</button>',
    { "#a": "none", "#b": "none" },
    "required state present"
  ),
  edge(
    "Radix checkbox without aria-checked",
    '<button id="a" type="button" role="checkbox" data-state="unchecked" value="on">x</button>',
    { "#a": "certain" },
    "ACT 4e8ab6: a button has no native checked state"
  ),
  edge(
    "native value elements with value roles",
    '<input id="a" type="number" role="slider" aria-label="x" value="3"><progress id="b" role="meter" value="3" max="10">3</progress><meter id="c" role="meter" value="3" max="10">3</meter><input id="d" type="range" role="slider" aria-label="x">',
    { "#a": "none", "#b": "none", "#c": "none", "#d": "none" },
    "HTML-AAM: range, number, meter and progress map their value"
  ),
  edge(
    "range input with role scrollbar",
    '<input id="a" type="range" role="scrollbar" aria-label="x">',
    { "#a": "review" },
    "the native value covers aria-valuenow; only aria-controls is left, which ARIA 1.3 drafts no longer require"
  ),
  edge(
    "text fields with a value role",
    '<input id="a" type="text" role="slider" aria-label="x" value="3"><select id="b" role="slider" aria-label="x"><option>3</option></select><textarea id="c" role="meter" aria-label="x">3</textarea>',
    { "#a": "review", "#b": "review", "#c": "review" },
    "no spec maps a field's value to aria-valuenow, axe treats it as implicit"
  ),
  edge(
    "checkbox input with a value role",
    '<input id="a" type="checkbox" role="slider" aria-label="x">',
    { "#a": "certain" },
    "HTML-AAM: a checkbox input has a checked state, no numeric value"
  ),
  edge(
    "combobox with a suggestion list",
    '<input id="a" type="text" role="combobox" list="l" aria-label="Fruit"><datalist id="l"><option value="Apple"></option></datalist>',
    { "#a": "review" },
    "HTML-AAM maps the input to combobox without naming aria-expanded, ACT 4e8ab6 leaves implicit roles out"
  ),
  edge(
    "native select and summary with role combobox",
    '<select id="a" role="combobox" aria-label="x"><option>a</option></select><details><summary id="b" role="combobox">More</summary>x</details>',
    { "#a": "none", "#b": "none" },
    "HTML-AAM: a drop-down select and a summary expose their expanded state natively"
  ),
  edge(
    "fields with role scrollbar",
    '<input id="a" type="text" role="scrollbar" aria-label="x"><textarea id="b" role="scrollbar" aria-label="x"></textarea><div id="c" role="scrollbar" aria-valuetext="half"></div>',
    { "#a": "review", "#b": "review", "#c": "review" },
    "each missing attribute is unsure on its own: aria-controls is dropped in ARIA 1.3 drafts, the value comes from the field or aria-valuetext"
  ),
  edge(
    "scrollbar missing a value with nothing to stand in",
    '<div id="a" role="scrollbar" aria-controls="m"></div><main id="m">x</main><div id="b" role="scrollbar" aria-valuetext="half" aria-valuenow=""></div>',
    { "#a": "certain", "#b": "review" },
    "ARIA 1.2 scrollbar requires aria-valuenow; aria-valuetext gives the value in words"
  ),
  edge(
    "list box select and loose summary with role combobox",
    '<select id="a" multiple role="combobox" aria-label="x"><option>a</option></select><select id="b" size="3" role="combobox" aria-label="x"><option>a</option></select><summary id="c" role="combobox" tabindex="0">More</summary>',
    { "#a": "certain", "#b": "certain", "#c": "certain" },
    "HTML-AAM: a list box select and a summary outside details have no expanded state"
  ),
  edge(
    "value roles without a native value",
    '<progress id="a" role="meter" aria-label="x"></progress><input id="b" type="number" role="slider" aria-label="x">',
    { "#a": "certain", "#b": "review" },
    "HTML-AAM sets aria-valuenow only on a determinate progress; an empty number field may still count as a value for some tools"
  ),
  edge(
    "image input with role switch",
    '<input id="a" type="image" role="switch" alt="Dark mode" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">',
    { "#a": "certain" },
    "HTML-AAM: an image button has no checked state"
  ),
  edge(
    "list attribute that points nowhere",
    '<input id="a" type="text" role="combobox" list="missing" aria-label="Fruit">',
    { "#a": "certain" },
    "with no datalist the input is a plain text field with no expanded state"
  ),
  edge(
    "headings and inputs with a combobox role",
    '<h2 id="a" role="combobox" tabindex="0">x</h2><input id="b" type="checkbox" role="combobox" aria-label="x">',
    { "#a": "certain", "#b": "certain" },
    "nothing native supplies aria-expanded on these"
  ),
  edge(
    "MUI select combobox with aria-expanded",
    '<div id="a" role="combobox" aria-expanded="false" aria-haspopup="listbox" tabindex="0" aria-label="age">Ten</div>',
    { "#a": "none" },
    "required state present"
  ),
];

const ROLE: EdgeCase[] = [
  edge(
    "misspelt role",
    '<div id="a" role="buton">x</div>',
    { "#a": "certain" },
    "ACT 674b10 failed example"
  ),
  edge(
    "abstract role",
    '<div id="a" role="widget">x</div><div id="b" role="landmark">x</div>',
    { "#a": "certain", "#b": "certain" },
    "ARIA 1.2: authors MUST NOT use abstract roles"
  ),
  edge(
    "made-up roles",
    '<div id="a" role="input">x</div><span id="b" role="text">x</span>',
    { "#a": "certain", "#b": "review" },
    "ACT 674b10: not defined in ARIA; role=text is a common VoiceOver workaround that axe accepts, so review"
  ),
  edge(
    "unknown doc- role",
    '<div id="a" role="doc-nonsense">x</div>',
    { "#a": "certain" },
    "DPUB-ARIA defines a closed list of doc- roles"
  ),
  edge(
    "case insensitive role",
    '<div id="a" role="Button" tabindex="0">x</div>',
    { "#a": "none" },
    "role tokens compared ASCII case-insensitively by UAs"
  ),
  edge(
    "fallback list with one valid",
    '<div id="a" role="foo button" tabindex="0">x</div><div id="b" role="button foo" tabindex="0">x</div>',
    { "#a": "none", "#b": "none" },
    "ACT 674b10: at least one valid token"
  ),
  edge(
    "empty and whitespace role",
    '<div id="a" role="">x</div><div id="b" role="   ">x</div>',
    { "#a": "none", "#b": "none" },
    "ACT 674b10 inapplicable: no tokens"
  ),
  edge(
    "dpub and graphics roles",
    '<section id="a" role="doc-chapter">x</section><svg id="b" role="graphics-symbol" aria-label="x" width="9" height="9"></svg>',
    { "#a": "none", "#b": "none" },
    "DPUB-ARIA, Graphics-ARIA"
  ),
  edge(
    "presentation none directory",
    '<div id="a" role="none presentation">x</div><ul id="b" role="directory"><li>x</li></ul>',
    { "#a": "none", "#b": "none" },
    "defined roles"
  ),
  edge(
    "hidden element with bad role",
    '<div id="a" hidden role="buton">x</div>',
    { "#a": "safe" },
    "ACT 674b10 applies only to elements in the accessibility tree"
  ),
  edge(
    "role inside template",
    '<template id="a"><div role="buton"></div></template>',
    { "#a": "none" },
    "template content not rendered"
  ),
  edge(
    "radix menu roles",
    '<div id="a" role="menu" data-state="open"><div id="b" role="menuitem" tabindex="-1">x</div></div>',
    { "#a": "none", "#b": "none" },
    "valid"
  ),
];

const OWNS_REFLECTED = "ariaOwnsElements" in Element.prototype;

const ARIA_PARENT: EdgeCase[] = [
  {
    expect: { "#l": OWNS_REFLECTED ? "none" : "certain" },
    html: '<div id="a" role="list" aria-label="Steps"></div><div id="l" role="listitem">One</div>',
    name: "listitem owned through ariaOwnsElements",
    setup: (root) => {
      const list = root.querySelector("#a");

      if (list) {
        Reflect.set(list, "ariaOwnsElements", [root.querySelector("#l")]);
      }
    },
    why: "where the engine reflects aria-owns (Firefox) the list owns the item and aria-owns is left empty; where it doesn't (Chromium) the item really has no list parent",
  },
  edge(
    "tab without tablist",
    '<div><div id="a" role="tab" tabindex="0">x</div></div>',
    { "#a": "certain" },
    "ACT ff89c9 failed: no tablist"
  ),
  edge(
    "listitem in nav",
    '<nav><div id="a" role="listitem">x</div></nav>',
    { "#a": "certain" },
    "ACT ff89c9"
  ),
  edge(
    "option inside menu",
    '<div role="menu"><div id="a" role="option">x</div></div>',
    { "#a": "certain" },
    "ACT ff89c9: option needs listbox or group"
  ),
  edge(
    "tab inside labeled region between tablist",
    '<div role="tablist"><section aria-label="r"><div id="a" role="tab">x</div></section></div>',
    { "#a": "certain" },
    "region is not transparent"
  ),
  edge(
    "listitem with presentational list",
    '<ul role="presentation"><li id="a" role="listitem">x</li></ul>',
    { "#a": "certain" },
    "ACT ff89c9: presentation removes the list role"
  ),
  edge(
    "tab through generic wrapper",
    '<div role="tablist"><div><div id="a" role="tab">x</div></div></div>',
    { "#a": "none" },
    "ACT ff89c9: generic ancestors are skipped"
  ),
  edge(
    "menuitem through li role none",
    '<ul role="menu"><li role="none"><a id="a" role="menuitem" href="/">x</a></li></ul>',
    { "#a": "none" },
    "APG menu pattern"
  ),
  edge(
    "option in group in listbox",
    '<div role="listbox" aria-label="l"><div role="group"><div id="a" role="option">x</div></div></div>',
    { "#a": "none" },
    "group allowed"
  ),
  edge(
    "row in native table sections",
    '<table><tbody><tr id="a" role="row"><td>x</td></tr></tbody></table>',
    { "#a": "none" },
    "tbody is rowgroup"
  ),
  edge(
    "owned by aria-owns",
    '<div role="tablist" aria-owns="a"></div><div id="a" role="tab">x</div>',
    { "#a": "none" },
    "ARIA owns sets the parent"
  ),
  edge(
    "slotted into shadow tablist",
    `<${SHADOW_TAG} data-shadow='<div role="tablist"><slot></slot></div>'><div id="a" role="tab">x</div></${SHADOW_TAG}>`,
    { "#a": "none" },
    "flat tree parent is the tablist"
  ),
  edge(
    "hidden orphan tab",
    '<div hidden><div id="a" role="tab">x</div></div><div aria-hidden="true"><div id="b" role="tab">x</div></div>',
    { "#a": "none", "#b": "none" },
    "ACT ff89c9 applies only to elements in the accessibility tree"
  ),
  edge(
    "inside custom element",
    `<${SHADOW_TAG} data-shadow="<slot></slot>"><div id="a" role="tab">x</div></${SHADOW_TAG}>`,
    { "#a": "safe" },
    "custom element role unknown"
  ),
  edge(
    "Radix tabs",
    '<div role="tablist" aria-orientation="horizontal" data-orientation="horizontal"><button id="a" type="button" role="tab" aria-selected="true" data-state="active">A</button></div>',
    { "#a": "none" },
    "valid"
  ),
  edge(
    "uppercase parent role",
    '<div role="TABLIST"><div id="a" role="tab">x</div></div>',
    { "#a": "none" },
    "role tokens case-insensitive"
  ),
  edge(
    "listitem in plain ul",
    '<ul><li id="a" role="listitem">x</li></ul>',
    { "#a": "none" },
    "ul is list"
  ),
  edge(
    "listitem directly in body",
    '<div id="a" role="listitem">x</div>',
    { "#a": "certain" },
    "ACT ff89c9"
  ),
];

const ARIA_CHILDREN: EdgeCase[] = [
  edge(
    "tablist holds the action buttons its tabs name in aria-actions",
    '<div id="a" role="tablist" aria-label="Sharks"><div><button role="tab" aria-selected="true" aria-actions="x1">Nurse</button><div><button id="x1" tabindex="-1" aria-label="Actions" aria-haspopup="true" aria-expanded="false" aria-controls="m1"></button><ul id="m1" role="menu" aria-label="Actions"><li role="menuitem">Close</li></ul></div></div></div>',
    { "#a": "review" },
    "APG tabs with action buttons: the ARIA 1.3 draft allows an item's aria-actions targets inside the tablist, ARIA 1.2 does not"
  ),
  edge(
    "tablist holds a focusable button no tab names in aria-actions",
    '<div id="a" role="tablist" aria-label="Sharks"><div><button role="tab" aria-selected="true">Nurse</button><div><button id="x1" aria-label="Actions"></button></div></div></div>',
    { "#a": "review" },
    "ARIA 1.2 5.2.6: at least one instance of one required owned element is expected, so a button beside real tabs is no proven failure"
  ),
  edge(
    "posthog.com pause button beside tabs",
    '<div id="a" role="tablist" aria-label="Demos"><button>Pause</button><button role="tab" aria-selected="true">x</button></div>',
    { "#a": "review" },
    "ARIA 1.2 5.2.6: the tablist owns a tab"
  ),
  edge(
    "tablist holds a button",
    '<div id="a" role="tablist"><button>Tab</button></div>',
    { "#a": "certain" },
    "ACT bc4a75 failed: owned button is not a tab"
  ),
  edge(
    "list holds a link",
    '<div id="a" role="list"><a href="/">x</a></div>',
    { "#a": "certain" },
    "ACT bc4a75"
  ),
  edge(
    "table holds bare cells",
    '<div id="a" role="table"><div role="cell">x</div></div>',
    { "#a": "certain" },
    "ACT bc4a75: cell needs a row"
  ),
  edge(
    "menu holds a link",
    '<div id="a" role="menu"><a href="/">x</a></div>',
    { "#a": "certain" },
    "ACT bc4a75"
  ),
  edge(
    "valid tablist",
    '<div id="a" role="tablist"><div role="tab">x</div><div role="tab">y</div></div>',
    { "#a": "none" },
    "ACT bc4a75 passed"
  ),
  edge(
    "listbox with group",
    '<div id="a" role="listbox" aria-label="l"><div role="group"><div role="option">x</div></div></div>',
    { "#a": "none" },
    "group allowed"
  ),
  edge(
    "list with li children",
    '<div id="a" role="list"><li>x</li><li>y</li></div>',
    { "#a": "none" },
    "HTML-AAM li in list role is listitem"
  ),
  edge(
    "presentation wrapper",
    '<div id="a" role="list"><div role="presentation"><div role="listitem">x</div></div></div>',
    { "#a": "none" },
    "ACT bc4a75: presentational nodes skipped"
  ),
  edge(
    "busy list",
    '<div id="a" role="tablist" aria-busy="true"><button>x</button></div>',
    { "#a": "none" },
    "ARIA 1.2 aria-busy: required owned elements may be missing"
  ),
  edge(
    "hidden container and hidden child",
    '<div id="a" role="tablist" hidden><button>x</button></div><div id="b" role="tablist"><button hidden>x</button><div role="tab">t</div></div>',
    { "#a": "none", "#b": "none" },
    "ACT bc4a75: only accessibility tree"
  ),
  edge(
    "aria-hidden separator in listbox",
    '<div id="a" role="listbox" aria-label="l"><div role="option">x</div><div aria-hidden="true" class="h-px"></div></div>',
    { "#a": "none" },
    "shadcn select separator hidden from AT"
  ),
  edge(
    "MUI menu with divider",
    '<ul id="a" role="menu"><li role="menuitem" tabindex="0">x</li><hr class="MuiDivider-root"><li role="menuitem" tabindex="-1">y</li></ul>',
    { "#a": "none" },
    "separator allowed in menu"
  ),
  edge(
    "Radix tabs list",
    '<div id="a" role="tablist" aria-orientation="horizontal"><button type="button" role="tab" aria-selected="true" data-state="active">A</button><button type="button" role="tab" aria-selected="false" data-state="inactive" tabindex="-1">B</button></div>',
    { "#a": "none" },
    "valid"
  ),
  edge(
    "aria-owns brings tab in",
    '<div id="a" role="tablist" aria-owns="t"></div><div id="t" role="tab">x</div>',
    { "#a": "none" },
    "owned tab"
  ),
  edge(
    "heading in tablist",
    '<div id="a" role="tablist"><h3>Title</h3><div role="tab">x</div></div>',
    { "#a": "safe" },
    "non interactive heading; screen reader effect varies"
  ),
  edge(
    "custom element child",
    `<div id="a" role="list"><${SHADOW_TAG}></${SHADOW_TAG}></div>`,
    { "#a": "safe" },
    "custom element role unknown"
  ),
  edge(
    "material.angular.dev items with a role on a custom tag",
    '<mat-list id="a" role="list"><mat-list-item role="listitem">x</mat-list-item></mat-list><div id="b" role="listbox"><mat-option role="option" aria-selected="false">x</mat-option></div><div id="c" role="list"><app-row><div role="listitem">x</div></app-row></div><div id="d" role="list"><app-row><a href="/x">x</a></app-row></div><div id="e" role="list"><mat-row role="button" tabindex="0">x</mat-row></div>',
    { "#a": "none", "#b": "none", "#c": "none", "#d": "safe", "#e": "certain" },
    "a role attribute wins over whatever the element sets itself; an unregistered wrapper only passes its children through"
  ),
  edge(
    "grid with rows and cells",
    '<div id="a" role="grid"><div role="row"><div role="gridcell">x</div></div></div>',
    { "#a": "none" },
    "valid"
  ),
  edge(
    "template child",
    '<div id="a" role="list"><template><button></button></template><div role="listitem">x</div></div>',
    { "#a": "none" },
    "template not rendered"
  ),
];

const HIDDEN_FOCUS: EdgeCase[] = [
  edge(
    "button inside aria-hidden",
    '<div aria-hidden="true"><button id="a">x</button></div>',
    { "#a": "certain" },
    "ACT 6cfa84 failed example 1"
  ),
  edge(
    "link with aria-hidden",
    '<a id="a" href="/" aria-hidden="true">x</a>',
    { "#a": "certain" },
    "ACT 6cfa84"
  ),
  edge(
    "tabindex 0 div",
    '<div aria-hidden="true"><div id="a" tabindex="0">x</div></div>',
    { "#a": "certain" },
    "ACT 6cfa84"
  ),
  edge(
    "uppercase TRUE",
    '<div aria-hidden="TRUE"><button id="a">x</button></div>',
    { "#a": "certain" },
    "ARIA token values case-insensitive"
  ),
  edge(
    "summary in aria-hidden details",
    '<details aria-hidden="true"><summary id="a">more</summary>x</details>',
    { "#a": "certain" },
    "ACT 6cfa84"
  ),
  edge(
    "taken out of tab order",
    '<div aria-hidden="true"><button id="a" tabindex="-1">x</button></div>',
    { "#a": "none" },
    "ACT 6cfa84 passed example"
  ),
  edge(
    "disabled controls",
    '<div aria-hidden="true"><button id="a" disabled>x</button><input id="b" disabled></div>',
    { "#a": "none", "#b": "none" },
    "ACT 6cfa84 passed: not focusable"
  ),
  edge(
    "hidden with display none",
    '<div aria-hidden="true" style="display:none"><button id="a">x</button></div>',
    { "#a": "none" },
    "ACT 6cfa84 passed example: content hidden by CSS is not focusable"
  ),
  edge(
    "hidden with visibility hidden",
    '<div aria-hidden="true" style="visibility:hidden"><a id="a" href="/">x</a></div>',
    { "#a": "none" },
    "ACT 6cfa84: visibility hidden removes from focus order"
  ),
  edge(
    "hidden attribute",
    '<div aria-hidden="true" hidden><button id="a">x</button></div>',
    { "#a": "none" },
    "not focusable"
  ),
  edge(
    "inert",
    '<div aria-hidden="true" inert><button id="a">x</button></div>',
    { "#a": "none" },
    "HTML inert: not focusable"
  ),
  edge(
    "aria-hidden false",
    '<div aria-hidden="false"><button id="a">x</button></div>',
    { "#a": "none" },
    "not hidden"
  ),
  edge(
    "anchor without href",
    '<div aria-hidden="true"><a id="a">x</a><input id="b" type="hidden"></div>',
    { "#a": "none", "#b": "none" },
    "not focusable"
  ),
  edge(
    "Radix focus guard",
    '<span id="a" data-radix-focus-guard="" tabindex="0" aria-hidden="true" style="outline:none;opacity:0;position:fixed;pointer-events:none"></span>',
    { "#a": "none" },
    "a library focus guard moves focus on arrival"
  ),
  edge(
    "Base UI focus guard",
    '<span id="a" data-type="inside" aria-hidden="true" tabindex="0" data-base-ui-focus-guard="" style="clip-path:inset(50%);overflow:hidden;white-space:nowrap;border:0;padding:0;width:1px;height:1px;margin:0;position:fixed;top:0;left:0"></span>',
    { "#a": "none" },
    "a library focus guard moves focus on arrival"
  ),
  edge(
    "Tabster dummy (Fluent UI)",
    '<i id="a" tabindex="0" role="none" data-tabster-dummy="" aria-hidden="true" style="position:fixed;height:1px;width:1px;opacity:0.001;z-index:-1;content-visibility:hidden;top:0;left:0"></i>',
    { "#a": "none" },
    "a library focus guard moves focus on arrival"
  ),
  edge(
    "Ariakit focus trap",
    '<span id="a" data-focus-trap="x" tabindex="0" aria-hidden="true" style="border:0;clip-path:inset(50%);height:1px;margin:-1px;overflow:hidden;padding:0;position:absolute;white-space:nowrap;width:1px"></span>',
    { "#a": "none" },
    "a library focus guard moves focus on arrival"
  ),
  edge(
    "Primer focus trap",
    '<span id="a" class="sentinel" tabindex="0" aria-hidden="true" style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border-width:0"></span>',
    { "#a": "none" },
    "a library focus guard moves focus on arrival"
  ),
  edge(
    "PrimeNG focus trap",
    '<span id="a" class="p-hidden-accessible" tabindex="0" role="presentation" aria-hidden="true" data-p-hidden-accessible="true" data-p-hidden-focusable="true" style="border:0;clip:rect(0,0,0,0);height:1px;margin:-1px;opacity:0;overflow:hidden;padding:0;pointer-events:none;position:absolute;white-space:nowrap;width:1px"></span>',
    { "#a": "none" },
    "a library focus guard moves focus on arrival"
  ),
  edge(
    "clear checkbox in a closed filter group (oceane.com.br)",
    '<div aria-hidden="true" style="height:0;overflow:hidden"><label for="a">Kits</label><input type="checkbox" id="a" style="opacity:0"></div>',
    { "#a": "certain" },
    "a checkbox is a choice, never a focus guard, and the drawn box beside it does not take focus"
  ),
  edge(
    "button inside a hidden focus trap container",
    '<div data-focus-trap="x" aria-hidden="true"><button id="a">x</button></div>',
    { "#a": "certain" },
    "the mark is on a container, not on an empty guard, ACT 6cfa84"
  ),
  edge(
    "unmarked almost invisible focusable box",
    '<i id="a" aria-hidden="true" tabindex="0" style="position:fixed;height:1px;width:1px;opacity:0.001"></i>',
    { "#a": "review" },
    "looks like a guard but no library vouches for it"
  ),
  edge(
    "unmarked invisible focusable span",
    '<span id="a" aria-hidden="true" tabindex="0" style="opacity:0;position:fixed"></span>',
    { "#a": "review" },
    "looks like a guard but no library vouches for it"
  ),
  edge(
    "closed modal sidebars parked beside the page (msmode.nl)",
    '<div role="dialog" aria-modal="true" aria-hidden="true" aria-label="Sign in" style="position:fixed;top:0;left:100vw;width:300px;height:300px"><button id="a">x</button></div><div role="dialog" aria-modal="true" aria-hidden="true" aria-label="Register" style="position:fixed;top:0;left:100vw;width:300px;height:300px"><button id="b">y</button></div>',
    { "#a": "certain", "#b": "certain" },
    "no dialog is open, and tab reaches the buttons in both"
  ),
  edge(
    "open modal whose root has no size and holds a fixed panel",
    '<div role="dialog" aria-modal="true" aria-hidden="true" aria-label="Sign in" style="position:absolute;top:0;left:0;width:0;height:0"><div style="position:fixed;top:0;left:0;width:300px;height:300px"><button tabindex="-1">x</button></div></div><div aria-hidden="true"><button id="a">y</button></div>',
    { "#a": "review" },
    "the panel is on screen, so the dialog counts as open"
  ),
  edge(
    "aria-modal dialog open",
    '<div id="d" role="dialog" aria-modal="true" aria-label="d"><button>in</button></div><div aria-hidden="true"><button id="a">x</button></div>',
    { "#a": "review", "#d": "none" },
    "rule design: modal traps focus, one review on the first element behind it"
  ),
  edge(
    "svg link in aria-hidden svg",
    '<svg aria-hidden="true" width="20" height="20"><a id="a" href="#x"><circle cx="10" cy="10" r="8"/></a></svg>',
    { "#a": "certain" },
    "SVG a with href is focusable, ACT 6cfa84"
  ),
  edge(
    "contenteditable in aria-hidden",
    '<div aria-hidden="true"><div id="a" contenteditable="true">x</div></div>',
    { "#a": "certain" },
    "focusable editing host"
  ),
  edge(
    "contenteditable false",
    '<div aria-hidden="true"><div id="a" contenteditable="false">x</div></div>',
    { "#a": "none" },
    "not focusable"
  ),
];

const NESTED: EdgeCase[] = [
  edge(
    "button inside link",
    '<a id="a" href="/"><button>x</button></a>',
    { "#a": "review" },
    "HTML content model only: ARIA 1.2 link has no presentational children, so ACT 307n5z does not apply"
  ),
  edge(
    "link that tab skips inside button",
    '<button id="a">Save <a href="/" tabindex="-1">x</a></button>',
    { "#a": "review" },
    "ACT 307n5z asks for a control in sequential focus order, and this one is not"
  ),
  edge(
    "link inside button",
    '<button id="a"><a href="/">x</a></button>',
    { "#a": "certain" },
    "ACT 307n5z"
  ),
  edge(
    "input inside link",
    '<a id="a" href="/"><input aria-label="x"></a>',
    { "#a": "review" },
    "HTML content model only, link children are not presentational"
  ),
  edge(
    "tabindex 0 inside button",
    '<button id="a"><span tabindex="0">x</span></button>',
    { "#a": "certain" },
    "ACT 307n5z: focusable descendant"
  ),
  edge(
    "summary inside button",
    '<button id="a"><details><summary>x</summary></details></button>',
    { "#a": "certain" },
    "ACT 307n5z"
  ),
  edge(
    "card link with plain content",
    '<a id="a" href="/" class="card"><div>Title</div><p>desc</p><img alt="" src="x.png"></a>',
    { "#a": "none" },
    "no interactive descendant"
  ),
  edge(
    "disabled inner button",
    '<a id="a" href="/"><button disabled>x</button></a>',
    { "#a": "safe" },
    "not focusable; still invalid HTML but not a focus problem"
  ),
  edge(
    "hidden inner button",
    '<a id="a" href="/"><button hidden>x</button><button style="display:none">y</button></a>',
    { "#a": "none" },
    "ACT 307n5z: not in focus order"
  ),
  edge(
    "anchor without href outer",
    '<a id="a"><button>x</button></a>',
    { "#a": "none" },
    "outer is not interactive"
  ),
  edge(
    "hidden inputs",
    '<button id="a"><input type="hidden" value="1">x</button>',
    { "#a": "none" },
    "not interactive"
  ),
  edge(
    "inner tabindex -1",
    '<a id="a" href="/"><span tabindex="-1">x</span></a>',
    { "#a": "none" },
    "ACT 307n5z passed: not in sequential focus order, and the span is no control"
  ),
  edge(
    "lampe.de scroll row and haaretz.co.il icon kept out of the tab order",
    '<a id="a" href="/lamp"><div tabindex="-1" style="display:flex;overflow-x:auto;width:80px"><img alt="Lamp" src="x.png"></div></a><button id="b" aria-label="Close"><svg role="img" aria-hidden="true" tabindex="-1" width="9" height="9"><circle r="3"/></svg></button>',
    { "#a": "none", "#b": "none" },
    "tabindex=-1 takes the scroll row out of the tab order, and nothing in it is a control"
  ),
  edge(
    "controls kept out of the tab order",
    '<a id="a" href="/x">Lamp <span role="button" tabindex="-1">Save</span></a><a id="b" href="/y">Shoe <button tabindex="-1">Save</button></a><a id="c" href="/z">Hat <span role="option" tabindex="-1">Red</span></a>',
    { "#a": "review", "#b": "review", "#c": "review" },
    "a role or a native button still makes the inner element a control"
  ),
  edge(
    "players and lists kept out of the tab order",
    '<a id="a" href="/x"><video controls tabindex="-1" width="80" height="40"></video></a><a id="b" href="/y">Size <span role="listbox" tabindex="-1">M</span></a><a id="c" href="/z"><video tabindex="-1" width="80" height="40"></video></a>',
    { "#a": "review", "#b": "review", "#c": "none" },
    "HTML treats a player with controls as interactive, and a listbox takes keys"
  ),
  edge(
    "hidden outer",
    '<div hidden><a id="a" href="/"><button>x</button></a></div>',
    { "#a": "none" },
    "not rendered"
  ),
  edge(
    "radix span with data-state",
    '<button id="a" data-state="closed"><span data-state="closed">x</span></button>',
    { "#a": "none" },
    "not interactive"
  ),
  edge(
    "svg link inside button",
    '<button id="a"><svg width="9" height="9"><a href="#x"><circle r="3"/></a></svg></button>',
    { "#a": "certain" },
    "SVG link is focusable, ACT 307n5z"
  ),
  edge(
    "inert inner",
    '<a id="a" href="/"><span inert><button>x</button></span></a>',
    { "#a": "none" },
    "inert is not focusable"
  ),
  edge(
    "link inside an aria-disabled button",
    '<div id="a" role="button" tabindex="0" aria-disabled="true">Buy <a href="/terms">terms</a></div>',
    { "#a": "any" },
    "ARIA 1.2 aria-disabled does not remove the link from the focus order, and button children are presentational (ACT 307n5z)"
  ),
  edge(
    "editing host inside a tab",
    '<div role="tablist"><div id="a" role="tab" tabindex="0" aria-selected="true">Draft <span contenteditable="true">title</span></div></div>',
    { "#a": "any" },
    "HTML editing hosts are focusable and ARIA 1.2 tab children are presentational (ACT 307n5z)"
  ),
  edge(
    "button in a shadow root inside a button",
    '<div id="a" role="button" tabindex="0">Tag <span id="h"><template shadowrootmode="open"><button>x</button></template></span></div>',
    { "#a": "any" },
    "the shadow button is a flat tree descendant of the button, whose ARIA 1.2 children are presentational"
  ),
];

const DUP_ID: EdgeCase[] = [
  edge(
    "label for duplicated id",
    '<label id="a" for="x">Name</label><input id="x"><input id="x">',
    { "#a": "review" },
    "rule defers"
  ),
  edge(
    "labelledby list with one duplicate",
    '<span id="t1">A</span><span id="t2">B</span><span id="t2">C</span><button id="a" aria-labelledby="t1 t2"></button>',
    { "#a": "review" },
    "rule defers"
  ),
  edge(
    "describedby duplicate",
    '<p id="d">x</p><p id="d">y</p><input id="a" aria-label="n" aria-describedby="d">',
    { "#a": "review" },
    "rule defers"
  ),
  edge(
    "suedkurier.de icons that share a title id and its words",
    '<button><svg id="a" role="img" aria-labelledby="fav"><title id="fav">Favorite</title></svg></button><button><svg id="b" role="img" aria-labelledby="fav"><title id="fav">Favorite</title></svg></button>',
    { "#a": "none", "#b": "none" },
    "AccName 1.2 2B: either match gives the same name"
  ),
  edge(
    "icons that share a title id with other words",
    '<button><svg id="a" role="img" aria-labelledby="fav"><title id="fav">Favorite</title></svg></button><button><svg id="b" role="img" aria-labelledby="fav"><title id="fav">Share</title></svg></button>',
    { "#a": "review", "#b": "review" },
    "AccName 1.2 2B: the second icon takes the name of the first"
  ),
  edge(
    "same words with a name of its own",
    '<span id="t">Size</span><span id="t" aria-label="Color">Size</span><button id="a" aria-labelledby="t"></button>',
    { "#a": "review" },
    "AccName 1.2 2C: aria-label replaces the text"
  ),
  edge(
    "unique references",
    '<label id="a" for="x">Name</label><input id="x"><span id="t">A</span><button id="b" aria-labelledby="t"></button>',
    { "#a": "none", "#b": "none" },
    "unique"
  ),
  edge(
    "duplicate id not referenced",
    '<div id="z"></div><div id="z"></div><button id="a">x</button>',
    { "#a": "none" },
    "WCAG 2.2 removed 4.1.1"
  ),
  edge(
    "case sensitive ids",
    '<span id="T">A</span><span id="t">B</span><button id="a" aria-labelledby="t"></button>',
    { "#a": "none" },
    "HTML ids are case-sensitive"
  ),
  edge(
    "duplicate inside template",
    '<span id="t">A</span><template><span id="t">B</span></template><button id="a" aria-labelledby="t"></button>',
    { "#a": "none" },
    "template content is a separate fragment"
  ),
  edge(
    "same id in shadow tree",
    `<span id="t">A</span><${SHADOW_TAG} data-shadow='<span id="t">B</span>'></${SHADOW_TAG}><button id="a" aria-labelledby="t"></button>`,
    { "#a": "none" },
    "shadow roots are separate id scopes"
  ),
  edge(
    "whitespace labelledby",
    '<span id="t">A</span><span id="t">B</span><button id="a" aria-labelledby="   ">x</button>',
    { "#a": "none" },
    "no tokens"
  ),
];

const DUP_EXTRA: EdgeCase[] = [
  edge(
    "copies of a select",
    '<a id="a" href="/x" aria-describedby="d">Buy</a><select id="d"><option>One</option><option>Two</option></select><select id="d"><option>One</option><option>Two</option></select>',
    { "#a": "review" },
    "a field is read by its value, and the markup of two copies does not show which option is picked"
  ),
  edge(
    "copies of words around a custom element",
    '<a id="a" href="/x" aria-describedby="d">Buy</a><span id="d"><b>In</b> <x-stock></x-stock></span><span id="d"><b>In</b> <x-stock></x-stock></span>',
    { "#a": "review" },
    "a custom element can draw words that its markup does not show"
  ),
  edge(
    "copies of words around an input",
    '<a id="a" href="/x" aria-describedby="d">Buy</a><span id="d">Qty <input value="1"></span><span id="d">Qty <input value="1"></span>',
    { "#a": "review" },
    "the typed value is part of the description and is not in the markup"
  ),
  edge(
    "rnz.co.nz one story laid out twice",
    '<a id="a" href="/x" aria-describedby="d">Story</a><span id="d" class="wide"><time>31m ago</time></span><a id="b" href="/x" aria-describedby="d">Story</a><span id="d" hidden><time>31m ago</time></span>',
    { "#a": "none", "#b": "none" },
    "both copies hold the same markup, so the description is the same whichever one is read"
  ),
  edge(
    "copies that show the same words around different pictures",
    '<a id="a" href="/x" aria-describedby="d">Story</a><span id="d"><i>New</i><img src="/x.png" alt="live"></span><span id="d"><i>New</i><img src="/x.png" alt="ended"></span>',
    { "#a": "review" },
    "the alt text differs, so the first match may be the wrong one"
  ),
  edge(
    "a copy with a name of its own",
    '<a id="a" href="/x" aria-describedby="d">Story</a><span id="d"><i>New</i></span><span id="d" aria-label="Old"><i>New</i></span>',
    { "#a": "review" },
    "aria-label replaces the words inside"
  ),
  edge(
    "React useId collision across two forms",
    '<label id="a" for=":r1:">Email</label><input id=":r1:"><label id="b" for=":r1:">Email</label><input id=":r1:">',
    { "#a": "review", "#b": "review" },
    "rule defers; ids with colons must still be matched"
  ),
  edge(
    "MUI labelledby combo with duplicate",
    '<label id="lbl">Age</label><label id="lbl">Other</label><div id="a" role="combobox" aria-expanded="false" tabindex="0" aria-labelledby="lbl a">Ten</div>',
    { "#a": "review" },
    "rule defers"
  ),
  edge(
    "aria-controls duplicate",
    '<div id="p"></div><div id="p"></div><button id="a" aria-controls="p">x</button>',
    { "#a": "safe" },
    "aria-controls is out of the rule's scope; WCAG 2.2 dropped 4.1.1"
  ),
];

const LIST: EdgeCase[] = [
  edge(
    "div in ul with no items",
    '<ul id="a"><div>y</div></ul>',
    { "#a": "certain" },
    "HTML ul content model, and ARIA 1.2 list owns no listitem"
  ),
  edge(
    "elastic.co link beside real items",
    '<ul id="a"><li>x</li><a href="/">y</a></ul>',
    { "#a": "review" },
    "ARIA 1.2 5.2.6: the list still owns an item"
  ),
  edge(
    "stytch.com items wrapped in a div",
    '<ul id="a"><div><li id="b">x</li></div><div><li>y</li></div></ul>',
    { "#a": "review", "#b": "none" },
    "ARIA 1.2: an owned element is any DOM descendant, and the generic div between is skipped"
  ),
  edge(
    "timberland.co.za items of a role=list ul wrapped in display:contents",
    '<ul id="a" role="list"><div style="display:contents"><li id="b">x</li><li id="c">y</li></div></ul>',
    { "#a": "review", "#b": "none", "#c": "none" },
    "role=list repeats the native role, so the list asks once for all its items"
  ),
  edge(
    "role=list ul with a heading and wrapped items",
    '<ul id="a" role="list"><h3>News</h3><div><li id="b">x</li></div></ul>',
    { "#a": "review", "#b": "none" },
    "the wrapped item decides, the heading is left to aria-children"
  ),
  edge(
    "role=list ul that holds a heading but wraps no item",
    '<ul id="a" role="list"><h3>News</h3><li id="b">x</li><div><li id="c" role="listitem">y</li></div></ul>',
    { "#a": "none", "#b": "none", "#c": "none" },
    "aria-children judges the children of an explicit list, and an item with its own role is exposed"
  ),
  edge(
    "role=list ul with items behind a role=none wrapper",
    '<ul id="a" role="list"><div role="none"><li id="b">x</li><li id="c">y</li></div></ul>',
    { "#a": "review", "#b": "none", "#c": "none" },
    "one question about the wrapper covers every item behind it"
  ),
  edge(
    "role=list ul with items inside links",
    '<ul id="a" role="list"><a href="/x"><li id="b">x</li></a><a href="/y"><li id="c">y</li></a></ul>',
    { "#a": "none", "#b": "certain", "#c": "certain" },
    "each item already fails on its own, because a link cuts it off from the list"
  ),
  edge(
    "role=list ul whose wrapped item is hidden",
    '<ul id="a" role="list"><div>Empty<li hidden>x</li></div></ul>',
    { "#a": "none" },
    "a hidden item is not announced, so nothing is wrapped"
  ),
  edge(
    "role=list ul that holds only words",
    '<ul id="a" role="list">Nothing here yet</ul>',
    { "#a": "none" },
    "aria-children judges the children of an explicit list"
  ),
  edge(
    "role=none ul with wrapped items",
    '<ul id="a" role="none"><div style="display:contents"><li>x</li></div></ul>',
    { "#a": "none" },
    "the list role is gone, so there is no list to break"
  ),
  edge(
    "presentational wrapper inside a stray div",
    '<ul id="a"><div><div role="presentation"><li id="b">x</li></div></div></ul>',
    { "#a": "review", "#b": "none" },
    "ARIA 1.2: an owned element is any DOM descendant, and presentational elements between are skipped"
  ),
  edge(
    "empty custom element beside items",
    '<ul id="a"><li>x</li><x-row></x-row></ul>',
    { "#a": "review" },
    "HTML ul content model; the element may render an item once it is defined"
  ),
  edge(
    "dub.co empty divider in ul",
    '<ul id="a"><li>x</li><div class="h-px" style="height:1px;background:#ddd"></div><li>y</li></ul>',
    { "#a": "none" },
    "an empty div exposes nothing to a screen reader"
  ),
  edge(
    "unnamed image beside items",
    '<ul id="a"><li>x</li><div><img src="/x.png" alt="Logo"></div></ul>',
    { "#a": "review" },
    "an image in the list is content"
  ),
  edge(
    "li outside list",
    '<div><li id="a">x</li></div>',
    { "#a": "certain" },
    "HTML li content model, axe listitem"
  ),
  edge(
    "p in ol",
    '<ol id="a"><p>y</p></ol>',
    { "#a": "certain" },
    "content model"
  ),
  edge(
    "clean lists",
    '<ul id="a"><li>x</li><li>y<ul id="b"><li>z</li></ul></li></ul><ol id="c" style="list-style:none"><li value="2">x</li></ol>',
    { "#a": "none", "#b": "none", "#c": "none" },
    "valid"
  ),
  edge(
    "script and template children",
    '<ul id="a"><script type="text/x"></script><template><div></div></template><li>x</li></ul>',
    { "#a": "none" },
    "script-supporting elements allowed"
  ),
  edge(
    "list with explicit role",
    '<ul id="a" role="list"><div>y</div></ul><ul id="b" role="tablist"><div>y</div></ul>',
    { "#a": "safe", "#b": "none" },
    "explicit role changes semantics"
  ),
  edge(
    "div role listitem in ul",
    '<ul id="a"><div role="listitem">x</div></ul>',
    { "#a": "none" },
    "ARIA listitem"
  ),
  edge(
    "li inside role list",
    '<div role="list"><li id="a">x</li></div>',
    { "#a": "none" },
    "HTML-AAM: li in role=list is listitem"
  ),
  edge(
    "hidden stray child",
    '<ul id="a"><li>x</li><div hidden>y</div><div style="display:none">z</div></ul>',
    { "#a": "none" },
    "not rendered"
  ),
  edge(
    "aria-hidden stray child",
    '<ul id="a"><li>x</li><div aria-hidden="true">y</div></ul>',
    { "#a": "safe" },
    "hidden from AT, list semantics intact"
  ),
  edge(
    "li inside hidden div",
    '<div hidden><li id="a">x</li></div><div aria-hidden="true"><li id="b">x</li></div>',
    { "#a": "none", "#b": "safe" },
    "not rendered / not in accessibility tree"
  ),
  edge(
    "display contents wrapper",
    '<ul id="a"><div style="display:contents"><li id="b">x</li></div></ul>',
    { "#a": "review", "#b": "none" },
    "rule defers, and one question on the list covers its items"
  ),
  edge(
    "menu toolbar",
    '<menu id="a"><button>x</button></menu>',
    { "#a": "review" },
    "rule defers"
  ),
  edge(
    "li slotted into shadow list",
    `<${SHADOW_TAG} data-shadow="<ul><slot></slot></ul>"><li id="a">x</li></${SHADOW_TAG}>`,
    { "#a": "none" },
    "flat tree parent is ul"
  ),
  edge(
    "li with role",
    '<div><li id="a" role="tab">x</li></div>',
    { "#a": "none" },
    "role overrides"
  ),
  edge(
    "li in template",
    '<template id="a"><li>x</li></template>',
    { "#a": "none" },
    "template content"
  ),
  edge(
    "li inside dir",
    '<dir id="c"><li id="a">x</li></dir>',
    { "#a": "none" },
    "HTML-AAM maps dir to the list role, so its li is a listitem in a list"
  ),
  edge(
    "li behind a role=none wrapper",
    '<ul id="c"><div role="none"><li id="a">x</li></div></ul>',
    { "#a": "safe", "#c": "safe" },
    "ARIA 1.2 role=none removes the wrapper's semantics, browsers differ on whether the item stays in the list"
  ),
];

const DL: EdgeCase[] = [
  edge(
    "dd outside dl",
    '<div><dd id="a">x</dd></div>',
    { "#a": "review" },
    "rule defers by design"
  ),
  edge(
    "p in dl",
    '<dl id="a"><dt>x</dt><dd>y</dd><p>z</p></dl>',
    { "#a": "review" },
    "rule defers by design"
  ),
  edge(
    "dt two divs deep",
    '<dl><div><div><dt id="a">x</dt></div></div></dl>',
    { "#a": "review" },
    "HTML: only one div wrapper"
  ),
  edge(
    "valid dl",
    '<dl id="a"><dt id="b">x</dt><dd id="c">y</dd></dl>',
    { "#a": "none", "#b": "none", "#c": "none" },
    "valid"
  ),
  edge(
    "div groups",
    '<dl id="a"><div><dt id="b">x</dt><dd>y</dd></div></dl>',
    { "#a": "none", "#b": "none" },
    "HTML allows div groups"
  ),
  edge(
    "script and template",
    '<dl id="a"><template><p></p></template><script type="text/x"></script><dt>x</dt><dd>y</dd></dl>',
    { "#a": "none" },
    "allowed"
  ),
  edge(
    "hidden stray",
    '<dl id="a"><dt>x</dt><dd>y</dd><p hidden>z</p></dl><div hidden><dt id="b">x</dt></div>',
    { "#a": "none", "#b": "none" },
    "not rendered"
  ),
  edge(
    "dl with role",
    '<dl id="a" role="list"><p>z</p></dl>',
    { "#a": "safe" },
    "explicit role"
  ),
  edge(
    "slotted dt",
    `<${SHADOW_TAG} data-shadow="<dl><slot></slot></dl>"><dt id="a">x</dt></${SHADOW_TAG}>`,
    { "#a": "none" },
    "flat tree parent is dl"
  ),
];

const DL_EXTRA: EdgeCase[] = [
  edge(
    "div role presentation group in dl",
    '<dl id="a"><div role="presentation"><dt id="b">x</dt><dd>y</dd></div></dl>',
    { "#a": "none", "#b": "none" },
    "HTML dl: div children may carry role presentation or none"
  ),
  edge(
    "dt in custom element",
    `<${SHADOW_TAG} data-shadow="<slot></slot>"><dt id="a">x</dt></${SHADOW_TAG}>`,
    { "#a": "safe" },
    "custom element may render a dl"
  ),
  edge(
    "display contents group",
    '<dl id="a"><div style="display:contents"><dt>x</dt><dd>y</dd></div></dl>',
    { "#a": "none" },
    "div group is allowed regardless of display"
  ),
];

const TD_HEADERS: EdgeCase[] = [
  edge(
    "headers to missing id",
    '<table><tr><th id="h">H</th></tr><tr><td id="a" headers="nope">x</td></tr></table>',
    { "#a": "certain" },
    "ACT a25f45 failed"
  ),
  edge(
    "headers to self",
    '<table><tr><th id="h">H</th></tr><tr><td id="a" headers="a">x</td></tr></table>',
    { "#a": "certain" },
    "ACT a25f45: must not refer to itself"
  ),
  edge(
    "headers to other table",
    '<table><tr><th id="o">O</th></tr></table><table><tr><th>H</th></tr><tr><td id="a" headers="o">x</td></tr></table>',
    { "#a": "certain" },
    "ACT a25f45: same table"
  ),
  edge(
    "case mismatch",
    '<table><tr><th id="name">H</th></tr><tr><td id="a" headers="Name">x</td></tr></table>',
    { "#a": "certain" },
    "ids are case-sensitive"
  ),
  edge(
    "nested table pointing outward",
    '<table><tr><th id="o">O</th></tr><tr><td><table><tr><th>I</th></tr><tr><td id="a" headers="o">x</td></tr></table></td></tr></table>',
    { "#a": "certain" },
    "ACT a25f45: closest table"
  ),
  edge(
    "valid headers",
    '<table><tr><th id="h1">H</th><th id="h2">I</th></tr><tr><td id="a" headers="h1 h2">x</td><td id="b" headers="h2">y</td></tr></table>',
    { "#a": "none", "#b": "none" },
    "ACT a25f45 passed"
  ),
  edge(
    "headers referencing a td",
    '<table><tr><td id="h">H</td></tr><tr><td id="a" headers="h">x</td></tr></table>',
    { "#a": "none" },
    "ACT a25f45 checks cells in the same table"
  ),
  edge(
    "tab separated tokens",
    '<table><tr><th id="h1">H</th><th id="h2">I</th></tr><tr><td id="a" headers="h1&#9;h2">x</td></tr></table>',
    { "#a": "none" },
    "ASCII whitespace separators"
  ),
  edge(
    "partly broken",
    '<table><tr><th id="h">H</th></tr><tr><td id="a" headers="h nope">x</td></tr></table>',
    { "#a": "review" },
    "rule defers"
  ),
  edge(
    "empty headers",
    '<table><tr><th id="h">H</th></tr><tr><td id="a" headers="">x</td><td id="b" headers="  ">y</td></tr></table>',
    { "#a": "none", "#b": "none" },
    "no tokens"
  ),
  edge(
    "presentation table",
    '<table role="presentation"><tr><td id="a" headers="nope">x</td></tr></table>',
    { "#a": "none" },
    "ACT a25f45: table must be in accessibility tree as table"
  ),
  edge(
    "hidden tables",
    '<table hidden><tr><td id="a" headers="nope">x</td></tr></table><table aria-hidden="true"><tr><td id="b" headers="nope">x</td></tr></table>',
    { "#a": "none", "#b": "none" },
    "not in accessibility tree"
  ),
  edge(
    "grid role table",
    '<table role="grid"><tr><th id="h">H</th></tr><tr><td id="a" headers="nope">x</td></tr></table>',
    { "#a": "certain" },
    "ACT a25f45 applies to grid"
  ),
];

const HEADER_DATA: EdgeCase[] = [
  edge(
    "column header over empty column",
    '<table><tr><th>A</th><th id="a">B</th></tr><tr><td>1</td></tr><tr><td>2</td></tr></table>',
    { "#a": "review" },
    "ACT d0f69e: header with no assigned cells; rule defers"
  ),
  edge(
    "row header with no data",
    '<table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr><tr><th id="a">C</th></tr></table>',
    { "#a": "review" },
    "ACT d0f69e"
  ),
  edge(
    "normal table",
    '<table><tr><th id="a">A</th><th id="b">B</th></tr><tr><td>1</td><td>2</td></tr></table>',
    { "#a": "none", "#b": "none" },
    "ACT d0f69e passed"
  ),
  edge(
    "colspan header",
    '<table><tr><th id="a" colspan="2">AB</th></tr><tr><td>1</td><td>2</td></tr></table>',
    { "#a": "none" },
    "spans data columns"
  ),
  edge(
    "row and column headers",
    '<table><tr><td></td><th id="a">Q1</th></tr><tr><th id="b" scope="row">Sales</th><td>1</td></tr></table>',
    { "#a": "none", "#b": "none" },
    "both assigned"
  ),
  edge(
    "presentation table",
    '<table role="presentation"><tr><th>A</th><th id="a">B</th></tr><tr><td>1</td></tr><tr><td>2</td></tr></table>',
    { "#a": "none" },
    "ACT d0f69e: table must be in tree"
  ),
  edge(
    "empty header text",
    '<table><tr><th>A</th><th id="a"></th></tr><tr><td>1</td></tr><tr><td>2</td></tr></table>',
    { "#a": "safe" },
    "nothing announced"
  ),
  edge(
    "header-only table",
    '<table><tr><th id="a">A</th><th>B</th></tr></table>',
    { "#a": "none" },
    "no data at all"
  ),
  edge(
    "aria table",
    '<div role="table"><div role="row"><span id="a" role="columnheader">A</span></div><div role="row"><span role="cell">1</span></div></div>',
    { "#a": "none" },
    "valid aria table"
  ),
  edge(
    "hidden table",
    '<table hidden><tr><th>A</th><th id="a">B</th></tr><tr><td>1</td></tr><tr><td>2</td></tr></table>',
    { "#a": "none" },
    "ACT d0f69e: not in accessibility tree"
  ),
  edge(
    "rowspan zero header",
    '<table><tr><th id="a" rowspan="0">A</th><td>1</td></tr><tr><td>2</td></tr></table>',
    { "#a": "none" },
    "row header spanning rows with data"
  ),
];

const HEADER_EXTRA: EdgeCase[] = [
  edge(
    "scope col header over empty column",
    '<table><tr><th scope="col">A</th><th id="a" scope="col">B</th></tr><tr><td>1</td></tr></table>',
    { "#a": "review" },
    "ACT d0f69e"
  ),
];

const FRAME_NAMES: EdgeCase[] = [
  edge(
    "two frames same title different content",
    '<iframe id="a" title="Video" srcdoc="<p>a</p>"></iframe><iframe id="b" title="Video" srcdoc="<p>b</p>"></iframe>',
    { "#a": "review", "#b": "none" },
    "ACT 4b1c6c: same name, different resource; rule reports the first"
  ),
  edge(
    "same title same content",
    '<iframe id="a" title="Ad" srcdoc="<p>a</p>"></iframe><iframe id="b" title="Ad" srcdoc="<p>a</p>"></iframe>',
    { "#a": "none", "#b": "none" },
    "ACT 4b1c6c passed: equivalent resources"
  ),
  edge(
    "different titles",
    '<iframe id="a" title="Map" srcdoc="<p>a</p>"></iframe><iframe id="b" title="Chat" srcdoc="<p>b</p>"></iframe>',
    { "#a": "none", "#b": "none" },
    "distinct names"
  ),
  edge(
    "aria-label overrides title",
    '<iframe id="a" title="Embed" aria-label="Map" srcdoc="<p>a</p>"></iframe><iframe id="b" title="Embed" aria-label="Chat" srcdoc="<p>b</p>"></iframe>',
    { "#a": "none", "#b": "none" },
    "accname 2C"
  ),
  edge(
    "one hidden",
    '<iframe id="a" title="Video" srcdoc="<p>a</p>"></iframe><iframe id="b" title="Video" srcdoc="<p>b</p>" hidden></iframe><iframe id="c" title="Video" srcdoc="<p>c</p>" aria-hidden="true"></iframe>',
    { "#a": "none", "#b": "none", "#c": "none" },
    "ACT 4b1c6c: accessibility tree only"
  ),
  edge(
    "names differ by whitespace",
    '<iframe id="a" title="Video " srcdoc="<p>a</p>"></iframe><iframe id="b" title=" Video" srcdoc="<p>b</p>"></iframe>',
    { "#a": "review", "#b": "none" },
    "accname trims"
  ),
  edge(
    "names differ by case",
    '<iframe id="a" title="video" srcdoc="<p>a</p>"></iframe><iframe id="b" title="Video" srcdoc="<p>b</p>"></iframe>',
    { "#a": "safe", "#b": "safe" },
    "ACT 4b1c6c compares names; case handling is unspecified"
  ),
  edge(
    "unnamed frames",
    '<iframe id="a" srcdoc="<p>a</p>"></iframe><iframe id="b" srcdoc="<p>b</p>"></iframe>',
    { "#a": "none", "#b": "none" },
    "empty names are the name rule's job"
  ),
];

const FRAME_EXTRA: EdgeCase[] = [
  edge(
    "three frames, two share a name",
    '<iframe id="a" title="Video" srcdoc="<p>a</p>"></iframe><iframe id="b" title="Map" srcdoc="<p>b</p>"></iframe><iframe id="c" title="Video" srcdoc="<p>c</p>"></iframe>',
    { "#a": "review", "#b": "none", "#c": "none" },
    "ACT 4b1c6c"
  ),
  edge(
    "title vs aria-labelledby equal names",
    '<span id="t">Video</span><iframe id="a" aria-labelledby="t" srcdoc="<p>a</p>"></iframe><iframe id="b" title="Video" srcdoc="<p>b</p>"></iframe>',
    { "#a": "review", "#b": "none" },
    "names compare after accname"
  ),
  edge(
    "display none frame",
    '<iframe id="a" title="Video" srcdoc="<p>a</p>"></iframe><div style="display:none"><iframe id="b" title="Video" srcdoc="<p>b</p>"></iframe></div>',
    { "#a": "none", "#b": "none" },
    "ACT 4b1c6c: accessibility tree only"
  ),
  edge(
    "same name in shadow root and light dom",
    `<iframe id="a" title="Video" srcdoc="<p>a</p>"></iframe><${SHADOW_TAG} data-shadow='<iframe title="Video" srcdoc="<p>b</p>"></iframe>'></${SHADOW_TAG}>`,
    { "#a": "safe" },
    "screen readers list frames across shadow roots; rule may not see the shadow one"
  ),
];

const AUTOCOMPLETE: EdgeCase[] = [
  edge(
    "unknown token near miss",
    '<input id="a" aria-label="x" autocomplete="given_name">',
    { "#a": "certain" },
    "ACT 73f2c2 failed: not a valid autofill token"
  ),
  edge(
    "two field names",
    '<input id="a" aria-label="x" autocomplete="email name">',
    { "#a": "certain" },
    "HTML autofill grammar: one field name"
  ),
  edge(
    "contact qualifier with non-contact field",
    '<input id="a" aria-label="x" autocomplete="work name">',
    { "#a": "certain" },
    "HTML autofill: home/work only before tel, email, impp"
  ),
  edge(
    "two modes",
    '<input id="a" aria-label="x" autocomplete="shipping billing email">',
    { "#a": "certain" },
    "HTML autofill grammar"
  ),
  edge(
    "field inappropriate for control type",
    '<input id="a" type="number" aria-label="x" autocomplete="email">',
    { "#a": "certain" },
    "ACT 73f2c2: token must be appropriate for the control type (email is not for number)"
  ),
  edge(
    "valid tokens",
    '<input id="a" aria-label="x" autocomplete="email"><input id="b" aria-label="x" autocomplete="section-blue shipping street-address"><input id="c" aria-label="x" type="tel" autocomplete="work tel"><input id="d" aria-label="x" autocomplete="username webauthn">',
    { "#a": "none", "#b": "none", "#c": "none", "#d": "none" },
    "ACT 73f2c2 passed"
  ),
  edge(
    "uppercase and padding",
    '<input id="a" aria-label="x" autocomplete="  Email ">',
    { "#a": "none" },
    "HTML: ASCII case-insensitive tokens"
  ),
  edge(
    "on and off",
    '<input id="a" aria-label="x" autocomplete="off"><input id="b" aria-label="x" autocomplete="on">',
    { "#a": "none", "#b": "none" },
    "ACT 73f2c2 inapplicable"
  ),
  edge(
    "empty and whitespace",
    '<input id="a" aria-label="x" autocomplete=""><input id="b" aria-label="x" autocomplete="   ">',
    { "#a": "none", "#b": "none" },
    "ACT 73f2c2 inapplicable"
  ),
  edge(
    "chrome off tricks",
    '<input id="a" aria-label="x" autocomplete="nope"><input id="b" aria-label="x" autocomplete="chrome-off">',
    { "#a": "safe", "#b": "safe" },
    "1.3.5 only covers fields about the user"
  ),
  edge(
    "disabled, readonly, hidden, aria-disabled",
    '<input id="a" aria-label="x" disabled autocomplete="given_name"><input id="b" type="hidden" autocomplete="given_name"><div hidden><input id="c" aria-label="x" autocomplete="given_name"></div><input id="d" aria-label="x" aria-disabled="true" autocomplete="given_name"><input id="e" aria-label="x" readonly autocomplete="given_name">',
    { "#a": "none", "#b": "none", "#c": "none", "#d": "none", "#e": "safe" },
    "ACT 73f2c2 inapplicable to disabled, hidden, aria-disabled"
  ),
  edge(
    "select and textarea",
    '<select id="a" aria-label="x" autocomplete="country"><option>UA</option></select><textarea id="b" aria-label="x" autocomplete="street-address"></textarea>',
    { "#a": "none", "#b": "none" },
    "valid"
  ),
  edge(
    "form element autocomplete off",
    '<form id="a" autocomplete="off"><input aria-label="x"></form>',
    { "#a": "none" },
    "form attribute is not checked"
  ),
  edge(
    "webauthn alone",
    '<input id="a" aria-label="x" autocomplete="webauthn">',
    { "#a": "certain" },
    "HTML autofill: webauthn follows a field name"
  ),
  edge(
    "custom value",
    '<input id="a" aria-label="x" autocomplete="xyzzy-field">',
    { "#a": "safe" },
    "unknown token; may not collect user info"
  ),
  edge(
    "checkbox ignored",
    '<input id="a" type="checkbox" aria-label="x" autocomplete="given_name">',
    { "#a": "none" },
    "ACT 73f2c2 inapplicable to checkbox"
  ),
];

const PLACEHOLDER_LABEL: EdgeCase[] = [
  edge(
    "placeholder only",
    '<input id="a" type="email" placeholder="Email">',
    { "#a": "review" },
    "WCAG 3.3.2 F82-like, rule defers"
  ),
  edge(
    "title only",
    '<input id="a" type="text" title="Name">',
    { "#a": "review" },
    "rule defers"
  ),
  edge(
    "textarea placeholder",
    '<textarea id="a" placeholder="Message"></textarea>',
    { "#a": "review" },
    "rule defers"
  ),
  edge(
    "label for",
    '<label for="a">Email</label><input id="a" type="email" placeholder="you@x.com">',
    { "#a": "none" },
    "visible label"
  ),
  edge(
    "aria-label plus placeholder",
    '<input id="a" type="search" aria-label="Search" placeholder="Search">',
    { "#a": "none" },
    "rule only flags placeholder as the only name"
  ),
  edge(
    "aria-labelledby",
    '<span id="t">Email</span><input id="a" aria-labelledby="t" placeholder="you@x">',
    { "#a": "none" },
    "labeled"
  ),
  edge(
    "aria-labelledby to empty",
    '<span id="t"></span><input id="a" aria-labelledby="t" placeholder="Email">',
    { "#a": "review" },
    "name falls back to placeholder"
  ),
  edge(
    "non text types",
    '<input id="a" type="date" placeholder="x"><input id="b" type="checkbox" title="x">',
    { "#a": "none", "#b": "none" },
    "out of scope"
  ),
  edge(
    "aria-hidden field",
    '<div aria-hidden="true"><input id="a" tabindex="-1" placeholder="Email"></div>',
    { "#a": "none" },
    "hidden"
  ),
  edge(
    "display none field",
    '<div style="display:none"><input id="a" placeholder="Email"></div><input id="b" hidden placeholder="Email">',
    { "#a": "none", "#b": "none" },
    "not rendered, no label needed"
  ),
  edge(
    "disabled field",
    '<input id="a" disabled placeholder="Email">',
    { "#a": "safe" },
    "3.3.2 targets fields that take input"
  ),
  edge(
    "sr-only label with placeholder",
    `<label for="a" style="${SR_ONLY}">Search</label><input id="a" type="search" placeholder="Search docs">`,
    { "#a": "safe" },
    "visually hidden label; 3.3.2 status debatable"
  ),
  edge(
    "shadcn form field",
    '<div class="space-y-2"><label class="text-sm font-medium" for="a">Username</label><input id="a" class="flex h-9" placeholder="shadcn" aria-describedby="d"><p id="d">public name</p></div>',
    { "#a": "none" },
    "labeled"
  ),
  edge(
    "whitespace placeholder",
    '<input id="a" placeholder="   ">',
    { "#a": "none" },
    "no name at all, the name rule covers it"
  ),
];

const INVALID_MESSAGE: EdgeCase[] = [
  edge(
    "invalid without message",
    '<input id="a" aria-label="Email" aria-invalid="true">',
    { "#a": "review" },
    "WCAG 3.3.1, rule defers"
  ),
  edge(
    "uppercase TRUE",
    '<input id="a" aria-label="Email" aria-invalid="TRUE">',
    { "#a": "review" },
    "token case-insensitive"
  ),
  edge(
    "message hidden",
    '<input id="a" aria-label="Email" aria-invalid="true" aria-describedby="m"><p id="m" hidden>Required</p>',
    { "#a": "review" },
    "message not shown"
  ),
  edge(
    "describedby message",
    '<input id="a" aria-label="Email" aria-invalid="true" aria-describedby="m"><p id="m">Enter an email</p>',
    { "#a": "none" },
    "message tied"
  ),
  edge(
    "errormessage",
    '<input id="a" aria-label="Email" aria-invalid="true" aria-errormessage="m"><p id="m">Invalid email</p>',
    { "#a": "none" },
    "ARIA 1.2 aria-errormessage"
  ),
  edge(
    "shadcn form message",
    '<label for="a" id="l">Username</label><input id="a" aria-invalid="true" aria-describedby="d m"><p id="d">public</p><p id="m" class="text-destructive">Username must be 2 characters</p>',
    { "#a": "none" },
    "shadcn FormControl pattern"
  ),
  edge(
    "label mentions error",
    '<label for="a">Email (required)</label><input id="a" aria-invalid="true">',
    { "#a": "none" },
    "message in label"
  ),
  edge(
    "not invalid",
    '<input id="a" aria-label="x" aria-invalid="false"><input id="b" aria-label="x" aria-invalid="spelling">',
    { "#a": "none", "#b": "none" },
    "out of scope"
  ),
  edge(
    "disabled and inert",
    '<input id="a" aria-label="x" aria-invalid="true" disabled><div inert><input id="b" aria-label="x" aria-invalid="true"></div>',
    { "#a": "none", "#b": "none" },
    "not operable"
  ),
  edge(
    "not a control",
    '<div id="a" aria-invalid="true">x</div><input id="b" type="hidden" aria-invalid="true">',
    { "#a": "none", "#b": "none" },
    "out of scope"
  ),
  edge(
    "hidden invalid field",
    '<div style="display:none"><input id="a" aria-label="x" aria-invalid="true"></div><input id="b" hidden aria-label="x" aria-invalid="true">',
    { "#a": "none", "#b": "none" },
    "not rendered, nothing to identify"
  ),
  edge(
    "MUI helper text",
    '<div class="MuiFormControl-root"><label id="l" for="a">Name</label><input id="a" aria-invalid="true" aria-describedby="h"><p id="h" class="MuiFormHelperText-root Mui-error">Incorrect entry.</p></div>',
    { "#a": "none" },
    "linked helper text"
  ),
  edge(
    "role textbox invalid",
    '<div id="a" role="textbox" contenteditable="true" aria-label="x" aria-invalid="true"></div>',
    { "#a": "review" },
    "custom control, no message"
  ),
];

const HIDDEN_BODY_NONE: EdgeCase[] = [
  edge(
    "aria-hidden on a div",
    '<div id="a" aria-hidden="true">x</div>',
    { "#a": "none", body: "none" },
    "only body is in scope"
  ),
];

const bodyCase = (value: string, outcome: Outcome, why: string): EdgeCase =>
  edge(
    `body aria-hidden=${value}`,
    '<main id="a">x</main>',
    { "#a": "none", body: outcome },
    why
  );

const BODY_VALUES: readonly [string, string, Outcome, string][] = [
  [
    "true",
    "true",
    "certain",
    "ARIA in HTML body row: authors MUST NOT specify aria-hidden=true on body",
  ],
  ["upper", "TRUE", "certain", "token case-insensitive"],
  ["padded", " true ", "certain", "ARIA 1.2: values are trimmed"],
  ["false", "false", "none", "not hidden"],
  ["empty", "", "none", "empty is not set"],
];

const HTML_VALUES: readonly [string, string, Outcome, string][] = [
  [
    "true",
    "true",
    "certain",
    "ARIA in HTML html row: no aria-* attributes, so aria-hidden=true is not allowed",
  ],
  ["false", "false", "none", "not hidden; other aria on html is out of scope"],
];

const SUITES = {
  names: {
    "aria-attr": ARIA_ATTR,
    "aria-children": ARIA_CHILDREN,
    "aria-parent": ARIA_PARENT,
    "aria-prohibited": ARIA_PROHIBITED,
    "aria-required": ARIA_REQUIRED,
    "aria-value": ARIA_VALUE,
    autocomplete: AUTOCOMPLETE,
    "body-hidden": HIDDEN_BODY_NONE,
    dl: [...DL, ...DL_EXTRA],
    "dup-id": [...DUP_ID, ...DUP_EXTRA],
    "headers-without-data": [...HEADER_DATA, ...HEADER_EXTRA],
    "hidden-focus": HIDDEN_FOCUS,
    "image-alt": IMAGE_ALT,
    "label-in-name": LABEL_IN_NAME,
    "invalid-without-message": INVALID_MESSAGE,
    list: LIST,
    name: NAME,
    nested: NESTED,
    "placeholder-label": PLACEHOLDER_LABEL,
    role: ROLE,
    "same-frame-names": [...FRAME_NAMES, ...FRAME_EXTRA],
    "td-headers": TD_HEADERS,
  },
} satisfies Readonly<
  Record<string, Readonly<Record<string, readonly EdgeCase[]>>>
>;

export { BODY_VALUES, HTML_VALUES, SUITES, bodyCase, edge };
