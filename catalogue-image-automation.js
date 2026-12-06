(function(){
  const FUNCTION_URL = "https://qlqtfwyohgqjbqnoesev.supabase.co/functions/v1/catalogue-image-generator";
  const MAX_BATCH = 5;
  const BUDGET_IMAGE_CAP = 140;
  const ESTIMATED_COST_PER_IMAGE_USD = 0.02472;
  let running = false;
  let cachedImages = null;

  function el(id){ return document.getElementById(id); }
  function escapeHtml(value){
    return String(value == null ? "" : value).replace(/[&<>"']/g, c => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    }[c]));
  }
  function items(){
    return window.SATSU_INV ? window.SATSU_INV.all() : [];
  }
  function category(item){
    return window.SATSU_INV && SATSU_INV.friendlyCategory
      ? SATSU_INV.friendlyCategory(item) : String(item.part || "Other");
  }
  function slot(item){ return "product." + item.id + ".image"; }

  async function loadImages(){
    cachedImages = await SATSU_DB.getAllSiteImages();
    return cachedImages || {};
  }
  function missingFor(categoryFilter, grouped){
    return items().filter(item => {
      if(categoryFilter && category(item) !== categoryFilter) return false;
      return !(grouped[slot(item)] && grouped[slot(item)].length);
    });
  }
  function fillCategories(){
    const select = el("img-auto-category");
    if(!select || select.dataset.ready) return;
    const counts = {};
    items().forEach(item => { const name = category(item); counts[name] = (counts[name] || 0) + 1; });
    Object.keys(counts).sort().forEach(name => {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name + " (" + counts[name] + ")";
      select.appendChild(option);
    });
    select.dataset.ready = "1";
  }
  async function refresh(){
    const grouped = await loadImages();
    const filter = el("img-auto-category").value;
    const missing = missingFor(filter, grouped);
    const total = items().length;
    const withImages = total - missingFor("", grouped).length;
    el("img-auto-total").textContent = total.toLocaleString();
    el("img-auto-done").textContent = withImages.toLocaleString();
    el("img-auto-missing").textContent = missing.length.toLocaleString();
    el("img-auto-status").textContent = missing.length
      ? "Ready. Budget protection: maximum 140 generated images (estimated image-output cost USD 3.46, plus a small allowance for prompt tokens and exchange-rate/card fees). The server enforces this cap."
      : "All items in this selection already have an image.";
    el("img-auto-run").disabled = running || !missing.length;
  }
  async function generateOne(item){
    const token = await SATSU_DB.getAccessToken();
    if(!token) throw new Error("Your Admin Portal session has expired. Sign in again.");
    const cfg = window.SATSU_CONFIG || {};
    const response = await fetch(FUNCTION_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": cfg.SUPABASE_ANON_KEY,
        "Authorization": "Bearer " + token
      },
      body: JSON.stringify({ item: {
        id: item.id, brand: item.brand, model: item.model,
        part: item.part, category: category(item), type: item.type
      }})
    });
    const body = await response.json().catch(() => ({}));
    if(!response.ok) throw new Error(body.error || ("Image generation failed (" + response.status + ")."));
    return body;
  }
  async function runBatch(){
    if(running) return;
    const filter = el("img-auto-category").value;
    const grouped = await loadImages();
    const missing = missingFor(filter, grouped);
    if(!missing.length){ await refresh(); return; }
    const limit = Math.min(MAX_BATCH, Math.max(1, Number(el("img-auto-batch").value) || 5));
    const batch = missing.slice(0, limit);
    if(!confirm("Generate up to " + batch.length + " new product images? Budget cap: 280 total images, approximately USD " + (BUDGET_IMAGE_CAP * ESTIMATED_COST_PER_IMAGE_USD).toFixed(2) + " estimated image output cost. Actual billing can vary. The server enforces the cap. Existing images will be skipped and never overwritten.")) return;

    running = true;
    el("img-auto-run").disabled = true;
    el("img-auto-progress").textContent = "Starting…";
    let completed = 0, failed = 0, skipped = 0;
    for(let i=0;i<batch.length;i++){
      const item = batch[i];
      el("img-auto-progress").textContent = "Processing " + (i+1) + " of " + batch.length + ": " + item.brand + " " + item.model + " — " + item.part;
      try{
        const result = await generateOne(item);
        if(result.skipped) skipped++; else completed++;
        if(!cachedImages) cachedImages = {};
        if(!cachedImages[slot(item)]) cachedImages[slot(item)] = [];
        if(result.imageUrl) cachedImages[slot(item)].push({image_url:result.imageUrl,slot_key:slot(item)});
      }catch(error){
        failed++;
        el("img-auto-progress").textContent = "Error on " + item.brand + " " + item.model + ": " + error.message;
        if(String(error.message).includes("OPENAI_API_KEY")) break;
        if(String(error.message).includes("Image generation is not enabled")) break;
      }
      el("img-auto-result").textContent = "This batch: " + completed + " generated, " + skipped + " skipped, " + failed + " failed.";
    }
    running = false;
    el("img-auto-progress").textContent = "Batch finished. Generated: " + completed + "; skipped: " + skipped + "; failed: " + failed + ".";
    await refresh();
    el("img-auto-run").disabled = false;
  }
  function init(){
    if(!el("img-auto-run") || !window.SATSU_INV || !window.SATSU_DB) return;
    fillCategories();
    el("img-auto-category").addEventListener("change", refresh);
    el("img-auto-run").addEventListener("click", runBatch);
    refresh().catch(error => { el("img-auto-status").textContent = error.message; });
  }
  window.SATSU_CATALOGUE_IMAGE_AUTOMATION = { init, refresh };
})();