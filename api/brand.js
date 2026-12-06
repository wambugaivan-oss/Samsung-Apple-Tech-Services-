const fs = require("fs");
const path = require("path");

let inventoryCache = null;
let templateCache = null;
function escapeHtml(value) {
  return String(value == null ? "" : value).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function setInner(html, id, tag, value) {
  const pattern = new RegExp("(<" + tag + "[^>]*id=\"" + id + "\"[^>]*>)[\\s\\S]*?(</" + tag + ">)", "i");
  return html.replace(pattern, function(_, open, close) { return open + value + close; });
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
const PHONE_POOL = [
  {name:"Screen Replacement",time:"30–45 min",warranty:"30 days",price:{Apple:220000,Samsung:190000,def:120000}},
  {name:"Battery Replacement",time:"20–30 min",warranty:"30 days",price:{Apple:135000,def:65000}},
  {name:"Charging Port Repair",time:"20–30 min",warranty:"30 days",price:{def:65000}},
  {name:"Camera Repair",time:"20–30 min",warranty:"30 days",price:{def:110000}},
  {name:"Back Glass Replacement",time:"20–30 min",warranty:"30 days",price:{def:95000}},
  {name:"Water Damage Recovery",time:"2–24 hrs",warranty:"14 days",price:{def:95000}},
  {name:"Software Repair & Unlocking",time:"20–60 min",warranty:"7 days",price:{def:40000}},
  {name:"Data Recovery",time:"1–3 hrs",warranty:"—",price:{def:75000}},
  {name:"Full Diagnostics",time:"15–20 min",warranty:"—",price:{def:0}}
];
const LAPTOP_POOL = [
  {name:"Screen Replacement",time:"45–60 min",warranty:"30 days",price:{MacBook:280000,def:190000}},
  {name:"Battery Replacement",time:"30–45 min",warranty:"30 days",price:{def:130000}},
  {name:"Keyboard Replacement",time:"45–60 min",warranty:"30 days",price:{def:110000}},
  {name:"Charging Port / DC Jack Repair",time:"30–45 min",warranty:"30 days",price:{def:90000}},
  {name:"Data Recovery",time:"1–4 hrs",warranty:"—",price:{def:95000}},
  {name:"OS Reinstall & Software Repair",time:"30–90 min",warranty:"7 days",price:{def:50000}},
  {name:"Full Diagnostics",time:"20–30 min",warranty:"—",price:{def:0}}
];
function ugx(n) { return n === 0 ? "Free" : "UGX " + Number(n).toLocaleString("en-US"); }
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
    let items = [];
    mappings.forEach(function(m) {
      let rows = inv.all().filter(function(i) { return i.brand === m[0] && i.type === m[1]; });
      if (m[2]) rows = rows.filter(function(i) { return i.model.startsWith(m[2]); });
      items = items.concat(rows);
    });
    const modelRecords = Array.from(new Map(items.map(function(i) {
      return [i.brand + "|" + i.type + "|" + i.model, {brand:i.brand,type:i.type,model:i.model}];
    })).values()).sort(function(a,b) { return a.model.localeCompare(b.model); });
    const isLaptop = ["Asus","Lenovo","HP","Dell","Acer","Microsoft Surface","MacBook"].includes(brand);
    const deviceWord = isLaptop ? "laptop" : "phone";
    const title = brand + " " + (isLaptop ? "Laptop" : "Phone") + " Repair in Kampala | Samsung Apple Tech Services Uganda";
    const description = "Samsung Apple Tech Services provides " + brand + " " + deviceWord + " diagnostics and repair in Kampala, including screen, battery, charging and other model-specific faults. Contact the team to confirm parts and booking.";
    const canonical = "https://samsungappletechservices.site/brand.html?brand=" + encodeURIComponent(brand);
    const modelLinks = modelRecords.slice(0, 180).map(function(record) {
      const href = "catalogue.html?b=" + encodeURIComponent(record.brand) + "&t=" + encodeURIComponent(record.type) + "&q=" + encodeURIComponent(record.model);
      const count = items.filter(function(i) { return i.brand === record.brand && i.type === record.type && i.model === record.model; }).length;
      return '<li><a href="' + escapeHtml(href) + '">' + escapeHtml(record.model) + '</a> <span>(' + count + ' listed repair parts or services)</span></li>';
    }).join("");
    let html = templateCache;
    html = html.replace(/<html lang="en">/i, '<html lang="en" data-ssr="1">');
    html = html.replace(/(<link rel="canonical" id="pageCanonical")/i, '<meta name="robots" content="index, follow, max-image-preview:large">\n$1');
    html = html.replace(/<title id="pageTitle">[\s\S]*?<\/title>/i, "<title id=\"pageTitle\">" + escapeHtml(title) + "</title>");
    html = html.replace(/(<meta name="description" id="pageDesc" content=")[^"]*(")/i, "$1" + escapeHtml(description) + "$2");
    html = html.replace(/(<link rel="canonical" id="pageCanonical" href=")[^"]*(")/i, "$1" + canonical + "$2");
    html = setInner(html, "brandTitle", "h1", escapeHtml(brand + " Repair Specialists in Kampala"));
    html = setInner(html, "brandDesc", "p", escapeHtml(description));
    html = setInner(html, "repCount", "div", String(modelRecords.length) + "<span>Models in repair catalogue</span>");
    const intro = '<section class="container section" id="brandSearchContent"><h2>' + escapeHtml(brand) + ' models and repair parts</h2>' +
      '<p>Browse model-specific ' + escapeHtml(brand) + ' repair options available in the Samsung Apple Tech Services catalogue. Each model link opens matching parts and services, including screens, batteries and other listed components where recorded. Prices and availability should be confirmed with the team before visiting.</p>' +
      (modelLinks ? '<ul>' + modelLinks + '</ul>' : '<p>Contact the team with your exact ' + escapeHtml(brand) + ' model for a repair assessment and parts enquiry.</p>') + '</section>';
    html = html.replace('</section>\n<div class="container section" id="modelSection"', '</section>\n' + intro + '\n<div class="container section" id="modelSection"');
    if (!modelRecords.length) {
      const pool = isLaptop ? LAPTOP_POOL : PHONE_POOL;
      const cards = pool.map(function(r) {
        const price = r.price[brand] !== undefined ? r.price[brand] : r.price.def;
        return '<div class="ticket"><div class="ticket-body"><div class="ticket-cat">' + escapeHtml(brand) + '</div><h3>' + escapeHtml(brand + " " + r.name) + '</h3>' +
          '<div class="ticket-meta"><span>⏱ ' + escapeHtml(r.time) + '</span><span>🛡 ' + escapeHtml(r.warranty) + '</span></div>' +
          '<div class="ticket-foot"><div class="ticket-price"><small>Estimated from</small>' + escapeHtml(ugx(price)) + '</div></div></div></div>';
      }).join("");
      html = setInner(html, "brandTicketGrid", "div", cards);
      html = setInner(html, "repairListTitle", "h2", escapeHtml(brand + " Repairs We Offer in Kampala"));
      html = html.replace(/(<div id="repCount">)[\s\S]*?(<\/div>)/i, "$1" + pool.length + "<span>Repairs offered</span>$2");
    }
    const schema = {"@context":"https://schema.org","@type":"Service","name":brand+" repair services in Kampala",
      "serviceType":brand+" "+deviceWord+" repair","provider":{"@type":"LocalBusiness","@id":"https://samsungappletechservices.site/#business",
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
