/* Pynora store · the pieces on a category page (chunk 24 §5, §8): which pieces a list holds, the filters and the sort,
   and Card A as markup. One file for both places that need it: the build (tools/pages.mjs pre-renders the band's
   first cards with it) and the page (section-pyn-collection-grid.js re-renders after a filter, a sort or Show more).
   window.PynCards = {
     inList(list, pieces)  → the pieces of one list (type all · new · kind · gifts · collection · function)
     groups(list)          → the filter groups that make sense on that list (a kind page has no Kind filter …)
     options(pieces, g)    → [{ v, label, gem }] the values of group g that its pieces actually have
     apply(pieces, state)  → filtered and sorted · state: { price:[], stone:[], fn:[], coll:[], kind:[], sort, n }
     active(state)         → how many filter values are chosen
     read(query) · write(state) → the address's query, so a filtered page can be shared on WhatsApp
     search(q, pieces)     → what she means by the words she typed (English, Hinglish, Devanagari, prices), the most
                             fitting pieces first; heading(result) says it in one line; truth(result) what it is made of, where she asks for the
                             real thing; terms(q) its telling words
     card(p, o)            → one Card A <li> (o.deal: the card is dealt in as it arrives; o.i: its place). The category
                             template's rich card (o.rich): one tag (New, else Divi's pick), a short descriptor, Add to
                             bag on the picture (hover), Ask Divi under the price (o.wa makes its WhatsApp link), two dots
                             for the phone's swipe between the piece and the worn picture; o.reveal: it opens from an arch
     price(n)              → "₹24,500" (Indian grouping)
   }
   Shopify (chunk 27): Search & Discovery filters (price, stone, function, product type) replace
   apply(); the card markup moves into snippets/card-product.liquid unchanged. */
