const fs = require("fs");
const path = require("path");
let servicesCache = null;
let templateCache = null;

function escapeHtml(value) {
  return String(value == null ? "" : value).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function trimText(value, max) {
  const text = String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const shortened = text.slice(0, max - 1).replace(/\s+\S*$/, "").trim();
  return (shortened || text.slice(0, max - 1)) + "…";
}
function setInner(html, id, tag, value) {
  const openPattern = new RegExp("<" + tag + "\\b(?=[^>]*\\bid=\"" + id + "\")[^>]*>", "i");
  const openMatch = openPattern.exec(html);
  if (!openMatch) return html;
  const contentStart = openMatch.index + openMatch[0].length;
  const tokenPattern = new RegExp("</?" + tag + "\\b[^>]*>", "gi");
  tokenPattern.lastIndex = contentStart;
  let depth = 1;
  let token;
  while ((token = tokenPattern.exec(html))) {
    if (/^<\//.test(token[0])) depth -= 1;
    else if (!/\/\s*>$/.test(token[0])) depth += 1;
    if (depth === 0) {
      return html.slice(0, contentStart) + String(value == null ? "" : value) + html.slice(token.index);
    }
  }
  return html;
}
function loadServices() {
  if (servicesCache) return servicesCache;
  const source = fs.readFileSync(path.join(process.cwd(), "service.html"), "utf8");
  const match = source.match(/const SERVICES = (\{[\s\S]*?\n\};)/);
  if (!match) throw new Error("Service catalogue could not be read");
  servicesCache = new Function("return (" + match[1].slice(0, -1) + ")")();
  return servicesCache;
}
async function loadDbService(id) {
  try {
    const config = fs.readFileSync(path.join(process.cwd(), "config.js"), "utf8");
    const url = (config.match(/SUPABASE_URL:\s*"([^"]+)"/) || [])[1];
    const key = (config.match(/SUPABASE_ANON_KEY:\s*"([^"]+)"/) || [])[1];
    if (!url || !key) return null;
    const endpoint = url.replace(/\/$/, "") + "/rest/v1/services?select=id,name,brand,cat,time,warranty,price&id=eq." + encodeURIComponent(id);
    const controller = new AbortController();
    const timeout = setTimeout(function() { controller.abort(); }, 2500);
    try {
      const response = await fetch(endpoint, {
        headers:{"apikey":key,"Authorization":"Bearer "+key,"Accept":"application/json"},
        signal:controller.signal
      });
      if (!response.ok) throw new Error("Service record request returned " + response.status);
      const rows = await response.json();
      return Array.isArray(rows) && rows.length ? rows[0] : null;
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    console.error("Service database lookup unavailable:", error && error.message);
    return null;
  }
}
function notFound(res) {
  res.statusCode = 404;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.end("<!doctype html><html lang='en'><meta charset='utf-8'><title>Repair service not found</title><h1>Repair service not found</h1><p><a href='/'>View repair services</a></p></html>");
}
module.exports = async function handler(req, res) {
  try {
    const query = req.query || {};
    const rawId = Array.isArray(query.repair) ? query.repair[0] : query.repair;
    if (!rawId) {
      res.statusCode = 301;
      res.setHeader("Location", "https://samsungappletechservices.site/service.html?repair=iph-screen");
      res.setHeader("Cache-Control", "public, s-maxage=3600");
      res.end();
      return;
    }
    const id = String(rawId);
    const services = loadServices();
    const base = services[id] ? Object.assign({}, services[id]) : null;
    // Built-in service keys are self-contained; only numeric/database-only IDs need a DB lookup.
    const db = base ? null : await loadDbService(id);
    let service = base;
    if (db) {
      const brand = db.brand || (base && base.brand) || "All Brands";
      const category = db.cat || (base && base.cat) || "Repair Service";
      const price = db.price === null || db.price === undefined
        ? (base ? base.price : null) : Number(db.price);
      service = Object.assign({}, base || {}, {
        name: db.name || (base && base.name) || "Repair Service",
        brand: brand,
        cat: category,
        time: db.time || (base && base.time) || "Confirm fitting time",
        warranty: db.warranty || (base && base.warranty) || "Confirm warranty with the team",
        price: price,
        device: (base && base.device) || (brand === "All Brands" ? "Phones and compatible devices" : brand + " devices — confirm the exact model"),
        desc: (base && base.desc) || (db.name + " in Kampala. Contact Samsung Apple Tech Services to confirm exact model compatibility, part availability and fitting details."),
        faqs: (base && base.faqs) || [],
        icon: (base && base.icon) || "phone"
      });
    }
    if (!service) return notFound(res);
    if (!templateCache) templateCache = fs.readFileSync(path.join(process.cwd(), "service.html"), "utf8");

    const canonical = "https://samsungappletechservices.site/service.html?repair=" + encodeURIComponent(id);
    const hasPrice = service.price !== null && service.price !== undefined && Number.isFinite(Number(service.price));
    const priceText = hasPrice ? (Number(service.price) === 0 ? "Free" : "UGX " + Number(service.price).toLocaleString("en-US")) : "Price on request";
    const title = trimText(service.name + " | Kampala", 60);
    const description = trimText(service.desc + (hasPrice ? " Listed starting price: " + priceText + "." : " Contact us for the current price.") +
      " Contact Samsung Apple Tech Services in Kampala to confirm the repair and arrange a booking.", 158);

    let html = templateCache;
    const ssrPayload = JSON.stringify(Object.assign({id:id}, service)).replace(/</g, "\\u003c");
    html = html.replace("</head>", '<script type="application/json" id="ssrServiceData">' + ssrPayload + '</script>\n</head>');
    html = html.replace(/<html lang="en">/i, '<html lang="en" data-ssr="1">');
    html = html.replace(/(<link rel="canonical" id="pageCanonical")/i, '<meta name="robots" content="index, follow, max-image-preview:large">\n$1');
    html = html.replace(/<title id="pageTitle">[\s\S]*?<\/title>/i, "<title id=\"pageTitle\">" + escapeHtml(title) + "</title>");
    html = html.replace(/(<meta name="description" id="pageDesc" content=")[^"]*(")/i, "$1" + escapeHtml(description) + "$2");
    html = html.replace(/(<link rel="canonical" id="pageCanonical" href=")[^"]*(")/i, "$1" + canonical + "$2");
    html = setInner(html, "serviceName", "h1", escapeHtml(service.name));
    html = setInner(html, "deviceLine", "div", "Compatible devices: " + escapeHtml(service.device));
    html = setInner(html, "serviceDesc", "p", escapeHtml(service.desc));
    html = setInner(html, "statTime", "b", escapeHtml(service.time));
    html = setInner(html, "statWarranty", "b", escapeHtml(service.warranty));
    if (Array.isArray(service.modelPrices) && service.modelPrices.length) {
      const flips = service.modelPrices.filter(function(x) { return /Z Flip/.test(x.model); });
      const folds = service.modelPrices.filter(function(x) { return !/Z Flip/.test(x.model); });
      const render = function(rows) { return rows.map(function(x) {
        const p = x.price === null || x.price === undefined ? "Contact for quote" : "UGX " + Number(x.price).toLocaleString("en-US");
        return '<article class="model-price-row"><span>' + escapeHtml(x.model) + '</span><strong>' + escapeHtml(p) + '</strong></article>';
      }).join(""); };
      const modelHtml = '<section class="model-price-group"><h3>Galaxy Z Flip screen replacement</h3>' + render(flips) + '</section>' +
        '<section class="model-price-group"><h3>Galaxy Z Fold screen replacement</h3>' + render(folds) + '</section>';
      html = html.replace('id="modelPriceSection" hidden', 'id="modelPriceSection"');
      html = setInner(html, "modelPriceGrid", "div", modelHtml);
    }
    html = setInner(html, "statPrice", "div", hasPrice
      ? escapeHtml(priceText) + (Number(service.price) > 0 ? " <small>starting</small>" : "")
      : "Price on request");

    const warrantyAnswer = /confirm/i.test(String(service.warranty || ""))
      ? "Please confirm the warranty for this exact part or repair when requesting your quote."
      : (service.warranty === "—" ? "This service has no fixed warranty stated. Ask the team about the terms before proceeding."
        : "The listed warranty is " + service.warranty + " for this repair. Coverage applies only to the specific part or work performed and is subject to inspection and the published repair warranty terms.");
    const faqs = (service.faqs || []).map(function(f) {
      return '<div class="faq-item"><h3>' + escapeHtml(f[0]) + '</h3><p>' + escapeHtml(f[1]) + '</p></div>';
    }).join("") +
      '<div class="faq-item"><h3>What warranty applies to this repair?</h3><p>' + escapeHtml(warrantyAnswer) + ' See <a href="terms.html#repair-warranty">repair warranty terms</a>.</p></div>' +
      '<div class="faq-item"><h3>How do I arrange this repair in Kampala?</h3><p>Contact Samsung Apple Tech Services with your device model and symptoms to confirm the repair, current quote and appointment.</p></div>';
    html = setInner(html, "faqList", "div", faqs);

    // Keep service discovery links in the initial HTML so crawlers do not
    // depend on the browser-side related-services script.
    const relatedServices = Object.keys(services).filter(function(key) {
      return key !== id && services[key].cat === service.cat;
    });
    const fallbackServices = Object.keys(services).filter(function(key) {
      return key !== id;
    });
    const relatedKeys = (relatedServices.length ? relatedServices : fallbackServices).slice(0, 3);
    const relatedHtml = relatedKeys.map(function(key) {
      const related = services[key];
      const relatedPrice = related.price === null || related.price === undefined
        ? "Price on request"
        : (Number(related.price) === 0 ? "Free" : "UGX " + Number(related.price).toLocaleString("en-US"));
      return '<a class="related-card" href="/service.html?repair=' + encodeURIComponent(key) +
        '"><h3>' + escapeHtml(related.name) + '</h3><div class="p">' +
        escapeHtml(relatedPrice) + '</div></a>';
    }).join("");

    // These model-specific screen repairs are database-backed and are not in
    // the built-in SERVICES object. Render links in the initial HTML so search
    // crawlers do not have to wait for the browser-side database request.
    const modelSpecificScreenRepairs = [
      { id: "screen-samsung-s21-ultra", name: "Samsung Galaxy S21 Ultra Screen Replacement" },
      { id: "screen-samsung-a05", name: "Samsung Galaxy A05 Screen Replacement" },
      { id: "screen-samsung-a23", name: "Samsung Galaxy A23 Screen Replacement" },
      { id: "screen-google-pixel-8", name: "Google Pixel 8 Screen Replacement" },
      { id: "screen-tecno-spark-20", name: "Tecno Spark 20 Screen Replacement" },
      { id: "screen-sony-xperia-z3", name: "Sony Xperia Z3 Screen Replacement" }
    ];
    const isScreenRepair = /screen|display/i.test(String(service.cat || "") + " " + String(service.name || ""));
    const modelSpecificHtml = isScreenRepair ? modelSpecificScreenRepairs
      .filter(function(item) { return item.id !== id; })
      .map(function(item) {
        return '<a class="related-card" href="/service.html?repair=' + encodeURIComponent(item.id) +
          '"><h3>' + escapeHtml(item.name) + '</h3><div class="p">Model-specific screen repair</div></a>';
      }).join("") : "";

    html = setInner(html, "relatedGrid", "div", relatedHtml + modelSpecificHtml ||
      '<p>Contact the team if you need help finding the right repair service.</p>');

    const schema = {
      "@context":"https://schema.org",
      "@type":"Service",
      "name":service.name,
      "description":description,
      "serviceType":service.cat,
      "provider":{"@type":"LocalBusiness","@id":"https://samsungappletechservices.site/#business",
        "name":"Samsung Apple Tech Services Uganda","telephone":"+256756922058",
        "address":{"@type":"PostalAddress","streetAddress":"Kisa Kyaparamara Building, William Street","addressLocality":"Kampala","addressCountry":"UG"}},
      "areaServed":{"@type":"City","name":"Kampala"}
    };
    if (Array.isArray(service.modelPrices) && service.modelPrices.length) {
      schema.offers = {"@type":"OfferCatalog","name":"Samsung Galaxy Z Flip and Z Fold screen repair prices","itemListElement":service.modelPrices.map(function(x) {
        const offer = {"@type":"Offer","name":x.model + " screen repair","priceCurrency":"UGX","description":x.price === null || x.price === undefined ? "Contact for quote" : "Screen repair price: UGX " + Number(x.price).toLocaleString("en-US")};
        if (x.price !== null && x.price !== undefined) offer.price = Number(x.price);
        return offer;
      })};
    } else if (hasPrice && Number(service.price) > 0) schema.offers = {"@type":"Offer","price":Number(service.price),"priceCurrency":"UGX"};
    html = html.replace('<script type="application/ld+json" id="serviceSchema"></script>',
      '<script type="application/ld+json" id="serviceSchema">' + JSON.stringify(schema).replace(/</g, "\\u003c") + '</script>');
    res.statusCode = 200;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=1800");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.end(html);
  } catch (error) {
    console.error("Service server rendering failed:", error && error.message);
    res.statusCode = 500;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end("Unable to load this repair service right now.");
  }
};
