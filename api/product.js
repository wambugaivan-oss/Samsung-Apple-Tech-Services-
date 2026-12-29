const fs = require("fs");
const path = require("path");

let cachedInventory = null;
let cachedTemplate = null;

function loadInventory() {
  if (cachedInventory) return cachedInventory;
  const root = process.cwd();
  const sandbox = {};
  const raw = fs.readFileSync(path.join(root, "inventory-data.js"), "utf8");
  const inventory = fs.readFileSync(path.join(root, "inventory.js"), "utf8");
  const seo = fs.readFileSync(path.join(root, "product-seo.js"), "utf8");
  new Function("window", raw + "\n" + inventory + "\n" + seo)(sandbox);
  if (!sandbox.SATSU_INV || !sandbox.SATSU_PRODUCT_SEO) {
    throw new Error("Catalogue or SEO generator did not initialise");
  }
  cachedInventory = sandbox;
  return cachedInventory;
}

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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

async function loadProductImage(id) {
  try {
    const config = fs.readFileSync(path.join(process.cwd(), "config.js"), "utf8");
    const url = (config.match(/SUPABASE_URL:\s*"([^"]+)"/) || [])[1];
    const key = (config.match(/SUPABASE_ANON_KEY:\s*"([^"]+)"/) || [])[1];
    if (!url || !key) return null;
    const slot = "product." + id + ".image";
    const endpoint = url.replace(/\/$/, "") + "/rest/v1/site_images?slot_key=eq." +
      encodeURIComponent(slot) + "&select=image_url,alt_text&order=position.asc&limit=1";
    const controller = new AbortController();
    const timer = setTimeout(function() { controller.abort(); }, 2500);
    try {
      const response = await fetch(endpoint, {
        headers: {"apikey":key,"Authorization":"Bearer "+key,"Accept":"application/json"},
        signal: controller.signal
      });
      if (!response.ok) return null;
      const rows = await response.json();
      const image = Array.isArray(rows) && rows[0] && rows[0].image_url;
      return typeof image === "string" && /^https:\/\//i.test(image) ? image : null;
    } finally {
      clearTimeout(timer);
    }
  } catch (error) {
    console.error("Product image lookup unavailable:", error && error.message);
    return null;
  }
}

function sendNotFound(res) {
  res.statusCode = 404;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.end("<!doctype html><html lang='en'><meta charset='utf-8'><title>Item not found</title><h1>Catalogue item not found</h1><p><a href='/catalogue.html'>Browse the catalogue</a></p></html>");
}

