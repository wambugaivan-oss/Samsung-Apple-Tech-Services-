/* Shared, inventory-driven SEO content for every SATSU catalogue item.
   This file only describes facts already present on the inventory record. */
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
      question:'Can I get the screen replaced?',
      answer:'The listed service is for the screen on this exact device model. Contact the team to confirm the part and arrange fitting.'
    },
    'Battery': {
      label:'battery replacement',
      terms:'replacement battery and battery repair',
      question:'What does the battery price include?',
      answer:'Check the price note on this page: some battery entries show the battery part price only, with installation quoted separately.'
    },
    'Back Glass / Housing': {
      label:'back glass or housing replacement',
      terms:'back glass replacement and housing repair',
      question:'Is this the rear glass or housing service?',
      answer:'The exact part name shown above identifies the listed rear glass or housing item. Contact the team to confirm the specific component before booking.'
    },
    'Charging Port': {
      label:'charging port replacement',
      terms:'charging port, charging connector and charging port repair',
      question:'Can I enquire about a charging connector?',
      answer:'Yes. Use the booking option on this page and include the device model so the team can confirm the listed charging component.'
    },
    'Camera': {
      label:'camera replacement',
      terms:'camera part replacement and camera repair',
      question:'Which camera component is listed?',
      answer:'The part name on this page identifies the camera component. Contact the team to confirm compatibility and availability.'
    },
    'Speaker / Microphone': {
      label:'speaker or microphone replacement',
      terms:'speaker replacement, microphone replacement and audio repair',
      question:'Is this for a speaker or microphone?',
      answer:'Use the exact part name displayed on this page; it identifies the listed audio component for this device.'
    },
    'Motherboard / Core': {
      label:'motherboard or core component service',
      terms:'motherboard component and core electronics repair',
      question:'How do I confirm the board component?',
      answer:'Send the exact model and part name through the booking link so the team can confirm the component and quote.'
    },
    'Buttons / Mechanical': {
      label:'mechanical part replacement',
      terms:'mechanical part replacement and device repair',
      question:'Which mechanical component is listed?',
      answer:'The exact part name displayed above identifies the listed component. Contact the team if you need help matching it to your device.'
    },
    'Input': {
      label:'input component replacement',
      terms:'keyboard, trackpad and input component replacement',
      question:'Which input component is listed?',
      answer:'The exact part name displayed above identifies the listed keyboard, trackpad or other input component for this device.'
    },
    'Repair Services': {
      label:'device repair service',
      terms:'device diagnosis and repair service',
      question:'How do I arrange this repair service?',
      answer:'Use the WhatsApp or Call option on this page and describe the device issue. The team can confirm the appropriate service and quote.'
    },
    'Flex Cable': {
      label:'flex cable replacement',
      terms:'flex cable and flex connector replacement',
      question:'How do I check the correct flex cable?',
      answer:'Share the exact device model and part name when enquiring so compatibility can be checked before fitting.'
    },
    'Connectivity': {
      label:'connectivity component service',
      terms:'connectivity component and connection repair',
      question:'How do I confirm the connectivity part?',
      answer:'The part name on this page identifies the listed component. Contact the team with your device model to confirm it.'
    },
    'Cooling': {
      label:'cooling component service',
      terms:'cooling component replacement and cooling repair',
      question:'How do I confirm the cooling component?',
      answer:'Contact the team with the exact device model and listed part name to confirm compatibility and the quote.'
    },
    'Storage': {
      label:'storage component service',
      terms:'storage component and storage repair',
      question:'How do I check the storage component?',
      answer:'Use the exact model and part name shown on this page when asking the team to confirm the component.'
    },
    'Accessory': {
      label:'accessory',
      terms:'accessory price and compatible accessory',
      question:'How do I confirm accessory compatibility?',
      answer:'Send the device model and accessory name to the team to confirm that it is suitable before purchase.'
    },
    'Power': {
      label:'power component service',
      terms:'power component replacement and power repair',
      question:'How do I confirm the power component?',
      answer:'Contact the team with the exact model and part name to confirm the component and current quote.'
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
      question:'How do I confirm this part?',
      answer:'Contact the team with the exact device model and part name to confirm compatibility and the current quote.'
    };
    const isQuote = !!item.quoteOnly;
    const partOnly = !!item.partOnlyPrice;
    const amount = isQuote ? 'Price on request' :
      (retail ? formatPrice(item.total) : formatPrice(partOnly ? item.price : item.total));
    const priceText = isQuote
      ? 'Contact the team for a model-specific price.'
      : (partOnly
        ? 'Battery part price: ' + formatPrice(item.price) + '. Installation is charged separately.'
        : (retail
          ? 'Listed price: ' + amount + '.'
          : 'Listed total price, including fitting: ' + amount + '.'));
    const titleIntent = retail ? 'price' : (category === 'Repair Services' ? 'repair' : 'replacement');
    const shortModel = model.replace(/^Galaxy\s+/i,'').replace(/^Lenovo Laptop — /i,'').replace(/^Asus Laptop — /i,'').replace(/^Dell Laptop — /i,'').replace(/^HP Laptop — /i,'');
    const partVariant = part.match(/\((Phone|Tablet|Left or Right|Pair)\)$/i);
    let shortPart = part.replace(/\s*\([^)]*\)$/,'');
    if(/^Universal\s+/i.test(shortPart)) shortPart = shortPart.replace(/^Universal\s+/i,'');
    if(/Taptic Engine/i.test(part)) shortPart = 'Taptic Engine';
    if(/Tempered Glass Screen Protector/i.test(part)) shortPart = 'Tempered Glass';
    if(/Data transfer and recovery assessment/i.test(part)) shortPart = 'Data transfer';
    if(/^Controller (Shell|Battery)$/i.test(part)) shortPart = part.replace(/^Controller /i,'');
    shortPart = partVariant ? cap(shortPart, /Tempered Glass/i.test(part) ? 15 : 12) + ' (' + partVariant[1] + ')' : cap(shortPart,14);
    const title = cap(shortPart + ' ' + titleIntent + ' | ' + brand + ' ' + cap(shortModel,20) + ' | Kampala', 68);
    const description = cap(retail
      ? part + ' for ' + device + ' in Kampala, Uganda. ' + priceText + ' Confirm compatibility before purchase.'
      : device + ' ' + part + ' ' + titleIntent + ' in Kampala, Uganda. ' +
        (isQuote ? 'Price on request. ' : partOnly ? 'Part ' + formatPrice(item.price) + '; fitting extra. ' : 'Fitted price ' + formatPrice(item.total) + '. ') +
        'Contact Samsung Apple Tech Services.', 158);
    const durationText = !retail && item.duration && !/price on request|installation quoted separately|no labor/i.test(item.duration)
      ? 'The catalogue lists an estimated service time of ' + item.duration + '; confirm timing when booking.'
      : (!retail && /installation quoted separately/i.test(item.duration || '')
        ? 'The catalogue states that installation is quoted separately; ask the team to confirm the fitting time.'
        : (!retail && /price on request/i.test(item.duration || '')
          ? 'The service timing will need to be confirmed when requesting a quote.'
          : ''));
    const priceDetail = isQuote
      ? 'There is no fixed amount displayed for this entry; request a current quote for this exact model and part.'
      : (partOnly
        ? 'The recorded part price is ' + formatPrice(item.price) + '; installation is charged separately.'
        : (retail
          ? 'The recorded item price is ' + amount + '.'
          : 'The recorded total is ' + formatPrice(item.total) + ', comprising the part at ' + formatPrice(item.price) +
            (item.labor != null ? ' and labour at ' + formatPrice(item.labor) + '.' : '.')));
    const exactListing = 'This catalogue record is specifically for ' + part + ' on ' + device + ' (' + item.type +
      '). The item is grouped under ' + category + '. It should not be treated as a compatibility listing for a different model.';
    const intro = retail
      ? exactListing + ' ' + priceDetail + ' Confirm compatibility and availability with the team before purchase.'
      : exactListing + ' ' + priceDetail + (durationText ? ' ' + durationText : '') +
        ' Contact Samsung Apple Tech Services to confirm the component and arrange the next step in Kampala.';
    const faqs = [
      {
        q: 'What is the ' + device + ' ' + part + ' price?',
        a: isQuote ? 'The price is not listed yet. Contact the team for a current quote for this exact model and part.' :
          (partOnly ? 'The listed part price is ' + formatPrice(item.price) + '. Installation is charged separately.' :
            (retail ? 'The listed item price is ' + amount + '.' :
              'The listed total is ' + formatPrice(item.total) + ', including the part at ' + formatPrice(item.price) +
              (item.labor != null ? ' and labour at ' + formatPrice(item.labor) + '.' : '.')) +
              ' Confirm current availability with the team.')
      },
      {
        q: 'Which exact device and component does this page cover?',
        a: 'This listing is recorded for ' + device + ' (' + item.type + ') and the specific component "' + part +
          '". It is not a general fitment claim for other models; ask the team to confirm compatibility before booking.'
      },
      {
        q: 'How is the listed price for this entry calculated?',
        a: priceDetail
      },
      ...(!retail ? [{
        q: 'What service time is listed for this ' + part.toLowerCase() + ' on ' + device + '?',
        a: durationText || 'The team will confirm the service timing after reviewing the exact model, component and availability.'
      }] : []),
      {q:info.question,a:info.answer},
      {
        q:'How do I enquire or book in Kampala?',
        a:'Use the Book on WhatsApp or Call Now option on this page. Include the device model and part name so the team can respond to the correct enquiry.'
      },
      {
        q:'What guarantee or warranty comes with this purchase?',
        a: category === 'Screen'
          ? 'Screen-only purchases must be tested and reported within 48 hours. Screens installed by our technicians must be checked and any suspected fault reported within seven days of repair completion. General products have the guarantee or warranty stated on the receipt. Inspection and exclusions apply.'
          : 'The terms provide a two-week guarantee for genuine product issues reported within that period, subject to inspection. The standard product warranty is three months for qualifying hardware defects under normal use, subject to the receipt and exclusions. The exact coverage for this item is confirmed on the purchase receipt.'
      },
      {
        q:'Can I return this item if I change my mind?',
        a:'No. Change-of-mind returns or refunds and preference changes are not accepted. Genuine fault claims are assessed under the guarantee and warranty terms; an exchange may be offered or a refund may be considered after inspection. See terms.html#returns-refunds.'
      },
      {
        q:'What is the delivery time and cost?',
        a:'Kampala and nearby delivery is free where available and may take up to two hours after processing. Outside Kampala, delivery costs extra and generally takes at least one day, or about one and a half days for farther and border areas. Confirm the fee and timing when arranging delivery.'
      },
      {
        q:'Does a repair have a warranty?',
        a:'Selected completed repairs, including qualifying screen replacements, carry a three-month repair warranty from completion, covering the specific part replaced or work performed. For installed screens, report initial screen or fitting concerns within seven days for prompt checking; this does not shorten the three-month warranty. A later fault within the three-month period may still qualify if inspection confirms it relates to our screen or fitting work and is not excluded customer-caused damage. The warranty does not cover the whole phone.'
      },
      ...(category === 'Screen' ? [{
        q:'What if the replacement screen is faulty?',
        a:'If you buy the screen without installation, contact us within 48 hours of receiving it and arrange its return for inspection. If our technicians install it, report initial screen or fitting concerns within seven days of repair completion; customers far from Kampala may be allowed up to 14 days to return the phone if they reported the issue within those first seven days. The seven-day check-in period does not shorten the separate three-month repair warranty for qualifying faults in the specific screen or fitting work we performed. Inspection is required, and customer-caused damage such as falls, impact, cracks, pressure, liquid or third-party repair is excluded. A refund may be considered only where our responsibility is confirmed.'
      }] : []),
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
    const productDesc = document.getElementById('productDesc');
    if(productDesc) productDesc.textContent = data.intro;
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