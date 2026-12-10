const fs = require("fs");
const path = require("path");

let inventoryCache = null;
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
function loadInventory() {
  if (inventoryCache) return inventoryCache;
  const root = process.cwd();
  const sandbox = {};
  const raw = fs.readFileSync(path.join(root, "inventory-data.js"), "utf8");
  const inventory = fs.readFileSync(path.join(root, "inventory.js"), "utf8");
  new Function("window", raw + "\n" + inventory)(sandbox);
  if (!sandbox.SATSU_INV) throw new Error("Inventory did not initialise");
  inventoryCache = sandbox.SATSU_INV;
  return inventoryCache;
}
const BRAND_MAP = {
  "Samsung":[["Samsung","Phone"],["Samsung","TV"]],
  "Microsoft Surface":[["Microsoft","Laptop"]],
  "Apple":[["Apple","Phone"],["Apple","Laptop"]],
  "MacBook":[["Apple","Laptop"]],
  "Google Pixel":[["Google Pixel","Phone"]],
  "Huawei":[["Huawei","Phone"]],"Oppo":[["Oppo","Phone"]],"Vivo":[["Vivo","Phone"]],
  "Xiaomi":[["Xiaomi","Phone"]],"Redmi":[["Xiaomi","Phone","Redmi"]],
  "Tecno":[["Tecno","Phone"]],"Infinix":[["Infinix","Phone"]],"Nokia":[["Nokia","Phone"]],
  "Sony":[["Sony Xperia","Phone"],["Sony","TV"],["Sony","Gaming Console"]],
  "Motorola":[["Motorola","Phone"]],"Asus":[["Asus","Laptop"]],
  "Lenovo":[["Lenovo","Laptop"]],"HP":[["HP","Laptop"]],"Dell":[["Dell","Laptop"]]
};
module.exports = function handler(req, res) {
  try {
    const query = req.query || {};
    const rawBrand = Array.isArray(query.brand) ? query.brand[0] : query.brand;
    if (!rawBrand) {
      res.statusCode = 301;
      res.setHeader("Location", "https://samsungappletechservices.site/brand.html?brand=Samsung");
      res.setHeader("Cache-Control", "public, s-maxage=3600");
      res.end();
      return;
    }
    let brand = String(rawBrand).trim();
    /* Legacy/variant spellings of Microsoft Surface (e.g. "MS Surface") are redirected; the exact canonical name must NOT match. */
    const isSurfaceAlias = /^(ms|microsoft)[\s_-]*surface$/i.test(brand) && brand !== "Microsoft Surface";
    if (isSurfaceAlias) {
      res.statusCode = 301;
      res.setHeader("Location", "https://samsungappletechservices.site/brand.html?brand=Microsoft%20Surface");
      res.setHeader("Cache-Control", "public, s-maxage=3600");
      res.end();
      return;
    }
    const allowed = ["Samsung","Apple","Google Pixel","Huawei","Oppo","Vivo","Redmi","Xiaomi","Tecno","Infinix","Nokia","Sony","Motorola","OnePlus","Realme","Honor","Nothing","Asus","Lenovo","HP","Dell","Acer","Microsoft Surface","MacBook"];
    const exact = allowed.find(function(a) { return a.toLowerCase() === brand.toLowerCase(); });
    if (exact && exact !== brand) {
      res.statusCode = 301;
      res.setHeader("Location", "https://samsungappletechservices.site/brand.html?brand=" + encodeURIComponent(exact));
      res.setHeader("Cache-Control", "public, s-maxage=3600");
      res.end();
      return;
    }
    if (!allowed.includes(brand)) {
      res.statusCode = 404; res.setHeader("X-Robots-Tag","noindex, nofollow");
      res.end("<!doctype html><title>Brand not found</title><h1>Brand not found</h1>"); return;
    }
    if (!templateCache) templateCache = fs.readFileSync(path.join(process.cwd(), "brand.html"), "utf8");
    const mappings = BRAND_MAP[brand] || [];
    const inv = loadInventory();
    const allItems = inv.all();
    let items = [];
    mappings.forEach(function(m) {
      let rows = allItems.filter(function(i) { return i.brand === m[0] && i.type === m[1]; });
      if (m[2]) rows = rows.filter(function(i) { return i.model.startsWith(m[2]); });
      items = items.concat(rows);
    });
    const modelCounts = new Map();
    items.forEach(function(i) {
      const key = i.brand + "|" + i.type + "|" + i.model;
      modelCounts.set(key, (modelCounts.get(key) || 0) + 1);
    });
    const modelRecords = Array.from(new Map(items.map(function(i) {
      return [i.brand + "|" + i.type + "|" + i.model, {brand:i.brand,type:i.type,model:i.model}];
    })).values()).sort(function(a,b) { return a.model.localeCompare(b.model); });
    const isLaptop = ["Asus","Lenovo","HP","Dell","Acer","Microsoft Surface","MacBook"].includes(brand);
    const isLaptopTierCatalog = ["Asus","Lenovo","HP","Dell"].includes(brand);
    const deviceWord = isLaptop ? "laptop" : "phone";
    const deviceTypes = Array.from(new Set(items.map(function(item) { return item.type; }).filter(Boolean)));
    const deviceTypeLabels = deviceTypes.map(function(type) {
      return ({Phone:"phones",TV:"televisions",Laptop:"laptops","Gaming Console":"gaming consoles"})[type] || type.toLowerCase();
    });
    const serviceTypeLabel = deviceTypeLabels.length ? deviceTypeLabels.join(" and ") : deviceWord + "s";
    const title = trimText(brand + " Repair Parts & Models Kampala | SATS", 60);
    const modelNames = modelRecords.map(function(record) { return record.model; });
    const categoryNames = Array.from(new Set(items.map(function(item) { return item.category; }).filter(Boolean))).sort();
    const featuredModels = modelNames.slice(0, 5).join(", ");
    const featuredParts = categoryNames.slice(0, 4).join(", ");
    const description = items.length
      ? trimText(brand + " repair parts in Kampala for models including " + featuredModels + ". Browse listed " + featuredParts + " options and confirm fit, stock and pricing with our repair team.", 158)
      : trimText("No " + brand + " parts are currently listed. Contact Samsung Apple Tech Services with your exact model and fault to check sourcing, compatibility and repair options.", 158);
    const isIndexable = items.length > 0;
    if (!isIndexable) res.setHeader("X-Robots-Tag", "noindex, follow");
    const canonical = "https://samsungappletechservices.site/brand.html?brand=" + encodeURIComponent(brand);
    const modelLinks = modelRecords.slice(0, 180).map(function(record) {
      const matchingItems = items.filter(function(item) {
        return item.brand === record.brand && item.type === record.type && item.model === record.model;
      });
      const representative = matchingItems[0];
      const href = representative
        ? "/product.html?id=" + encodeURIComponent(representative.id)
        : "catalogue.html?b=" + encodeURIComponent(record.brand) + "&t=" + encodeURIComponent(record.type) + "&q=" + encodeURIComponent(record.model);
      const count = modelCounts.get(record.brand + "|" + record.type + "|" + record.model) || 0;
      const partTypes = Array.from(new Set(matchingItems.map(function(item) {
        return item.part || item.category;
      }).filter(Boolean))).slice(0, 3);
      const partText = partTypes.length ? " — listed options: " + partTypes.join(", ") : "";
      return '<li><a href="' + escapeHtml(href) + '">' + escapeHtml(record.model) + '</a> <span>(' + count + ' listed repair parts or services' + escapeHtml(partText) + ')</span></li>';
    }).join("");
    let html = templateCache;
    html = html.replace(/<html lang="en">/i, '<html lang="en" data-ssr="1">');
    html = html.replace(/(<link rel="canonical" id="pageCanonical")/i,
      '<meta name="robots" content="' + (isIndexable ? 'index, follow, max-image-preview:large' : 'noindex, follow') + '">\n$1');
    html = html.replace(/<title id="pageTitle">[\s\S]*?<\/title>/i, "<title id=\"pageTitle\">" + escapeHtml(title) + "</title>");
    html = html.replace(/(<meta name="description" id="pageDesc" content=")[^"]*(")/i, "$1" + escapeHtml(description) + "$2");
    html = html.replace(/(<link rel="canonical" id="pageCanonical" href=")[^"]*(")/i, "$1" + canonical + "$2");
    html = setInner(html, "brandTitle", "h1", escapeHtml(brand + " Repair Specialists in Kampala"));
    html = setInner(html, "brandDesc", "p", escapeHtml(description));
    html = setInner(html, "repCount", "div", String(modelRecords.length) + (isLaptopTierCatalog ? "<span>Laptop repair tiers</span>" : "<span>Models in repair catalogue</span>"));
    const laptopPartLinks = Array.from(new Map(items.map(function(item) {
      return [String(item.id), item];
    })).values()).map(function(item) {
      const label = item.part || item.category || item.model;
      return '<li><a href="/product.html?id=' + encodeURIComponent(item.id) + '">' + escapeHtml(label) + '</a> <span>— ' + escapeHtml(item.model) + '</span></li>';
    }).join("");
    const intro = isLaptopTierCatalog
      ? '<section class="container section" id="brandSearchContent"><h2>' + escapeHtml(brand) + ' laptop repair parts and upgrades in Kampala</h2>' +
        '<p>Browse the ' + items.length + ' currently listed ' + escapeHtml(brand) + ' laptop repair-part and upgrade entries at Samsung Apple Tech Services Uganda. The catalogue groups these entries into ' + modelRecords.length + ' broad service tiers: budget (Core i3 / Ryzen 3 class), mid-range (Core i5 / Ryzen 5 class), and premium (Core i7+ / Ultrabook class). These are catalogue tiers, not exact laptop model numbers. Share the model printed on your laptop so the team can confirm compatibility, stock and the final quote.</p>' +
        (categoryNames.length ? '<p>Listed repair areas include ' + escapeHtml(categoryNames.join(", ")) + '.</p>' : '') +
        (laptopPartLinks ? '<h3>Individual laptop parts and upgrades currently listed</h3><ul>' + laptopPartLinks + '</ul>' : '<p>Contact the team with your exact laptop model for a repair assessment.</p>') + '</section>'
      : isLaptop && brand === "MacBook"
      ? '<section class="container section" id="brandSearchContent"><h2>MacBook repair parts and models in Kampala</h2>' +
        '<p>Browse ' + modelRecords.length + ' MacBook model families and ' + items.length + ' currently listed repair-part and upgrade entries at Samsung Apple Tech Services Uganda. The inventory includes ' + escapeHtml(modelNames.join(", ")) + '. Listed repair areas include ' + escapeHtml(categoryNames.join(", ")) + '. Choose the closest model family, then confirm the exact MacBook model, year and screen size with the team before ordering or booking.</p>' +
        (modelLinks ? '<h3>MacBook model families currently represented</h3><ul>' + modelLinks + '</ul>' : '') +
        (laptopPartLinks ? '<h3>Individual MacBook parts and upgrades currently listed</h3><ul>' + laptopPartLinks + '</ul>' : '') + '</section>'
      : '<section class="container section" id="brandSearchContent"><h2>' + escapeHtml(brand) + ' models and repair parts in Kampala</h2>' +
        '<p>Find repair options listed for ' + escapeHtml(brand) + ' devices at Samsung Apple Tech Services Uganda. This catalogue currently covers ' + modelRecords.length + ' distinct models' +
        (categoryNames.length ? ', with recorded options across ' + escapeHtml(categoryNames.join(", ")) : '') +
        '. Choose your exact model to see matching catalogue entries. Confirm the part variant, compatibility, stock and final quote with our Kampala team before booking.</p>' +
        '<p><strong>Coverage on this page:</strong> the current ' + escapeHtml(brand) + ' catalogue lists ' + escapeHtml(serviceTypeLabel) + ' across ' + modelRecords.length + ' distinct models, including ' + escapeHtml(modelNames.slice(0, 8).join(", ")) + '. The listed repair categories are based on recorded inventory entries, so compatibility can be checked against the exact model rather than assumed from the brand name alone.</p>' +
        (modelLinks ? '<h3>Models currently represented in the catalogue</h3><ul>' + modelLinks + '</ul>' : '<p>Contact the team with your exact ' + escapeHtml(brand) + ' model for a repair assessment and parts enquiry.</p>') + '</section>';
    html = html.replace('</section>\n<div class="container section" id="modelSection"', '</section>\n' + intro + '\n<div class="container section" id="modelSection"');
    if (!modelRecords.length) {
      html = setInner(html, "brandTicketGrid", "div",
        '<div class="ticket"><div class="ticket-body"><h3>' + escapeHtml(brand) +
        ' repair enquiries</h3><p>Contact the team with your exact model to confirm supported repairs, parts availability and current pricing.</p></div></div>');
      html = setInner(html, "repairListTitle", "h2", escapeHtml(brand + " Repair Enquiries"));
      html = setInner(html, "repCount", "div", "Model availability by enquiry");
    }
    const schema = {"@context":"https://schema.org","@type":"Service","name":brand+" repair services in Kampala",
      "serviceType":brand+" "+serviceTypeLabel+" repair","provider":{"@type":"LocalBusiness","@id":"https://samsungappletechservices.site/#business",
        "name":"Samsung Apple Tech Services Uganda","telephone":"+256756922058",
        "address":{"@type":"PostalAddress","streetAddress":"Kisa Kyaparamara Building, William Street","addressLocality":"Kampala","addressCountry":"UG"}},
      "areaServed":{"@type":"City","name":"Kampala"}};
    html = html.replace('<script type="application/ld+json" id="brandSchema"></script>',
      '<script type="application/ld+json" id="brandSchema">' + JSON.stringify(schema).replace(/</g, "\\u003c") + '</script>');
    res.statusCode = 200;
    res.setHeader("Content-Type","text/html; charset=utf-8");
    res.setHeader("Cache-Control","public, s-maxage=1800, stale-while-revalidate=86400");
    res.setHeader("X-Content-Type-Options","nosniff");
    res.end(html);
  } catch (error) {
    console.error("Brand server rendering failed:", error && error.message);
    res.statusCode = 500; res.setHeader("Content-Type","text/plain; charset=utf-8");
    res.setHeader("Cache-Control","no-store"); res.end("Unable to load this brand repair page right now.");
  }
};
