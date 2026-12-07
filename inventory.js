/* ============================================================================
   INVENTORY.JS — turns the compact inventory-data.js into a queryable catalogue.
   Every page that browses/searches/displays products includes this after
   inventory-data.js. Nothing here is invented — every field traces back to a
   row in ESSIMU_Full_Repair_Catalogue_v2.xlsx.
============================================================================ */
(function(){
  const raw = window.SATSU_INVENTORY_RAW;
  let ITEMS = null;

  function expand(){
    if(ITEMS) return ITEMS;
    const {T,B,M,C,P,D,rows} = raw;
    ITEMS = rows.map((r,i)=>({
      id: i,
      type: T[r[0]], brand: B[r[1]], model: M[r[2]], category: C[r[3]], part: P[r[4]],
      price: r[5], labor: r[6], total: r[7], duration: D[r[8]],
    }));

    /* Expanded model-level screen inventory. Models without a verified Uganda
       part-only price are searchable but intentionally quote-only; no overseas
       conversions or guessed prices are shown. */
    const screenAdditions = [{"brand":"Samsung","model":"Galaxy S7"},{"brand":"Samsung","model":"Galaxy S7 Edge"},{"brand":"Samsung","model":"Galaxy S7 Active"},{"brand":"Samsung","model":"Galaxy S8 Active"},{"brand":"Samsung","model":"Galaxy S9"},{"brand":"Samsung","model":"Galaxy S9 Plus"},{"brand":"Samsung","model":"Galaxy S10 Lite"},{"brand":"Samsung","model":"Galaxy S20 FE"},{"brand":"Samsung","model":"Galaxy S20 FE 5G"},{"brand":"Samsung","model":"Galaxy S21 FE"},{"brand":"Samsung","model":"Galaxy S23 FE"},{"brand":"Samsung","model":"Galaxy S24 FE"},{"brand":"Samsung","model":"Galaxy S25 FE"},{"brand":"Samsung","model":"Galaxy S26"},{"brand":"Samsung","model":"Galaxy S26 Plus"},{"brand":"Samsung","model":"Galaxy S26 Ultra"},{"brand":"Samsung","model":"Galaxy A01"},{"brand":"Samsung","model":"Galaxy A01 Core"},{"brand":"Samsung","model":"Galaxy A02"},{"brand":"Samsung","model":"Galaxy A02s"},{"brand":"Samsung","model":"Galaxy A03"},{"brand":"Samsung","model":"Galaxy A03s"},{"brand":"Samsung","model":"Galaxy A04"},{"brand":"Samsung","model":"Galaxy A04s"},{"brand":"Samsung","model":"Galaxy A05"},{"brand":"Samsung","model":"Galaxy A05s"},{"brand":"Samsung","model":"Galaxy A06"},{"brand":"Samsung","model":"Galaxy A07"},{"brand":"Samsung","model":"Galaxy A10s"},{"brand":"Samsung","model":"Galaxy A11"},{"brand":"Samsung","model":"Galaxy A20"},{"brand":"Samsung","model":"Galaxy A20e"},{"brand":"Samsung","model":"Galaxy A20s"},{"brand":"Samsung","model":"Galaxy A21"},{"brand":"Samsung","model":"Galaxy A21s"},{"brand":"Samsung","model":"Galaxy A22"},{"brand":"Samsung","model":"Galaxy A23"},{"brand":"Samsung","model":"Galaxy A26"},{"brand":"Samsung","model":"Galaxy A27"},{"brand":"Samsung","model":"Galaxy A30"},{"brand":"Samsung","model":"Galaxy A30s"},{"brand":"Samsung","model":"Galaxy A31"},{"brand":"Samsung","model":"Galaxy A35"},{"brand":"Samsung","model":"Galaxy A36"},{"brand":"Samsung","model":"Galaxy A40"},{"brand":"Samsung","model":"Galaxy A41"},{"brand":"Samsung","model":"Galaxy A42 5G"},{"brand":"Samsung","model":"Galaxy A50"},{"brand":"Samsung","model":"Galaxy A50s"},{"brand":"Samsung","model":"Galaxy A51"},{"brand":"Samsung","model":"Galaxy A52s 5G"},{"brand":"Samsung","model":"Galaxy A55"},{"brand":"Samsung","model":"Galaxy A56"},{"brand":"Samsung","model":"Galaxy A57"},{"brand":"Samsung","model":"Galaxy A60"},{"brand":"Samsung","model":"Galaxy A70"},{"brand":"Samsung","model":"Galaxy A70s"},{"brand":"Samsung","model":"Galaxy A71"},{"brand":"Samsung","model":"Galaxy A72"},{"brand":"Samsung","model":"Galaxy A80"},{"brand":"Samsung","model":"Galaxy A90 5G"},{"brand":"Samsung","model":"Galaxy J1"},{"brand":"Samsung","model":"Galaxy J1 Ace"},{"brand":"Samsung","model":"Galaxy J1 Mini"},{"brand":"Samsung","model":"Galaxy J2"},{"brand":"Samsung","model":"Galaxy J2 Core"},{"brand":"Samsung","model":"Galaxy J2 Prime"},{"brand":"Samsung","model":"Galaxy J3"},{"brand":"Samsung","model":"Galaxy J3 2016"},{"brand":"Samsung","model":"Galaxy J3 2017"},{"brand":"Samsung","model":"Galaxy J4"},{"brand":"Samsung","model":"Galaxy J4 Plus"},{"brand":"Samsung","model":"Galaxy J5"},{"brand":"Samsung","model":"Galaxy J5 2016"},{"brand":"Samsung","model":"Galaxy J5 2017"},{"brand":"Samsung","model":"Galaxy J6"},{"brand":"Samsung","model":"Galaxy J6 Plus"},{"brand":"Samsung","model":"Galaxy J7"},{"brand":"Samsung","model":"Galaxy J7 2016"},{"brand":"Samsung","model":"Galaxy J7 2017"},{"brand":"Samsung","model":"Galaxy J7 Prime"},{"brand":"Samsung","model":"Galaxy J7 Pro"},{"brand":"Samsung","model":"Galaxy J8"},{"brand":"Samsung","model":"Galaxy Note"},{"brand":"Samsung","model":"Galaxy Note 2"},{"brand":"Samsung","model":"Galaxy Note 3"},{"brand":"Samsung","model":"Galaxy Note 3 Neo"},{"brand":"Samsung","model":"Galaxy Note 4"},{"brand":"Samsung","model":"Galaxy Note Edge"},{"brand":"Samsung","model":"Galaxy Note 5"},{"brand":"Samsung","model":"Galaxy Note 7"},{"brand":"Samsung","model":"Galaxy Note FE"},{"brand":"Samsung","model":"Galaxy Note 10 Lite"},{"brand":"Samsung","model":"Galaxy Z Fold2"},{"brand":"Samsung","model":"Galaxy Z Fold3"},{"brand":"Samsung","model":"Galaxy Z Fold4"},{"brand":"Samsung","model":"Galaxy Z Fold5"},{"brand":"Samsung","model":"Galaxy Z Fold6"},{"brand":"Samsung","model":"Galaxy Z Fold7"},{"brand":"Samsung","model":"Galaxy Z Fold8"},{"brand":"Samsung","model":"Galaxy Z Flip"},{"brand":"Samsung","model":"Galaxy Z Flip3"},{"brand":"Samsung","model":"Galaxy Z Flip4"},{"brand":"Samsung","model":"Galaxy Z Flip5"},{"brand":"Samsung","model":"Galaxy Z Flip6"},{"brand":"Samsung","model":"Galaxy Z Flip7"},{"brand":"Samsung","model":"Galaxy Z Flip8"},{"brand":"Apple","model":"iPhone 5"},{"brand":"Apple","model":"iPhone 5c"},{"brand":"Apple","model":"iPhone 5s"},{"brand":"Apple","model":"iPhone SE"},{"brand":"Apple","model":"iPhone SE 2016"},{"brand":"Apple","model":"iPhone SE 2020"},{"brand":"Apple","model":"iPhone SE 2022"},{"brand":"Apple","model":"iPhone 16e"},{"brand":"Apple","model":"iPhone 17e"},{"brand":"Apple","model":"iPhone Air"},{"brand":"Apple","model":"iPhone 18"},{"brand":"Apple","model":"iPhone 18 Pro"},{"brand":"Apple","model":"iPhone 18 Pro Max"}];
    const localScreenPrices = {"Samsung|Galaxy S7 Edge":{"price":250000,"grade":"Original complete screen","source":"https://www.kniezon.com/products/2408"},"Samsung|Galaxy S9":{"price":300000,"grade":"OLED replacement screen","source":"https://www.kniezon.com/collections/phone-spares?page=5"},"Samsung|Galaxy S9 Plus":{"price":400000,"grade":"Original complete screen","source":"https://www.kniezon.com/collections/phone-spares?page=5"},"Samsung|Galaxy A20":{"price":150000,"grade":"LCD display replacement","source":"https://nzelagadgetstore.com/categories/samsung-spare-parts"},"Samsung|Galaxy A22":{"price":150000,"grade":"LCD display replacement","source":"https://nzelagadgetstore.com/products/samsung-galaxy-a22-screen-replacement-in-uganda-lcd-display-repair"},"Samsung|Galaxy A31":{"price":150000,"grade":"LCD display replacement","source":"https://nzelagadgetstore.com/categories/samsung-spare-parts"},"Samsung|Galaxy A35":{"price":160000,"grade":"LCD display replacement","source":"https://nzelagadgetstore.com/categories/samsung-spare-parts"},"Samsung|Galaxy A50":{"price":150000,"grade":"Display replacement","source":"https://nzelagadgetstore.com/categories/samsung-spare-parts"},"Samsung|Galaxy A55":{"price":160000,"grade":"Original-quality display listing","source":"https://nzelagadgetstore.com/categories/samsung-spare-parts"},"Samsung|Galaxy A70":{"price":390000,"grade":"Original screen","source":"https://www.kniezon.com/collections/phone-spares?page=19"},"Samsung|Galaxy A71":{"price":160000,"grade":"LCD display replacement","source":"https://nzelagadgetstore.com/categories/samsung-spare-parts"},"Samsung|Galaxy A72":{"price":160000,"grade":"LCD display replacement","source":"https://nzelagadgetstore.com/categories/samsung-spare-parts"},"Samsung|Galaxy J4":{"price":75000,"grade":"TFT replacement screen","source":"https://www.kniezon.com/collections/phone-spares?page=6"},"Samsung|Galaxy Note 8":{"price":250000,"grade":"TFT replacement screen","source":"https://www.kniezon.com/collections/complete-screens?page=14"},"Samsung|Galaxy Note 9":{"price":250000,"grade":"TFT replacement screen","source":"https://www.kniezon.com/collections/complete-screens?page=14"}};
    screenAdditions.forEach((entry)=>{
      const key = entry.brand+'|'+entry.model;
      const local = localScreenPrices[key] || null;
      const labor = local ? 20000 : null;
      const price = local ? local.price : null;
      ITEMS.push({
        id: ITEMS.length, type:'Phone', brand:entry.brand, model:entry.model,
        category:'Display', part: local ? ('Screen ('+local.grade+')') : 'Screen (price on request)',
        price, labor, total: local ? price+labor : null,
        duration: local ? '30–60 mins' : 'Price on request',
        quoteOnly: !local, sourceUrl: local ? local.source : null
      });
    });


    /* Customer-approved Samsung screen price overrides (UGX). These are
       screen part prices; installation remains a separate catalogue charge. */
    const approvedSamsungScreenPrices = {
      "galaxy s10":400000, "galaxy s10 plus":450000,
      "galaxy note 10":350000, "galaxy note 10 plus":450000,
      "galaxy s20":400000, "galaxy s20 ultra":400000,
      "galaxy s21":350000, "galaxy s21 plus":400000, "galaxy s21 ultra":450000,
      "galaxy s22":400000, "galaxy s22 plus":450000, "galaxy s22 ultra":550000,
      "galaxy s23":500000, "galaxy s23 plus":550000, "galaxy s23 ultra":750000,
      "galaxy s24":600000, "galaxy s24 plus":750000, "galaxy s24 ultra":950000,
      "galaxy s25 ultra":1300000, "galaxy s26 ultra":1300000,
      "galaxy s26 plus":1100000
    };
    const approvedAppleScreenPrices = {
      "iphone 11":170000, "iphone 11 pro":180000, "iphone 11 pro max":200000,
      "iphone 12":230000, "iphone 12 pro":230000, "iphone 12 pro max":270000,
      "iphone 13":330000, "iphone 13 pro":330000, "iphone 13 pro max":400000,
      "iphone 14":430000, "iphone 14 pro":500000, "iphone 14 pro max":550000,
      "iphone 15":500000, "iphone 15 pro":550000, "iphone 15 pro max":600000,
      "iphone 16":500000, "iphone 16 pro":600000, "iphone 16 pro max":950000,
      "iphone 17":1050000, "iphone 17 pro":1250000, "iphone 17 pro max":1550000
    };
    const normalizeSamsungModel = (value)=>String(value||'').toLowerCase()
      .replaceAll('+',' plus').replaceAll('  ',' ').trim();
    ITEMS.forEach((item)=>{
      if(item.category !== 'Display' || !/screen/i.test(item.part||'')) return;
      const normalizedModel = normalizeSamsungModel(item.model);
      const approvedPrice = item.brand === 'Samsung'
        ? approvedSamsungScreenPrices[normalizedModel]
        : item.brand === 'Apple' ? approvedAppleScreenPrices[normalizedModel] : undefined;
      if(approvedPrice === undefined) return;
      item.price = approvedPrice;
      item.labor = (item.brand === 'Apple'
        ? (/^iphone (x|xr|xs|11|12|13|14|15|16|17|18)( |$)/i.test(normalizedModel) ? 50000 : 20000)
        : (/^galaxy s(1[0-9]|2[0-9])(?: |$)/i.test(normalizedModel) ? 50000 : 20000));
      item.total = approvedPrice + item.labor;
      if(item.brand==='Apple' && normalizedModel==='iphone 16 pro max'){
        item.regularPrice=950000;
        item.salePrice=850000;
        item.price=950000;
        item.total=900000;
      }
      item.duration = '30–60 mins';
      item.quoteOnly = false;
      item.customerApprovedPrice = true;
      item.priceNote = 'Screen part price supplied by the business; installation charged separately.';
    });

    /* Business-approved Apple back-glass prices by iPhone generation (UGX).
       Covers every listed variant in that generation; installation remains
       separately itemised at the catalogue's existing UGX 20,000 labour rate. */
    const approvedAppleBackGlassPrices = {
      "11":50000, "12":100000, "13":100000, "14":150000,
      "15":180000, "16":250000, "17":300000, "18":400000
    };
    const appleBackGlassModels = [...new Set(ITEMS
      .filter(item=>item.brand==='Apple' && ['11','12','13','14','15','16','17','18'].some(g=>item.model==='iPhone '+g || item.model.startsWith('iPhone '+g+' ')))
      .map(item=>item.model)
      .concat(['iPhone 18','iPhone 18 Pro','iPhone 18 Pro Max']))];
    appleBackGlassModels.forEach((model)=>{
      const generation = (model.match(/^iPhone (1[1-8])/ )||[])[1];
      const price = approvedAppleBackGlassPrices[generation];
      if(price===undefined) return;
      const existing = ITEMS.find(item=>item.brand==='Apple' && item.model===model &&
        /back glass/i.test(item.part||''));
      const values = {
        price, labor:20000, total:price+20000, duration:'30–60 mins',
        quoteOnly:false, customerApprovedPrice:true,
        priceNote:'Back-glass price supplied by the business; installation charged separately.'
      };
      if(existing) Object.assign(existing,values);
      else ITEMS.push({
        id:ITEMS.length,type:'Phone',brand:'Apple',model,category:'Housing',
        part:'Back glass replacement',description:'Apple iPhone back-glass replacement',
        ...values
      });
    });


    /* Customer-approved Samsung battery part prices (UGX). Installation is
       not included; only the battery part price is shown here. */
    const approvedSamsungBatteryPrices = {
      "galaxy s7":100000, "galaxy s7 edge":100000,
      "galaxy s8":100000, "galaxy s8 plus":100000,
      "galaxy s9":100000, "galaxy s9 plus":100000,
      "galaxy s10":100000, "galaxy s10 plus":100000, "galaxy s10 lite":100000,
      "galaxy s20":100000, "galaxy s20 plus":100000, "galaxy s20 ultra":100000,
      "galaxy s20 fe":100000, "galaxy s20 fe 5g":100000,
      "galaxy s21":120000, "galaxy s21 plus":150000, "galaxy s21 ultra":180000,
      "galaxy s22":180000, "galaxy s22 plus":180000, "galaxy s22 ultra":200000,
      "galaxy s23":180000, "galaxy s23 plus":200000, "galaxy s23 ultra":230000,
      "galaxy s24":150000, "galaxy s24 plus":200000, "galaxy s24 ultra":280000,
      "galaxy s25":200000, "galaxy s25 plus":300000, "galaxy s25 ultra":350000,
      "galaxy s26":350000, "galaxy s26 plus":400000, "galaxy s26 ultra":450000
    };
    const samsungBatteryModels = Object.keys(approvedSamsungBatteryPrices);
    samsungBatteryModels.forEach((modelName)=>{
      const modelLabel = modelName.replace(/^galaxy /,'Galaxy ')
        .replace(/\\bfe\\b/g,'FE').replace(/\\b5g\\b/g,'5G')
        .replace(/\\bplus\\b/g,'Plus').replace(/\\bultra\\b/g,'Ultra')
        .replace(/\\blite\\b/g,'Lite').replace(/\\bs(\\d+)\\b/g,'S$1');
      const existing = ITEMS.find(item=>item.brand==='Samsung' &&
        String(item.model||'').toLowerCase()===modelName &&
        String(item.part||'').trim().toLowerCase()==='battery');
      const price = approvedSamsungBatteryPrices[modelName];
      const values = {
        price, labor:null, total:price, duration:'Price on request',
        quoteOnly:false, partOnlyPrice:true, customerApprovedPrice:true,
        priceNote:'Battery part price supplied by the business; installation is separate.'
      };
      if(existing) Object.assign(existing,values);
      else ITEMS.push({
        id:ITEMS.length,type:'Phone',brand:'Samsung',model:modelLabel,
        category:'Power',part:'Battery',description:'Battery replacement',
        ...values
      });
    });


    /* Customer-approved Apple iPhone battery part prices (UGX).
       Installation is not included in these part prices. */
    const approvedAppleBatteryPrices = {
      "iphone 5":80000, "iphone 5c":80000, "iphone 5s":80000,
      "iphone 6":80000, "iphone 6 plus":80000,
      "iphone 6s":80000, "iphone 6s plus":80000,
      "iphone 7":80000, "iphone 7 plus":80000,
      "iphone 8":80000, "iphone 8 plus":80000,
      "iphone x":150000, "iphone xr":150000,
      "iphone xs":150000, "iphone xs max":150000,
      "iphone 11":150000, "iphone 11 pro":150000, "iphone 11 pro max":150000,
      "iphone 12":180000, "iphone 12 mini":180000,
      "iphone 12 pro":180000, "iphone 12 pro max":180000,
      "iphone 13":200000, "iphone 13 mini":200000,
      "iphone 13 pro":200000, "iphone 13 pro max":200000,
      "iphone 14":250000, "iphone 14 plus":250000,
      "iphone 14 pro":250000, "iphone 14 pro max":250000,
      "iphone 15":280000, "iphone 15 plus":280000,
      "iphone 15 pro":280000, "iphone 15 pro max":280000,
      "iphone 16":300000, "iphone 16 plus":300000,
      "iphone 16 pro":300000, "iphone 16 pro max":300000, "iphone 16e":300000,
      "iphone 17":450000, "iphone 17 pro":450000,
      "iphone 17 pro max":450000, "iphone 17e":450000,
      "iphone 18":600000, "iphone 18 pro":600000, "iphone 18 pro max":600000
    };
    Object.entries(approvedAppleBatteryPrices).forEach(([modelName,price])=>{
      const existing = ITEMS.find(item=>item.brand==='Apple' &&
        String(item.model||'').toLowerCase()===modelName &&
        String(item.part||'').trim().toLowerCase()==='battery');
      const values = {
        price, labor:null, total:null, duration:'Price on request',
        quoteOnly:false, customerApprovedPrice:true,
        priceNote:'Battery part price supplied by the business; installation is separate.'
      };
      if(existing) Object.assign(existing,values);
      else ITEMS.push({
        id:ITEMS.length,type:'Phone',brand:'Apple',
        model:modelName.replace(/^iphone /,'iPhone ').replace(/\\bpro\\b/g,'Pro')
          .replace(/\\bmax\\b/g,'Max').replace(/\\bplus\\b/g,'Plus')
          .replace(/\\bmini\\b/g,'mini').replace(/\\be\\b/g,'e')
          .replace(/\\bxr\\b/g,'XR').replace(/\\bxs\\b/g,'XS'),
        category:'Power',part:'Battery',description:'Battery replacement',
        ...values
      });
    });

    /* Model-specific replacement parts and repair services for every newly
       added Samsung/Apple model. Compatibility and availability are confirmed
       against the exact variant during diagnosis; prices remain quote-only
       until verified against Uganda supplier listings. */
    const modelRepairOptions = [["Battery","Power","Battery replacement","part"],["Loudspeaker","Audio","Loudspeaker replacement","part"],["Earpiece speaker","Audio","Earpiece speaker replacement","part"],["Charging port / sub-board","Power","Charging port or sub-board replacement","part"],["Back glass","Housing","Back glass replacement","part"],["Rear camera","Camera","Rear camera replacement","part"],["Front camera","Camera","Front camera replacement","part"],["Camera lens glass","Camera","Camera lens glass replacement","part"],["Microphone","Audio","Microphone replacement","part"],["Power button flex","Mechanical","Power button flex replacement","part"],["Volume button flex","Mechanical","Volume button flex replacement","part"],["Vibration motor","Mechanical","Vibration motor replacement","part"],["SIM tray","Connectivity","SIM tray replacement","part"],["Fingerprint sensor / flex","Flex Cables","Fingerprint sensor or flex replacement (where fitted)","part"],["Charging fault diagnosis","Repair Services","Charging fault diagnosis and repair","service"],["Battery health and power diagnosis","Repair Services","Battery health and power diagnosis","service"],["Camera diagnosis and repair","Repair Services","Camera fault diagnosis and repair","service"],["Audio diagnosis and repair","Repair Services","Speaker, earpiece and microphone diagnosis","service"],["Water damage inspection","Repair Services","Water damage inspection and cleaning","service"],["Motherboard diagnosis and repair","Repair Services","Motherboard diagnosis and component-level repair","service"],["Software troubleshooting","Repair Services","Software troubleshooting and system update","service"],["Data transfer and recovery assessment","Repair Services","Data transfer and data recovery assessment","service"],["Network and signal diagnosis","Repair Services","Network, SIM and signal fault diagnosis","service"],["Button and flex cable repair","Repair Services","Button and flex cable diagnosis and repair","service"]];
    screenAdditions.forEach((device)=>{
      modelRepairOptions.forEach(([partName, category, description, entryType])=>{
        ITEMS.push({
          id: ITEMS.length, type:'Phone', brand:device.brand, model:device.model,
          category, part:partName, description, price:null, labor:null, total:null,
          duration:'Price on request', quoteOnly:true, repairEntryType:entryType,
          compatibilityNote:'Exact variant and part availability must be confirmed before repair.'
        });
      });
    });

    /* Final approved-price pass: apply prices after all generated model rows
       exist, so later quote-only additions cannot hide an approved price. */
    const normalizedModelKey = (value)=>String(value||'').toLowerCase()
      .replaceAll('+',' plus').replaceAll('  ',' ').trim();
    ITEMS.forEach((item)=>{
      const modelKey = normalizedModelKey(item.model);
      if(item.brand==='Samsung' && String(item.part||'').trim().toLowerCase()==='battery'){
        const key = modelKey.startsWith('galaxy ') ? modelKey : 'galaxy '+modelKey;
        const price = approvedSamsungBatteryPrices[key];
        if(price!==undefined) Object.assign(item,{
          price,labor:null,total:price,duration:'Installation quoted separately',
          quoteOnly:false,partOnlyPrice:true,customerApprovedPrice:true,
          priceNote:'Battery part price supplied by the business; installation is separate.'
        });
      }
      if(item.brand==='Apple' && String(item.part||'').trim().toLowerCase()==='battery'){
        const key = modelKey.startsWith('iphone ') ? modelKey : 'iphone '+modelKey;
        const price = approvedAppleBatteryPrices[key];
        if(price!==undefined) Object.assign(item,{
          price,labor:null,total:price,duration:'Installation quoted separately',
          quoteOnly:false,partOnlyPrice:true,customerApprovedPrice:true,
          priceNote:'Battery part price supplied by the business; installation is separate.'
        });
      }
      if(item.brand==='Apple' && /back glass/i.test(item.part||'')){
        const key = modelKey.startsWith('iphone ') ? modelKey : 'iphone '+modelKey;
        const generation = key.slice(7,9);
        const price = approvedAppleBackGlassPrices[generation];
        if(price!==undefined) Object.assign(item,{
          price,labor:20000,total:price+20000,duration:'30–60 mins',
          quoteOnly:false,customerApprovedPrice:true,
          priceNote:'Back-glass part price supplied by the business; installation charged separately.'
        });
      }
      if(item.category==='Display' && /screen/i.test(item.part||'')){
        const key = modelKey.startsWith('galaxy ') || modelKey.startsWith('iphone ')
          ? modelKey : modelKey;
        const price = item.brand==='Samsung' ? approvedSamsungScreenPrices[key]
          : item.brand==='Apple' ? approvedAppleScreenPrices[key] : undefined;
        if(price!==undefined) {
          const labor = item.brand==='Apple'
            ? (/^iphone (x|xr|xs|11|12|13|14|15|16|17|18)( |$)/i.test(key) ? 50000 : 20000)
            : (/^galaxy s(1[0-9]|2[0-9])(?: |$)/i.test(key) ? 50000 : 20000);
          Object.assign(item,{
            price,labor,total:price+labor,duration:'30–60 mins',
            quoteOnly:false,customerApprovedPrice:true,
            priceNote:'Screen part price supplied by the business; installation charged separately.'
          });
          if(item.brand==='Apple' && key==='iphone 16 pro max'){
            item.regularPrice=950000; item.salePrice=850000;
            item.price=950000; item.total=900000;
          }
        }
      }
    });

    /* Ensure every approved screen price has a visible catalogue item, even
       when the spreadsheet had no screen row for an otherwise listed model. */
    const addMissingApprovedScreens = (brand, priceMap)=>{
      Object.entries(priceMap).forEach(([modelKey,price])=>{
        const exists = ITEMS.some(item=>item.brand===brand &&
          normalizedModelKey(item.model)===modelKey &&
          item.category==='Display' && /screen/i.test(item.part||''));
        if(exists) return;
        const modelLabel = modelKey.split(' ').map((word,index)=>{
          if(index===0) return brand==='Samsung' ? 'Galaxy' : 'iPhone';
          const lower=word.toLowerCase();
          if(/^s\\d+$/i.test(word)) return word.toUpperCase();
          const names={plus:'Plus',ultra:'Ultra',pro:'Pro',max:'Max',note:'Note',
            mini:'mini',fe:'FE', '5g':'5G',xr:'XR',xs:'XS'};
          return names[lower] || lower.charAt(0).toUpperCase()+lower.slice(1);
        }).join(' ');
        ITEMS.push({
          id:ITEMS.length,type:'Phone',brand,model:modelLabel,
          category:'Display',part:'Screen',description:'Screen replacement',
          price,labor:(brand==='Apple'
            ? (/^iphone (x|xr|xs|11|12|13|14|15|16|17|18)( |$)/i.test(modelKey) ? 50000 : 20000)
            : (/^galaxy s(1[0-9]|2[0-9])(?: |$)/i.test(modelKey) ? 50000 : 20000)),
          total:price+(brand==='Apple'
            ? (/^iphone (x|xr|xs|11|12|13|14|15|16|17|18)( |$)/i.test(modelKey) ? 50000 : 20000)
            : (/^galaxy s(1[0-9]|2[0-9])(?: |$)/i.test(modelKey) ? 50000 : 20000)),
          duration:'30–60 mins',
          quoteOnly:false,customerApprovedPrice:true,
          priceNote:'Screen part price supplied by the business; installation charged separately.'
        });
      });
    };
    addMissingApprovedScreens('Samsung',approvedSamsungScreenPrices);
    addMissingApprovedScreens('Apple',approvedAppleScreenPrices);

    /* Apply the approved fitting-fee tiers to every priced phone screen,
       including screen entries inherited from the original spreadsheet. */
    ITEMS.forEach((item)=>{
      if(item.category!=='Display' || !/screen/i.test(item.part||'') ||
        item.price==null || item.quoteOnly) return;
      const modelKey=normalizedModelKey(item.model);
      const labor=item.brand==='Apple'
        ? (/^iphone (x|xr|xs|11|12|13|14|15|16|17|18)( |$)/i.test(modelKey) ? 50000 : 20000)
        : (/^galaxy s(1[0-9]|2[0-9])(?: |$)/i.test(modelKey) ? 50000 : 20000);
      item.labor=labor;
      item.total=(item.salePrice || item.price)+labor;
    });
    return ITEMS;
  }

  /* Friendly display category — groups the spreadsheet's technical "Category"
     column into names customers actually search for. */
  function friendlyCategory(item){
    const p = item.part.toLowerCase();
    if(item.category==='Power' && p.includes('battery')) return 'Battery';
    if(item.category==='Power' && (p.includes('charging') || p.includes('port'))) return 'Charging Port';
    if(item.category==='Power') return 'Power';
    if(item.category==='Display') return 'Screen';
    if(item.category==='Housing') return 'Back Glass / Housing';
    if(item.category==='Camera') return 'Camera';
    if(item.category==='Audio') return 'Speaker / Microphone';
    if(item.category==='Core Electronics') return 'Motherboard / Core';
    if(item.category==='Mechanical') return 'Buttons / Mechanical';
    if(item.category==='Flex Cables') return 'Flex Cable';
    if(item.category==='Connectivity') return 'Connectivity';
    if(item.category==='Cooling') return 'Cooling';
    if(item.category==='Storage') return 'Storage';
    if(item.category==='Accessories') return 'Accessory';
    return item.category;
  }

  /* Icon key used to pick a representative inline-SVG illustration. Kept to a
     small fixed set so the whole 3,000+ item catalogue costs zero extra
     image requests. */
  function iconKey(item){
    const fc = friendlyCategory(item);
    const typeMap = {
      'TV':'tv','Laptop':'laptop','Tablet':'tablet','Smartwatch':'watch',
      'Earbuds & Audio':'earbuds','Gaming Console':'console','Desktop/PC':'pc',
      'Power Bank':'powerbank','Router/Modem':'router','Accessories':'accessory'
    };
    if(typeMap[item.type]) return typeMap[item.type];
    const catMap = {
      'Screen':'screen','Battery':'battery','Charging Port':'plug','Back Glass / Housing':'backglass',
      'Camera':'camera','Speaker / Microphone':'speaker','Motherboard / Core':'chip',
      'Buttons / Mechanical':'button','Flex Cable':'cable','Connectivity':'signal',
      'Cooling':'fan','Storage':'disk','Accessory':'accessory','Power':'battery'
    };
    return catMap[fc] || 'phone';
  }

  function isRetail(item){ return item.type==='Accessories' || item.duration.toLowerCase().includes('retail'); }

  function catalogueView(){
    const chosen = new Map();
    expand().forEach((item)=>{
      const partKey = /back glass/i.test(item.part||'') ? 'back glass' : String(item.part||'').toLowerCase();
      const key = [item.type,String(item.brand||'').toLowerCase(),
        String(item.model||'').toLowerCase(),partKey].join('|');
      const previous = chosen.get(key);
      if(!previous || (item.customerApprovedPrice && !previous.customerApprovedPrice) ||
        (!item.quoteOnly && previous.quoteOnly)) chosen.set(key,item);
    });
    return [...chosen.values()];
  }

  const DB = {
    all(){ return catalogueView(); },
    getById(id){ return expand().find(item=>String(item.id)===String(id)); },
    friendlyCategory, iconKey, isRetail,

    /* facets for building filter UIs */
    facets(){
      const items = expand();
      const types = [...new Set(items.map(i=>i.type))].sort();
      const brands = [...new Set(items.map(i=>i.brand))].sort();
      const cats = [...new Set(items.map(i=>friendlyCategory(i)))].sort();
      return {types, brands, cats};
    },
    brandsForType(type){
      return [...new Set(expand().filter(i=>i.type===type).map(i=>i.brand))].sort();
    },
    modelsForBrand(brand, type){
      let items = expand().filter(i=>i.brand===brand);
      if(type) items = items.filter(i=>i.type===type);
      return [...new Set(items.map(i=>i.model))];
    },

    /* Core search/filter used by catalogue.html */
    query({type, brand, model, cat, q, minPrice, maxPrice} = {}){
      let items = expand();
      if(type) items = items.filter(i=>i.type===type);
      if(brand) items = items.filter(i=>i.brand===brand);
      if(model) items = items.filter(i=>i.model===model);
      if(cat) items = items.filter(i=>friendlyCategory(i)===cat);
      if(minPrice) items = items.filter(i=>i.total>=Number(minPrice));
      if(maxPrice) items = items.filter(i=>i.total<=Number(maxPrice));
      if(q){
        const needle = q.toLowerCase().trim();
        items = items.filter(i=>
          i.model.toLowerCase().includes(needle) ||
          i.part.toLowerCase().includes(needle) ||
          i.brand.toLowerCase().includes(needle) ||
          friendlyCategory(i).toLowerCase().includes(needle)
        );
      }
      return items;
    },
    stats(){
      const items = expand();
      const brands = new Set(items.map(i=>i.brand));
      const models = new Set(items.map(i=>i.brand+'|'+i.model));
      return {total: items.length, brands: brands.size, models: models.size};
    },
  };
  window.SATSU_INV = DB;
})();
