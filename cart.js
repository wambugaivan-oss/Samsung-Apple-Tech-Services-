/* SATSU cart: retail catalogue items only. Cart data is revalidated against inventory-data.js at checkout. */
(function(){
  const KEY='satsu_store_cart_v1';
  const read=()=>{try{const value=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(value)?value:[];}catch(e){return[];}};
  const write=items=>{localStorage.setItem(KEY,JSON.stringify(items));document.dispatchEvent(new CustomEvent('satsu:cart-updated',{detail:{items}}));};
  const priceOf=item=>Number(item.partOnlyPrice?item.price:item.total)||0;
  const api={
    get(){return read();},
    count(){return read().reduce((n,item)=>n+Math.max(1,Number(item.quantity)||1),0);},
    add(item){
      if(!item||!window.SATSU_INV||!SATSU_INV.isRetail(item)||item.quoteOnly)return false;
      if(!(priceOf(item)>0))return false;
      const items=read(),id=String(item.id),existing=items.find(row=>String(row.id)===id);
      if(existing)existing.quantity=Math.min(20,(Number(existing.quantity)||1)+1);
      else items.push({id,quantity:1});
      write(items);return true;
    },
    setQuantity(id,quantity){const items=read(),row=items.find(item=>String(item.id)===String(id));if(!row)return;if(quantity<=0){api.remove(id);return;}row.quantity=Math.min(20,Math.max(1,Number(quantity)||1));write(items);},
    remove(id){write(read().filter(item=>String(item.id)!==String(id)));},
    clear(){write([]);}
  };
  window.SATSU_CART=api;
  const update=()=>document.querySelectorAll('[data-cart-count]').forEach(el=>el.textContent=api.count());
  document.addEventListener('DOMContentLoaded',update);
  document.addEventListener('satsu:cart-updated',update);
})();