module.exports = async function handler(req, res) {
  try {
    const queryId = req.query && req.query.id !== undefined ? req.query.id : null;
    const urlMatch = String(req.url || "").match(/[?&]id=(\d+)/);
    const rawId = queryId !== null ? String(Array.isArray(queryId) ? queryId[0] : queryId) : (urlMatch ? urlMatch[1] : null);
    if (rawId === null || !/^(0|[1-9]\d*)$/.test(rawId)) return sendNotFound(res);
    const id = Number(rawId);
    if (!Number.isSafeInteger(id)) return sendNotFound(res);
    const app = loadInventory();
    const item = app.SATSU_INV.getById(id);
    if (!item) return sendNotFound(res);

    // Only one canonical page is exposed for each model/part combination in the
    // public catalogue. Redirect raw inventory duplicates to that selected item
    // instead of serving a second self-canonical URL for the same repair.
    const visibleItems = app.SATSU_INV.all();
    const isVisible = visibleItems.some(other => String(other.id) === String(item.id));
    if (!isVisible) {
      const partKey = value => /back glass/i.test(value || "")
        ? "back glass" : String(value || "").toLowerCase();
      const identity = other => [
        other.type,
        String(other.brand || "").toLowerCase(),
        String(other.model || "").toLowerCase(),
        partKey(other.part)
      ].join("|");
      const canonicalItem = visibleItems.find(other => identity(other) === identity(item));
      if (!canonicalItem) return sendNotFound(res);
      res.statusCode = 301;
      res.setHeader("Location", "/product.html?id=" + encodeURIComponent(canonicalItem.id));
      res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.end();
      return;
    }

    if (!cachedTemplate) {
      cachedTemplate = fs.readFileSync(path.join(process.cwd(), "product.html"), "utf8");
    }
    const htmlSource = cachedTemplate;
    const category = app.SATSU_INV.friendlyCategory(item);
    const retail = app.SATSU_INV.isRetail(item);
    const formatPrice = value => "UGX " + Number(value || 0).toLocaleString("en-US");
    const seo = app.SATSU_PRODUCT_SEO.build(item, category, retail, formatPrice);
    const device = [item.brand, item.model].filter(Boolean).join(" ");
    const canonical = "https://samsungappletechservices.site/product.html?id=" + id;

    let html = htmlSource;
    html = html.replace(/<html lang="en">/i, '<html lang="en" data-ssr="1">');
    // Match the repair-service SSR response: make indexability and large image previews explicit.
    html = html.replace(/<head>/i, '<head>\\n<meta name="robots" content="index, follow, max-image-preview:large">');
    html = html.replace(/<title id="pageTitle">[\s\S]*?<\/title>/i,
      "<title id=\"pageTitle\">" + escapeHtml(seo.title) + "</title>");
    html = html.replace(/(<meta name="description" id="pageDesc" content=")[^"]*(")/i,
      "$1" + escapeHtml(seo.description) + "$2");
    html = html.replace(/(<link rel="canonical" id="pageCanonical" href=")[^"]*(")/i,
      "$1" + canonical + "$2");
    html = setInner(html, "productName", "h1", escapeHtml(item.part + " — " + device));
    html = setInner(html, "productDesc", "p", escapeHtml(seo.intro));
    html = setInner(html, "seoIntro", "p", escapeHtml(seo.intro));
    const faqHtml = seo.faqs.map(faq =>
      "<article><h3>" + escapeHtml(faq.q) + "</h3><p>" +
      escapeHtml(faq.a) + "</p></article>"
    ).join("");
    html = setInner(html, "seoFaqList", "div", faqHtml);

    // Render essential catalogue facts in the initial HTML response.
    const priceLabel = retail ? "Price" : (item.quoteOnly ? "Price on request" :
      (item.partOnlyPrice ? "Battery part price (installation separate)" : "Total price (part + labour)"));
    const displayPrice = item.quoteOnly ? "Price on request" :
      formatPrice(item.partOnlyPrice ? item.price : item.total);
    const statHtml = retail
      ? '<div class="stat"><span>Type</span><b>Retail Item</b></div>' +
        '<div class="stat"><span>Compatibility</span><b>' + escapeHtml(item.model) + '</b></div>' +
        '<div class="stat"><span>Availability</span><b>Confirm with shop</b></div>'
      : '<div class="stat"><span>Repair Time</span><b>' + escapeHtml(item.duration || "Confirm with team") + '</b></div>' +
        '<div class="stat"><span>Device Type</span><b>' + escapeHtml(item.type) + '</b></div>' +
        '<div class="stat"><span>Category</span><b>' + escapeHtml(category) + '</b></div>';
    html = setInner(html, "statGrid", "div", statHtml);
    html = setInner(html, "priceLabel", "div", escapeHtml(priceLabel));
    html = setInner(html, "statPrice", "div", escapeHtml(displayPrice));
    const breakdown = item.quoteOnly || retail ? "" : item.partOnlyPrice
      ? "<span>Battery part: " + escapeHtml(formatPrice(item.price)) + "</span><span>Installation charged separately</span>"
      : "<span>Part: " + escapeHtml(formatPrice(item.price)) + "</span><span>Labour: " + escapeHtml(formatPrice(item.labor)) + "</span>";
    html = setInner(html, "priceBreakdown", "div", breakdown);
    const initialBadges = '<span class="badge">' + escapeHtml(item.brand) + '</span>' +
      '<span class="badge warm">' + escapeHtml(category) + '</span>' +
      (retail ? '<span class="badge">Retail Item</span>' : "");
    html = setInner(html, "badgeRow", "div", initialBadges);
    html = setInner(html, "deviceLine", "div",
      "Compatible with: " + escapeHtml(device) + " (" + escapeHtml(item.type) + ")");
    const warrantyText = retail
      ? "Confirm the applicable product guarantee and warranty on your receipt."
      : "Selected completed repairs carry a three-month limited repair warranty for qualifying faults in the specific part or work performed. Inspection and exclusions apply.";
    html = setInner(html, "warrantyNote", "div", escapeHtml(warrantyText));

    // Render crawlable related-item links in the initial HTML, not only after browser JavaScript runs.
    const allItems = visibleItems;
    const sameModel = allItems.filter(function(other) {
      return String(other.id) !== String(item.id) && other.brand === item.brand &&
        other.model === item.model;
    }).slice(0, 8);
    // Prioritise same-brand alternatives before cross-brand matches.
    // The previous inventory-order selection linked almost every motherboard
    // page to the first eight Apple motherboard URLs, regardless of the page's
    // brand. Keep the recommendations relevant and avoid repeatedly privileging
    // one unrelated product as the first internal-link destination.
    const samePart = allItems.filter(function(other) {
      return String(other.id) !== String(item.id) && other.part === item.part &&
        other.type === item.type;
    }).sort(function(a, b) {
      const brandPriority = Number(a.brand !== item.brand) - Number(b.brand !== item.brand);
      if (brandPriority !== 0) return brandPriority;
      const distance = Math.abs(Number(a.id) - Number(item.id)) -
        Math.abs(Number(b.id) - Number(item.id));
      return distance || Number(a.id) - Number(b.id);
    }).slice(0, 8);
    function relatedCard(other) {
      const otherPrice = other.quoteOnly ? "Price on request" :
        formatPrice(other.partOnlyPrice ? other.price : other.total);
      const heading = other.model + (other.part !== item.part ? " — " + other.part : "");
      return '<a class="related-card" href="product.html?id=' + encodeURIComponent(other.id) + '">' +
        '<div class="related-body"><div class="cat">' + escapeHtml(other.brand) + '</div>' +
        '<h3>' + escapeHtml(heading) + '</h3><div class="p">' + escapeHtml(otherPrice) + '</div></div></a>';
    }
    html = setInner(html, "relatedModelTitle", "h2",
      "Other repairs for the " + escapeHtml(device));
    html = setInner(html, "relatedModelGrid", "div", sameModel.length
      ? sameModel.map(relatedCard).join("")
      : '<p>No other listed repairs for this exact model yet. Contact the team to enquire.</p>');
    html = setInner(html, "relatedPartTitle", "h2", escapeHtml(item.part) + " for other devices");
    html = setInner(html, "relatedPartGrid", "div", samePart.length
      ? samePart.map(relatedCard).join("")
      : '<p>No other matching parts are currently listed.</p>');

    const business = {
      "@type": "LocalBusiness",
      "@id": "https://samsungappletechservices.site/#business",
      "name": "Samsung Apple Tech Services Uganda",
      "url": "https://samsungappletechservices.site/",
      "telephone": "+256756922058",
      "email": "wambugaivan@gmail.com",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Kisa Kyaparamara Building, William Street",
        "addressLocality": "Kampala",
        "addressCountry": "UG"
      }
    };
    let structuredData = null;
    if (retail) {
      // Only emit Product markup when a real, crawlable image has been uploaded for this item.
      const productImage = await loadProductImage(id);
      if (productImage) {
        structuredData = {
          "@context": "https://schema.org",
          "@type": "Product",
          "name": item.part + " — " + device,
          "image": [productImage],
          "description": seo.description,
          "sku": String(item.id),
          "brand": { "@type": "Brand", "name": item.brand },
          "category": category,
          "offers": (!item.quoteOnly && Number(item.total) > 0) ? {
            "@type": "Offer",
            "url": canonical,
            "priceCurrency": "UGX",
            "price": String(Number(item.total)),
            "seller": business
          } : undefined
        };
        if (!structuredData.offers) delete structuredData.offers;
      }
    } else {
      structuredData = {
        "@context": "https://schema.org",
        "@type": "Service",
        "name": item.part + " — " + device,
        "description": seo.description,
        "serviceType": category,
        "provider": business,
        "termsOfService": "https://samsungappletechservices.site/terms.html",
        "areaServed": { "@type": "City", "name": "Kampala" }
      };
    }
    const schemaPlaceholder = '<script type="application/ld+json" id="productSchema"></script>';
    if (structuredData) {
      const jsonLd = JSON.stringify(structuredData).replace(/</g, "\\u003c");
      html = html.replace(
        schemaPlaceholder,
        '<script type="application/ld+json" id="productSchema">' + jsonLd + '</script>'
      );
    } else {
      // Do not emit an empty JSON-LD script when a retail listing has no verified product image.
      html = html.replace(schemaPlaceholder, '');
    }

    res.statusCode = 200;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.end(html);
  } catch (error) {
    console.error("Product server rendering failed:", error && error.message);
    res.statusCode = 500;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end("Unable to load this catalogue item right now.");
  }
};