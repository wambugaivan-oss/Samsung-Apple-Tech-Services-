(() => {
  if (window.__satsuWebsiteChatLoaded) return;
  window.__satsuWebsiteChatLoaded = true;

  const style = document.createElement("style");
  style.textContent = `
    #satsu-contact-wrap{position:fixed;right:18px;bottom:18px;z-index:99995;font:14px system-ui,sans-serif}
    #satsu-chat-launcher{width:50px;height:50px;display:grid;place-items:center;border:0;border-radius:50%;background:#25D366;color:#fff;padding:0;box-shadow:0 5px 18px #0003;cursor:pointer;transition:transform .18s ease,box-shadow .18s ease}
    #satsu-chat-launcher:hover{transform:translateY(-2px);box-shadow:0 8px 22px #0004}
    #satsu-chat-launcher svg{width:27px;height:27px;display:block}
    #satsu-contact-menu{position:absolute;right:0;bottom:62px;width:248px;padding:9px;background:#fff;border:1px solid #e5e7eb;border-radius:17px;box-shadow:0 14px 42px #0002;display:none;gap:6px}
    #satsu-contact-menu.open{display:grid}
    .satsu-contact-option{display:flex;align-items:center;gap:12px;padding:12px;border:0;border-radius:12px;background:#fff;color:#111827;text-align:left;cursor:pointer;width:100%}
    .satsu-contact-option:hover{background:#f3f4f6}
    .satsu-contact-icon{width:38px;height:38px;flex:0 0 38px;border-radius:12px;display:grid;place-items:center;color:#fff}
    .satsu-contact-icon svg{width:21px;height:21px;display:block}
    .satsu-contact-option strong{display:block;font-size:13px}
    .satsu-contact-option small{display:block;color:#64748b;font-size:11px;margin-top:2px}
    #satsu-chat-panel{position:fixed;right:20px;bottom:82px;z-index:99990;width:min(330px,calc(100vw - 28px));height:min(480px,calc(100dvh - 105px));background:#fff;color:#111827;border:1px solid #e5e7eb;border-radius:18px;box-shadow:0 18px 60px #0004;display:none;overflow:hidden;font:14px system-ui,sans-serif}
    #satsu-chat-panel.open{display:flex;flex-direction:column}
    #satsu-chat-head{background:#111827;color:#fff;padding:16px;display:flex;align-items:center;justify-content:space-between}
    #satsu-chat-head strong{font-size:15px}#satsu-chat-head small{display:block;color:#cbd5e1;margin-top:3px}
    #satsu-chat-close{background:transparent;color:#fff;border:0;font-size:23px;cursor:pointer}
    #satsu-chat-body{padding:16px;overflow:auto;flex:1;background:#f8fafc}
    .satsu-chat-bubble{max-width:90%;padding:11px 13px;border-radius:13px;margin:0 0 10px;line-height:1.45;white-space:pre-wrap}
    .satsu-chat-bubble.bot{background:#e5e7eb;color:#111827;border-bottom-left-radius:4px}
    .satsu-chat-bubble.user{background:#2563eb;color:#fff;margin-left:auto;border-bottom-right-radius:4px}
    #satsu-chat-form{padding:12px;border-top:1px solid #e5e7eb;display:grid;gap:8px;background:#fff}
    #satsu-chat-form input,#satsu-chat-form textarea{width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:9px;padding:10px;font:14px system-ui,sans-serif;color:#111827;background:#fff}
    #satsu-chat-form textarea{resize:vertical;min-height:66px}
    #satsu-chat-send{border:0;border-radius:9px;background:#16a34a;color:#fff;font-weight:700;padding:11px;cursor:pointer}
    #satsu-chat-send:disabled{opacity:.6;cursor:wait}
    #satsu-chat-note{font-size:11px;color:#64748b;text-align:center}
    @media(max-width:480px){#satsu-contact-wrap{right:16px;bottom:16px}#satsu-chat-launcher{width:48px;height:48px}#satsu-chat-launcher svg{width:25px;height:25px}#satsu-contact-menu{width:238px;bottom:60px}#satsu-chat-panel{right:8px;bottom:70px;width:calc(100vw - 16px);height:min(500px,calc(100dvh - 88px))}}
  `;
  document.head.appendChild(style);

  // Use one WhatsApp-style launcher for both contact methods.
  document.querySelectorAll(".float-wa").forEach((node) => node.remove());
  const contactWrap = document.createElement("div");
  contactWrap.id = "satsu-contact-wrap";
  const launcher = document.createElement("button");
  launcher.id = "satsu-chat-launcher";
  launcher.type = "button";
  launcher.setAttribute("aria-label", "Choose WhatsApp or website chat");
  launcher.setAttribute("aria-expanded", "false");
  launcher.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.08 0C5.5 0 .15 5.35.15 11.93c0 2.1.55 4.15 1.6 5.96L.05 24l6.27-1.64a11.9 11.9 0 0 0 5.75 1.47h.01c6.58 0 11.93-5.35 11.93-11.93 0-3.19-1.24-6.19-3.49-8.42ZM12.08 21.8h-.01a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.72.98.99-3.63-.23-.37a9.86 9.86 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.9-9.9a9.84 9.84 0 0 1 7.01 2.91 9.84 9.84 0 0 1 2.9 7.01c0 5.46-4.44 9.9-9.92 9.9Z"/></svg>';
  const contactMenu = document.createElement("div");
  contactMenu.id = "satsu-contact-menu";
  contactMenu.innerHTML = '<button type="button" class="satsu-contact-option" id="satsu-open-whatsapp"><span class="satsu-contact-icon" style="background:#25D366"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.08 0C5.5 0 .15 5.35.15 11.93c0 2.1.55 4.15 1.6 5.96L.05 24l6.27-1.64a11.9 11.9 0 0 0 5.75 1.47h.01c6.58 0 11.93-5.35 11.93-11.93 0-3.19-1.24-6.19-3.49-8.42ZM12.08 21.8h-.01a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.72.98.99-3.63-.23-.37a9.86 9.86 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.9-9.9a9.84 9.84 0 0 1 7.01 2.91 9.84 9.84 0 0 1 2.9 7.01c0 5.46-4.44 9.9-9.92 9.9Z"/></svg></span><span><strong>WhatsApp</strong><small>Message us on WhatsApp</small></span></button><button type="button" class="satsu-contact-option" id="satsu-open-webchat"><span class="satsu-contact-icon" style="background:#2563eb"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8v.5Z"/></svg></span><span><strong>Website chat</strong><small>Chat with our support assistant</small></span></button>';
  contactWrap.append(contactMenu, launcher);

  const panel = document.createElement("section");
  panel.id = "satsu-chat-panel";
  panel.setAttribute("aria-label", "Customer support chat");
  panel.innerHTML = `
    <header id="satsu-chat-head"><div><strong>Samsung Apple Tech Services</strong><small>Website customer support</small></div><button id="satsu-chat-close" type="button" aria-label="Close chat">×</button></header>
    <div id="satsu-chat-body"><div class="satsu-chat-bubble bot">Hello! Welcome to Samsung Apple Tech Services. Tell us what device or repair you need help with. Leave your phone number and we'll get back to you.</div></div>
    <form id="satsu-chat-form">
      <input name="name" maxlength="100" placeholder="Your name (optional)" autocomplete="name">
      <input name="phone" maxlength="40" placeholder="Phone / WhatsApp number (optional)" autocomplete="tel">
      <textarea name="message" maxlength="2000" placeholder="Type your message..." required></textarea>
      <button id="satsu-chat-send" type="submit">Send message</button>
      <div id="satsu-chat-note">Your message is sent securely to our support team.</div>
    </form>`;
  document.body.append(contactWrap, panel);

  const body = panel.querySelector("#satsu-chat-body");
  const form = panel.querySelector("#satsu-chat-form");
  const send = panel.querySelector("#satsu-chat-send");
  const addBubble = (text, type) => {
    const bubble = document.createElement("div");
    bubble.className = "satsu-chat-bubble " + type;
    bubble.textContent = text;
    body.appendChild(bubble);
    body.scrollTop = body.scrollHeight;
  };
  let sessionId = "";
  try { sessionId = sessionStorage.getItem("satsu_web_chat_session") || ""; } catch (_) {}
  const endpoint = "https://qlqtfwyohgqjbqnoesev.supabase.co/functions/v1/website-chat";
  const seenReplyIds = new Set();
  async function pollReplies() {
    if (!sessionId || !panel.classList.contains("open")) return;
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "poll", sessionId })
      });
      const result = await response.json();
      if (!response.ok || !result.ok || !Array.isArray(result.messages)) return;
      result.messages.forEach((item) => {
        if (!seenReplyIds.has(item.id)) {
          seenReplyIds.add(item.id);
          addBubble(item.message, "bot");
        }
      });
    } catch (error) {
      console.warn("Could not refresh website chat replies:", error);
    }
  }
  window.setInterval(pollReplies, 5000);

  const whatsappUrl = "https://wa.me/256756922058?text=Hello%2C%20I%20want%20to%20contact%20Samsung%20Apple%20Tech%20Services";
  const closeContactMenu = () => {
    contactMenu.classList.remove("open");
    launcher.setAttribute("aria-expanded", "false");
  };
  launcher.addEventListener("click", () => {
    const open = contactMenu.classList.toggle("open");
    launcher.setAttribute("aria-expanded", String(open));
  });
  contactMenu.querySelector("#satsu-open-whatsapp").addEventListener("click", () => {
    window.open(whatsappUrl, "_blank", "noopener");
    closeContactMenu();
  });
  contactMenu.querySelector("#satsu-open-webchat").addEventListener("click", () => {
    closeContactMenu();
    panel.classList.add("open");
    pollReplies();
  });
  document.addEventListener("click", (event) => {
    if (!contactWrap.contains(event.target)) closeContactMenu();
  });
  panel.querySelector("#satsu-chat-close").addEventListener("click", () => panel.classList.remove("open"));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const values = new FormData(form);
    const message = String(values.get("message") || "").trim();
    if (!message) return;
    const name = String(values.get("name") || "").trim();
    const phone = String(values.get("phone") || "").trim();
    addBubble(message, "user");
    form.elements.message.value = "";
    send.disabled = true;
    send.textContent = "Sending…";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, name, phone, message })
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "Message not sent");
      sessionId = result.sessionId;
      try { sessionStorage.setItem("satsu_web_chat_session", sessionId); } catch (_) {}
      addBubble(result.reply, "bot");
      pollReplies();
    } catch (error) {
      addBubble("Sorry, your message could not be sent. Please try again or contact us by WhatsApp.", "bot");
      console.error("Website chat:", error);
    } finally {
      send.disabled = false;
      send.textContent = "Send message";
    }
  });
})();