const fs = require("fs");
const path = require("path");
let templateCache = null;
let defaultPostsCache = null;
let livePostsCache = null;
let livePostsAt = 0;
let livePostsUnavailable = false;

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
function safeArticleHtml(value) {
  return String(value || "")
    .replace(/<\s*(script|iframe|object|embed|form|input|button|textarea|select)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|iframe|object|embed|form|input|button|textarea|select)\b[^>]*\/?>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s+(href|src)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi, "");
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
function loadTemplate() {
  if (!templateCache) templateCache = fs.readFileSync(path.join(process.cwd(), "blog.html"), "utf8");
  return templateCache;
}
function loadDefaults() {
  if (defaultPostsCache) return defaultPostsCache;
  const source = loadTemplate();
  const match = source.match(/const DEFAULT_POSTS = (\[[\s\S]*?\n\]);\s*function getAdminPosts/);
  if (!match) throw new Error("Default article catalogue could not be read");
  defaultPostsCache = new Function("return (" + match[1] + ")")();
  return defaultPostsCache;
}
async function loadPosts() {
  const now = Date.now();
  if (livePostsCache && now - livePostsAt < 300000) return livePostsCache;
  try {
    const config = fs.readFileSync(path.join(process.cwd(), "config.js"), "utf8");
    const url = (config.match(/SUPABASE_URL:\s*"([^"]+)"/) || [])[1];
    const key = (config.match(/SUPABASE_ANON_KEY:\s*"([^"]+)"/) || [])[1];
    if (!url || !key) throw new Error("Public content database is not configured");
    const controller = new AbortController();
    const timeout = setTimeout(function() { controller.abort(); }, 3000);
    let rows;
    try {
      const response = await fetch(url.replace(/\/$/, "") + "/rest/v1/blog_posts?select=id,title,slug,excerpt,body,created_at,image_url&order=created_at.desc", {
        headers: {"apikey":key,"Authorization":"Bearer "+key,"Accept":"application/json"},
        signal: controller.signal
      });
      if (!response.ok) throw new Error("Blog content request returned " + response.status);
      rows = await response.json();
    } finally {
      clearTimeout(timeout);
    }
    livePostsCache = (Array.isArray(rows) ? rows : []).map(function(p) {
      return Object.assign({}, p, {tag:"Repair Guide", image_url:p.image_url || fallbackBlogImage(p)});
    });
    livePostsAt = now;
    livePostsUnavailable = false;
    return livePostsCache;
  } catch (error) {
    if (livePostsCache && livePostsCache.length) {
      console.error("Live blog refresh failed; serving cached articles:", error && error.message);
      livePostsUnavailable = false;
      return livePostsCache;
    }
    console.error("Live blog content unavailable; using built-in articles:", error && error.message);
    livePostsUnavailable = true;
    return [];
  }
}

function fallbackBlogImage(post) {
  const text = [post && post.title, post && post.slug, post && post.excerpt].join(" ").toLowerCase();
  if (/water|liquid|wet|spill/.test(text)) return "/images/blog/water-damage-phone.svg";
  if (/battery|swollen|drain/.test(text)) return "/images/blog/battery-replacement.svg";
  if (/genuine|aftermarket|part.*quality|screen.*quality/.test(text)) return "/images/blog/screen-quality-guide.svg";
  if (/fold|flip|hinge/.test(text)) return "/images/blog/foldable-phone-repair.svg";
  if (/screen|crack|display|glass/.test(text)) return "/images/blog/cracked-phone-screen.svg";
  if (/charg|port|usb/.test(text)) return "/images/blog/charging-port-repair.svg";
  if (/parcel|upcountry|remote|nationwide|send.*phone|mail/.test(text)) return "/images/blog/remote-phone-repair-uganda.svg";
  if (/privacy|data|pack|backup|before.*repair/.test(text)) return "/images/blog/secure-device-packaging.svg";
  if (/time|how long|repair process|diagnos/.test(text)) return "/images/blog/phone-repair-testing.svg";
  return "/images/blog/repair-process-kampala.svg";
}

