// ============================================================================
// CRM SHARED HELPERS
// Loaded on every /crm/ page after config.js and the Supabase CDN script.
// Expects window.SATSU_CONFIG = { SUPABASE_URL, SUPABASE_ANON_KEY } from ../config.js
// ============================================================================

const SB = window.supabase.createClient(
  window.SATSU_CONFIG.SUPABASE_URL,
  window.SATSU_CONFIG.SUPABASE_ANON_KEY
);

// Apply the website Admin visual system to every CRM screen opened inside its embedded workspace.
if (new URLSearchParams(window.location.search).get("embedded") === "1") {
  const adminTheme = document.createElement("style");
  adminTheme.textContent = `
    body{background:#F3F6FA!important;color:#0B0F14!important;padding:0!important}
    #crm-nav{display:none!important}
    .crm-page{max-width:none!important;margin:0!important;padding:22px!important}
    .crm-h1{color:#0B0F14!important;font-family:Inter,Arial,sans-serif!important}
    .crm-card,.crm-panel,.table-wrap,.crm-login-card{background:#fff!important;color:#0B0F14!important;border:1px solid rgba(11,15,20,.10)!important;border-radius:0!important;box-shadow:none!important}
    .crm-card .label{color:#4A5568!important}.crm-card .value{color:#0B0F14!important}
    .crm-panel h2{color:#0B0F14!important}
    table{background:#fff!important;color:#0B0F14!important}
    th{background:#f7f8fa!important;color:#4A5568!important;border-color:rgba(11,15,20,.10)!important}
    td{color:#0B0F14!important;border-color:rgba(11,15,20,.08)!important}
    tr:hover td{background:#f7faff!important}
    input,select,textarea{background:#fff!important;color:#0B0F14!important;border:1px solid rgba(11,15,20,.18)!important;border-radius:2px!important}
    .crm-card[role="link"]{cursor:pointer}
    @media(max-width:640px){.crm-page{padding:14px!important}}
  `;
  document.head.appendChild(adminTheme);
}

const fmtUGX = (n) =>
  "UGX " + Math.round(Number(n) || 0).toLocaleString("en-UG");

const NAV_ITEMS = [
  { href: "dashboard.html", label: "Dashboard", icon: "📊" },
  { href: "customers.html", label: "Customers", icon: "👤" },
  { href: "products.html", label: "Products & Inventory", icon: "📦" },
  { href: "sales.html", label: "Sales (POS)", icon: "🧾" },
  { href: "repairs.html", label: "Repairs", icon: "🔧" },
  { href: "../admin", label: "Website Admin", icon: "🛠️" },
];

// Redirects to login if no active session. Call at the top of every protected page.
async function requireAuth() {
  const { data: { session } } = await SB.auth.getSession();
  if (!session) {
    window.location.href = "login.html";
    return null;
  }
  const { data: admin, error } = await SB
    .from("admin_users")
    .select("user_id")
    .eq("user_id", session.user.id)
    .maybeSingle();
  if (error || !admin) {
    await SB.auth.signOut();
    window.location.href = "login.html?denied=1";
    return null;
  }
  return session;
}

function renderNav(activeHref) {
  const nav = document.getElementById("crm-nav");
  if (!nav) return;
  const current = window.location.pathname.split("/").pop();
  nav.innerHTML = `
    <div class="crm-brand">Samsung Apple Tech <span>CRM</span></div>
    <div class="crm-nav-links">
      ${NAV_ITEMS.map(item => `
        <a href="${item.href}" class="crm-nav-link ${current === item.href ? "active" : ""}">
          <span class="crm-nav-icon">${item.icon}</span>${item.label}
        </a>`).join("")}
    </div>
    <button id="crm-logout" class="crm-logout-btn">Log out</button>
  `;
  document.getElementById("crm-logout").addEventListener("click", async () => {
    await SB.auth.signOut();
    // Return to the unified website Admin login after ending the shared session.
    window.location.href = "../admin";
  });
}

function toast(msg, isError) {
  let el = document.getElementById("crm-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "crm-toast";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.className = "crm-toast show" + (isError ? " error" : "");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 3000);
}

function genReceiptNumber() {
  const d = new Date();
  const stamp = d.toISOString().slice(2, 10).replace(/-/g, "");
  return "RCT-" + stamp + "-" + Math.floor(Math.random() * 900 + 100);
}

function genRepairNumber() {
  const d = new Date();
  const stamp = d.toISOString().slice(2, 10).replace(/-/g, "");
  return "REP-" + stamp + "-" + Math.floor(Math.random() * 900 + 100);
}