(function (root) {
  "use strict";
  var PAGE = 24;
  var LABELS = {
    price: { u5: "Under ₹5,000", "5-10": "₹5,000–₹10,000", "10-20": "₹10,000–₹20,000", o20: "Over ₹20,000" },
    /* honest words: these are kundan-style glass, polki-style stones, coloured glass and shell pearls on brass */
    stone: { kundan: "Kundan-style", polki: "Polki-style", ruby: "Ruby-red", emerald: "Emerald-green", pearl: "Shell pearl", pink: "Pink",
      amethyst: "Amethyst-purple", aqua: "Aqua-blue", sapphire: "Sapphire-blue", crystal: "Crystal-clear" },
    place: { head: "Head", ears: "Ears", neck: "Neck", wrists: "Wrists", hands: "Hands", carry: "To carry" },
    fn: { haldi: "Haldi", mehndi: "Mehndi", sangeet: "Sangeet", wedding: "Wedding", reception: "Reception" },
    coll: { rangmahal: "Rangmahal", "high-jewels": "High Jewels", vantara: "Vantara" },
    kind: { necklaces: "Necklaces", earrings: "Earrings", bangles: "Bangles", rings: "Rings", bags: "Bags", gifts: "Gifts", other: "Other jewellery", decor: "Decor" }
  };
  /* Each stone's own small dot (gem colours, read as the stone at a glance) */
  var GEMS = { polki: "#E9E1CF", kundan: "#D8B66E", pearl: "#F4EEE2", emerald: "#2E7A55", ruby: "#A51F3B", amethyst: "#7A4E9C",
    aqua: "#86C3CF", sapphire: "#2B4A8A", crystal: "#DCE5EC", pink: "#E7A9B4" };
  var GROUP_NAMES = { price: "Price", stone: "Stone", fn: "Function", coll: "Collection", kind: "Kind", place: "Worn on" };
  var KEYS = ["place", "price", "stone", "fn", "coll", "kind"];
  var SORTS = [["featured", "Featured"], ["new", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"]];

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var fmt = (typeof Intl !== "undefined" && Intl.NumberFormat) ? new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }) : null;
  function price(n) { n = Math.round(Number(n) || 0); return "₹" + (fmt ? fmt.format(n) : String(n)); }

  function band(n) { return n < 5000 ? "u5" : n <= 10000 ? "5-10" : n <= 20000 ? "10-20" : "o20"; }
  function valuesOf(p, g) {
    if (g === "price") return [band(p.price)];
    if (g === "stone") return p.stones || [];
    if (g === "fn") return p.functions || [];
    if (g === "coll") return p.collections || [];
    if (g === "kind") return [p.kind];
    if (g === "place") return p.place ? [p.place] : [];
    return [];
  }

  function inList(list, pieces) {
    var t = list.type, h = list.handle;
    return pieces.filter(function (p) {
      if (t === "all") return true;
      if (t === "new") return !!p.isNew;
      if (t === "kind") return p.kind === h;
      if (t === "gifts") return p.kind === "gifts" || !!p.gift;
      if (t === "collection") return (p.collections || []).indexOf(h) !== -1;
      if (t === "function") return (p.functions || []).indexOf(h) !== -1;
      return false;
    });
  }

  function groups(list) {
    var t = list ? list.type : "search";
    return KEYS.filter(function (g) {
      if (g === "fn") return t !== "function";
      if (g === "coll") return t !== "collection";
      if (g === "kind") return t !== "kind" && t !== "collection";
      return true;
    });
  }

  function options(pieces, g) {
    var seen = {};
    pieces.forEach(function (p) { valuesOf(p, g).forEach(function (v) { seen[v] = true; }); });
    return Object.keys(LABELS[g]).filter(function (v) { return seen[v]; }).map(function (v) {
      return { v: v, label: LABELS[g][v], gem: g === "stone" ? GEMS[v] : "" };
    });
  }

  function blank() { return { place: [], price: [], stone: [], fn: [], coll: [], kind: [], sort: "featured", n: PAGE }; }
  function active(s) { var k = 0; KEYS.forEach(function (g) { k += s[g].length; }); return k; }

  function passes(p, s, skip) {
    for (var i = 0; i < KEYS.length; i++) {
      var g = KEYS[i];
      if (g === skip || !s[g].length) continue;
      var vals = valuesOf(p, g), hit = false;
      for (var j = 0; j < s[g].length; j++) if (vals.indexOf(s[g][j]) !== -1) { hit = true; break; }
      if (!hit) return false;
    }
    return true;
  }
  /* A page can open with its own pieces: shallow copies of the named ones get a rank ahead of the rest (featured order only). */
  function lead(pieces, ids) {
    if (!ids || !ids.length) return pieces;
    return pieces.map(function (p) {
      var i = ids.indexOf(p.id); if (i < 0) return p;
      var c = {}; for (var k in p) c[k] = p[k]; c.rank = -100 + i; return c;
    });
  }
  function apply(pieces, s, skip) {
    var out = pieces.filter(function (p) { return passes(p, s, skip); });
    var by = {
      featured: function (a, b) { return (a.soldOut - b.soldOut) || (a.rank - b.rank); },
      "new": function (a, b) { return (a.soldOut - b.soldOut) || (b.isNew - a.isNew) || (b.rank - a.rank); },
      "price-asc": function (a, b) { return (a.price - b.price) || (a.rank - b.rank); },
      "price-desc": function (a, b) { return (b.price - a.price) || (a.rank - b.rank); }
    };
    return out.sort(by[s.sort] || by.featured);
  }

  /* The address: ?stone=polki,pearl&price=u5&sort=price-asc&n=48 (search pages keep their ?q= too) */
  function read(query) {
    var s = blank(), q = {};
    String(query || "").replace(/^\?/, "").split("&").forEach(function (kv) {
      if (!kv) return; var i = kv.indexOf("=");
      try { q[decodeURIComponent(i < 0 ? kv : kv.slice(0, i))] = decodeURIComponent((i < 0 ? "" : kv.slice(i + 1)).replace(/\+/g, " ")); } catch (e) {}
    });
    KEYS.forEach(function (g) { if (q[g]) s[g] = q[g].split(",").filter(function (v) { return LABELS[g][v]; }); });
    if (q.sort && SORTS.some(function (x) { return x[0] === q.sort; })) s.sort = q.sort;
    var n = parseInt(q.n, 10); if (n > PAGE) s.n = Math.min(n, 480);
    s.q = q.q || "";
    return s;
  }
  function write(s) {
    var parts = [];
    if (s.q) parts.push("q=" + encodeURIComponent(s.q));
    KEYS.forEach(function (g) { if (s[g].length) parts.push(g + "=" + s[g].map(encodeURIComponent).join(",")); });
    if (s.sort && s.sort !== "featured") parts.push("sort=" + s.sort);
    if (s.n > PAGE) parts.push("n=" + s.n);
    return parts.join("&");
  }

  /* ================================ The search: her words, not the shop's =============================================
     search(q, pieces) → { q, pieces, near, more, info, order, price, said }: one rule for the header's sheet and the
     search page (checked by tools/check-search.mjs). It reads English, Hinglish and Devanagari: KNOWN says what each word
     means, SKIP drops the small words, PRICE reads "under 5000", "5000 ke andar", "5 से 10 हज़ार"; spelling is folded first
     (laal = lal, choodi = chudi, टीका = टिका), an unfinished last word already works ("jhum"), and one wrong letter is
     forgiven where a word means nothing else. pieces: the most fitting first. near: nothing fits every word, these come
     closest. more: the rest of that kind, when fewer than four fit. info: she asks about sizes, returns, delivery …, so
     the page that answers comes first (PAGES in pyn-header.js). In Shopify the same words become Search & Discovery's
     synonyms and the pieces' tags. */
  /* what a piece is that its name, kind and stones do not say (true to its picture and page) */
  var MORE = {
    "kundan-polki-bridal-set": "set earrings white green dulhan heavy", "temple-long-haar": "long lakshmi laxmi temple south indian antique ranihaar gold red",
    "vantara-elephant-collar": "choker elephant hathi multicolour colourful antique blue yellow pink", "mint-emerald-affair-necklace": "mint green pista light green",
    "cotton-candy-choker": "mint pista peach gulabi", "nazakat-chand-balis": "chandbali bali crescent moon long pink red danglers", "amethyst-drop-necklace": "set earrings plum wine purple silver",
    "jadau-jhumkas": "jhumka dome long drops danglers red green", "vantara-deer-earrings": "deer hiran animal long drops danglers violet green pink", "rose-jardin-set": "set earrings rose gold blush mint heavy",
    "amethyst-crystal-bag": "handbag evening party magenta wine", "vantara-lotus-cuff": "kada bracelet lotus kamal flower antique gold leaf", "aqua-ruby-choker": "turquoise firozi blue red",
    "gulaab-cluster-studs": "studs tops flower rose rani magenta beads multicolour colourful red", "panna-cascade-necklace": "collar bottle green", "mini-kaliras": "kalire kaleere bride wrist gold",
    "vantara-elephant-ring": "elephant hathi animal", "jadau-pearl-choker": "guluband white", "sapphire-bloom-ring": "flower peach orange coral multicolour colourful navy cocktail",
    "frog-pansy-drops": "frog mendhak animal flower long drops danglers yellow violet pink multicolour colourful", "navratan-fusion-choker": "nauratan multicolour colourful yellow pink nine",
    "emerald-polki-studs": "studs tops small square", "polki-ruby-bangle-pair": "chooda chudi red pair", "pink-crystal-box-clutch": "clutch evening party silver", "panna-bead-rani-haar": "long ranihaar beads mala red",
    "vantara-bloom-earrings": "flower bee long drops danglers yellow orange blue pink multicolour colourful", "aqua-leaf-drop-necklace": "pendant leaf leaves light blue turquoise delicate", "kundan-kadas": "kada pair flower red",
    "chandrama-polki-ring": "moon crescent chand red", "gold-batua-clutch": "clutch purse batua box handle gold", "panna-cushion-ring": "cocktail big stone silver", "navratan-pendant-set": "pendant locket chain nauratan multicolour colourful blue flower small daily",
    "amethyst-halo-earrings": "studs tops hoops violet", "vantara-elephant-kada": "kada elephant hathi animal antique gold temple", "chandni-ad-choker": "american diamond cz white silver gold", "moti-pearl-potli": "potli white ivory cream",
    "kundan-kamal-ring": "lotus kamal flower pink rani meenakari enamel gold", "crystal-tennis-bracelet": "bracelet american diamond silver white delicate daily", "vantara-peacock-ring": "peacock mor bird animal meenakari enamel green blue gold",
    "sona-minaudiere": "clutch evening party gold champagne peach", "kundan-haathphool": "hathphool hand harness panja white", "amethyst-solitaire-ring": "cocktail oval lavender lilac violet silver", "moti-bangle-stack": "kangan chudi stack gold white",
    "zardozi-velvet-potli": "potli embroidery green velvet gold", "moti-cluster-ring": "flower small daily white", "pynora-gift-card": "voucher", "sheesh-jewellery-box": "mirror sheesha organiser dabba white", "crimson-velvet-ring-box": "engagement proposal red",
    "kundan-maang-tikka": "mang tika borla lotus white red", "jadau-passa": "jhoomer jhumar side red fan"
  };
  var COLOUR = { green: ["emerald"], red: ["ruby"], pink: ["pink"], blue: ["sapphire", "aqua"], aqua: ["aqua", "sapphire"], purple: ["amethyst"], white: ["crystal", "pearl", "polki"], yellow: [], orange: [], many: [], black: [] };
  /* the stones that sit well beside an outfit's colour, the best first (as on "Match my outfit", src/words/match.json) */
  var BESIDE = { red: ["emerald", "pearl", "polki"], pink: ["emerald", "polki", "pearl"], green: ["ruby", "pearl", "pink"], blue: ["pearl", "pink", "crystal"], aqua: ["pearl", "pink", "crystal"],
    purple: ["crystal", "amethyst", "polki"], white: ["emerald", "ruby", "polki"], yellow: ["pearl", "pink", "ruby"], orange: ["pearl", "emerald", "polki"], black: ["crystal", "polki", "pearl"], golden: ["ruby", "emerald", "pearl"], many: ["pearl", "polki", "crystal"] };
  function has(a, v) { return (a || []).indexOf(v) !== -1; }
  function told(p, w) { return (" " + (MORE[p.id] || "") + " ").indexOf(" " + w + " ") !== -1; }
  function named(p, w) { return (" " + p.name + " " + (p.desc || "") + " ").toLowerCase().indexOf(w) !== -1; }
  function kind(k) { return function (p) { return p.kind === k ? 2 : 0; }; }
  function sub(k, re) { return function (p) { return p.kind !== k ? 0 : re.test(p.name) ? 4 : re.test((p.desc || "") + " " + (MORE[p.id] || "")) ? 3 : 0; }; }
  function stone(s) { return function (p) { var i = (p.stones || []).indexOf(s); return i < 0 ? named(p, s) ? 1 : 0 : i ? 2 : 3; }; }
  function tint(c) { return function (p) {
    for (var i = 0; i < COLOUR[c].length; i++) { var at = (p.stones || []).indexOf(COLOUR[c][i]); if (at !== -1) return (at ? 3 : 4) - i * .5; }
    return told(p, c) ? 1 : 0; }; }
  function day(f) { return function (p) { return has(p.functions, f) ? 3 : 0; }; }
  var EARS = kind("earrings");
  /* [what it is about, its words (| between them; two words together are one phrase), how well a piece fits (0: not)] */
  var KNOWN = [
    ["kind", "necklace|neckless|neklace|necklase|neck piece|neckpiece|neckwear|haar|har|hara|mala|gale ka|gale ki|gale|hansli|हार|माला|नेकलेस|नैकलेस|गले", kind("necklaces")],
    ["kind", "choker|chokar|chocker|guluband|gulband|gulubandh|collar|चोकर|गुलुबंद|गुलूबंद", sub("necklaces", /choker|collar/i)],
    ["kind", "rani haar|rani har|ranihaar|long haar|long har|long necklace|lamba haar|lambi mala|satlada|रानी हार|लंबा हार|लम्बा हार", sub("necklaces", /haar/i)],
    ["kind", "pendant|pendent|locket|pendal|chain|पेंडेंट|लॉकेट|चेन", sub("necklaces", /pendant/i)],
    ["kind", "earring|ear ring|earing|ear rings|kaan|kaan ka|kaan ki|kaan ke|kan ki|kan ke|karnphool|कान|इयररिंग|ईयररिंग|इयरिंग|इअररिंग", EARS],
    ["kind", "jhumka|jhumki|jhumke|jhumkas|jhumkey|jhumkiyan|zumka|zumki|झुमका|झुमके|झुमकी|झुमकियां|झुमकियाँ", sub("earrings", /jhumka/i)],
    ["kind", "chandbali|chand bali|chandbala|chand bala|chand balis|bali|baliyan|bala|balis|चांदबाली|चाँदबाली|चांद बाली|बाली|बालियां|बाला", sub("earrings", /chand/i)],
    ["kind", "stud|studs|tops|top|ear tops|eartops|टॉप्स|टॉप|स्टड", sub("earrings", /studs/i)],
    ["kind", "drops|dangler|danglers|dangling|long earring|long earrings|lambe jhumke|latkan|लटकन", sub("earrings", /drops|danglers/i)],
    ["kind", "hoop|hoops", sub("earrings", /hoops|chand/i)],
    ["kind", "bangle|bangal|bangels|chudi|chudiyan|chudiya|chudiyaan|churi|kangan|kangna|kalai|2.2|2.4|2.6|2.8|2.10|चूड़ी|चूड़ियां|चूड़ियाँ|कंगन|कंगना|बैंगल|कलाई", kind("bangles")],
    ["kind", "kada|kade|kadas|kara|kare|कड़ा|कड़े", sub("bangles", /kada/i)],
    ["kind", "bracelet|bracelate|braclet|braslet|cuff|ब्रेसलेट|कफ", sub("bangles", /bracelet|cuff/i)],
    ["kind", "chooda|chuda|chura|choora|चूड़ा", sub("bangles", /chooda|chudi/i)],
    ["kind", "kalira|kalire|kaleera|kaleere|kaliras|kalidar|कलीरा|कलीरे|कलीरें", sub("bangles", /kalira/i)],
    ["kind", "haathphool|hathphool|hath phool|haath phool|hath ful|hand harness|panja|हाथफूल|हाथ फूल", sub("bangles", /haathphool/i)],
    ["kind", "ring|anguthi|angoothi|anguthiyan|finger|अंगूठी|अँगूठी|अंगूठियां|अंगूठियाँ|रिंग", kind("rings")],
    ["kind", "cocktail ring|big ring|badi anguthi|statement ring", sub("rings", /cocktail|flower/i)],
    ["kind", "bag|purse|parse|hand bag|handbag|evening bag|बैग|पर्स", kind("bags")],
    ["kind", "clutch|cluch|klutch|box clutch|minaudiere|क्लच", sub("bags", /clutch|minaudi/i)],
    ["kind", "potli|potlee|batua|batwa|पोटली|बटुआ", sub("bags", /potli|batua/i)],
    ["kind", "maang tikka|mang tikka|mang tika|maangtikka|mangtika|maang teeka|matha patti|mathapatti|tikka|tika|teeka|borla|sheeshphool|टीका|टिक्का|मांग टीका|माँग टीका|मांगटीका|माथा पट्टी|बोरला", sub("head", /tikka/i)],
    ["kind", "passa|paasa|jhoomer|jhumar|jhoomar|jhumer|झूमर|पासा", sub("head", /passa/i)],
    ["kind", "head|hair|head piece|headpiece|hair jewellery|baal|sar|forehead|matha|बाल|माथा|सिर", kind("head")],
    ["kind", "gift card|giftcard|voucher|gift voucher|गिफ्ट कार्ड", sub("gifts", /card/i)],
    ["kind", "jewellery box|jewelry box|ring box|box|dabba|dibba|डिब्बा|बॉक्स", sub("gifts", /box/i)],
    ["set", "set|sets|full set|jewellery set|jewelry set|necklace set|combo|सेट", function (p) { return /\bset\b/i.test(p.name) ? 3 : told(p, "set") ? 2 : 0; }],
    ["colour", "green|emerald|panna|hara|hari|hare|pista|olive|bottle green|dark green|parrot green|sea green|mehndi green|हरा|हरी|हरे|पन्ना", tint("green"), "green"],
    ["colour", "red|ruby|rubi|lal|laal|maroon|mehroon|crimson|burgundy|cherry|manik|manak|surkh|लाल|मैरून|महरून|माणिक|मानिक|रूबी", tint("red"), "red"],
    ["colour", "pink|gulabi|rani pink|rani colour|rani color|magenta|rose|rose pink|blush|baby pink|onion pink|hot pink|गुलाबी|पिंक|रानी रंग", tint("pink"), "pink"],
    ["colour", "blue|neela|nila|neeli|nili|neele|navy|navy blue|royal blue|sapphire|neelam|dark blue|नीला|नीली|नीले|नीलम|ब्लू", tint("blue"), "blue"],
    ["colour", "aqua|turquoise|firozi|feroza|firoza|firoji|teal|sky blue|light blue|peacock blue|aasmani|asmani|फिरोजी|फ़िरोज़ी|आसमानी|फिरोजा", tint("aqua"), "aqua"],
    ["colour", "purple|jamuni|jamani|baingani|baigani|lavender|lavendar|lilac|violet|plum|wine|amethyst|जामुनी|बैंगनी|पर्पल", tint("purple"), "purple"],
    ["colour", "white|safed|safaid|clear|transparent|सफेद|सफ़ेद", tint("white"), "white"],
    ["stone", "crystal|क्रिस्टल", stone("crystal")],
    ["stone", "diamond|american diamond|ad|cz|zircon|heera|heere|hira|हीरा|हीरे|डायमंड|अमेरिकन डायमंड", function (p) { return told(p, "american") ? 4 : !has(p.stones, "crystal") ? 0 : p.kind === "bags" ? 1 : 3; }],
    ["stone", "solitaire|solitare|सॉलिटेयर", function (p) { return /solitaire/.test(p.id) ? 5 : told(p, "american") ? 3 : has(p.stones, "crystal") && p.kind !== "bags" ? 2 : 0; }],
    ["colour", "off white|offwhite|ivory|cream|beige|ऑफ व्हाइट|क्रीम", stone("pearl"), "white"],
    ["colour", "yellow|peela|pila|peeli|pili|mustard|haldi colour|haldi color|marigold|पीला|पीली|पीले", tint("yellow"), "yellow"],
    ["colour", "orange|narangi|peach|coral|kesari|kesariya|rust|नारंगी|संतरी|केसरिया|पीच", tint("orange"), "orange"],
    ["colour", "black|kala|kali|kaala|kaali|gunmetal|काला|काली", tint("black"), "black"],
    ["colour", "multi colour|multi color|multicolour|multicolor|multi|colourful|colorful|rang birangi|rangbirangi|navratan|navaratan|nauratan|navratna|नवरत्न|रंग बिरंगी|मल्टी", function (p) { return /navratan/i.test(p.name) ? 4 : told(p, "multicolour") ? 2 : 0; }, "many"],
    ["metal", "gold|golden|goldan|sona|sone|suneheri|sunhera|sunehra|sunehri|sunheri|antique|antique gold|gold tone|gold plated|सोना|सोने|सुनहरा|सुनहरी|गोल्डन|गोल्ड", function (p) { return !p.tone || p.tone === "silver" ? 0 : told(p, "gold") ? 3 : 1; }, "golden"],
    ["metal", "silver|chandi|chaandi|silver tone|oxidised|oxidized|rhodium|platinum|चांदी|चाँदी|सिल्वर", function (p) { return p.tone === "silver" ? 3 : p.tone === "both" ? 2 : 0; }, "white"],
    ["stone", "kundan|kundhan|kundun|कुंदन|कुन्दन", stone("kundan")],
    ["stone", "polki|polkee|uncut|पोलकी", stone("polki")],
    ["stone", "pearl|moti|motii|perl|mothi|मोती|पर्ल", stone("pearl")],
    ["stone", "jadau|jadav|jadavu|jarau|jadaoo|जड़ाऊ|जडाऊ", function (p) { return /jadau/i.test(p.name) ? 4 : has(p.stones, "kundan") ? 2 : 0; }],
    ["stone", "meenakari|minakari|meena|enamel|मीनाकारी", function (p) { return told(p, "enamel") ? 3 : 0; }],
    ["style", "temple|temple jewellery|south indian|lakshmi|laxmi|टेंपल|लक्ष्मी", function (p) { return told(p, "lakshmi") ? 3 : told(p, "temple") ? 2 : 0; }],
    ["style", "animal|janwar|jungle|animals|bird|जानवर", function (p) { return told(p, "animal") || told(p, "elephant") ? 3 : 0; }],
    ["style", "elephant|hathi|haathi|gaj|हाथी", function (p) { return told(p, "elephant") ? 3 : 0; }],
    ["style", "peacock|mor|mayur|मोर", function (p) { return told(p, "peacock") ? 3 : 0; }],
    ["style", "deer|hiran|हिरण|हिरन", function (p) { return told(p, "deer") ? 3 : 0; }],
    ["style", "frog|mendhak|मेंढक", function (p) { return told(p, "frog") ? 3 : 0; }],
    ["style", "lotus|kamal|कमल", function (p) { return told(p, "lotus") ? 3 : 0; }],
    ["style", "flower|floral|phool|phul|फूल", function (p) { return told(p, "flower") || told(p, "lotus") ? 3 : 0; }],
    ["style", "long|lamba|lambi|lambe|लंबा|लंबी|लम्बा|लम्बी", function (p) { return told(p, "long") ? 3 : 0; }],
    ["style", "vantara|vantra|everyday luxury|वंतारा|वनतारा", function (p) { return has(p.collections, "vantara") ? 3 : 0; }],
    ["style", "rangmahal|rang mahal|रंगमहल|रंग महल", function (p) { return has(p.collections, "rangmahal") ? 3 : 0; }],
    ["style", "high jewels|high jewel|high jewellery|statement|हाई ज्वेल्स", function (p) { return has(p.collections, "high-jewels") ? 3 : 0; }],
    ["day", "bridal|bride|dulhan|dulhaniya|shadi|shaadi|wedding|vivah|marriage|nikah|phera|pheras|ब्राइडल|दुल्हन|शादी|विवाह", function (p) { return has(p.functions, "wedding") ? /bridal/i.test(p.name) ? 5 : 3 : has(p.collections, "rangmahal") ? 1 : 0; }],
    ["day", "haldi|हल्दी", day("haldi")],
    ["day", "mehndi|mehendi|mehandi|henna|मेहंदी|मेंहदी", day("mehndi")],
    ["day", "sangeet|sangit|dance|garba|navratri|navaratri|संगीत|गरबा|नवरात्रि", day("sangeet")],
    ["day", "reception|cocktail|party|function|evening|रिसेप्शन|पार्टी", day("reception")],
    ["day", "engagement|sagai|roka|ring ceremony|सगाई|रोका", function (p) { return has(p.functions, "reception") ? 3 : has(p.functions, "sangeet") ? 2 : 0; }],
    ["day", "karwa chauth|karva chauth|karwachauth|teej|diwali|deepawali|festival|festive|puja|pooja|tyohar|eid|करवा चौथ|करवाचौथ|तीज|दिवाली|त्योहार|पूजा", function (p) { return has(p.collections, "rangmahal") ? has(p.stones, "ruby") ? 3 : 2 : 0; }],
    ["day", "daily|daily wear|everyday|every day|rozana|roz|regular|office|college|casual|simple|sober|minimal|डेली|रोज|रोज़|ऑफिस|सिंपल", function (p) { return p.price < 5000 && has(["ears", "hands", "neck", "wrists"], p.place) ? told(p, "daily") || p.weight < 10 ? 3 : 1 : 0; }],
    ["gift", "gift|gifts|gifting|return gift|return gifts|present|tohfa|tofa|shagun|birthday|anniversary|rakhi|bhai dooj|गिफ्ट|तोहफा|तोहफ़ा|शगुन|उपहार|जन्मदिन", function (p) { return p.kind === "gifts" ? 2 : p.gift ? 3 : 0; }],
    ["who", "mother|mom|mummy|mumma|mata|maa|ma|saas|mother in law|sister|behen|behan|bahan|didi|bhabhi|nanad|friend|saheli|bestie|wife|patni|biwi|her|girlfriend|daughter|beti|aunty|chachi|mami|masi|dadi|nani|माँ|मां|मम्मी|सास|बहन|दीदी|भाभी|ननद|सहेली|पत्नी|बीवी|बेटी|दादी|नानी", function (p) { return p.kind === "gifts" ? 2 : p.gift ? 3 : 0; }],
    ["new", "new|new in|latest|naya|nayi|naye|new arrival|new arrivals|trending|नया|नई|नये|नए", function (p) { return p.isNew ? 3 : 0; }],
    ["light", "light|lightweight|light weight|halka|halki|halke|small|chota|chhota|chhoti|choti|chhote|delicate|tiny|हल्का|हल्की|हल्के|छोटा|छोटी|छोटे", null],
    ["heavy", "heavy|bhari|bhaari|big|bada|badi|bade|large|grand|royal|भारी|बड़ा|बड़ी|बड़े", null],
    ["cheap", "cheap|cheapest|sasta|sasti|saste|affordable|budget|low price|kam daam|sale|discount|offer|sabse sasta|सस्ता|सस्ती|सस्ते", null],
    ["dear", "expensive|costly|mehnga|mehngi|mahanga|premium|luxury|महंगा|महंगी", null],
    ["outfit", "lehenga|lehnga|lehnega|lehanga|lahenga|lehngha|ghagra|saree|sari|saari|dupatta|chunni|suit|salwar|anarkali|gown|blouse|outfit|dress|kurta|sharara|लहंगा|लहंगे|साड़ी|दुपट्टा|सूट|गाउन|ब्लाउज", null],
    ["info", "size|sizes|size guide|size chart|measure|measurement|ring size|bangle size|fit|return|returns|exchange|refund|cancel|cancellation|made to order|made for you|made for me|can you make|can u make|can divi make|can she make|my colour|my color|own colour|own color|own design|custom|custom made|customise|customize|customised|customized|customisation|customization|bespoke|order pe|banwana|banwani|banwane|apne rang|apne rang mein|apna rang|अपने रंग|अपने रंग में|अपना रंग|बनवाना|बनवानी|बनवाने|ऑर्डर पर|मेड टू ऑर्डर|मेड टु ऑर्डर|कस्टम|delivery|shipping|ship|courier|parcel|track|tracking|order status|my order|mera order|where is my order|cod|cash on delivery|payment|upi|emi|bill|gst|guarantee|guaranty|gaurantee|garantee|warranty|waranty|care|clean|cleaning|polish|tarnish|repair|repairs|broken|broke|toot gaya|fix|address|location|directions|timing|timings|contact|phone|number|whatsapp|call|allergy|nickel|real|asli|nakli|fake|original|pure|genuine|hallmark|carat|karat|22k|18k|24k|22kt|18kt|24kt|14kt|20kt|23kt|925|kaala|privacy|terms|how|difference|साइज|साइज़|नाप|वापसी|रिटर्न|एक्सचेंज|डिलीवरी|डिलिवरी|गारंटी|गारन्टी|वारंटी|पता|असली|नकली|ऑर्डर", null],
    ["none", "ear cuff|ear cuffs|earcuff|nath|nathni|nathini|nose ring|nose pin|nosering|nosepin|payal|paayal|pajeb|anklet|anklets|bichiya|bichhiya|toe ring|mangalsutra|mangalsutr|mangal sutra|kamarbandh|kamar bandh|kamarband|waist belt|waist chain|bajuband|baju band|armlet|brooch|watch|mens|men|gents|groom|dulha|rent|rental|on rent|kiraya|नथ|नथनी|पायल|पाजेब|बिछिया|मंगलसूत्र|कमरबंद|बाजूबंद|दूल्हा", null]
  ];
  /* of the words above, pieces the shop may have one day: then the piece with such a name is found, and "Nothing for" is not said */
  var RARE = [/nath|nose ?(ring|pin|stud)|नथ/i, /pa+yal|pajeb|anklet|पायल|पाजेब/i, /bich+iya|toe ?ring|बिछिया/i, /mangal ?sutra?|मंगलसूत्र/i, /kamar ?band|waist ?(belt|chain|band)|hip chain|कमरबंद/i, /baju ?band|armlet|बाजूबंद/i, /brooch|sar(ee|i) pin/i, /ear ?cuff/i];
  var SKIP = "hello hi hey saath sath sang goes suits matching match under wear pahne pehne pehnne for with my a an the and in of on to me i am is it its im need want show buy get have find looking look please pls price prices rate rates cost best beautiful nice good pretty design designs new jewellery jewelry jewellary jwellery jewelery jewels jewel accessories artificial imitation artificially fashion wala wali wale vala vali ka ki ke ko mein main me se hai hain chahiye chaiye dikhao dikhaiye dikha do de aur ya or piece pieces item items collection collections online stone stones nag color colour colours colors rang matching match go goes that which what wear wearing woman women ladies girl girls indian ethnic traditional pynora divi kya kaise kare karna hota liye lie or by at from all some any type style wear combination year under le lena under " +
    "के की का को में मे से और या है हैं लिए वाला वाली वाले चाहिए दिखाओ ज्वेलरी ज्वैलरी आर्टिफिशियल इमिटेशन गहने गहना जेवर आभूषण रंग कलर डिजाइन पीस साथ यह मेरी मेरा मेरे एक अच्छा अच्छी";

  function flat(s) {
    return String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u093c\u200b-\u200d]/g, "")
      .replace(/[\u0966-\u096f]/g, function (c) { return String(c.charCodeAt(0) - 0x966); }).replace(/&/g, " and ").replace(/(\d),(?=\d)/g, "$1");
  }
  /* one spelling for the many: laal = lal, choodi = chudi, teeka = tikka = tika, चूड़ियाँ = चुडियां */
  function fold(w) {
    return w.replace(/ee/g, "i").replace(/oo/g, "u").replace(/([a-z])\1+/g, "$1").replace(/w/g, "v").replace(/ph/g, "f").replace(/ck/g, "k")
      .replace(/\u0901/g, "\u0902").replace(/\u0940/g, "\u093f").replace(/\u0942/g, "\u0941").replace(/\u0908/g, "\u0907").replace(/\u090a/g, "\u0909");
  }
  function split(s) { return flat(s).split(/[^a-z0-9.\u0900-\u097f]+/).map(function (w) { return w.replace(/^\.+|\.+$/g, ""); }).filter(Boolean); }
  var LEX = null, SKIPS = null, LONGEST = 1;
  function lex() {
    if (LEX) return;
    LEX = {}; SKIPS = {};
    SKIP.split(/\s+/).forEach(function (w) { SKIPS[fold(flat(w))] = 1; });
    KNOWN.forEach(function (k) { k[1].split("|").forEach(function (a) {
      var ws = split(a), key = ws.map(fold).join(" ");
      LONGEST = Math.max(LONGEST, ws.length);
      if (!LEX[key]) LEX[key] = { k: k, raw: ws.join(" ") };
    }); });
  }
  /* at most one letter wrong, missing, added or swapped with its neighbour */
  function close1(a, b) {
    if (a === b) return true;
    var la = a.length, lb = b.length, i = 0;
    if (Math.abs(la - lb) > 1) return false;
    while (i < la && i < lb && a[i] === b[i]) i++;
    if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }

  /* prices: a limit ("under 5000", "5k tak", "5000 ke andar", "5000"), a floor ("above 10000"), or both ("5000 to 10000") */
  function prices(q) {
    var s = " " + split(q).map(function (w) { return w.replace(/^(rs|inr)\.?(?=\d)/, ""); }).filter(function (w) { return w !== "rs" && w !== "inr" && w !== "rupees" && w !== "rupaye" && w !== "rupay" && w !== "रुपये" && w !== "रुपए"; }).join(" ") + " ", out = {};
    s = s.replace(/ (14|18|20|22|23|24) ?k (?=(gold|sona|sone|सोना|सोने|गोल्ड) )/, " $1kt ").replace(/( (?:gold|sona|सोना|गोल्ड) )(14|18|20|22|23|24) ?k (?!tak|ke|se|में|mein)/, "$1$2kt ");   /* 22k gold is a purity, not a price */
    s = s.replace(/ (\d+(?:\.\d+)?) ?(k|hazar|hazaar|hajar|thousand|हजार) /g, function (m, n) { return " " + Math.round(n * 1000) + " "; })
      .replace(/ (\d+(?:\.\d+)?) ?(lakh|lac|लाख) /g, function (m, n) { return " " + Math.round(n * 100000) + " "; });
    var m = s.match(/ (?:between |from )?(\d+) (?:to|se|and|aur|से) (\d{4,}) (?:ke beech |ke bich |के बीच |tak |तक |ke andar )?/);
    if (m && +m[2] > +m[1]) { out.min = +m[1] < 100 ? +m[1] * 1000 : +m[1]; out.max = +m[2]; }
    else if ((m = s.match(/ (?:under|below|less than|upto|up to|within|max|maximum|budget|niche|neeche) (?:of |ka |is )?(\d{3,}) /))) out.max = +m[1];
    else if ((m = s.match(/ (?:above|over|more than|minimum|min|from) (\d{3,}) /) || s.match(/ (\d{3,}) (?:se upar|se jyada|se zyada|se zyaada|plus|and above|से ऊपर|से ज्यादा|से अधिक) /))) out.min = +m[1];
    else if ((m = s.match(/ (\d{3,}) (?:ke andar|ke under|k andar|andar|tak|se kam|se niche|se neeche|ke niche|mein|me|or less|budget|के अंदर|के अन्दर|अंदर|तक|से कम|से नीचे|में) /))) out.max = +m[1];
    else if ((m = s.match(/ (?:(?:around|about|approx|karib|kareeb) )?(\d{3,}) (?:ke aas ?paas |के आसपास )?/)) && +m[1] >= 500 && +m[1] !== 925 && +m[1] !== 916) out.max = +m[1];
    out.rest = (m ? s.replace(m[0], " ") : s).trim();
    return out;
  }

  function search(q, pieces) {
    lex();
    var r = { q: String(q || "").trim(), pieces: [], near: false, more: null, info: false, price: null, order: "featured", said: [], groups: [] }, pr = prices(r.q);
    if (r.q.length < 2) { r.q = ""; return r; }   /* one letter is not a search yet */
    if (pr.max || pr.min) r.price = { min: pr.min || 0, max: pr.max || 0 };
    var toks = split(pr.rest), rules = [], lost = [], i = 0, names = {};
    pieces.forEach(function (p) { names[p.id] = split(p.name + " " + (p.desc || "") + " " + (p.collections || []).join(" ").replace(/-/g, " ") + " " + (MORE[p.id] || "")); });
    function add(k, w) { rules.push({ g: k[0], fit: k[2], c: k[3], w: w }); }
    /* a word of a piece's own name, or the beginning of one */
    function byName(w) {
      var f = fold(w), any = false, fit = function (p) {
        for (var n = 0, best = 0; n < names[p.id].length; n++) { var x = names[p.id][n], y = fold(x); if (x === w || y === f) return 4; if (w.length > 2 && (x.indexOf(w) === 0 || (f.length > 2 && y.indexOf(f) === 0))) best = 2; }
        return best;
      };
      pieces.forEach(function (p) { if (fit(p)) any = true; });
      return any ? fit : null;
    }
    function starts(w) { /* an unfinished word: everything it could become */
      if (w.length < 2) return null;
      var f = fold(w), ks = [], as = Object.keys(LEX).filter(function (a) { return LEX[a].k[2] && (a.indexOf(f) === 0 || LEX[a].raw.indexOf(w) === 0); });
      var single = as.filter(function (a) { return a.indexOf(" ") === -1; });
      (single.length ? single : as).forEach(function (a) { if (ks.indexOf(LEX[a].k) === -1) ks.push(LEX[a].k); });
      return ks.length ? ks : null;
    }
    while (i < toks.length) {
      var hit = null, n;
      for (n = Math.min(LONGEST, toks.length - i); n > 0 && !hit; n--) {
        var part = toks.slice(i, i + n), key = part.map(fold).join(" ");
        hit = LEX[key] || (n === 1 && part[0].length > 3 && /s$/.test(part[0]) && (LEX[fold(part[0].slice(0, -1))] || LEX[fold(part[0].replace(/es$/, ""))])) || (n > 1 && LEX[key.replace(/s$/, "")]) || null;
        if (hit) {
          var said = part.join(" "), rare = hit.k[0] === "none" ? RARE.filter(function (x) { return x.test(said) && pieces.some(function (p) { return x.test(p.name); }); })[0] : null;
          if (rare) rules.push({ g: "word", w: said, fit: (function (x) { return function (p) { return x.test(p.name) ? 4 : 0; }; })(rare) }); else add(hit.k, said);
          i += n;
        }
      }
      if (hit) continue;
      var w = toks[i++];
      if (w.length > 1 && fold(w).length < 2) { lost.push(w); continue; }   /* "zzzz" folds to one letter, which half the shop holds */
      if (SKIPS[fold(w)] || (/^[\d.]+$/.test(w) && !byName(w))) continue;
      var own = byName(w), begun = i === toks.length ? starts(w) : null;
      if (own || begun) (function (own, begun) {
        var g = begun && begun.every(function (k) { return k[0] === begun[0][0]; }) ? begun[0][0] : "word";
        rules.push({ g: own ? "word" : g, w: w, fit: function (p) { var b = own ? own(p) : 0; (begun || []).forEach(function (k) { b = Math.max(b, Math.min(2, k[2](p))); }); return b; } });
      })(own, begun);
      else lost.push(w);
    }
    /* one wrong letter, where the word means nothing as it stands */
    lost = lost.filter(function (w) {
      if (w.length < 4 || fold(w).length < 2) return true;
      var f = fold(w), near = Object.keys(LEX).filter(function (x) { var e = LEX[x]; return e.k[0] !== "none" && x.length > 2 && e.raw.length > 3 && (close1(x, f) || close1(e.raw, w) || close1(x, f.replace(/s$/, ""))); });
      if (!near.length && Object.keys(SKIPS).some(function (x) { return x.length > 2 && close1(x, f); })) return false;
      var a = near.filter(function (x) { return x[0] === f[0]; })[0] || near[0];
      if (a) { add(LEX[a].k, LEX[a].raw); return false; }
      var word = null;
      pieces.some(function (p) { return names[p.id].some(function (x) { if (x.length > 3 && close1(fold(x), f)) { word = x; return true; } return false; }); });
      if (word) { rules.push({ g: "word", w: word, fit: byName(word) }); return false; }
      return true;
    });

    function of(g) { return rules.filter(function (x) { return x.g === g; }); }
    var outfit = of("outfit").length > 0, light = of("light").length > 0, heavy = of("heavy").length > 0;
    var bride = of("outfit").some(function (x) { return /^(le|la|gha|sha|लह)/.test(x.w); });   /* a lehenga is for a wedding: the wedding's pieces lead, the everyday ones come last */
    r.info = of("info").length > 0;
    /* "ring size", "bangle repair": the answer first, then some of what she named */
    if (r.info) toks.concat(split(r.q)).some(function (w) {
      var e = LEX[fold(w)] || LEX[fold(w.replace(/s$/, ""))], some = e && e.k[0] === "kind" && pieces.filter(function (p) { return e.k[2](p) && LABELS.kind[p.kind] && !p.soldOut; }).sort(function (a, b) { return a.rank - b.rank; });
      if (some && some.length) r.about = { label: LABELS.kind[some[0].kind], pieces: some.slice(0, 4) };
      return !!r.about;
    });
    r.said = rules.map(function (x) { return x.w; });
    r.groups = rules.map(function (x) { return x.g; });
    if (of("none").length) { r.none = of("none")[0].w; delete r.about; return r; }   /* "nose ring size" is not about rings */
    if (of("cheap").length) r.order = "price-asc"; else if (of("dear").length) r.order = "price-desc";
    var real = rules.filter(function (x) { return x.fit; });
    if (outfit) real = real.map(function (x) {               /* a red lehenga asks for what sits well beside red */
      if (!x.c) return x;
      var good = BESIDE[x.c];
      return { g: "colour", w: x.w, fit: function (p) { if (!has(["neck", "ears", "head", "wrists"], p.place)) return 0; for (var k = 0; k < good.length; k++) if (has(p.stones, good[k])) return 4 - k; return 0; } };
    });
    /* "necklace set with earrings", "earring set": the sets, which hold both */
    if (of("set").length) real = real.filter(function (x) { return !(x.g === "kind" && x.fit === EARS); });
    if (real.some(function (x) { return x.g !== "who"; })) real = real.filter(function (x) { return x.g !== "who"; });  /* "necklace for mother": the necklaces */
    if (!real.length && !r.price && !light && !heavy && r.order === "featured") {
      if (outfit) r.beside = true, real = [{ g: "place", w: "", fit: function (p) { return has(["neck", "ears", "head", "wrists"], p.place) ? 1 : 0; } }];
      else if (r.info || lost.length || !toks.length || !/jew|jwel|ज्व|गहन|जेवर|आभूषण|piece|collection|\ball\b|shop|everything/.test(flat(r.q)) && !trade(toks)) return r;
    }
    if (r.info && lost.length && !of("kind").length) return r;

    var LIGHT = { ears: 12, neck: 98, wrists: 62, hands: 9, head: 25, carry: 260 };
    function sift(skip) {
      var gs = {}, out = [];
      real.forEach(function (x) { if (x.g !== skip) (gs[x.g] = gs[x.g] || []).push(x); });
      pieces.forEach(function (p) {
        var s = 0, all = true;
        if (r.price && skip !== "price" && ((r.price.max && p.price > r.price.max) || (r.price.min && p.price < r.price.min))) return;
        if (light && skip !== "light" && !(p.weight && p.weight <= (LIGHT[p.place] || 0))) return;
        if (heavy && skip !== "light" && (!p.weight || p.weight <= (LIGHT[p.place] || 0))) return;
        for (var g in gs) {
          var sum = 0, n = 0;
          gs[g].forEach(function (x) { var f = x.fit(p); if (f) { sum += f; n++; } });
          if (!n) return;
          if (n < gs[g].length) { all = false; sum = sum / 2; }
          s += sum;
        }
        rules.forEach(function (x) { if (x.w && x.w.length > 2 && !(outfit && x.c) && fold(flat(p.name)).indexOf(fold(x.w)) !== -1) s += 3; });
        if (bride) s += has(p.functions, "wedding") ? 2 : has(p.collections, "rangmahal") ? 1 : has(p.collections, "vantara") ? -4 : 0;
        if (skip === "price") s -= Math.abs(p.price - (r.price.max || r.price.min)) / 1000;
        out.push({ p: p, s: s, all: all });
      });
      /* where some pieces are everything she named ("jhumka earrings", "necklace set"), the others step back */
      var whole = out.filter(function (x) { return x.all; }), kinds = (gs.kind || []).length > 1 || (gs.style || []).length > 1 || (gs.word || []).length > 1;
      if (whole.length && kinds) out = whole;
      return out.sort(function (a, b) {
        return light ? a.p.weight - b.p.weight : heavy ? b.p.weight - a.p.weight : (a.p.soldOut - b.p.soldOut) || (b.s - a.s) || (a.p.rank - b.p.rank);
      }).map(function (x) { return x.p; });
    }
    var found = sift("");
    /* a word that only narrows ("set", "light") never empties the shelf; then the nearest, one thing given up at a time */
    if (!found.length && of("set").length && real.some(function (x) { return x.g !== "set"; })) { real = real.filter(function (x) { return x.g !== "set"; }); found = sift(""); }
    if (!found.length) ["gift", "day", "light", "stone", "metal", "colour", "style", "price", "new", "word"].some(function (g) {
      if (!(g === "price" ? r.price : g === "light" ? light || heavy : real.some(function (x) { return x.g === g; }))) return false;
      if (real.length + (r.price ? 1 : 0) + (light || heavy ? 1 : 0) < 2 && g !== "price") return false;
      found = sift(g); r.near = found.length > 0;
      if (g === "price") found = found.slice(0, 4);
      return r.near;
    });
    if (!found.length && of("kind").length) { real = of("kind"); r.price = null; light = heavy = false; found = sift(""); r.near = found.length > 0; }
    r.pieces = found;
    if (r.order !== "featured") r.pieces = apply(found, { place: [], price: [], stone: [], fn: [], coll: [], kind: [], sort: r.order });
    r.lost = lost;
    /* few fit: the rest of their kind stands below, under its own name */
    if (found.length && found.length < 4) {
      var k = found[0].kind;
      if (LABELS.kind[k] && k !== "other" && found.every(function (p) { return p.kind === k; })) {
        var rest = pieces.filter(function (p) { return p.kind === k && found.indexOf(p) === -1 && !p.soldOut; }).sort(function (a, b) { return a.rank - b.rank; });
        if (rest.length) r.more = { kind: k, label: "More " + LABELS.kind[k].toLowerCase(), pieces: rest.slice(0, 4) };
      }
    }
    return r;
  }
  /* the trade's own name, alone, means all of it: "artificial", "imitation", "artifical" */
  function trade(toks) { return toks.some(function (w) { var f = fold(w); return ["artificial", "imitation", "आर्टिफिशियल", "इमिटेशन"].some(function (x) { return close1(f, fold(flat(x))); }); }); }
  /* She asks for a diamond, for gold, silver or the real thing: what it is made of, in one line (the words of the Questions page).
     Not where she names the look herself (American diamond, gold tone, golden, gold plated), nor for a gold bag. */
  var REAL = /^(real|asli|original|pure|genuine|hallmark|carat|karat|\d\dkt?|925|असली)$/, GEM = /^(diamond|heera|heere|hira|solitaire|हीरा|हीरे|डायमंड)s?$/, LOOK = /^(tone|toned|plated|plating|plate|polish|colour|color|look|rang|antique|rose|oxidised|oxidized)$/;
  function truth(r) {
    if (r.none) return "";
    var ws = split(r.q), said = (r.said || []).concat(ws), any = function (re) { return said.some(function (w) { return re.test(w); }); };
    var bag = /bag|clutch|purse|potli|batua|minaud|box|पर्स|बैग|क्लच|पोटली/.test(flat(r.q)), look = ws.some(function (w) { return LOOK.test(w); });
    var real = said.some(function (w) { return REAL.test(w) && !(r.price && /^\d/.test(w)); }), gem = any(GEM) && !/\b(american|ad|cz)\b/.test(flat(r.q)), gold = !bag && !look && any(/^(gold|sona|sone|सोना|सोने|गोल्ड)$/), silver = !bag && !look && any(/^(silver|chandi|chaandi|925|चांदी|चाँदी|सिल्वर)$/);
    if (gold + silver + gem === 1) return gem ? "Our stones are glass and crystal, not diamonds." : "Our " + (gold ? "gold" : "silver") + " is plating on brass, not solid " + (gold ? "gold." : "silver.");
    return real || gold || silver || gem ? "Ours is imitation jewellery: plated brass, with glass, crystals and shell pearls." : "";
  }
  /* what was found, in one line: 15 pieces for “necklace” · Nearest to “purple jhumka” · Nothing for “anklet” */
  function heading(r, pages) {
    var q = "\u201c" + (r.q.length > 40 ? r.q.slice(0, 38).trim() + "\u2026" : r.q) + "\u201d", n = r.pieces.length;
    if (!r.q) return "What are you looking for?";
    if (n && r.near) return "Nearest to " + q;
    if (n && r.beside) return "To wear with " + q;   /* "dress": the shop sells what goes with it */
    if (n && !(r.info && pages)) return n + (n === 1 ? " piece" : " pieces") + " for " + q;
    return (pages && !(r.none && !r.info) ? "About " : "Nothing for ") + q;
  }
  /* the words that carry meaning, for finding a page (small words and prices left out) */
  function terms(q) { lex(); var ws = split(prices(String(q || "")).rest), told = ws.filter(function (w) { return !SKIPS[fold(w)]; }); return told.length ? told : ws.filter(function (w) { return w === "divi" || w === "pynora"; }); }
  /* the first piece of four kinds, for a page with nothing else to show */
  function starters(pieces) {
    var ready = pieces.filter(function (p) { return !p.soldOut; }).sort(function (a, b) { return a.rank - b.rank; });
    return ["necklaces", "earrings", "bags", "rings"].map(function (k) { return ready.filter(function (p) { return p.kind === k; })[0]; }).filter(Boolean);
  }

  function src(name, w) { return "assets/pyn-" + name + "-" + w + ".webp"; }
  function pic(name, cls, alt, eager, sizes) {
    return '<img class="' + cls + '" src="' + src(name, 400) + '" srcset="' + (window.PynWidths || [400, 800]).map(function (w) { return src(name, w) + " " + w + "w"; }).join(", ") + '" ' +
      'sizes="' + (sizes || "(max-width: 899px) 46vw, 300px") + '" width="400" height="500" alt="' + esc(alt) + '"' +
      (eager ? "" : ' loading="lazy"') + ' decoding="async">';
  }
  /* A piece's link. A piece with its own page (chunk 25: url "piece-<id>.html") carries the list it was opened from
     (?from=<handle>), so its breadcrumb leads back there; the others keep their #piece- anchor. */
  function link(p, o) {
    var u = p.url || "";
    return o && o.from && u && u.charAt(0) !== "#" ? u + (u.indexOf("?") === -1 ? "?" : "&") + "from=" + encodeURIComponent(o.from) : u;
  }
  /* The store's one card (README "Card A"): the picture with its note (New or Divi's pick) and the heart;
     then the name, a short line, and a row with the price, "Ask Divi" and the bag button, always in that one place.
     o: { from, wa(text), eager, hideNew, reveal (it opens from an arch as it arrives), d } */
  function card(p, o) {
    o = o || {};
    var name = esc(p.name), second = !!p.img2, sz = "(max-width: 899px) 46vw, (max-width: 1439px) 22vw, 300px";
    var tags = p.isNew && !o.hideNew ? '<span class="pyn-ccard__new">New</span>' : p.pick ? '<span class="pyn-ccard__pick">Divi\u2019s pick</span>' : "";
    var wa = o.wa ? o.wa("Hi Divi, I'm looking at the " + p.name + " (" + (p.from ? "from " : "") + price(p.price) + ").") : "";
    return '<li class="pyn-card pyn-ccard is-rich' + (p.soldOut ? " is-sold" : "") + '" data-id="' + esc(p.id) + '"' + (second ? " data-second" : "") +
      (o.reveal ? ' data-arrive="reveal" style="--d:' + (o.d || 0) + 'ms"' : "") + ">" +
      '<a class="pyn-card__link" href="' + esc(link(p, o)) + '"><span class="pn-pic">' + pic(p.img, "pn-img", "", o.eager, sz) +
      (second ? pic(p.img2, "pn-img2", "", false, sz) : "") + "</span>" +
      (tags ? '<span class="pyn-ccard__tags">' + tags + "</span>" : "") +
      (second ? '<span class="pyn-ccard__dots" aria-hidden="true"><i></i><i></i></span>' : "") +
      '<span class="pyn-name pyn-card__name">' + name + "</span>" +
      (p.desc ? '<span class="pyn-ccard__desc">' + esc(p.desc).replace(/\S+-[^\s,]+/g, "<span>$&</span>") + "</span>" : "") + "</a>" +
      '<button class="pn-heart" type="button" aria-pressed="false" data-save="' + esc(p.id) + '" aria-label="Save ' + name + '">' +
      '<svg class="pyn-ico" aria-hidden="true"><use href="#i-heart"/></svg><svg class="pn-motif pn-bloom" viewBox="0 0 68 68" aria-hidden="true"><use href="#m-lat"/></svg></button>' +
      '<div class="pyn-card__line"><span class="pyn-price">' + (p.from ? "From " : "") + price(p.price) + (p.was > p.price ? ' <s class="pyn-was"><span class="pyn-vh">before </span>' + price(p.was) + "</s>" : "") + "</span>" +
      (wa ? '<a class="pyn-ccard__ask" href="' + esc(wa) + '" target="_blank" rel="noopener"><svg class="pyn-ico" aria-hidden="true"><use href="#i-wa"/></svg><span class="pyn-ccard__askt">Ask Divi</span></a>' : "") +
      (p.soldOut ? '<span class="pyn-ccard__sold">Sold</span>' :
        '<button class="pyn-bagbtn" type="button" data-add="' + esc(p.id) + '" aria-label="Add ' + name + ' to bag"' + (p.options ? ' aria-haspopup="dialog"' : "") + '><svg class="pyn-ico" aria-hidden="true"><use href="#i-bag"/></svg></button>') +
      "</div></li>";
  }

  /* The list's full address, kept as she opens a piece from it (chunk 25 §21): a click on a link carrying ?from=<handle>
     saves { from, href } in sessionStorage "pyn-list"; href is this page's file with its search (the filters the grid
     wrote there) and, from inside the grid, #pieces. The product page's breadcrumb leads back to it when its own
     ?from= is the same handle (section-pyn-piece-opening.js). Shopify's own route later: within: collection. */
  function remember(a) {
    try {
      var u = new URL(a.href, location.href), from = u.searchParams.get("from");
      if (!from || u.pathname === location.pathname) return;
      var file = location.pathname.split("/").pop() || "index.html", inGrid = a.closest && a.closest("#pieces");
      sessionStorage.setItem("pyn-list", JSON.stringify({ from: from, href: file + location.search + (inGrid ? "#pieces" : "") }));
    } catch (e) { /* private mode: the breadcrumb leads to the list's own page */ }
  }
  if (typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest && e.target.closest('a[href*="from="]');
      if (a) remember(a);
    }, true);
  }

  var api = { PAGE: PAGE, LABELS: LABELS, GROUP_NAMES: GROUP_NAMES, SORTS: SORTS, KEYS: KEYS, esc: esc, price: price,
    inList: inList, lead: lead, groups: groups, options: options, blank: blank, active: active, apply: apply, read: read, write: write,
    search: search, heading: heading, truth: truth, terms: terms, starters: starters, fold: fold, flat: flat, card: card, link: link, remember: remember, band: band, valuesOf: valuesOf, passes: passes };
  root.PynCards = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