function sendNotFound(res) {
  res.statusCode = 404;
  res.setHeader("Content-Type","text/html; charset=utf-8");
  res.setHeader("X-Robots-Tag","noindex, nofollow");
  res.end("<!doctype html><html lang='en'><meta charset='utf-8'><title>Article not found</title><h1>Article not found</h1><p><a href='/blog.html'>Browse repair guides</a></p></html>");
}
module.exports = async function handler(req, res) {
  try {
    const template = loadTemplate();
    const defaults = loadDefaults();
    const live = await loadPosts();
    const postMap = new Map();
    defaults.forEach(function(p) { if (p && p.slug && p.title) postMap.set(p.slug, p); });
    live.forEach(function(p) { if (p && p.slug && p.title) postMap.set(p.slug, p); });
    const posts = Array.from(postMap.values());
    const query = req.query || {};
    const slug = String(Array.isArray(query.post) ? query.post[0] : (query.post || ""));
    let html = template;
    html = html.replace(/<html lang="en">/i, '<html lang="en" data-ssr="1">');
    if (slug) {
      const post = posts.find(function(p) { return p.slug === slug; });
      if (!post && livePostsUnavailable) {
        res.statusCode = 503;
        res.setHeader("Retry-After", "300");
        res.setHeader("Cache-Control", "no-store");
        res.end("Repair guide content is temporarily unavailable. Please try again shortly.");
        return;
      }
      if (!post) return sendNotFound(res);
      const title = trimText(post.title, 39) + " | Samsung Apple Tech";
      const description = trimText(post.excerpt || ("Repair advice from Samsung Apple Tech Services Uganda: " + post.title), 158);
      const canonical = "https://samsungappletechservices.site/blog.html?post=" + encodeURIComponent(post.slug);
      html = html.replace(/<title id="pageTitle">[\s\S]*?<\/title>/i, "<title id=\"pageTitle\">" + escapeHtml(title) + "</title>");
      html = html.replace(/(<meta name="description" id="pageDesc" content=")[^"]*(")/i, "$1" + escapeHtml(description) + "$2");
      html = html.replace(/(<link rel="canonical" id="pageCanonical" href=")[^"]*(")/i, "$1" + canonical + "$2");
      html = html.replace('<div id="listView">','<div id="listView" style="display:none">');
      html = html.replace('<h1>The Tech Care Journal</h1>','<div class="section-title">The Tech Care Journal</div>');
      html = html.replace('<div id="articleView">','<div id="articleView" style="display:block">');
      html = setInner(html, "artCrumb", "span", escapeHtml(post.title));
      html = setInner(html, "artTitle", "h1", escapeHtml(post.title));
      html = setInner(html, "artMeta", "div", escapeHtml((post.tag || "Repair Guide") + " · Samsung Apple Tech Services Uganda"));
      html = setInner(html, "artBody", "div", safeArticleHtml(post.body));
      const articleSchema = {"@context":"https://schema.org","@type":"Article",
        "headline":post.title,"description":description,"mainEntityOfPage":canonical,
        "datePublished":post.created_at || undefined,"dateModified":post.updated_at || post.created_at || undefined,
        "author":{"@type":"Organization","name":"Samsung Apple Tech Services Uganda"},
        "publisher":{"@type":"Organization","name":"Samsung Apple Tech Services Uganda","url":"https://samsungappletechservices.site/"},
        "image":post.image_url ? [post.image_url] : undefined};
      const absoluteImage = post.image_url ? ((post.image_url.indexOf("http://") === 0 || post.image_url.indexOf("https://") === 0) ? post.image_url : "https://samsungappletechservices.site" + (post.image_url.charAt(0) === "/" ? post.image_url : "/" + post.image_url)) : undefined;
      articleSchema.image = absoluteImage ? [absoluteImage] : undefined;
      articleSchema.inLanguage = "en-UG";
      articleSchema.articleSection = post.tag || "Repair Guide";
      const breadcrumbSchema = {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
        {"@type":"ListItem","position":1,"name":"Home","item":"https://samsungappletechservices.site/"},
        {"@type":"ListItem","position":2,"name":"Blog","item":"https://samsungappletechservices.site/blog.html"},
        {"@type":"ListItem","position":3,"name":post.title,"item":canonical}
      ]};
      const ld = '<script type="application/ld+json" id="articleStructuredData">' + JSON.stringify(articleSchema).replace(/</g,"\\u003c") + '</script>' +
        '<script type="application/ld+json" id="articleBreadcrumbData">' + JSON.stringify(breadcrumbSchema).replace(/</g,"\\u003c") + '</script>';
      const socialMeta = '<meta property="og:type" content="article"><meta property="og:title" content="' + escapeHtml(post.title) + '"><meta property="og:description" content="' + escapeHtml(description) + '"><meta property="og:url" content="' + canonical + '">' +
        (absoluteImage ? '<meta property="og:image" content="' + escapeHtml(absoluteImage) + '"><meta property="og:image:alt" content="' + escapeHtml(post.title) + '">' : '') +
        '<meta name="twitter:card" content="summary_large_image">';
      html = html.replace("</head>", socialMeta + ld + "\n</head>");
      if (post.image_url) {
        html = html.replace('<h1 id="artTitle">', '<img class="art-img" src="' + escapeHtml(post.image_url) + '" alt="' + escapeHtml(post.title) + '" loading="eager" decoding="async" fetchpriority="high"><h1 id="artTitle">');
      }
      const wa = "https://wa.me/256756922058?text=" + encodeURIComponent('Hello, I read your article "' + post.title + '" and would like help with my device.');
      html = html.replace('id="artWaBtn">', 'id="artWaBtn" href="' + escapeHtml(wa) + '">');
    } else {
      const canonical = "https://samsungappletechservices.site/blog.html";
      const cards = posts.map(function(post) {
        return '<div class="post-card">' +
          (post.image_url ? '<img class="post-card-img" src="' + escapeHtml(post.image_url) + '" alt="' + escapeHtml(post.title) + '" width="640" height="360" loading="lazy" decoding="async">' : "") +
          '<div class="post-card-body"><div class="post-tag">' + escapeHtml(post.tag || "Repair Guide") + '</div>' +
          '<h3>' + escapeHtml(post.title) + '</h3><p>' + escapeHtml(post.excerpt || "") + '</p>' +
          '<a class="read-link" href="blog.html?post=' + encodeURIComponent(post.slug) + '">Read guide →</a></div></div>';
      }).join("");
      html = html.replace(/(<link rel="canonical" id="pageCanonical" href=")[^"]*(")/i, "$1" + canonical + "$2");
      html = setInner(html, "postGrid", "div", cards || "<p>No repair guides are currently available.</p>");
    }
    res.statusCode = 200;
    res.setHeader("Content-Type","text/html; charset=utf-8");
    res.setHeader("Cache-Control","public, s-maxage=300, stale-while-revalidate=1800");
    res.setHeader("X-Content-Type-Options","nosniff");
    res.end(html);
  } catch (error) {
    console.error("Blog server rendering failed:", error && error.message);
    res.statusCode = 500; res.setHeader("Content-Type","text/plain; charset=utf-8");
    res.setHeader("Cache-Control","no-store"); res.end("Unable to load repair guides right now.");
  }
};
