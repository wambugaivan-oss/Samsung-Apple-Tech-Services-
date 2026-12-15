/* Booking contact choices — keeps the existing SATSU visual language. */
(function(){
  const PHONE='256756922058', DISPLAY_PHONE='+256 756 922 058', EMAIL='wambugaivan@gmail.com';
  const css=`
  #bookingChoiceOverlay{position:fixed;inset:0;z-index:10050;background:rgba(5,10,16,.72);display:none;align-items:center;justify-content:center;padding:18px;font-family:var(--font-body,Inter,sans-serif)}
  #bookingChoiceOverlay.is-open{display:flex}
  #bookingChoicePanel{width:min(100%,470px);background:var(--paper,#fff);color:var(--ink,#0B0F14);border:1px solid var(--line,rgba(11,15,20,.1));box-shadow:0 28px 80px rgba(0,0,0,.35);position:relative}
  #bookingChoicePanel:before{content:"";display:block;height:3px;background:var(--copper,#0B57D0)}
  #bookingChoicePanel .bcp-head{padding:23px 24px 15px;border-bottom:1px solid var(--line,rgba(11,15,20,.1))}
  #bookingChoicePanel .bcp-kicker{font:700 .62rem var(--font-mono,monospace);letter-spacing:2px;text-transform:uppercase;color:var(--copper,#0B57D0)}
  #bookingChoicePanel h2{font:800 1.35rem var(--font-display,Sora,sans-serif);letter-spacing:-.5px;margin:7px 32px 5px 0}
  #bookingChoicePanel .bcp-sub{font-size:.8rem;color:var(--steel,#4A5568);line-height:1.6}
  #bookingChoicePanel .bcp-close{position:absolute;right:16px;top:17px;width:34px;height:34px;border:1px solid var(--line);background:transparent;color:inherit;font-size:1.2rem}
  #bookingChoicePanel .bcp-body{padding:19px 24px 23px}
  #bookingChoicePanel .bcp-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  #bookingChoicePanel .bcp-option{min-height:66px;display:flex;align-items:center;gap:11px;padding:13px;border:1px solid var(--line,rgba(11,15,20,.1));background:var(--paper,#fff);color:var(--ink,#0B0F14);text-align:left;font:700 .82rem var(--font-body,Inter,sans-serif);transition:border-color .2s,transform .2s}
  #bookingChoicePanel .bcp-option:hover{border-color:var(--copper,#0B57D0);transform:translateY(-1px)}
  #bookingChoicePanel .bcp-icon{width:34px;height:34px;display:grid;place-items:center;background:var(--porcelain,#F3F6FA);color:var(--copper,#0B57D0);font-size:1rem;flex:none}
  #bookingChoicePanel .bcp-option small{display:block;font-size:.66rem;font-weight:500;color:var(--steel,#4A5568);margin-top:3px}
  #bookingChoicePanel .bcp-details{display:grid;gap:8px;margin:15px 0 12px}
  #bookingChoicePanel .bcp-details input{width:100%;padding:11px 12px;border:1px solid var(--line);background:var(--porcelain,#F3F6FA);font: .8rem var(--font-body,Inter,sans-serif);color:var(--ink)}
  #bookingChoicePanel .bcp-submit{width:100%;justify-content:center;border:0;background:var(--ink,#0B0F14);color:#fff;padding:13px 16px;font-weight:700;font-size:.8rem}
  #bookingChoicePanel .bcp-submit:hover{background:var(--copper,#0B57D0)}
  #bookingChoicePanel .bcp-foot{font-size:.67rem;color:var(--steel,#4A5568);line-height:1.5;margin-top:12px;text-align:center}
  @media(max-width:390px){#bookingChoicePanel .bcp-head{padding:20px 18px 13px}#bookingChoicePanel .bcp-body{padding:16px 18px 19px}#bookingChoicePanel .bcp-option{padding:10px;gap:8px}}
  `;
  const style=document.createElement('style');style.textContent=css;document.head.appendChild(style);
  const overlay=document.createElement('div');overlay.id='bookingChoiceOverlay';overlay.innerHTML=`
    <section id="bookingChoicePanel" role="dialog" aria-modal="true" aria-labelledby="bcpTitle">
      <div class="bcp-head"><div class="bcp-kicker">Samsung Apple Tech Services</div><h2 id="bcpTitle">How would you like to book?</h2><p class="bcp-sub">Choose how we should receive your booking. Your repair details will be included.</p><button class="bcp-close" type="button" aria-label="Close">×</button></div>
      <div class="bcp-body">
        <div class="bcp-grid">
          <button class="bcp-option" type="button" data-method="whatsapp"><span class="bcp-icon">◉</span><span>WhatsApp<small>Chat with our team</small></span></button>
          <button class="bcp-option" type="button" data-method="email"><span class="bcp-icon">✉</span><span>Email<small>Send booking details</small></span></button>
          <button class="bcp-option" type="button" data-method="sms"><span class="bcp-icon">▤</span><span>Text message<small>Send us an SMS</small></span></button>
          <button class="bcp-option" type="button" data-method="call"><span class="bcp-icon">☎</span><span>Phone call<small>Speak to our team</small></span></button>
        </div>
        <div class="bcp-details"><input id="bcpName" type="text" autocomplete="name" placeholder="Your name (optional)"><input id="bcpPhone" type="tel" autocomplete="tel" placeholder="Your phone number (optional)"></div>
        <button class="bcp-submit" type="button" id="bcpJustBook">Submit booking only</button>
        <p class="bcp-foot">We’ll save your booking and you can choose how to follow up. No payment is taken here.</p>
      </div>
    </section>`;
  document.body.appendChild(overlay);
  let current={message:'Hello, I would like to book a repair.',items:[],total:0,source:'Website booking'};
  const close=()=>{overlay.classList.remove('is-open');};
  overlay.querySelector('.bcp-close').addEventListener('click',close);
  overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  function bookingFrom(el){
    let message='Hello, I would like to book a repair.';
    try{const u=new URL(el.href,location.href);const p=u.searchParams.get('text');if(p)message=p;}catch(_){}
    const cart=el.id==='cartWaBtn'?JSON.parse(localStorage.getItem('satsu_cart')||'[]'):[];
    const items=cart.length?cart.map(x=>({name:x.name,price:Number(x.price)||0})):[{name:message.replace(/^Hello,?\s*/i,'').slice(0,220),price:0}];
    const total=cart.reduce((sum,x)=>sum+(Number(x.price)||0),0);
    if(el.id==='cartWaBtn'){
      const name=document.getElementById('cartName')?.value||'';
      const phone=document.getElementById('cartPhone')?.value||'';
      message=(name?'Hello, my name is '+name+'. ':'Hello,')+' I would like to book these repairs:\n'+cart.map(x=>'• '+x.name+' — UGX '+(Number(x.price)||0).toLocaleString()).join('\n')+'\nEstimated total: UGX '+total.toLocaleString()+(phone?'\nMy number: '+phone:'');
    }
    return {message,items,total,source:el.id==='cartWaBtn'?'Homepage cart':'Website booking'};
  }
  function getTargets(e){
    const a=e.target.closest('a,button');if(!a)return null;
    const label=(a.innerText||a.getAttribute('aria-label')||'').trim().toLowerCase();
    const isBooking=a.id==='cartWaBtn'||a.id==='bookWaBtn'||a.id==='heroWaBtn'||
      (a.matches('.pc-btn') && /^book\b/.test(label)) ||
      (a.matches('a[href*="wa.me"]') && /book|repair on whatsapp/.test(label));
    return isBooking?a:null;
  }
  document.addEventListener('click',e=>{
    const el=getTargets(e);if(!el)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    if(el.id==='cartWaBtn' && !JSON.parse(localStorage.getItem('satsu_cart')||'[]').length){if(window.showToast)window.showToast('Your cart is empty');else alert('Your cart is empty');return;}
    current=bookingFrom(el);
    overlay.classList.add('is-open');
    document.getElementById('bcpName').focus();
  },true);
  async function save(){
    const name=document.getElementById('bcpName').value.trim();
    const phone=document.getElementById('bcpPhone').value.trim();
    if(window.SATSU_DB?.addBooking){
      const result=await window.SATSU_DB.addBooking({customer_name:name||null,customer_phone:phone||null,items:current.items,total_price:current.total,notes:current.source+' — contact preference selected from booking panel'});
      if(result?.error)throw new Error(result.error);
    }
    return {name,phone};
  }
  async function route(method){
    const btn=overlay.querySelector('[data-method="'+method+'"]');btn.disabled=true;
    try{
      const {name,phone}=await save();
      const msg=current.message+(name?'\nName: '+name:'')+(phone?'\nPhone: '+phone:'');
      const subject='Repair booking — Samsung Apple Tech Services';
      close();
      if(method==='whatsapp')window.open('https://wa.me/'+PHONE+'?text='+encodeURIComponent(msg),'_blank','noopener');
      if(method==='email')location.href='mailto:'+EMAIL+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(msg);
      if(method==='sms')location.href='sms:+256756922058?body='+encodeURIComponent(msg);
      if(method==='call')location.href='tel:+256756922058';
    }catch(err){alert('We could not save your booking. Please try again or call '+DISPLAY_PHONE+'.');}
    finally{btn.disabled=false;}
  }
  overlay.querySelectorAll('[data-method]').forEach(b=>b.addEventListener('click',()=>route(b.dataset.method)));
  document.getElementById('bcpJustBook').addEventListener('click',async e=>{
    e.currentTarget.disabled=true;
    try{await save();close();if(window.showToast)window.showToast('Your booking has been submitted. We will follow up shortly.');else alert('Your booking has been submitted. We will follow up shortly.');}
    catch(err){alert('We could not save your booking. Please call '+DISPLAY_PHONE+'.');}
    finally{e.currentTarget.disabled=false;}
  });
})();