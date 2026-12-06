const fs = require("fs");
const path = require("path");

let servicesCache = null;
let templateCache = null;

function escapeHtml(value) {
  return String(value == null ? "" : value).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function setInner(html, id, tag, value) {
  const pattern = new RegExp("(<" + tag + "[^>]*id=\"" + id + "\"[^>]*>)[\\s\\S]*?(</" + tag + ">)", "i");
  return html.replace(pattern, function(_, open, close) { return open + value + close; });
}
function loadServices() {
  if (servicesCache) return servicesCache;
  const source = fs.readFileSync(path.join(process.cwd(), "service.html"), "utf8");
  const match = source.match(/const SERVICES = (\{[\s\S]*?\n\};)/);
  if (!match) throw new Error("Service catalogue could not be read");
  servicesCache = new Function("return (" + match[1].slice(0, -1) + ")")();
  return servicesCache;
}
function notFound(res) {
  res.statusCode = 404;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.end("<!doctype html><html lang='en'><meta charset='utf-8'><title>Repair service not found</title><h1>Repair service not found</h1><p><a href='/'>View repair services</a></p></html>");
}
module.exports = function handler(req, res) {
  try {
    const query = req.query || {};
    const id = String(Array.isArray(query.repair) ? query.repair[0] : (query.repair || "iph-screen"));
    const services = loadServices();
    const service = services[id];
    if (!service) {
      // Legacy model-specific service URLs redirect to their matching catalogue item.
      const legacyModels = {
        "screen-samsung-s21-ultra":["Samsung","Galaxy S21 Ultra"],
        "screen-samsung-a05":["Samsung","Galaxy A05"],
        "screen-samsung-a23":["Samsung","Galaxy A23"],
        "screen-google-pixel-8":["Google Pixel","Pixel 8"],
        "screen-tecno-spark-20":["Tecno","Spark 20"],
        "screen-sony-xperia-z3":["Sony Xperia","Xperia Z3"]
      };
      const legacy = legacyModels[id];
      if (legacy) {
        const root = process.cwd();
        const sandbox = {};
        const raw = fs.readFileSync(path.join(root, "inventory-data.js"), "utf8");
        const inventory = fs.readFileSync(path.join(root, "inventory.js"), "utf8");
        new Function("window", raw + "\\n" + inventory)(sandbox);
        const item = sandbox.SATSU_INV && sandbox.SATSU_INV.all().find(function(row) {
          return row.brand === legacy[0] && row.model === legacy[1] && /screen|display/i.test((row.part || "") + " " + (row.category || ""));
        });
        if (item) {
          res.statusCode = 301;
          res.setHeader("Location", "https://samsungappletechservices.site/product.html?id=" + item.id);
          res.setHeader("Cache-Control", "public, s-maxage=3600");
          res.end();
          return;
        }
      }
      return notFound(res);
    }
    if (!templateCache) templateCache = fs.readFileSync(path.join(process.cwd(), "service.html"), "utf8");
    const canonical = "https://samsungappletechservices.site/service.html?repair=" + encodeURIComponent(id);
    const title = service.name + " in Kampala | Samsung Apple Tech Services Uganda";
    const description = service.desc + " Contact Samsung Apple Tech Services in Kampala to confirm the repair and arrange a booking.";
    let html = templateCache;
    html = html.replace(/<title id="pageTitle">[\s\S]*?<\/title>/i, "<title id=\"pageTitle\">" + escapeHtml(title) + "</title>");
    html = html.replace(/(<meta name="description" id="pageDesc" content=")[^"]*(")/i, "$1" + escapeHtml(description) + "$2");
    html = html.replace(/(<link rel="canonical" id="pageCanonical" href=")[^"]*(")/i, "$1" + canonical + "$2");
    html = setInner(html, "serviceName", "h1", escapeHtml(service.name));
    html = setInner(html, "deviceLine", "div", "Compatible devices: " + escapeHtml(service.device));
    html = setInner(html, "serviceDesc", "p", escapeHtml(service.desc));
    html = setInner(html, "statTime", "b", escapeHtml(service.time));
    html = setInner(html, "statWarranty", "b", escapeHtml(service.warranty));
    const faqs = (service.faqs || []).map(function(f) {
      return '<div class="faq-item"><h4>' + escapeHtml(f[0]) + '</h4><p>' + escapeHtml(f[1]) + '</p></div>';
    }).join("") + '<div class="faq-item"><h4>How do I arrange this repair in Kampala?</h4><p>Contact Samsung Apple Tech Services with your device model and symptoms to confirm the repair, current quote and appointment.</p></div>';
    html = setInner(html, "faqList", "div", faqs);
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
    html = html.replace('<script type="application/ld+json" id="serviceSchema"></script>',
      '<script type="application/ld+json" id="serviceSchema">' + JSON.stringify(schema).replace(/</g, "\\u003c") + '</script>');
    res.statusCode = 200;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=1800, stale-while-revalidate=86400");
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
