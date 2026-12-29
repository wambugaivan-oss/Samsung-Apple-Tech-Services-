/* Inventory-driven, model-specific SEO content for SATSU catalogue pages.
   Every price, part, model and turnaround statement is sourced from the inventory
   record. Symptom examples are general inspection guidance, not a diagnosis. */
(function(){
  const clean = value => String(value == null ? '' : value).replace(/\s+/g,' ').trim();
  const cap = (value, max) => {
    const text = clean(value);
    if(text.length <= max) return text;
    const cut = text.slice(0,max-1);
    return cut.slice(0,cut.lastIndexOf(' ')) + '…';
  };
  const categoryCopy = {
    'Screen': {
      label:'screen replacement',
      terms:'screen replacement, display replacement and screen repair',
      symptoms:'cracked glass, visible lines or dark areas, flickering, or touch-response problems'
    },
    'Battery': {
      label:'battery replacement',
      terms:'replacement battery and battery repair',
      symptoms:'short battery runtime, unexpected shutdowns, or a battery percentage that changes unusually'
    },
    'Back Glass / Housing': {
      label:'back glass or housing replacement',
      terms:'back glass replacement and housing repair',
      symptoms:'cracked rear glass, a bent frame, loose housing, or visible damage around the device body'
    },
    'Charging Port': {
      label:'charging port replacement',
      terms:'charging port, charging connector and charging port repair',
      symptoms:'intermittent charging, a loose cable connection, or a device that does not recognise a connected cable'
    },
    'Camera': {
      label:'camera replacement',
      terms:'camera part replacement and camera repair',
      symptoms:'persistent focus problems, a damaged camera lens, or a camera that fails to open'
    },
    'Speaker / Microphone': {
      label:'speaker or microphone replacement',
      terms:'speaker replacement, microphone replacement and audio repair',
      symptoms:'distorted or unusually quiet audio, or microphone recordings that are unclear'
    },
    'Motherboard / Core': {
      label:'motherboard or core component service',
      terms:'motherboard component and core electronics repair',
      symptoms:'failure to power on, repeated boot failures, unexpected restarts, or several functions failing together'
    },
    'Buttons / Mechanical': {
      label:'mechanical part replacement',
      terms:'mechanical part replacement and device repair',
      symptoms:'a button that sticks, fails to respond, or has visible physical damage'
    },
    'Input': {
      label:'input component replacement',
      terms:'keyboard, trackpad and input component replacement',
      symptoms:'keys that do not respond, repeated key input, or a trackpad that behaves inconsistently'
    },
    'Repair Services': {
      label:'device repair service',
      terms:'device diagnosis and repair service',
      symptoms:'the device problem described during the initial inspection'
    },
    'Flex Cable': {
      label:'flex cable replacement',
      terms:'flex cable and flex connector replacement',
      symptoms:'an intermittent connection or a component that works inconsistently after movement'
    },
    'Connectivity': {
      label:'connectivity component service',
      terms:'connectivity component and connection repair',
      symptoms:'unreliable network, wireless, or connection behaviour'
    },
    'Cooling': {
      label:'cooling component service',
      terms:'cooling component replacement and cooling repair',
      symptoms:'unusual heat, fan noise, or cooling that does not operate as expected'
    },
    'Storage': {
      label:'storage component service',
      terms:'storage component and storage repair',
      symptoms:'storage errors, repeated read failures, or a device that cannot access stored data'
    },
    'Accessory': {
      label:'accessory',
      terms:'accessory price and compatible accessory',
      symptoms:'a compatibility or fit question about the listed accessory'
    },
    'Power': {
      label:'power component service',
      terms:'power component replacement and power repair',
      symptoms:'intermittent power, unexpected shutdowns, or difficulty starting the device'
    }
  };

  function build(item, category, retail, formatPrice){
    const brand = clean(item.brand);
    const model = clean(item.model);
    const part = clean(item.part);
    const device = model.toLowerCase().startsWith(brand.toLowerCase()) ? model : [brand,model].filter(Boolean).join(' ');
    const info = categoryCopy[category] || {
      label:clean(category).toLowerCase() + ' service',
      terms:clean(part).toLowerCase() + ' replacement and repair',
      symptoms:'a problem affecting the component named in this catalogue entry'
    };
    const isQuote = !!item.quoteOnly || (!retail && item.total == null && !item.partOnlyPrice);
    const partOnly = !!item.partOnlyPrice;
    const amount = isQuote ? 'Price on request' :
      (retail ? formatPrice(item.total) : formatPrice(partOnly ? item.price : item.total));
    const turnaround = !retail && clean(item.duration) && !/price on request/i.test(clean(item.duration))
      ? 'The catalogue turnaround for this entry is ' + clean(item.duration) + '.'
      : '';
    let priceText;
    let priceAnswer;
    if(isQuote){
      priceText = 'No fixed price is published for this entry; contact the team for a quote after the exact part is confirmed.';
      priceAnswer = 'A fixed amount is not published for this ' + part + ' entry for ' + device + '. Contact the team with the exact model and part name for a current quote.';
    } else if(partOnly){
      priceText = 'The listed part price is ' + formatPrice(item.price) + '; installation is charged separately and must be confirmed with the team.';
      priceAnswer = 'The catalogue lists the ' + part + ' part at ' + formatPrice(item.price) + '. This is a part-only amount; fitting is not included and its charge should be confirmed before booking.';
    } else if(retail){
      priceText = 'The listed retail price is ' + amount + '. Confirm stock and compatibility before purchase.';
      priceAnswer = 'The listed retail price for ' + part + ' for ' + device + ' is ' + amount + '. Confirm current stock and compatibility before purchase.';
    } else {
      priceText = 'The recorded part cost is ' + formatPrice(item.price) + ', labour is ' + formatPrice(item.labor) + ', and the listed total including fitting is ' + formatPrice(item.total) + '.';
      priceAnswer = 'The catalogue records ' + formatPrice(item.price) + ' for the part and ' + formatPrice(item.labor) + ' for labour, giving a listed total of ' + formatPrice(item.total) + ' for ' + part + ' on ' + device + '. Confirm availability and the final quote before work begins.';
    }

    // Give every catalogue entry a title based on its actual part and exact device.
    // Keep meaningful parenthetical grades; remove only internal quote-status notes.
    const titlePart = part.replace(/\s*\((?:price on request|quote only)\)$/i,'').trim();
    const brandWords = brand.split(/\s+/).filter(Boolean);
    const modelWords = model.split(/\s+/).filter(Boolean);
    let brandModelOverlap = 0;
    for(let count = Math.min(brandWords.length, modelWords.length); count > 0; count--){
      const brandSuffix = brandWords.slice(-count).join(' ').toLowerCase();
      const modelPrefix = modelWords.slice(0,count).join(' ').toLowerCase();
      if(brandSuffix === modelPrefix){ brandModelOverlap = count; break; }
    }
    const titleDevice = [brand, modelWords.slice(brandModelOverlap).join(' ')].filter(Boolean).join(' ');
    const titleIntent = retail ? 'Price' : 'Repair';
    const title = titlePart + ' | ' + titleDevice + ' ' + titleIntent + ' Uganda';
    let description;
    if(retail){
      description = device + ' ' + part + ' price in Kampala, Uganda: ' + amount + '. Confirm compatibility and current stock.';
    } else if(isQuote){
      description = device + ' ' + part + ' repair in Kampala, Uganda: price on request. Confirm the exact model and part.';
    } else if(partOnly){
      description = device + ' ' + part + ' price in Kampala, Uganda: part ' + formatPrice(item.price) + '; fitting charged separately.';
    } else {
      description = device + ' ' + part + ' repair price in Kampala, Uganda: ' + formatPrice(item.total) +
        ' fitted. Listed time: ' + clean(item.duration) + '.';
    }
    description = cap(description, 158);

    const intro = retail
      ? 'This catalogue entry identifies the ' + part + ' listed for ' + device + ' (' + item.type + '). ' +
        priceText + ' Confirm the exact model match and current availability with Samsung Apple Tech Services before purchase.'
      : 'This page is the specific catalogue listing for the ' + part + ' on the ' + device + ' (' + item.type + '). ' +
        'Its recorded service category is ' + category + '. ' + priceText + ' ' +
        (turnaround ? turnaround + ' ' : '') +
        'Possible signs that may justify an inspection include ' + info.symptoms + '. These signs can have other causes; a technician must diagnose the device and confirm the correct part before repair is agreed.';

    const faqs = retail ? [
      {
        q:'What is the listed ' + part + ' price for ' + device + '?',
        a:priceAnswer
      },
      {
        q:'How do I check whether this ' + part + ' fits my ' + device + '?',
        a:'Share the exact device model and the name of the listed accessory. The team can check the match before you purchase; do not assume that an accessory for a similarly named model is interchangeable.'
      },
      {
        q:'Is the ' + part + ' currently available in Kampala?',
        a:'The catalogue listing is not a live stock guarantee. Contact the team to confirm current availability, collection and delivery arrangements.'
      },
      {
        q:'How do I enquire about this ' + part + '?',
        a:'Use the WhatsApp or Call option on this page and include ' + device + ', the exact accessory name (' + part + '), and any compatibility details.'
      }
    ] : [
      {
        q:'What is the listed ' + part + ' repair price for ' + device + '?',
        a:priceAnswer
      },
      {
        q:'What problems may lead to an inspection of the ' + part + ' on ' + device + '?',
        a:'Possible signs include ' + info.symptoms + '. These symptoms do not prove that this component has failed. A technician should inspect the ' + device + ' and confirm the fault before the ' + part + ' is replaced or repaired.'
      },
      {
        q:'What exactly does this ' + part + ' listing cover?',
        a:'This entry is for the ' + part + ' recorded against ' + device + ' in the ' + item.type + ' catalogue. It is not a blanket price for other models or variants. Give the team this exact model and part name so compatibility can be checked.'
      },
      {
        q:'How long is the listed ' + part + ' repair for ' + device + '?',
        a:turnaround
          ? 'The catalogue lists ' + clean(item.duration) + ' for this specific entry. This is an estimate; diagnosis, repair complexity and parts availability can affect the actual time.'
          : 'A confirmed turnaround is not listed for this entry. Contact the team with the exact model and part name for an estimate.'
      },
      {
        q:'Does the listed ' + part + ' price include installation?',
        a:isQuote
          ? 'No fixed price is published yet. Ask the team to confirm the part cost, labour and full amount before authorising work.'
          : (partOnly
            ? 'No. The listed amount is for the part only. Installation is charged separately; confirm the fitting cost and total before booking.'
            : 'Yes. The listed total includes the recorded part and labour amounts. Confirm current availability and the final quote before work begins.')
      },
      {
        q:'What should I send when booking this ' + part + ' repair?',
        a:'Send the exact model (' + device + '), the part name (' + part + '), and a short description of the fault. If possible, mention when the problem started and whether the device has already been repaired. This helps the team prepare the correct enquiry; diagnosis is still required.'
      },
      {
        q:'How do I enquire or book this ' + part + ' repair in Kampala?',
        a:'Use the Book on WhatsApp or Call Now option on this page. Include ' + device + ', ' + part + ', and the symptoms you have noticed so the team can respond to the correct repair enquiry.'
      }
    ];
    return {title,description,intro,faqs,searchTerms:info.terms};
  }

  function render(item, category, retail, formatPrice){
    const data = build(item,category,retail,formatPrice);
    const title = document.getElementById('pageTitle');
    const desc = document.getElementById('pageDesc');
    if(title) title.textContent = data.title;
    if(desc) desc.setAttribute('content',data.description);
    const intro = document.getElementById('seoIntro');
    if(intro) intro.textContent = data.intro;
    const list = document.getElementById('seoFaqList');
    if(list){
      list.replaceChildren();
      data.faqs.forEach(faq=>{
        const wrapper=document.createElement('article');
        const heading=document.createElement('h3');
        const answer=document.createElement('p');
        heading.textContent=faq.q;
        answer.textContent=faq.a;
        wrapper.append(heading,answer);
        list.appendChild(wrapper);
      });
    }
    return data;
  }

  window.SATSU_PRODUCT_SEO = {build,render};
})();
