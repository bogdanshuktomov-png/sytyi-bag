// Движок расчёта рациона, КБЖУ, акций, холодильника, кастомных блюд и экспорта
window.RationEngine = (() => {
  const DAYS = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
  const DAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const MEAL_LABELS = {
    breakfast: 'Завтрак',
    second_breakfast: '2-й завтрак',
    lunch: 'Обед',
    lunch_2: 'Второй обед',
    afternoon_snack: 'Полдник',
    snack: 'Перекус',
    dinner: 'Ужин',
  };

  const SLOT_POOL_MAP = {
    breakfast: 'breakfast',
    second_breakfast: 'snack',
    lunch: 'lunch',
    lunch_2: 'lunch',
    afternoon_snack: 'snack',
    snack: 'snack',
    dinner: 'dinner',
  };

  function getSlotPoolKey(mealKey) {
    if (SLOT_POOL_MAP[mealKey]) return SLOT_POOL_MAP[mealKey];
    if (String(mealKey || '').startsWith('extra_')) return 'lunch';
    return 'lunch';
  }

  function getMealLabel(mealKey) {
    if (MEAL_LABELS[mealKey]) return MEAL_LABELS[mealKey];
    if (String(mealKey || '').startsWith('extra_')) return 'Доп. приём';
    return String(mealKey || '');
  }

  const PERIOD_OPTIONS = [
    { days: 7, label: '1 неделя', short: '7 дн.', genitive: 'неделю' },
    { days: 30, label: 'Месяц', short: '30 дн.', genitive: 'месяц' },
  ];

  function pluralDays(n) {
    const abs = Math.abs(Math.round(n)) % 100;
    const last = abs % 10;
    if (abs >= 11 && abs <= 19) return 'дней';
    if (last === 1) return 'день';
    if (last >= 2 && last <= 4) return 'дня';
    return 'дней';
  }

  function getPeriodMeta(days) {
    const d = Math.max(1, Math.min(90, Math.round(Number(days) || 7)));
    const preset = PERIOD_OPTIONS.find(p => p.days === d);
    if (preset) return preset;
    return {
      days: d,
      label: `${d} ${pluralDays(d)}`,
      short: `${d} дн.`,
      genitive: `${d} ${pluralDays(d)}`,
      isCustom: true,
    };
  }

  let activeCountry = 'ru';

  function getStore(storeId) {
    const st = window.STORES_DATA.find(s => s.id === storeId) || window.STORES_DATA[0];
    if (st && st.country) activeCountry = st.country;
    return st;
  }

  function getCountryMeta(countryId) {
    return (window.COUNTRIES && window.COUNTRIES[countryId]) || { id: 'ru', name: 'Россия', flag: '🇷🇺', currency: '₽', priceScale: 1.0, defaultWeeklyBudget: 6000 };
  }

  function getStorePriceFactor(store) {
    const cMeta = getCountryMeta(store?.country || 'ru');
    return (store?.multiplier || 1.0) * cMeta.priceScale;
  }

  function getStoreCategoryMultiplier(store, cat) {
    if (!store || !cat || !window.STORE_CAT_MULTIPLIERS) return 1.0;
    const cfg = window.STORE_CAT_MULTIPLIERS;
    const byId = cfg.byStoreId && cfg.byStoreId[store.id];
    if (byId && byId[cat] != null) return Number(byId[cat]) || 1.0;
    const tier = String(store.tier || '').toLowerCase();
    if (tier && Array.isArray(cfg.byTierKeyword)) {
      for (const rule of cfg.byTierKeyword) {
        if (tier.includes(rule.match) && rule.map && rule.map[cat] != null) {
          return Number(rule.map[cat]) || 1.0;
        }
      }
    }
    return 1.0;
  }

  function getStoreCategoryFactor(store, cat) {
    return getStorePriceFactor(store) * getStoreCategoryMultiplier(store, cat);
  }

  // Региональные ценовые поправки для Сербии и Черногории
  function getIngredientCountryFactor(ingId, country = 'ru') {
    if (country === 'rs') {
      if (['chicken_breast', 'chicken_thigh', 'chicken_drumstick', 'chicken_liver', 'turkey_fillet', 'beef', 'beef_mince', 'pork_mince', 'chicken_mince', 'pork_loin', 'pork_neck', 'ham', 'sausages'].includes(ingId)) return 1.42;
      if (['buckwheat', 'pearl_barley', 'millet'].includes(ingId)) return 2.3;
      return 1.0;
    }
    if (country === 'me') {
      if (['chicken_breast', 'chicken_thigh', 'chicken_drumstick', 'chicken_liver', 'turkey_fillet', 'beef', 'beef_mince', 'pork_mince', 'chicken_mince', 'pork_loin', 'pork_neck', 'ham', 'sausages'].includes(ingId)) return 1.25;
      if (ingId === 'eggs') return 1.65;
      if (['buckwheat', 'pearl_barley', 'millet'].includes(ingId)) return 2.6;
      if (['cheese', 'cheese_light', 'feta', 'mozzarella', 'parmesan'].includes(ingId)) return 0.78;
      if (['potato', 'carrot', 'onion', 'cabbage', 'beet', 'pumpkin'].includes(ingId)) return 1.35;
      return 1.0;
    }
    return 1.0;
  }

  // Кулинарные эквиваленты домашних продуктов (если дома лежит аналог - рецепты с парой тоже приоритизируются и засчитываются в корзине)
  const FRIDGE_EQUIVALENTS = {
    sunflower_oil: ['olive_oil'],
    tomato_paste_conc: ['tomato_paste'],
    pork_neck: ['pork_loin'],
    pork_mince: ['beef_mince', 'chicken_mince'],
    chicken_drumstick: ['chicken_thigh'],
    cod: ['pollock'],
    herring: ['mackerel'],
    ham: ['turkey_fillet'],
    sausages: ['ham'],
    cauliflower: ['broccoli'],
    chinese_cabbage: ['cabbage'],
    pumpkin: ['sweet_potato'],
    radish: ['cucumber'],
    pear: ['apple'],
    kiwi: ['orange'],
    ryazhenka: ['kefir'],
    parmesan: ['cheese'],
    couscous: ['bulgur'],
    pearl_barley: ['bulgur', 'buckwheat'],
    dry_peas: ['lentils'],
    green_peas: ['corn_can'],
    rye_bread: ['bread'],
    tortilla: ['lavash'],
  };

  function expandFridgeIds(ids = []) {
    const out = new Set(ids || []);
    for (const id of (ids || [])) {
      const eqs = FRIDGE_EQUIVALENTS[id];
      if (eqs) eqs.forEach(e => out.add(e));
    }
    return out;
  }

  // Сроки свежести скоропортящихся продуктов (в днях) для приоритета в ближайшие дни меню
  const PERISHABLE_SHELF_DAYS = {
    // Мясо, птица, фарш, свежая рыба (1–2 дня)
    chicken_breast: 2, chicken_thigh: 2, chicken_drumstick: 2, chicken_liver: 2,
    turkey_fillet: 2, beef: 2, beef_mince: 2, chicken_mince: 2,
    pork_loin: 2, pork_neck: 2, pork_mince: 2,
    salmon: 2, cod: 2, herring: 2,
    // Зелень, шпинат, грибы (1–2 дня)
    greens: 2, spinach: 2, mushrooms: 2,
    // Молочка и мягкие сыры (3 дня)
    cottage_cheese: 3, cottage_cheese_05: 3, cottage_cheese_9: 3,
    milk: 3, milk_05: 3, kefir: 3, ryazhenka: 3,
    greek_yogurt: 3, greek_yogurt_2: 3, sour_cream: 3, sour_cream_10: 3,
    cream: 3, mozzarella: 3, cream_cheese: 3, feta: 3, tofu: 3,
    // Хлеб и свежая выпечка (3 дня)
    bread: 3, rye_bread: 3, lavash: 3, tortilla: 3,
    // Свежие мягкие овощи, фрукты и мясная гастрономия (3–4 дня)
    avocado: 3, radish: 3, banana: 3,
    tomato: 4, cucumber: 4, chinese_cabbage: 4, bell_pepper: 4,
    zucchini: 4, eggplant: 4, broccoli: 4, cauliflower: 4, celery: 4,
    pear: 4, kiwi: 4, ham: 4, sausages: 4,
  };

  const FREEZABLE_MEAT_FISH_IDS = new Set([
    'chicken_breast', 'chicken_thigh', 'chicken_drumstick', 'chicken_liver',
    'turkey_fillet', 'beef', 'beef_mince', 'chicken_mince',
    'pork_loin', 'pork_neck', 'pork_mince',
    'salmon', 'pollock', 'shrimp', 'mackerel', 'cod', 'herring',
  ]);

  const DEFAULT_FROZEN_IDS = new Set(['pollock', 'shrimp', 'mackerel']);

  const FREEZABLE_IDS = new Set([
    ...FREEZABLE_MEAT_FISH_IDS,
    'bread', 'rye_bread', 'lavash', 'tortilla',
  ]);

  const FRESHNESS_META = {
    urgent: { level: 'urgent', daysLabel: '1–2 дн.', shortLabel: 'Охлажд.', rank: 0 },
    soon: { level: 'soon', daysLabel: '3–4 дн.', shortLabel: 'Скоро', rank: 1 },
    fresh: { level: 'fresh', daysLabel: '5+ дн.', shortLabel: 'Свежее', rank: 2 },
    frozen: { level: 'frozen', daysLabel: 'Морозилка', shortLabel: '❄️ Морозилка', rank: 3 },
  };

  function getIngredientShelfInfo(ingId) {
    const freezable = FREEZABLE_IDS.has(ingId);
    const isMeatFish = FREEZABLE_MEAT_FISH_IDS.has(ingId);
    if (DEFAULT_FROZEN_IDS.has(ingId)) {
      return { perishable: false, freezable: true, isMeatFish: true, defaultDays: 30, defaultLevel: 'frozen' };
    }
    const days = PERISHABLE_SHELF_DAYS[ingId];
    if (!days) {
      return { perishable: false, freezable, isMeatFish, defaultDays: 14, defaultLevel: 'fresh' };
    }
    return {
      perishable: true,
      freezable,
      isMeatFish,
      defaultDays: days,
      defaultLevel: days <= 2 ? 'urgent' : 'soon',
    };
  }

  function getFridgeItemFreshness(ingId, freshnessMap = null) {
    const shelf = getIngredientShelfInfo(ingId);
    const manual = freshnessMap && typeof freshnessMap === 'object' ? freshnessMap[ingId] : null;
    const validManual = (manual === 'urgent' || manual === 'soon' || manual === 'fresh' || (manual === 'frozen' && shelf.freezable))
      ? manual
      : null;
    const level = validManual || shelf.defaultLevel;
    const baseMeta = FRESHNESS_META[level];
    const shortLabel = (level === 'urgent' && !shelf.isMeatFish) ? 'Срочно' : baseMeta.shortLabel;
    return {
      ...baseMeta,
      shortLabel,
      isPerishable: shelf.perishable,
      freezable: shelf.freezable,
      isMeatFish: shelf.isMeatFish,
      isManual: Boolean(validManual),
      defaultDays: shelf.defaultDays,
    };
  }

  function cycleFridgeFreshnessLevel(currentLevel, ingId = null) {
    const shelf = ingId ? getIngredientShelfInfo(ingId) : null;
    if (shelf && shelf.freezable) {
      if (shelf.defaultDays <= 2) {
        if (currentLevel === 'urgent') return 'frozen';
        if (currentLevel === 'frozen') return 'soon';
        return 'urgent';
      }
      if (currentLevel === 'soon') return 'frozen';
      if (currentLevel === 'frozen') return 'urgent';
      return 'soon';
    }
    if (currentLevel === 'urgent') return 'soon';
    if (currentLevel === 'soon') return 'fresh';
    return 'urgent';
  }

  function buildFridgeFreshnessSets(profile) {
    const map = profile?.fridgeFreshness || {};
    const allIds = new Set([
      ...(profile?.fridgeIds || []),
      ...Object.keys(profile?.carryoverStock || {}).filter(k => (profile.carryoverStock[k] || 0) > 0),
    ]);
    const urgentIds = [];
    const soonIds = [];
    const frozenIds = [];
    for (const id of allIds) {
      const info = getFridgeItemFreshness(id, map);
      if (info.level === 'urgent') urgentIds.push(id);
      else if (info.level === 'soon') soonIds.push(id);
      else if (info.level === 'frozen') frozenIds.push(id);
    }
    const urgentSet = expandFridgeIds(urgentIds);
    const soonSet = expandFridgeIds(soonIds);
    const frozenSet = expandFridgeIds(frozenIds);
    urgentSet.forEach(id => { soonSet.delete(id); frozenSet.delete(id); });
    soonSet.forEach(id => frozenSet.delete(id));
    return { urgentSet, soonSet, frozenSet };
  }

  function roundMoneyVal(val, countryId = 'ru') {
    const meta = getCountryMeta(countryId);
    if (meta.priceScale < 0.1) {
      return Math.round((Number(val) || 0) * 10) / 10;
    }
    return Math.round(Number(val) || 0);
  }

  function getMainProtein(recipe) {
    if (!recipe || !recipe.ingredients) return null;
    const proteinIds = ['tuna_can', 'salmon', 'pollock', 'cod', 'herring', 'mackerel', 'shrimp', 'chicken_breast', 'chicken_thigh', 'chicken_drumstick', 'chicken_liver', 'turkey_fillet', 'beef', 'beef_mince', 'pork_mince', 'chicken_mince', 'pork_loin', 'pork_neck', 'ham', 'sausages', 'tofu', 'cottage_cheese', 'cottage_cheese_05', 'cottage_cheese_9'];
    for (const pid of proteinIds) {
      if (recipe.ingredients.some(i => i.id === pid)) return pid;
    }
    return null;
  }

  function formatMoney(val, countryOrStore = 'ru') {
    const cid = typeof countryOrStore === 'string'
      ? (window.COUNTRIES && window.COUNTRIES[countryOrStore] ? countryOrStore : 'ru')
      : (countryOrStore?.country || 'ru');
    const meta = getCountryMeta(cid);
    const num = Number(val) || 0;
    const abs = Math.abs(num);
    const useDecimals = meta.priceScale < 0.1 && abs < 25 && Math.abs(abs - Math.round(abs)) >= 0.05;
    const formatted = useDecimals
      ? abs.toFixed(2)
      : Math.round(abs).toLocaleString(meta.prefix ? 'en-US' : 'ru-RU');
    if (meta.prefix) {
      return `${num < 0 ? '−' : ''}${meta.currency}${formatted}`;
    }
    return `${num < 0 ? '−' : ''}${formatted} ${meta.currency}`;
  }

  let _recipeMap = null;
  let _recipeMapLen = -1;
  function getRecipeByIdMap() {
    const db = window.RECIPES_DB || [];
    if (!_recipeMap || _recipeMapLen !== db.length) {
      _recipeMap = new Map();
      for (const r of db) {
        if (r && r.id) _recipeMap.set(r.id, r);
      }
      _recipeMapLen = db.length;
    }
    return _recipeMap;
  }

  function findRecipe(recipeId, customRecipes = []) {
    if (!recipeId) return null;
    const hit = getRecipeByIdMap().get(recipeId);
    if (hit) return hit;
    return (customRecipes || []).find(r => r.id === recipeId) || null;
  }

  // ===== 1. СКИДКИ ПО МАГАЗИНУ (симуляция отключена - считаем честные регулярные цены полки) =====
  function getStorePromos() {
    return {};
  }

  function getIngredientUnitPrice(ingId, storeMultiplier, promos = null, priceOverrides = null, country = null) {
    const db = window.INGREDIENTS_DB[ingId];
    if (!db) return { price: 0, oldPrice: 0, discountPct: 0 };

    const cFactor = getIngredientCountryFactor(ingId, country || activeCountry);
    const curMonth = new Date().getMonth();
    const isWinter = curMonth === 11 || curMonth <= 2;
    const seasonalMult = (isWinter && (ingId === 'cucumber' || ingId === 'tomato')) ? 1.35 : 1.0;
    const base = (db.pricePerUnit != null ? db.pricePerUnit : db.pricePer100) * cFactor * seasonalMult;
    const regular = base * storeMultiplier;
    const discountPct = promos && promos[ingId] ? promos[ingId] : 0;
    let finalPrice = discountPct > 0 ? regular * (1 - discountPct / 100) : regular;

    if (priceOverrides && priceOverrides[ingId] != null) {
      finalPrice = Number(priceOverrides[ingId]);
    }

    return {
      price: finalPrice,
      oldPrice: regular,
      discountPct: priceOverrides && priceOverrides[ingId] != null ? 0 : discountPct,
    };
  }

  function calcIngMacros(ingId, qty) {
    const db = window.INGREDIENTS_DB[ingId];
    if (!db || !qty || qty <= 0) return { kcal: 0, p: 0, f: 0, c: 0 };
    const mult = db.unit === 'шт' ? qty : (qty / 100);
    return {
      kcal: (db.kcal || 0) * mult,
      p: (db.p || 0) * mult,
      f: (db.f || 0) * mult,
      c: (db.c || 0) * mult,
    };
  }

  // Умная мягкая адаптация «не люблю»: добавки просто убираем из рецепта/корзины, а основы при нехватке блюд мягко заменяем
  const OMITTABLE_DISLIKES = {
    onion: { ingId: 'onion', note: 'без лука' },
    garlic: { ingId: 'garlic', note: 'без чеснока' },
    olives: { ingId: 'olives', note: 'без оливок' },
    cilantro: { ingId: null, note: 'без кинзы' },
    spicy: { ingId: null, note: 'без острого' },
    sugar: { ingId: 'honey', note: 'без мёда/сахара', maxQty: 15 },
    caffeine: { ingId: null, note: 'без кофеина' },
  };

  const SOFT_SWAP_DISLIKES = {
    mushrooms: { ingIds: ['mushrooms'], to: 'zucchini', note: 'грибы → кабачок', titleBan: ['гриб', 'шампиньон'] },
    eggplant: { ingIds: ['eggplant'], to: 'zucchini', note: 'баклажан → кабачок', titleBan: ['баклажан'] },
    pork: { ingIds: ['pork_loin', 'pork_neck', 'pork_mince'], to: 'turkey_fillet', note: 'свинина → индейка', titleBan: ['свин'] },
  };

  function calcIngMacrosWithCustom(ingObj, qty) {
    if (!ingObj || !qty || qty <= 0) return { kcal: 0, p: 0, f: 0, c: 0 };
    if (window.INGREDIENTS_DB[ingObj.id]) {
      return calcIngMacros(ingObj.id, qty);
    }
    const mult = ingObj.customUnit === 'шт' ? qty : (qty / 100);
    return {
      kcal: (Number(ingObj.customKcal) || 0) * mult,
      p: (Number(ingObj.customP) || 0) * mult,
      f: (Number(ingObj.customF) || 0) * mult,
      c: (Number(ingObj.customC) || 0) * mult,
    };
  }

  function resolveRecipe(recipe, recipeEdits = null, profileDislikes = null) {
    if (!recipe) return recipe;
    const edits = (recipeEdits && recipeEdits[recipe.id]) ? recipeEdits[recipe.id] : null;
    const dislikeSet = new Set(Array.isArray(profileDislikes) ? profileDislikes : []);
    const hasEdits = edits && Object.keys(edits).length > 0;

    if (!hasEdits && dislikeSet.size === 0) return recipe;

    let dKcal = 0, dP = 0, dF = 0, dC = 0;
    const newIngredients = [];
    const autoAdaptedNotes = [];
    let changed = false;

    recipe.ingredients.forEach((orig, idx) => {
      const ed = edits && edits[idx];
      if (ed) {
        changed = true;
        const newId = ed.id || orig.id;
        const newQty = ed.qty != null ? Math.max(0, Number(ed.qty)) : orig.qty;
        const isSameId = newId === orig.id;
        const mOrig = calcIngMacrosWithCustom(orig, orig.qty);
        const mNew = isSameId ? calcIngMacrosWithCustom(orig, newQty) : calcIngMacros(newId, newQty);
        dKcal += (mNew.kcal - mOrig.kcal);
        dP += (mNew.p - mOrig.p);
        dF += (mNew.f - mOrig.f);
        dC += (mNew.c - mOrig.c);
        newIngredients.push(isSameId
          ? { ...orig, id: newId, qty: newQty, origId: orig.id, origQty: orig.qty }
          : { id: newId, qty: newQty, origId: orig.id, origQty: orig.qty });
        return;
      }

      // Проверяем мягкое исключение (лук, чеснок, оливки, немного мёда)
      let omitted = false;
      for (const [dKey, rule] of Object.entries(OMITTABLE_DISLIKES)) {
        if (!dislikeSet.has(dKey) || !rule.ingId || orig.id !== rule.ingId) continue;
        if (rule.maxQty != null && orig.qty > rule.maxQty) continue;
        const mOrig = calcIngMacros(orig.id, orig.qty);
        dKcal -= mOrig.kcal;
        dP -= mOrig.p;
        dF -= mOrig.f;
        dC -= mOrig.c;
        if (!autoAdaptedNotes.includes(rule.note)) autoAdaptedNotes.push(rule.note);
        changed = true;
        omitted = true;
        break;
      }
      if (omitted) return;

      // Проверяем мягкую замену (грибы -> кабачок, баклажан -> кабачок, свинина -> индейка)
      let swapped = false;
      for (const [dKey, rule] of Object.entries(SOFT_SWAP_DISLIKES)) {
        if (!dislikeSet.has(dKey) || !rule.ingIds.includes(orig.id)) continue;
        const mOrig = calcIngMacros(orig.id, orig.qty);
        const mNew = calcIngMacros(rule.to, orig.qty);
        dKcal += (mNew.kcal - mOrig.kcal);
        dP += (mNew.p - mOrig.p);
        dF += (mNew.f - mOrig.f);
        dC += (mNew.c - mOrig.c);
        if (!autoAdaptedNotes.includes(rule.note)) autoAdaptedNotes.push(rule.note);
        newIngredients.push({ id: rule.to, qty: orig.qty, origId: orig.id, origQty: orig.qty, autoSwapped: true });
        changed = true;
        swapped = true;
        break;
      }
      if (!swapped) newIngredients.push(orig);
    });

    if (!changed) return recipe;

    return {
      ...recipe,
      kcal: Math.max(10, Math.round(recipe.kcal + dKcal)),
      p: Math.max(0, Math.round(recipe.p + dP)),
      f: Math.max(0, Math.round(recipe.f + dF)),
      c: Math.max(0, Math.round(recipe.c + dC)),
      per100: hasEdits ? null : recipe.per100,
      ingredients: newIngredients,
      isEdited: Boolean(hasEdits),
      autoAdaptedNotes,
    };
  }

  function getSwapOptions(ingId, qty) {
    const ids = (window.INGREDIENT_SWAPS && window.INGREDIENT_SWAPS[ingId]) || [];
    const baseM = calcIngMacros(ingId, qty);
    return ids
      .filter(id => window.INGREDIENTS_DB[id])
      .map(id => {
        const db = window.INGREDIENTS_DB[id];
        const m = calcIngMacros(id, qty);
        return {
          id,
          name: db.name,
          dKcal: Math.round(m.kcal - baseM.kcal),
          dP: Math.round(m.p - baseM.p),
          dF: Math.round(m.f - baseM.f),
          dC: Math.round(m.c - baseM.c),
        };
      });
  }

  const STARCHY_VEG_IDS = new Set(['potato', 'sweet_potato']);
  const PLANT_GROUP_IDS = new Set([
    'oats', 'buckwheat', 'rice', 'quinoa', 'bulgur', 'lentils', 'chickpeas',
    'beans', 'green_peas', 'dry_peas', 'couscous', 'pearl_barley', 'millet',
    'nuts', 'peanut_butter', 'seeds', 'sesame', 'olives', 'corn_can', 'tofu', 'dark_choc',
  ]);

  function isFishRecipe(recipe) {
    return Boolean(recipe && getRecipeTasteCategories(recipe).includes('fish'));
  }

  function hasNonStarchyVeg(recipe) {
    if (!recipe || !Array.isArray(recipe.ingredients)) return false;
    return recipe.ingredients.some(ing => {
      if (!ing.qty || ing.qty <= 0 || STARCHY_VEG_IDS.has(ing.id)) return false;
      const db = window.INGREDIENTS_DB[ing.id];
      return Boolean(db && db.cat === 'Овощи и фрукты');
    });
  }

  function getDinnerSatietyBonus(recipe, profile) {
    if (!recipe) return 0;
    const kcal = Math.max(1, Number(recipe.kcal) || 0);
    const p = Number(recipe.p) || 0;
    const c = Number(recipe.c) || 0;
    const pShare = (p * 4) / kcal;
    if ((p >= 22 || pShare >= 0.24) && hasNonStarchyVeg(recipe)) return 10;
    if (c > 60 && p < 16 && profile?.goal !== 'gain') return -8;
    return 0;
  }

  /**
   * Подбирает ПП-замены ингредиентов из INGREDIENT_SWAPS для снижения калорийности/жирности
   * без потери белка и с учётом стоп-листа пользователя.
   */
  function getLightenRecipeEdits(recipe, dislikes = [], allergies = []) {
    if (!recipe || !Array.isArray(recipe.ingredients)) {
      return { edits: {}, changes: [], totalDKcal: 0, totalDF: 0, totalDP: 0 };
    }
    const dislikeSet = new Set(dislikes || []);
    const allergySet = new Set(allergies || []);
    const isBlockedIng = (ingId) => {
      if (dislikeSet.has(ingId) || allergySet.has(ingId)) return true;
      const mapped = INGREDIENT_ALLERGEN_MAP[ingId] || [];
      return mapped.some(a => allergySet.has(a) || dislikeSet.has(a));
    };
    const edits = {};
    const changes = [];
    let totalDKcal = 0;
    let totalDF = 0;
    let totalDP = 0;

    recipe.ingredients.forEach((ing, idx) => {
      if (!ing || !ing.id || !ing.qty || ing.qty <= 0) return;
      const srcDb = window.INGREDIENTS_DB[ing.id];
      if (!srcDb) return;
      const options = getSwapOptions(ing.id, ing.qty);
      if (!options.length) return;

      // Ищем замену, которая заметно снижает ккал или жирность без просадки по белку
      const best = options
        .filter(opt => !isBlockedIng(opt.id))
        .filter(opt => opt.dKcal <= -5 || (opt.dF <= -2 && opt.dP >= 0))
        .sort((a, b) => (a.dKcal - b.dKcal) || (a.dF - b.dF))[0];

      if (!best) return;
      edits[idx] = { id: best.id, qty: ing.qty };
      changes.push({
        idx,
        fromId: ing.id,
        fromName: srcDb.name,
        toId: best.id,
        toName: best.name,
        dKcal: best.dKcal,
        dP: best.dP,
        dF: best.dF,
      });
      totalDKcal += best.dKcal;
      totalDF += best.dF;
      totalDP += best.dP;
    });

    return { edits, changes, totalDKcal, totalDF, totalDP };
  }

  /**
   * Считает показатели доказательного ПП для плана:
   * - овощи и фрукты г/день (норма ВОЗ/Минздрава >= 400 г, без картофеля)
   * - частота рыбы и морепродуктов (норма >= 2 раза/неделю)
   * - разнообразие уникальных растительных продуктов за период
   */
  function calcPlanNutritionQuality(plan, profile, { customRecipes = [], recipeEdits = null } = {}) {
    const days = Array.isArray(plan?.days) ? plan.days : [];
    const dayCount = Math.max(1, days.length);
    let totalVegFruitG = 0;
    let fishCount = 0;
    const uniquePlantIds = new Set();

    for (const day of days) {
      if (!day || !day.meals) continue;
      for (const entry of Object.values(day.meals)) {
        if (!entry || entry.skipped) continue;
        const raw = findRecipe(entry.recipeId, customRecipes);
        if (!raw) continue;
        const recipe = resolveRecipe(raw, recipeEdits, profile?.dislikes);
        const scale = Number(entry.calScale) || 1;
        if (isFishRecipe(recipe)) fishCount += 1;

        for (const ing of (recipe.ingredients || [])) {
          if (!ing.qty || ing.qty <= 0) continue;
          const db = window.INGREDIENTS_DB[ing.id];
          if (!db) continue;

          const isVegFruit = db.cat === 'Овощи и фрукты';
          if (isVegFruit && !STARCHY_VEG_IDS.has(ing.id)) {
            const grams = db.unit === 'шт' ? ing.qty * 100 * scale : ing.qty * scale;
            totalVegFruitG += grams;
          }
          if (isVegFruit || PLANT_GROUP_IDS.has(ing.id)) {
            uniquePlantIds.add(ing.id);
          }
        }
      }
    }

    const noFishAllowed = profile?.diet === 'vegetarian' || profile?.diet === 'vegan' || (profile?.allergies || []).includes('fish');
    const fishTarget = noFishAllowed ? 0 : Math.max(1, Math.round((dayCount / 7) * 2));

    return {
      avgVegFruitG: Math.round(totalVegFruitG / dayCount),
      vegTargetG: 400,
      fishCount,
      fishTarget,
      plantDiversityCount: uniquePlantIds.size,
      plantDiversityTarget: 25,
    };
  }

  // Расчёт дневной нормы КБЖУ для одного человека по Миффлину - Сан-Жеора
  function calcPersonTargets(person) {
    if (person.macroMode === 'custom') {
      const p = Math.max(40, Math.min(350, Number(person.customP) || 140));
      const f = Math.max(25, Math.min(200, Number(person.customF) || 65));
      const c = Math.max(30, Math.min(550, Number(person.customC) || 190));
      const kcal = Math.round(p * 4 + f * 9 + c * 4);
      return { kcal, p, f, c, isCustom: true };
    }

    const isMale = person.gender === 'male' || person.gender === 'm';
    const age = Math.max(10, Math.min(120, Number(person.age) || 28));
    const weight = Math.max(25, Math.min(300, Number(person.weight) || (isMale ? 78 : 62)));
    const height = Math.max(100, Math.min(250, Number(person.height) || (isMale ? 178 : 165)));
    const activity = Math.max(1.0, Math.min(2.5, Number(person.activity) || 1.375));

    const bmr = isMale
      ? 10 * weight + 6.25 * height - 5 * age + 5
      : 10 * weight + 6.25 * height - 5 * age - 161;

    let tdee = Math.round(bmr * activity);
    if (person.goal === 'lose') tdee = Math.round(tdee * 0.84);
    if (person.goal === 'gain') tdee = Math.round(tdee * 1.14);
    tdee = Math.max(1200, Math.min(3800, tdee));

    let pRatio = 0.28, fRatio = 0.28, cRatio = 0.44;
    if (person.goal === 'lose') { pRatio = 0.32; fRatio = 0.28; cRatio = 0.40; }
    if (person.goal === 'gain') { pRatio = 0.28; fRatio = 0.24; cRatio = 0.48; }

    return {
      kcal: tdee,
      p: Math.round((tdee * pRatio) / 4),
      f: Math.round((tdee * fRatio) / 9),
      c: Math.round((tdee * cRatio) / 4),
      isCustom: false,
    };
  }

  // Расчёт дневной нормы КБЖУ (авто по Миффлину или ручной ввод для 1 или нескольких людей)
  function calcDailyTargets(profile) {
    const adults = Math.max(1, Number(profile.adults) || 1);
    if (adults > 1 && Array.isArray(profile.members) && profile.members.length >= adults) {
      const perPerson = profile.members.slice(0, adults).map((m, idx) => {
        const t = calcPersonTargets(m);
        return {
          index: idx,
          name: (m.name && m.name.trim()) ? m.name.trim() : `Человек ${idx + 1}`,
          gender: m.gender,
          goal: m.goal,
          ...t,
        };
      });
      const primary = perPerson[0];
      const familyTotal = perPerson.reduce((acc, m) => ({
        kcal: acc.kcal + m.kcal,
        p: acc.p + m.p,
        f: acc.f + m.f,
        c: acc.c + m.c,
      }), { kcal: 0, p: 0, f: 0, c: 0 });
      const totalK = Math.max(1, familyTotal.kcal);
      perPerson.forEach(m => {
        m.sharePct = Math.round((m.kcal / totalK) * 100);
        m.relToPrimary = Number((m.kcal / Math.max(1, primary.kcal)).toFixed(2));
      });
      const anyCustom = perPerson.some(m => m.isCustom) || profile.macroMode === 'custom';
      return {
        kcal: primary.kcal,
        p: primary.p,
        f: primary.f,
        c: primary.c,
        isCustom: anyCustom,
        members: perPerson,
        familyTotal,
      };
    }

    const single = calcPersonTargets(profile);
    return { ...single, members: null, familyTotal: null };
  }

  // Стоимость 1 базовой взрослой порции рецепта
  function calcRecipeBaseCost(recipe, storeMultiplier = 1.0, promos = null, excludeIds = null, country = null) {
    const cid = country || activeCountry || 'ru';
    let total = 0;
    for (const item of recipe.ingredients) {
      if (!item.qty || item.qty <= 0) continue;
      if (excludeIds && excludeIds.has(item.id)) continue;
      const db = window.INGREDIENTS_DB[item.id];
      if (!db) continue;
      const { price } = getIngredientUnitPrice(item.id, storeMultiplier, promos, null, cid);
      if (db.pricePerUnit != null) {
        total += item.qty * price;
      } else {
        total += (item.qty / 100) * price;
      }
    }
    return roundMoneyVal(total, cid);
  }

  function getPortionFactor(mealKey, profile) {
    const adults = Math.max(1, Number(profile.adults) || 1);
    const kids = profile.hasKids ? Math.max(1, Number(profile.kidsCount) || 1) : 0;
    const isFamilyTotal = adults > 1 || kids > 0;
    const poolKey = getSlotPoolKey(mealKey);
    const isShared = isFamilyTotal && profile.familyMeals && (profile.familyMeals[mealKey] ?? profile.familyMeals[poolKey]);
    if (isShared) {
      if (adults > 1 && Array.isArray(profile.members) && profile.members.length >= adults) {
        const targets = calcDailyTargets(profile);
        if (targets.familyTotal && targets.kcal > 0) {
          const adultsRatio = targets.familyTotal.kcal / targets.kcal;
          return Number((adultsRatio + kids * 0.6).toFixed(2));
        }
      }
      return Number((adults + kids * 0.6).toFixed(2));
    }
    return 1;
  }

  function getCalorieScale(profile, targets) {
    const activeMeals = Object.entries(profile.myMeals || {}).filter(([, v]) => v).map(([k]) => k);
    let baseDaily = 0;
    if (activeMeals.includes('breakfast')) baseDaily += 400;
    if (activeMeals.includes('second_breakfast')) baseDaily += 210;
    if (activeMeals.includes('lunch')) baseDaily += 540;
    if (activeMeals.includes('lunch_2')) baseDaily += 500;
    if (activeMeals.includes('afternoon_snack')) baseDaily += 210;
    if (activeMeals.includes('snack')) baseDaily += 210;
    if (activeMeals.includes('dinner')) baseDaily += 410;
    if (baseDaily === 0) return 1;
    const raw = targets.kcal / baseDaily;
    return Number(Math.max(0.85, Math.min(1.35, raw)).toFixed(2));
  }

  function isBlockedByDislike(recipe, d, allowSoftSwap = false) {
    // Добавки (лук, чеснок, оливки, кинза, острое) не вырезают рецепт - они автоматически убираются при готовке
    if (d === 'onion' || d === 'garlic' || d === 'olives' || d === 'cilantro' || d === 'spicy' || d === 'caffeine') {
      return false;
    }
    if (d === 'sugar') {
      return recipe.ingredients.some(i => i.id === 'dark_choc' || (i.id === 'honey' && i.qty > 15));
    }
    if (!recipe.dislikes.includes(d)) return false;
    if (allowSoftSwap && SOFT_SWAP_DISLIKES[d]) {
      const lowName = (recipe.name || '').toLowerCase();
      const isMainHero = SOFT_SWAP_DISLIKES[d].titleBan.some(w => lowName.includes(w));
      if (!isMainHero) return false;
    }
    return true;
  }

  // Единая карта «ингредиент → аллергены» (гарантирует 100% фильтрацию, даже если в рецепте забыли тег)
  const INGREDIENT_ALLERGEN_MAP = {
    cottage_cheese: ['lactose'], cottage_cheese_05: ['lactose'], cottage_cheese_9: ['lactose'],
    milk: ['lactose'], milk_05: ['lactose'], greek_yogurt: ['lactose'], greek_yogurt_2: ['lactose'],
    kefir: ['lactose'], sour_cream: ['lactose'], sour_cream_10: ['lactose'],
    cheese: ['lactose'], cheese_light: ['lactose'], feta: ['lactose'], mozzarella: ['lactose'],
    butter: ['lactose'], cream: ['lactose'], cream_cheese: ['lactose'], ryazhenka: ['lactose'], parmesan: ['lactose'],
    oats: ['gluten'], bulgur: ['gluten'], pasta: ['gluten'], flour: ['gluten'],
    bread: ['gluten'], lavash: ['gluten'], crispbread: ['gluten'], couscous: ['gluten'],
    pearl_barley: ['gluten'], rye_bread: ['gluten'], tortilla: ['gluten'], plant_milk: ['gluten'],
    soy_sauce: ['soy', 'gluten'], tofu: ['soy'],
    eggs: ['eggs'],
    salmon: ['fish'], pollock: ['fish'], tuna_can: ['fish'], mackerel: ['fish'], cod: ['fish'], herring: ['fish'],
    shrimp: ['seafood'],
    nuts: ['nuts'],
    peanut_butter: ['peanut'],
    sesame: ['sesame'],
    honey: ['honey'],
    orange: ['citrus'], lemon: ['citrus'],
    mustard: ['mustard'],
    celery: ['celery'],
    seeds: ['seeds'], chia: ['seeds'],
  };

  const NUT_TEXT_RX = /кедров|грецк\w*\s+орех|миндал|кешью|фундук|фисташ|пекан|песто|орешк/i;

  function getEffectiveAllergens(r) {
    const out = new Set(Array.isArray(r?.allergens) ? r.allergens : []);
    for (const ing of (r?.ingredients || [])) {
      const mapped = INGREDIENT_ALLERGEN_MAP[ing.id];
      if (mapped) mapped.forEach(a => out.add(a));
    }
    if (!out.has('nuts') && r?.name && NUT_TEXT_RX.test(r.name)) out.add('nuts');
    return out;
  }

  function hasAllergenConflict(r, allergies) {
    if (!Array.isArray(allergies) || allergies.length === 0) return false;
    const eff = getEffectiveAllergens(r);
    for (const a of allergies) {
      if (eff.has(a)) return true;
    }
    return false;
  }

  function getSelectedAppliancesSet(profile) {
    const selectedAppliances = new Set(profile?.appliances || ['stove']);
    selectedAppliances.add('none');
    return selectedAppliances;
  }

  function hasRequiredAppliances(r, selectedAppliances) {
    const apps = r?.appliances;
    if (Array.isArray(apps) && apps.length > 0) {
      if (!apps.some(app => selectedAppliances.has(app))) return false;
    }
    const req = r?.requiredAppliances;
    if (Array.isArray(req) && req.length > 0) {
      if (!req.every(app => selectedAppliances.has(app))) return false;
    }
    return true;
  }

  function normalizeStopText(str) {
    return String(str || '').toLowerCase().replace(/ё/g, 'е');
  }

  function stemRuStopWord(word) {
    if (word.length < 5) return word;
    return word.replace(/(ами|ями|ого|его|ому|ему|ыми|ими|ая|яя|ое|ее|ые|ие|ой|ей|ий|ый|ом|ем|ам|ям|ах|ях|ов|ев|у|ю|а|я|о|е|ы|и|ь)$/, '');
  }

  function tokensMatchStopWord(tokens, sw) {
    const stem = stemRuStopWord(sw);
    return tokens.some(t => t.startsWith(sw) || (stem.length >= 4 && t.startsWith(stem)));
  }

  function hasCustomStopConflict(r, customStops) {
    if (!Array.isArray(customStops) || customStops.length === 0) return false;
    const parts = [
      normalizeStopText(r.name),
      ...(r.ingredients || []).map(i => normalizeStopText(window.INGREDIENTS_DB[i.id]?.name)),
    ].filter(Boolean);
    const partTokensList = parts.map(p => p.split(/[^а-яa-z0-9]+/i).filter(Boolean));
    const allTokens = partTokensList.flat();
    const effAllergens = getEffectiveAllergens(r);

    for (const stop of customStops) {
      const sNorm = normalizeStopText(stop).trim();
      if (!sNorm) continue;
      if (/кедр|миндал|грецк|кешью|фундук|фисташ|орех/.test(sNorm) && effAllergens.has('nuts')) return true;
      const stopWords = sNorm.split(/[^а-яa-z0-9]+/i).filter(Boolean);
      if (stopWords.length === 0) continue;
      if (stopWords.length === 1) {
        if (tokensMatchStopWord(allTokens, stopWords[0])) return true;
      } else if (partTokensList.some(pTokens => stopWords.every(sw => tokensMatchStopWord(pTokens, sw)))) {
        return true;
      }
    }
    return false;
  }

  function filterRecipes(mealKey, profile, { ignoreTime = false, ignoreSwipeDislikes = false, allowSoftSwap = false } = {}) {
    const customStops = (profile.customStops || []).map(s => s.trim().toLowerCase()).filter(Boolean);
    const selectedAppliances = getSelectedAppliancesSet(profile);

    return window.RECIPES_DB.filter(r => {
      if (r.meal !== mealKey) return false;
      if (!r.diets.includes(profile.diet)) return false;

      if (hasAllergenConflict(r, profile.allergies)) return false;

      for (const d of (profile.dislikes || [])) {
        if (isBlockedByDislike(r, d, allowSoftSwap)) return false;
      }

      if (hasCustomStopConflict(r, customStops)) return false;

      if (!hasRequiredAppliances(r, selectedAppliances)) return false;

      const tastePrefs = profile.tastePrefs || {};
      if (Object.values(tastePrefs).includes('exclude')) {
        const rCats = getRecipeTasteCategories(r);
        if (rCats.some(cid => tastePrefs[cid] === 'exclude')) return false;
      }

      if (!ignoreTime && profile.maxCookTime && profile.maxCookTime < 99) {
        if (r.time > profile.maxCookTime) return false;
      }

      if (!ignoreSwipeDislikes && profile.swipes && profile.swipes[r.id] === 'dislike') {
        return false;
      }

      return true;
    });
  }

  function countMatchingRecipes(profile) {
    const customStops = (profile.customStops || []).map(s => s.trim().toLowerCase()).filter(Boolean);
    const selectedAppliances = getSelectedAppliancesSet(profile);
    let matched = 0;
    for (const r of window.RECIPES_DB) {
      if (!r.diets.includes(profile.diet)) continue;
      if (hasAllergenConflict(r, profile.allergies)) continue;
      if (!hasRequiredAppliances(r, selectedAppliances)) continue;
      if ((profile.dislikes || []).some(d => isBlockedByDislike(r, d, true))) continue;
      if (hasCustomStopConflict(r, customStops)) continue;
      matched++;
    }
    return { matched, total: window.RECIPES_DB.length };
  }

  function getCandidatePool(mealKey, profile) {
    let pool = filterRecipes(mealKey, profile);
    if (pool.length < 9) pool = filterRecipes(mealKey, profile, { allowSoftSwap: true });
    if (pool.length < 4) pool = filterRecipes(mealKey, profile, { allowSoftSwap: true, ignoreTime: true });
    if (pool.length < 2) pool = filterRecipes(mealKey, profile, { allowSoftSwap: true, ignoreTime: true, ignoreSwipeDislikes: true });

    const selectedAppliances = getSelectedAppliancesSet(profile);
    const customStops = (profile.customStops || []).map(s => s.trim().toLowerCase()).filter(Boolean);
    if (pool.length === 0) {
      // Даже при ослаблении диеты НИКОГДА не пропускаем аллергии, технику и стоп-лист
      pool = window.RECIPES_DB.filter(r =>
        r.meal === mealKey &&
        !hasAllergenConflict(r, profile.allergies) &&
        hasRequiredAppliances(r, selectedAppliances) &&
        !hasCustomStopConflict(r, customStops)
      );
    }
    if (pool.length === 0) {
      pool = window.RECIPES_DB.filter(r =>
        !hasAllergenConflict(r, profile.allergies) &&
        hasRequiredAppliances(r, selectedAppliances) &&
        !hasCustomStopConflict(r, customStops)
      );
    }
    if (pool.length === 0) {
      pool = window.RECIPES_DB.filter(r =>
        !hasAllergenConflict(r, profile.allergies) &&
        hasRequiredAppliances(r, selectedAppliances)
      );
    }
    if (pool.length === 0) {
      pool = window.RECIPES_DB.filter(r =>
        r.meal === mealKey &&
        r.diets.includes(profile.diet) &&
        !hasAllergenConflict(r, profile.allergies)
      );
    }
    if (pool.length === 0) {
      pool = window.RECIPES_DB.filter(r => !hasAllergenConflict(r, profile.allergies));
    }
    return pool;
  }

  const TASTE_CATEGORIES = [
    { id: 'eggs', label: 'Яйца и тосты', emoji: '🍳', photo: 'breakfast_eggs.jpg' },
    { id: 'cottage', label: 'Творожное', emoji: '🥣', photo: 'breakfast_syrniki.jpg' },
    { id: 'porridge', label: 'Каши и крупы', emoji: '🌾', photo: 'breakfast_oats.jpg' },
    { id: 'sweet', label: 'Сладкие ПП', emoji: '🍰', photo: 'chia_pudding.jpg' },
    { id: 'soups', label: 'Супы', emoji: '🍲', photo: 'lunch_soup.jpg' },
    { id: 'pasta', label: 'Паста и Италия', emoji: '🍝', photo: 'lunch_pasta.jpg' },
    { id: 'asian', label: 'Азия и вок', emoji: '🍜', photo: 'asian_noodles_wok.jpg' },
    { id: 'streetfood', label: 'Стритфуд ПП', emoji: '🌯', photo: 'streetfood_shawarma.jpg' },
    { id: 'classic', label: 'Домашняя классика', emoji: '🍖', photo: 'cutlets_puree.jpg' },
    { id: 'fish', label: 'Рыба и морепродукты', emoji: '🐟', photo: 'lunch_fish.jpg' },
    { id: 'bowls', label: 'Салаты и боулы', emoji: '🥗', photo: 'dinner_salad.jpg' },
    { id: 'balkan', label: 'Балканская кухня', emoji: '🇷🇸', photo: 'ext_l_1.jpg' },
    { id: 'vegetarian', label: 'Вегетарианское', emoji: '🥬', photo: 'bean_chickpea_bowl.jpg' },
    { id: 'vegan', label: 'Веганские блюда', emoji: '🌱', photo: 'b26_vegan_chickpea_toast.jpg' },
  ];

  function getRecipeTasteCategories(recipe) {
    if (!recipe) return [];
    const text = `${recipe.name || ''} ${recipe.tasteGroup || ''}`.toLowerCase();
    const ingIds = new Set((recipe.ingredients || []).map(i => i.id));
    const cats = [];

    if (text.includes('балкан') || text.includes('серби') || text.includes('плескавиц') || text.includes('шопск') || text.includes('мучкалиц') || text.includes('пасул') || text.includes('гибаниц')) cats.push('balkan');
    if (text.includes('суп') || text.includes('борщ') || text.includes('щи ') || text.includes('свекольн') || text.includes('харчо') || text.includes('похлёбк')) cats.push('soups');
    if (text.includes('паст') || text.includes('макарон') || text.includes('карбонар') || text.includes('болоньез') || text.includes('итал') || ingIds.has('pasta')) cats.push('pasta');
    if (text.includes('азиат') || text.includes('вок') || text.includes('терияки') || text.includes('swicy') || text.includes('карри') || text.includes('стирфрай') || text.includes('лапш')) cats.push('asian');
    if (text.includes('стритфуд') || text.includes('шаурм') || text.includes('бургер') || text.includes('тако') || text.includes('пицц') || text.includes('кесадиль') || text.includes('чебурек') || text.includes('ролл') || text.includes('сэндвич')) cats.push('streetfood');
    if (text.includes('рыб') || text.includes('морепродукт') || ingIds.has('salmon') || ingIds.has('pollock') || ingIds.has('tuna_can') || ingIds.has('shrimp') || ingIds.has('mackerel') || ingIds.has('cod') || ingIds.has('herring')) cats.push('fish');
    if (text.includes('творож') || text.includes('сырник') || text.includes('вареник') || ingIds.has('cottage_cheese') || ingIds.has('cottage_cheese_05') || ingIds.has('cottage_cheese_9')) cats.push('cottage');
    if (text.includes('яйц') || text.includes('омлет') || text.includes('скрэмбл') || text.includes('шакшук') || text.includes('яичниц') || text.includes('тост') || text.includes('фриттат')) cats.push('eggs');
    if (text.includes('каш') || text.includes('овсян') || text.includes('гречк') || text.includes('булгур')) cats.push('porridge');
    if (text.includes('сладк') || text.includes('панкейк') || text.includes('брауни') || text.includes('мусс') || text.includes('десерт') || text.includes('кекс') || text.includes('пудинг') || text.includes('смузи')) cats.push('sweet');
    if (text.includes('салат') || text.includes('боул') || text.includes('поке')) cats.push('bowls');
    if (Array.isArray(recipe.diets)) {
      if (recipe.diets.includes('vegetarian')) cats.push('vegetarian');
      if (recipe.diets.includes('vegan')) cats.push('vegan');
    }
    if (cats.length === 0 || text.includes('домашн') || text.includes('классик') || text.includes('котлет') || text.includes('плов') || text.includes('тефтел') || text.includes('голубц') || text.includes('рагу') || text.includes('запеканк')) cats.push('classic');

    return cats;
  }

  const LUXURY_INGREDIENTS = new Set([
    'salmon', 'shrimp', 'avocado', 'berries', 'nuts', 'quinoa', 'chia',
    'feta', 'mozzarella', 'cream_cheese', 'beef_mince', 'peanut_butter', 'olive_oil',
  ]);

  function calcRecommendedBudget(profile) {
    const store = getStore(profile.storeId);
    const storeFactor = getStorePriceFactor(store);
    const cid = store.country || profile.country || 'ru';
    const cMeta = getCountryMeta(cid);
    const bStep = cMeta.budgetStep || 100;
    const periodDays = Number(profile.periodDays) || 7;
    const periodFactor = periodDays / 7;
    const eqPeople = (Number(profile.adults) || 1) + (profile.hasKids ? (Number(profile.kidsCount) || 0) * 0.6 : 0);
    const targets = calcDailyTargets(profile);
    const calMult = Math.max(0.82, Math.min(1.45, (targets.kcal || 2000) / 2000));

    // 1. Поправка на реальные живые цены выбранной сети (если загружены)
    let liveMult = 1.0;
    const sampleIds = ['chicken_breast', 'eggs', 'milk', 'buckwheat', 'rice', 'potato', 'carrot', 'cottage_cheese', 'cheese', 'tomato'];
    let ratioSum = 0, ratioCnt = 0;
    for (const id of sampleIds) {
      const db = window.INGREDIENTS_DB?.[id];
      if (!db) continue;
      const liveP = getStoreJsonPrice(cid, store.id, id);
      const baseP = (db.pricePerUnit != null ? db.pricePerUnit : db.pricePer100) * getIngredientCountryFactor(id, cid) * storeFactor;
      if (liveP != null && baseP > 0) {
        ratioSum += liveP / baseP;
        ratioCnt++;
      }
    }
    if (ratioCnt >= 3) {
      liveMult = Math.max(0.85, Math.min(1.45, ratioSum / ratioCnt));
    }

    // 2. Поправка на цель (похудение / набор), число приёмов и готовку на 2 дня
    const goalMult = profile.goal === 'gain' ? 1.05 : (profile.goal === 'lose' ? 0.96 : 1.0);
    const activeMealsCount = Object.values(profile.myMeals || {}).filter(Boolean).length || 3;
    const mealsMult = activeMealsCount >= 5 ? 1.12 : (activeMealsCount === 4 ? 1.06 : 1.0);
    const batchMult = profile.batchCooking === false ? 1.08 : 1.0;

    // 3. Поправка на диету и вкусовую карту
    let tasteDietMult = 1.0;
    if (profile.diet === 'pescatarian') tasteDietMult += 0.16;
    else if (profile.diet === 'vegan') tasteDietMult += 0.04;
    const tp = profile.tastePrefs || {};
    const priceyCats = ['fish', 'sweet', 'streetfood', 'asian', 'balkan'];
    const budgetCats = ['porridge', 'soups', 'classic'];
    let tasteDelta = 0;
    priceyCats.forEach(c => {
      if (tp[c] === 'like') tasteDelta += 0.04;
      else if (tp[c] === 'exclude') tasteDelta -= 0.02;
    });
    budgetCats.forEach(c => {
      if (tp[c] === 'like') tasteDelta -= 0.03;
      else if (tp[c] === 'exclude' || tp[c] === 'dislike') tasteDelta += 0.04;
    });
    tasteDietMult = Math.max(0.86, Math.min(1.30, tasteDietMult + tasteDelta));

    // 4. Небольшая поправка, если уже отмечены продукты дома
    const fridgeCnt = Array.isArray(profile.fridgeIds) ? profile.fridgeIds.length : 0;
    const fridgeMult = fridgeCnt > 0 ? Math.max(0.72, 1 - Math.min(0.28, fridgeCnt * 0.018)) : 1.0;

    const baseScale = storeFactor * liveMult * eqPeople * periodFactor * calMult * goalMult * mealsMult * batchMult * tasteDietMult * fridgeMult;
    const roundStep = v => Math.max(bStep * 4, Math.round(v / bStep) * bStep);
    return {
      min: roundStep(4400 * baseScale),
      recommended: roundStep(6000 * baseScale),
      comfort: roundStep(8200 * baseScale),
      storeName: store.name,
    };
  }

  // Оценка рецепта с учётом умной вкусовой карты, дообучения, бюджета, акций и холодильника
  function buildSwipeCatBias(profile) {
    const bias = {};
    if (!profile?.swipes) return bias;
    for (const [rId, verdict] of Object.entries(profile.swipes)) {
      const other = findRecipe(rId);
      if (!other) continue;
      const delta = verdict === 'like' ? 4 : -6;
      for (const c of getRecipeTasteCategories(other)) {
        bias[c] = (bias[c] || 0) + delta;
      }
    }
    return bias;
  }

  function scoreRecipe(recipe, profile, storeMultiplier, targetMealCost, usedCounts, promos, budgetCtx = null, precomputedCtx = null) {
    let score = 50;

    // 1. Точечные лайки/дизлайки конкретных блюд (в т.ч. из меню)
    if (profile.swipes) {
      if (profile.swipes[recipe.id] === 'like') score += 38;
      if (profile.swipes[recipe.id] === 'dislike') score -= 55;
    }

    // 2. Умная вкусовая карта по направлениям (влияет на все 278 блюд!)
    const tastePrefs = profile.tastePrefs || {};
    const cats = getRecipeTasteCategories(recipe);
    for (const cid of cats) {
      if (tastePrefs[cid] === 'like') score += 26;
      if (tastePrefs[cid] === 'dislike') score -= 36;
    }

    // 3. Мягкое дообучение из лайков/дизлайков в меню по категориям
    if (profile.swipes && Object.keys(profile.swipes).length > 0) {
      const biasMap = precomputedCtx?.swipeCatBias || buildSwipeCatBias(profile);
      const selfDelta = profile.swipes[recipe.id] === 'like' ? 4 : (profile.swipes[recipe.id] === 'dislike' ? -6 : 0);
      let catBias = 0;
      for (const c of cats) {
        catBias += (biasMap[c] || 0) - selfDelta;
      }
      score += Math.max(-18, Math.min(18, catBias));
    }

    if (profile.hasKids && recipe.kidFriendly) score += 12;

    // Бонус за продукты из холодильника и остатки с прошлой недели
    const fridgeSet = precomputedCtx?.fridgeSet || expandFridgeIds([
      ...(profile.fridgeIds || []),
      ...Object.keys(profile.carryoverStock || {}).filter(k => (profile.carryoverStock[k] || 0) > 0),
    ]);
    if (fridgeSet.size > 0) {
      let matches = 0;
      for (const ing of recipe.ingredients) {
        if (fridgeSet.has(ing.id)) matches++;
      }
      const coverageRatio = matches / Math.max(1, recipe.ingredients.length);
      score += Math.min(72, matches * 22) + (coverageRatio >= 0.75 ? 25 : 0);
    }

    // Бонус за акционные товары недели
    if (promos) {
      let promoMatches = 0;
      for (const ing of recipe.ingredients) {
        if (promos[ing.id]) promoMatches++;
      }
      score += promoMatches * 10;
    }

    const cost = calcRecipeBaseCost(recipe, storeMultiplier, promos, fridgeSet.size > 0 ? fridgeSet : null, profile?.country || activeCountry);
    const isTight = Boolean(budgetCtx && budgetCtx.isTight);
    const isUltraTight = Boolean(budgetCtx && budgetCtx.isUltraTight);
    if (cost <= targetMealCost) {
      score += isTight ? 32 : 18;
    } else {
      const overRatio = (cost - targetMealCost) / Math.max(1, targetMealCost);
      score -= isTight
        ? Math.min(120, Math.round(overRatio * 95))
        : Math.min(40, Math.round(overRatio * 35));
    }

    if (budgetCtx && budgetCtx.usedIngs) {
      let reused = 0;
      let newNonFridge = 0;
      let luxCount = 0;
      let freqBonus = 0;
      for (const ing of recipe.ingredients) {
        if (budgetCtx.usedIngs.has(ing.id)) {
          reused++;
        } else if (!fridgeSet.has(ing.id)) {
          newNonFridge++;
        }
        if (isUltraTight && LUXURY_INGREDIENTS.has(ing.id)) luxCount++;
        if (budgetCtx.ingFreq && (budgetCtx.ingFreq[ing.id] || 0) >= 3) freqBonus += 2;
      }
      score += reused * (isUltraTight ? 18 : (isTight ? 13 : 4));
      if (isTight) score -= newNonFridge * (isUltraTight ? 12 : 7);
      score -= luxCount * 38;
      score += Math.min(8, freqBonus);
    }

    const count = usedCounts[recipe.id] || 0;
    score -= count * (isUltraTight ? 45 : 90);
    score += Math.random() * (isTight ? 4 : 8);
    return score;
  }

  // Сроки хранения супов по видам (для логики «1 кастрюля на 2 дня»)
  function getSoupShelfLife(recipe) {
    if (!recipe) return null;
    const text = `${recipe.name || ''} ${recipe.tasteGroup || ''}`.toLowerCase();
    const isRealSoup =
      text.includes('суп') || text.includes('борщ') || text.includes('щи ') ||
      text.startsWith('щи') || text.includes('свекольн') || text.includes('уха') ||
      text.includes('солянк') || text.includes('рассольн') || text.includes('харчо') ||
      text.includes('том-ям') || text.includes('минестроне') || text.includes('фо-бо') ||
      text.includes('похлёбк') || text.includes('окрошк') || text.includes('гаспачо') ||
      text.includes('чорба') || text.includes('бульон');
    if (!isRealSoup) return null;

    const ingIds = new Set((recipe.ingredients || []).map(i => i.id));

    // 1. Молочные супы: 12-24 ч (не растягиваем на 2 дня)
    if (text.includes('молочн')) {
      return {
        maxDays: 1,
        label: '12-24 ч',
        category: 'milk',
        note: 'Молочный суп лучше есть свежим в день приготовления (хранится 12-24 ч).',
      };
    }

    // 2. С рыбой, морепродуктами, сливками, сыром или грибами: 1-2 дня (до 36 ч)
    const isDelicate =
      text.includes('рыб') || text.includes('уха') || text.includes('лосос') ||
      text.includes('сёмг') || text.includes('форел') || text.includes('кревет') ||
      text.includes('морепрод') || text.includes('том-ям') || text.includes('сливоч') ||
      text.includes('сливк') || text.includes('сырн') || text.includes('грибн') ||
      text.includes('шампиньон') ||
      ingIds.has('salmon') || ingIds.has('pollock') || ingIds.has('shrimp') ||
      ingIds.has('tuna_can') || ingIds.has('cheese') || ingIds.has('mushrooms');

    if (isDelicate) {
      return {
        maxDays: 2,
        label: '1-2 дня (до 36 ч)',
        category: 'delicate',
        note: 'Супы со сливками, сыром, рыбой или грибами хранятся 1-2 дня (оптимально до 36 часов).',
      };
    }

    // 3. Куриные и с крупами/лапшой: 2-3 дня (+ совет хранить лапшу/крупу отдельно)
    const hasGrainOrNoodle =
      text.includes('лапш') || text.includes('вермишел') || text.includes('макарон') ||
      text.includes('рис') || text.includes('гречк') || text.includes('перлов') ||
      text.includes('пшен') || text.includes('булгур') ||
      ingIds.has('pasta') || ingIds.has('rice') || ingIds.has('buckwheat') || ingIds.has('bulgur');

    const isChicken = text.includes('курин') || text.includes('индейк') || ingIds.has('chicken_breast') || ingIds.has('chicken_thigh') || ingIds.has('turkey_fillet');

    if (hasGrainOrNoodle || isChicken) {
      return {
        maxDays: 3,
        label: '2-3 дня',
        category: 'chicken_grain',
        hasGrainOrNoodle,
        note: hasGrainOrNoodle
          ? 'Хранится 2-3 дня. Совет: лапшу или крупу лучше варить отдельно и добавлять в тарелку, чтобы не разбухли.'
          : 'Куриный суп отлично хранится в холодильнике 2-3 дня.',
      };
    }

    // 4. Мясные, борщ, щи, овощные и бобовые без сливок: 2-4 дня
    return {
      maxDays: 3,
      label: '2-4 дня',
      category: 'classic',
      note: 'Борщ, щи, мясные и овощные супы без сливок отлично держатся 2-4 дня - на второй день вкус ещё насыщеннее.',
    };
  }

  /**
   * Вычисляет целевую стоимость приёма пищи и бюджетные флаги для подбора.
   */
  function buildPlanBudgetContext(profile, store, activeMeals, targets, baseCalScale) {
    const periodDays = Number(profile.periodDays) || 7;
    const periodFactor = periodDays / 7;
    let totalWeeklyPortions = 0;
    for (const m of activeMeals) {
      totalWeeklyPortions += 7 * getPortionFactor(m, profile) * baseCalScale;
    }
    const weeklyBudgetEq = (profile.weeklyBudget || getCountryMeta(store.country).defaultWeeklyBudget) / periodFactor;
    const recBudget = calcRecommendedBudget(profile);
    const userBudget = Number(profile.weeklyBudget) || recBudget.recommended;
    const isTight = userBudget < recBudget.recommended * 0.95;
    const isUltraTight = userBudget <= recBudget.min * 1.15;
    // Закладываем запас на округление до целых упаковок, чтобы первичный чек сразу целился в бюджет
    const packMargin = isUltraTight ? 0.72 : (isTight ? 0.80 : 0.90);
    const targetMealCost = (weeklyBudgetEq * packMargin) / Math.max(1, totalWeeklyPortions);
    return {
      targetMealCost,
      recBudget,
      userBudget,
      isTight,
      isUltraTight,
    };
  }

  /**
   * Оценивает связку блюд дня по КБЖУ, оптимальному масштабу порций и повторам основного белка.
   */
  function evaluateDayCombo(recipesList, targets) {
    let sumKcal = 0, sumP = 0, sumF = 0, sumC = 0;
    const dayProteins = {};
    let proteinRepeatPenalty = 0;

    for (const r of recipesList) {
      if (!r) continue;
      sumKcal += r.kcal || 0;
      sumP += r.p || 0;
      sumF += r.f || 0;
      sumC += r.c || 0;
      const mp = getMainProtein(r);
      if (mp) {
        dayProteins[mp] = (dayProteins[mp] || 0) + 1;
        if (dayProteins[mp] > 1) proteinRepeatPenalty += 48;
      }
    }

    if (sumKcal <= 0) {
      return { valid: false, optScale: 1, macroError: 10, proteinRepeatPenalty };
    }

    // Подбираем оптимальный масштаб порции дня (0.75..1.95), чтобы точно попадать даже в масснабор 2700-3400 ккал
    const optScale = Number(Math.max(0.75, Math.min(1.95, targets.kcal / sumKcal)).toFixed(2));
    const errP = Math.abs(sumP * optScale - targets.p) / Math.max(1, targets.p);
    const errF = Math.abs(sumF * optScale - targets.f) / Math.max(1, targets.f);
    const errC = Math.abs(sumC * optScale - targets.c) / Math.max(1, targets.c);
    const errK = Math.abs(sumKcal * optScale - targets.kcal) / Math.max(1, targets.kcal);
    const macroError = errP * 1.35 + errF * 1.0 + errC * 1.1 + errK * 1.3;

    return { valid: true, optScale, macroError, proteinRepeatPenalty };
  }

  /**
   * Пересчитывает calScale для всех активных приёмов дня после точечной замены блюда.
   */
  function recalcDayCalScale(dayMeals, targets, customRecipes = []) {
    if (!dayMeals || !targets) return;
    const activeEntries = Object.values(dayMeals).filter(e => e && !e.skipped);
    if (activeEntries.length === 0) return;
    const recipes = activeEntries.map(e => findRecipe(e.recipeId, customRecipes)).filter(Boolean);
    const ev = evaluateDayCombo(recipes, targets);
    if (!ev.valid) return;
    for (const entry of activeEntries) {
      entry.calScale = ev.optScale;
    }
  }

  /**
   * Перебирает все комбинации (декартово произведение) списков кандидатов.
   */
  function forEachCombo(lists, onCombo) {
    const chosen = new Array(lists.length);
    function step(depth) {
      if (depth === lists.length) {
        onCombo(chosen);
        return;
      }
      const list = lists[depth];
      for (let i = 0; i < list.length; i++) {
        chosen[depth] = list[i];
        step(depth + 1);
      }
    }
    step(0);
  }

  function generateWeekPlan(profile, { usePromos = true, startDow } = {}) {
    const now = new Date();
    const baseDow = typeof startDow === 'number' ? ((startDow % 7) + 7) % 7 : (now.getDay() + 6) % 7;
    const pad2 = n => String(n).padStart(2, '0');
    const startDate = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    const store = getStore(profile.storeId);
    const storeFactor = getStorePriceFactor(store);
    const promos = usePromos ? getStorePromos(store.id) : null;
    const targets = calcDailyTargets(profile);
    const baseCalScale = getCalorieScale(profile, targets);

    const SLOT_ORDER = ['breakfast', 'second_breakfast', 'lunch', 'lunch_2', 'snack', 'afternoon_snack', 'dinner'];
    const activeMeals = SLOT_ORDER.filter(m => profile.myMeals && profile.myMeals[m]);
    if (activeMeals.length === 0) activeMeals.push('breakfast', 'lunch', 'dinner');

    const { targetMealCost, userBudget, isTight, isUltraTight } = buildPlanBudgetContext(
      profile, store, activeMeals, targets, baseCalScale
    );

    const pools = {};
    const ingFreq = {};
    for (const m of activeMeals) {
      pools[m] = getCandidatePool(getSlotPoolKey(m), profile);
      for (const r of pools[m]) {
        for (const ing of (r.ingredients || [])) {
          ingFreq[ing.id] = (ingFreq[ing.id] || 0) + 1;
        }
      }
    }

    const usedCounts = {};
    const usedIngs = new Set();
    const days = [];
    const macroWeight = targets.isCustom ? 2.6 : 1.0;
    const budgetCtx = {
      isTight,
      isUltraTight,
      usedIngs,
      ingFreq,
    };
    const soupPotEnabled = profile.soupPotMode !== false;
    let soupPotsUsed = 0;
    let lastSoupDay = -3;
    let fishMealsCount = 0;
    const wantsFish = profile.diet !== 'vegetarian' && profile.diet !== 'vegan' && !(profile.allergies || []).includes('fish');
    const precomputedScoreCtx = {
      fridgeSet: expandFridgeIds([
        ...(profile.fridgeIds || []),
        ...Object.keys(profile.carryoverStock || {}).filter(k => (profile.carryoverStock[k] || 0) > 0),
      ]),
      swipeCatBias: buildSwipeCatBias(profile),
    };
    const freshnessSets = buildFridgeFreshnessSets(profile);
    const usedPerishableCounts = {};

    for (let d = 0; d < 7; d++) {
      // Какие слоты фиксированы из вчерашней кастрюли супа или batch cooking
      const fixedMeals = {};
      const fixedSoupSlots = {};
      const freeMeals = [];

      for (const m of activeMeals) {
        if (
          soupPotEnabled &&
          (m === 'lunch' || m === 'dinner') &&
          d > 0 &&
          days[d - 1] &&
          days[d - 1].meals[m]
        ) {
          const prevEntry = days[d - 1].meals[m];
          if (!prevEntry.isSoupPotRepeat) {
            const prevRecipe = findRecipe(prevEntry.recipeId);
            const shelf = prevRecipe ? getSoupShelfLife(prevRecipe) : null;
            if (shelf && shelf.maxDays >= 2) {
              fixedMeals[m] = prevRecipe;
              fixedSoupSlots[m] = true;
              days[d - 1].meals[m].isSoupPotCookDay = true;
              days[d - 1].meals[m].soupPotDays = 2;
              lastSoupDay = d;
              continue;
            }
          }
        }

        if (
          profile.batchCooking &&
          (m === 'lunch' || m === 'dinner') &&
          d % 2 === 1 &&
          d < 6 &&
          days[d - 1] &&
          days[d - 1].meals[m]
        ) {
          const prevEntry = days[d - 1].meals[m];
          const prevRecipe = findRecipe(prevEntry.recipeId);
          if (prevRecipe && prevRecipe.batchFriendly) {
            fixedMeals[m] = prevRecipe;
            days[d - 1].meals[m].isBatchCookDay = true;
            continue;
          }
        }
        freeMeals.push(m);
      }

      // Для каждого свободного приёма берём топ лучших кандидатов (без повторов на неделе, если allowRepeats !== true)
      const allowRepeats = Boolean(profile.allowRepeats);
      const comboCap = freeMeals.length >= 4 || budgetCtx.isUltraTight ? 5 : 7;
      const topByMeal = {};
      for (const m of freeMeals) {
        const freshPool = !allowRepeats ? pools[m].filter(r => !usedCounts[r.id]) : pools[m];
        const effectivePool = freshPool.length > 0 ? freshPool : pools[m];
        topByMeal[m] = effectivePool
          .map(r => {
            let baseScore = scoreRecipe(r, profile, storeFactor, targetMealCost, usedCounts, promos, budgetCtx, precomputedScoreCtx);
            if ((m === 'lunch' || m === 'dinner') && getSoupShelfLife(r)) {
              if (soupPotsUsed >= 2 || (d - lastSoupDay <= 1)) {
                baseScore -= 220; // не ставим 2 разных супа подряд и не более 2 супов в неделю
              } else if (soupPotEnabled && d === 6) {
                baseScore -= 60; // не начинаем новую кастрюлю на 2 дня в последний день цикла
              }
            }
            if (wantsFish && (m === 'lunch' || m === 'dinner') && isFishRecipe(r)) {
              if (fishMealsCount < 2) {
                baseScore += (d >= 4 && fishMealsCount === 0) ? 55 : ((d >= 5 && fishMealsCount < 2) ? 45 : 26);
              } else if (fishMealsCount >= 3 && profile.diet !== 'pescatarian') {
                baseScore -= 15;
              }
            }
            if (m === 'dinner') {
              baseScore += getDinnerSatietyBonus(r, profile);
            }
            if (freshnessSets.urgentSet.size > 0 || freshnessSets.soonSet.size > 0 || freshnessSets.frozenSet.size > 0) {
              let pBonus = 0;
              const seenIng = new Set();
              for (const ing of (r.ingredients || [])) {
                if (seenIng.has(ing.id)) continue;
                seenIng.add(ing.id);
                const usedN = usedPerishableCounts[ing.id] || 0;
                if (freshnessSets.urgentSet.has(ing.id)) {
                  if (d === 0) pBonus += usedN === 0 ? 58 : (usedN === 1 ? 26 : 10);
                  else if (d === 1) pBonus += usedN === 0 ? 46 : (usedN === 1 ? 18 : 6);
                  else if (d === 2) pBonus += usedN === 0 ? 24 : 4;
                  else pBonus -= 10;
                } else if (freshnessSets.soonSet.has(ing.id)) {
                  if (d <= 1) pBonus += usedN === 0 ? 28 : (usedN === 1 ? 12 : 4);
                  else if (d <= 3) pBonus += usedN === 0 ? 22 : (usedN === 1 ? 8 : 2);
                  else pBonus -= 5;
                } else if (freshnessSets.frozenSet.has(ing.id)) {
                  // Замороженное мясо/рыбу не торопим в 1-й день (нужно успеть разморозить)
                  if (d === 0) pBonus -= 18;
                  else if (d >= 1 && usedN === 0) pBonus += 6;
                }
              }
              baseScore += Math.max(-25, Math.min(125, pBonus));
            }
            return { recipe: r, baseScore };
          })
          .sort((a, b) => b.baseScore - a.baseScore)
          .slice(0, comboCap);
      }

      // Точный комбинаторный подбор лучшей связки дня под целевые Б/Ж/У и калории
      let bestCombo = null;
      let bestTotalScore = -Infinity;
      let bestDayScale = baseCalScale;
      let bestFallbackCombo = null;
      let bestFallbackScore = -Infinity;
      let bestFallbackScale = baseCalScale;

      const fixedList = Object.values(fixedMeals);
      if (freeMeals.length === 0) {
        const ev = evaluateDayCombo(fixedList, targets);
        bestCombo = { ...fixedMeals };
        bestDayScale = ev.valid ? ev.optScale : baseCalScale;
      } else {
        const freeLists = freeMeals.map(m => topByMeal[m]);
        forEachCombo(freeLists, (comboItems) => {
          const chosenMap = { ...fixedMeals };
          const dayIds = new Set(fixedList.map(r => r.id));
          let hasSameDayDup = false;
          let prefScore = 0;
          const allRecipes = [...fixedList];
          for (let i = 0; i < freeMeals.length; i++) {
            const item = comboItems[i];
            if (dayIds.has(item.recipe.id)) hasSameDayDup = true;
            dayIds.add(item.recipe.id);
            chosenMap[freeMeals[i]] = item.recipe;
            prefScore += item.baseScore;
            allRecipes.push(item.recipe);
          }

          const ev = evaluateDayCombo(allRecipes, targets);
          if (!ev.valid) return;

          const totalScore = (prefScore / freeMeals.length) - ev.macroError * 78 * macroWeight - ev.proteinRepeatPenalty;
          if (!hasSameDayDup) {
            if (totalScore > bestTotalScore) {
              bestTotalScore = totalScore;
              bestCombo = chosenMap;
              bestDayScale = ev.optScale;
            }
          } else if (totalScore > bestFallbackScore) {
            bestFallbackScore = totalScore;
            bestFallbackCombo = chosenMap;
            bestFallbackScale = ev.optScale;
          }
        });
        if (!bestCombo && bestFallbackCombo) {
          bestCombo = bestFallbackCombo;
          bestDayScale = bestFallbackScale;
        }
      }

      const dayMeals = {};
      const chosenDayIds = new Set();
      for (const m of activeMeals) {
        const chosen = (bestCombo && bestCombo[m])
          || pools[m].find(r => !chosenDayIds.has(r.id))
          || pools[m][0];
        chosenDayIds.add(chosen.id);
        const isSoupRepeat = Boolean(fixedSoupSlots[m]);
        const isRepeat = Boolean(fixedMeals[m]) && !isSoupRepeat;
        if (!isRepeat && !isSoupRepeat) {
          usedCounts[chosen.id] = (usedCounts[chosen.id] || 0) + 1;
          (chosen.ingredients || []).forEach(ing => {
            usedIngs.add(ing.id);
            if (freshnessSets.urgentSet.has(ing.id) || freshnessSets.soonSet.has(ing.id)) {
              usedPerishableCounts[ing.id] = (usedPerishableCounts[ing.id] || 0) + 1;
            }
          });
          if ((m === 'lunch' || m === 'dinner') && getSoupShelfLife(chosen)) {
            soupPotsUsed += 1;
            lastSoupDay = d;
          }
          if (isFishRecipe(chosen)) {
            fishMealsCount += 1;
          }
        }
        dayMeals[m] = {
          recipeId: chosen.id,
          portionFactor: getPortionFactor(m, profile),
          calScale: bestDayScale,
          isBatchRepeat: isRepeat,
          isBatchCookDay: false,
          isSoupPotRepeat: isSoupRepeat,
          isSoupPotCookDay: false,
          soupPotDays: 1,
        };
      }

      const dow = (baseDow + d) % 7;
      days.push({
        dayIndex: d,
        dayName: DAYS[dow],
        dayShort: DAYS_SHORT[dow],
        meals: dayMeals,
      });
    }

    const generatedPlan = {
      generatedAt: Date.now(),
      startDate,
      startDow: baseDow,
      storeId: store.id,
      targets,
      calScale: baseCalScale,
      days,
    };

    // Автоматически укладываем корзину в бюджет пользователя с первого раза (с учётом продуктов из холодильника)
    const fridgeSet = expandFridgeIds([
      ...(profile.fridgeIds || []),
      ...Object.keys(profile.carryoverStock || {}).filter(k => (profile.carryoverStock[k] || 0) > 0),
    ]);
    const fridgeOwnedIds = {};
    fridgeSet.forEach(id => { fridgeOwnedIds[id] = true; });
    const initialSum = computePlanSummary(generatedPlan, profile, fridgeOwnedIds, { usePromos });
    if (initialSum.remainingToBuyTotal > userBudget) {
      optimizePlanForBudget(generatedPlan, profile, { usePromos });
    }
    return generatedPlan;
  }

  function swapMeal(plan, dayIndex, mealKey, profile) {
    const pool = getCandidatePool(getSlotPoolKey(mealKey), profile);
    const currentId = plan.days[dayIndex].meals[mealKey].recipeId;
    const sameDayIds = new Set();
    Object.entries(plan.days[dayIndex].meals).forEach(([mk, entry]) => {
      if (mk !== mealKey && entry && !entry.skipped && entry.recipeId) {
        sameDayIds.add(entry.recipeId);
      }
    });
    const noCurrent = pool.filter(r => r.id !== currentId);
    const noSameDay = noCurrent.filter(r => !sameDayIds.has(r.id));
    const alternatives = noSameDay.length > 0 ? noSameDay : noCurrent;
    if (alternatives.length === 0) return plan;

    const used = {};
    const usedIngs = new Set();
    plan.days.forEach(d => {
      Object.values(d.meals).forEach(entry => {
        if (!entry || !entry.recipeId) return;
        used[entry.recipeId] = (used[entry.recipeId] || 0) + 1;
        const rec = findRecipe(entry.recipeId);
        if (rec) (rec.ingredients || []).forEach(ing => usedIngs.add(ing.id));
      });
    });

    // Остальные блюда этого дня - для проверки КБЖУ и основного белка
    const otherDayRecipes = [];
    Object.entries(plan.days[dayIndex].meals).forEach(([mk, entry]) => {
      if (mk === mealKey || !entry || entry.skipped) return;
      const r = findRecipe(entry.recipeId);
      if (r) otherDayRecipes.push(r);
    });

    const store = getStore(profile.storeId);
    const storeFactor = getStorePriceFactor(store);
    const promos = getStorePromos(store.id);
    const targets = plan.targets || calcDailyTargets(profile);
    const baseCalScale = plan.calScale || getCalorieScale(profile, targets);
    const activeMeals = Object.keys(plan.days[dayIndex].meals);
    const { targetMealCost, isTight, isUltraTight } = buildPlanBudgetContext(
      profile, store, activeMeals, targets, baseCalScale
    );
    const budgetCtx = { isTight, isUltraTight, usedIngs };
    const macroWeight = targets.isCustom ? 2.6 : 1.0;

    const rank = r => {
      let s = scoreRecipe(r, profile, storeFactor, targetMealCost, used, promos, budgetCtx);
      const ev = evaluateDayCombo([...otherDayRecipes, r], targets);
      if (ev.valid) {
        s -= ev.macroError * 52 * macroWeight + ev.proteinRepeatPenalty;
      }
      return s;
    };

    alternatives.sort((a, b) => rank(b) - rank(a));

    const prevSlot = plan.days[dayIndex].meals[mealKey];
    // Если меняем один из дней «кастрюли супа» - аккуратно отвязываем парный день
    if (prevSlot.isSoupPotCookDay && plan.days[dayIndex + 1]?.meals?.[mealKey]?.isSoupPotRepeat) {
      plan.days[dayIndex + 1].meals[mealKey].isSoupPotRepeat = false;
    }
    if (prevSlot.isSoupPotRepeat && plan.days[dayIndex - 1]?.meals?.[mealKey]?.isSoupPotCookDay) {
      plan.days[dayIndex - 1].meals[mealKey].isSoupPotCookDay = false;
      plan.days[dayIndex - 1].meals[mealKey].soupPotDays = 1;
    }

    plan.days[dayIndex].meals[mealKey] = {
      ...prevSlot,
      recipeId: alternatives[0].id,
      isBatchRepeat: false,
      isBatchCookDay: false,
      isSoupPotRepeat: false,
      isSoupPotCookDay: false,
      soupPotDays: 1,
      skipped: false,
      isLazySwap: false,
    };
    recalcDayCalScale(plan.days[dayIndex].meals, targets);
    return plan;
  }

  function replaceMealRecipe(plan, dayIndex, mealKey, recipeId, profile, opts = {}) {
    if (!plan || !Array.isArray(plan.days) || !recipeId) return { plan, changedDays: 0 };
    const adjustMacros = Boolean(opts.adjustMacros);
    const applyAllDays = Boolean(opts.applyAllDays);
    const customRecipes = Array.isArray(opts.customRecipes) ? opts.customRecipes : [];
    const targets = plan.targets || calcDailyTargets(profile);

    const targetIndices = applyAllDays
      ? plan.days.map((_, idx) => idx).filter(idx => Boolean(plan.days[idx]?.meals?.[mealKey]))
      : (plan.days[dayIndex]?.meals?.[mealKey] ? [dayIndex] : []);

    for (const dIdx of targetIndices) {
      const prevSlot = plan.days[dIdx].meals[mealKey];
      // Отвязываем парный день «кастрюли супа», чтобы не оставалось битых ссылок
      if (prevSlot.isSoupPotCookDay && plan.days[dIdx + 1]?.meals?.[mealKey]?.isSoupPotRepeat) {
        plan.days[dIdx + 1].meals[mealKey].isSoupPotRepeat = false;
      }
      if (prevSlot.isSoupPotRepeat && plan.days[dIdx - 1]?.meals?.[mealKey]?.isSoupPotCookDay) {
        plan.days[dIdx - 1].meals[mealKey].isSoupPotCookDay = false;
        plan.days[dIdx - 1].meals[mealKey].soupPotDays = 1;
      }

      plan.days[dIdx].meals[mealKey] = {
        ...prevSlot,
        recipeId,
        isBatchRepeat: false,
        isBatchCookDay: false,
        isSoupPotRepeat: false,
        isSoupPotCookDay: false,
        soupPotDays: 1,
        skipped: false,
        isLazySwap: false,
      };

      if (adjustMacros) {
        recalcDayCalScale(plan.days[dIdx].meals, targets, customRecipes);
      }
    }

    return { plan, changedDays: targetIndices.length };
  }

  function replaceStopListMeals(plan, profile, customRecipes = []) {
    if (!plan || !Array.isArray(plan.days)) return { plan, replacedCount: 0 };
    const customStops = (profile.customStops || []).map(s => String(s || '').trim().toLowerCase()).filter(Boolean);
    const dislikes = profile.dislikes || [];
    const allergies = profile.allergies || [];
    let replacedCount = 0;

    for (let dIdx = 0; dIdx < plan.days.length; dIdx++) {
      const day = plan.days[dIdx];
      if (!day || !day.meals) continue;
      for (const [mk, entry] of Object.entries(day.meals)) {
        if (!entry || entry.skipped || !entry.recipeId) continue;
        const r = findRecipe(entry.recipeId, customRecipes);
        if (!r) continue;
        const hasStop =
          hasAllergenConflict(r, allergies) ||
          dislikes.some(d => isBlockedByDislike(r, d, true)) ||
          hasCustomStopConflict(r, customStops);
        if (hasStop) {
          const prevId = entry.recipeId;
          swapMeal(plan, dIdx, mk, profile);
          if (plan.days[dIdx]?.meals?.[mk]?.recipeId !== prevId) {
            replacedCount++;
          }
        }
      }
    }
    return { plan, replacedCount };
  }

  function addMealSlotToDay(plan, dayIndex, slotType, profile, customRecipes = []) {
    const day = plan?.days?.[dayIndex];
    if (!day) return { plan, addedRecipe: null, slotKey: null };
    if (!day.meals) day.meals = {};

    const poolKey = slotType === 'snack' ? 'snack' : (slotType === 'breakfast' ? 'breakfast' : 'lunch');
    const pool = getCandidatePool(poolKey, profile);
    if (!pool.length) return { plan, addedRecipe: null, slotKey: null };

    const sameDayIds = new Set();
    Object.values(day.meals).forEach(e => {
      if (e && !e.skipped && e.recipeId) sameDayIds.add(e.recipeId);
    });
    const usedCounts = {};
    plan.days.forEach(d => {
      Object.values(d.meals || {}).forEach(e => {
        if (e && e.recipeId) usedCounts[e.recipeId] = (usedCounts[e.recipeId] || 0) + 1;
      });
    });

    const candidates = pool.filter(r => !sameDayIds.has(r.id));
    const list = candidates.length > 0 ? candidates : pool;
    const store = getStore(profile.storeId);
    const storeFactor = getStorePriceFactor(store);
    const cMeta = getCountryMeta(store.country || profile.country || 'ru');
    const promos = getStorePromos(store.id);
    const targetMealCost = 180 * (cMeta.priceScale || 1);
    const precomputedScoreCtx = {
      fridgeSet: expandFridgeIds([
        ...(profile.fridgeIds || []),
        ...Object.keys(profile.carryoverStock || {}).filter(k => (profile.carryoverStock[k] || 0) > 0),
      ]),
      swipeCatBias: buildSwipeCatBias(profile),
    };
    const freshnessSets = buildFridgeFreshnessSets(profile);
    const usedPerishableCounts = {};
    const sorted = [...list].sort((a, b) =>
      scoreRecipe(b, profile, storeFactor, targetMealCost, usedCounts, promos, null, precomputedScoreCtx) -
      scoreRecipe(a, profile, storeFactor, targetMealCost, usedCounts, promos, null, precomputedScoreCtx)
    );
    const chosen = sorted[0];
    if (!chosen) return { plan, addedRecipe: null, slotKey: null };

    let n = 1;
    let slotKey = 'extra_1';
    while (day.meals[slotKey]) { n++; slotKey = `extra_${n}`; }

    day.meals[slotKey] = {
      recipeId: chosen.id,
      portionFactor: getPortionFactor(poolKey, profile),
      calScale: plan.calScale || 1,
      isExtraMeal: true,
      extraMealLabel: slotType === 'snack' ? 'Доп. перекус' : (slotType === 'breakfast' ? '2-й завтрак' : 'Доп. блюдо'),
      isBatchRepeat: false,
      isBatchCookDay: false,
      isSoupPotCookDay: false,
      isSoupPotRepeat: false,
    };
    recalcDayCalScale(day.meals, plan.targets || calcDailyTargets(profile), customRecipes);
    return { plan, addedRecipe: chosen, slotKey };
  }

  // ===== 🆘 КНОПКА «УСТАЛ / ДО 12 МИН» НА ЛЮБОЙ ДЕНЬ =====
  function makeLazyDay(plan, dayIndex, profile) {
    const day = plan.days[dayIndex];
    if (!day) return { plan, swappedMeal: null, recipe: null };

    const targetMealKey = day.meals.dinner ? 'dinner' : (day.meals.lunch ? 'lunch' : Object.keys(day.meals)[0]);
    if (!targetMealKey) return { plan, swappedMeal: null, recipe: null };

    const curEntry = day.meals[targetMealKey];
    const curRecipe = findRecipe(curEntry.recipeId);
    const curKcal = curRecipe ? curRecipe.kcal : 420;

    // Берём быстрые блюда из пула (сначала того же приёма, затем вообще любые быстрые кроме сладких завтраков для ужина)
    let pool = getCandidatePool(targetMealKey, { ...profile, maxCookTime: 99 })
      .filter(r => r.id !== curEntry.recipeId && r.time <= 12);

    if (pool.length === 0) {
      pool = getCandidatePool(targetMealKey, { ...profile, maxCookTime: 99 })
        .filter(r => r.id !== curEntry.recipeId && r.time <= 15);
    }
    if (pool.length === 0) {
      const selectedAppliances = getSelectedAppliancesSet(profile);
      const customStops = (profile.customStops || []).map(s => String(s || '').trim().toLowerCase()).filter(Boolean);
      const dislikes = profile.dislikes || [];
      pool = window.RECIPES_DB.filter(r =>
        r.time <= 12 &&
        r.meal !== 'snack' &&
        r.id !== curEntry.recipeId &&
        (!profile.diet || (r.diets || []).includes(profile.diet)) &&
        !hasAllergenConflict(r, profile.allergies) &&
        !dislikes.some(d => isBlockedByDislike(r, d, true)) &&
        !hasCustomStopConflict(r, customStops) &&
        hasRequiredAppliances(r, selectedAppliances)
      );
      if (pool.length === 0) {
        pool = window.RECIPES_DB.filter(r =>
          r.time <= 15 &&
          r.meal !== 'snack' &&
          r.id !== curEntry.recipeId &&
          !hasAllergenConflict(r, profile.allergies) &&
          !hasCustomStopConflict(r, customStops) &&
          hasRequiredAppliances(r, selectedAppliances)
        );
      }
    }
    if (pool.length === 0) return { plan, swappedMeal: null, recipe: null };

    // Сортируем по близости КБЖУ и минимальному времени готовки
    pool.sort((a, b) => {
      const scoreA = Math.abs(a.kcal - curKcal) + a.time * 6;
      const scoreB = Math.abs(b.kcal - curKcal) + b.time * 6;
      return scoreA - scoreB;
    });

    const chosen = pool[Math.floor(Math.random() * Math.min(3, pool.length))];

    // Отвязываем кастрюлю супа, если заменили её часть
    if (curEntry.isSoupPotCookDay && plan.days[dayIndex + 1]?.meals?.[targetMealKey]?.isSoupPotRepeat) {
      plan.days[dayIndex + 1].meals[targetMealKey].isSoupPotRepeat = false;
    }
    if (curEntry.isSoupPotRepeat && plan.days[dayIndex - 1]?.meals?.[targetMealKey]?.isSoupPotCookDay) {
      plan.days[dayIndex - 1].meals[targetMealKey].isSoupPotCookDay = false;
      plan.days[dayIndex - 1].meals[targetMealKey].soupPotDays = 1;
    }

    day.meals[targetMealKey] = {
      ...curEntry,
      recipeId: chosen.id,
      isBatchRepeat: false,
      isBatchCookDay: false,
      isSoupPotRepeat: false,
      isSoupPotCookDay: false,
      soupPotDays: 1,
      skipped: false,
      isLazySwap: true,
    };
    recalcDayCalScale(day.meals, plan.targets || calcDailyTargets(profile));
    return { plan, swappedMeal: targetMealKey, recipe: chosen };
  }

  // ===== 🔄 УМНАЯ СВЯЗКА «ОДНА ОСНОВА НА 2 ДНЯ» (курица, индейка, гречка, рис...) =====
  const SHARED_BASE_LABELS = {
    chicken_breast: 'куриное филе',
    chicken_thigh: 'куриное бедро',
    turkey_fillet: 'филе индейки',
    beef_mince: 'фарш',
    buckwheat: 'гречку',
    rice: 'рис',
    bulgur: 'булгур',
    potato: 'картофель',
    pasta: 'макароны',
  };

  function detectSharedBasePrep(plan, customRecipes = []) {
    const hints = {}; // key: `${dayIdx}_${mealKey}` -> { type: 'cook'|'reuse', baseName, partnerDay }
    const slots = ['lunch', 'dinner'];

    for (let d = 0; d < plan.days.length - 1; d++) {
      const dayA = plan.days[d];
      const dayB = plan.days[d + 1];

      for (const mA of slots) {
        const eA = dayA.meals[mA];
        if (!eA || eA.skipped || eA.isSoupPotCookDay || eA.isSoupPotRepeat || eA.isBatchCookDay || eA.isBatchRepeat) continue;
        const rA = findRecipe(eA.recipeId, customRecipes);
        if (!rA) continue;
        const basesA = (rA.ingredients || []).map(i => i.id).filter(id => SHARED_BASE_LABELS[id]);
        if (basesA.length === 0) continue;

        for (const mB of slots) {
          const eB = dayB.meals[mB];
          if (!eB || eB.skipped || eB.recipeId === eA.recipeId || eB.isSoupPotRepeat || eB.isBatchRepeat) continue;
          const rB = findRecipe(eB.recipeId, customRecipes);
          if (!rB) continue;
          const shared = basesA.find(id => (rB.ingredients || []).some(i => i.id === id));
          if (shared) {
            const keyA = `${d}_${mA}`;
            const keyB = `${d + 1}_${mB}`;
            if (!hints[keyA] && !hints[keyB]) {
              hints[keyA] = { type: 'cook', baseName: SHARED_BASE_LABELS[shared], partnerDay: dayB.dayShort };
              hints[keyB] = { type: 'reuse', baseName: SHARED_BASE_LABELS[shared], partnerDay: dayA.dayShort };
            }
          }
        }
      }
    }
    return hints;
  }

  // ===== 🛍️ ЗАМЕНЫ В МАГАЗИНЕ («Нет на полке → чем заменить») =====
  const STORE_SUB_OVERRIDES = {
    broccoli: [{ name: 'Цветная капуста' }, { name: 'Стручковая фасоль' }, { name: 'Кабачок' }],
    zucchini: [{ name: 'Баклажан' }, { name: 'Брокколи' }, { name: 'Стручковая фасоль' }],
    avocado: [
      { name: 'Оливковое масло + огурец' },
      { name: 'Хумус', allergens: ['sesame'] },
      { name: 'Орехи / семечки', allergens: ['nuts', 'seeds'] },
      { name: 'Маслины / оливки' },
    ],
    salmon: [
      { name: 'Форель', allergens: ['fish'] },
      { name: 'Скумбрия', allergens: ['fish'] },
      { name: 'Филе минтая', allergens: ['fish'] },
    ],
    shrimp: [
      { name: 'Кальмар', allergens: ['seafood'] },
      { name: 'Филе минтая', allergens: ['fish'] },
      { name: 'Куриное филе' },
    ],
    greek_yogurt: [
      { name: 'Сметана 10-15%', allergens: ['lactose'] },
      { name: 'Мягкий творог 0-5%', allergens: ['lactose'] },
      { name: 'Кефир 2.5%', allergens: ['lactose'] },
      { name: 'Кокосовый йогурт (без лактозы)' },
    ],
    greens: [{ name: 'Зелёный лук' }, { name: 'Листья салата / руккола' }, { name: 'Шпинат' }],
    berries: [{ name: 'Замороженные ягоды' }, { name: 'Яблоко' }, { name: 'Банан' }],
    beans: [{ name: 'Нут консервированный' }, { name: 'Белая фасоль конс.' }, { name: 'Чечевица красная' }],
    chickpeas: [{ name: 'Фасоль красная конс.' }, { name: 'Белая фасоль конс.' }, { name: 'Чечевица красная' }],
    lentils: [{ name: 'Нут консервированный' }, { name: 'Горох колотый' }, { name: 'Фасоль красная конс.' }],
    dry_peas: [{ name: 'Чечевица красная' }, { name: 'Нут консервированный' }, { name: 'Фасоль красная конс.' }],
  };

  function getStoreSubOptions(ingId, allergies = []) {
    const alSet = new Set(Array.isArray(allergies) ? allergies : []);
    const isIngAllowed = (id) => !(INGREDIENT_ALLERGEN_MAP[id] || []).some(a => alSet.has(a));
    if (STORE_SUB_OVERRIDES[ingId]) {
      return STORE_SUB_OVERRIDES[ingId]
        .filter(opt => !(opt.allergens || []).some(a => alSet.has(a)))
        .slice(0, 3)
        .map((opt, i) => ({ id: `${ingId}_sub_${i}`, name: opt.name }));
    }
    const swaps = getSwapOptions(ingId, 100);
    if (swaps && swaps.length > 0) {
      return swaps.filter(s => isIngAllowed(s.id)).slice(0, 3).map(s => ({ id: s.id, name: s.name }));
    }
    const db = window.INGREDIENTS_DB[ingId];
    if (!db) return [];
    return Object.entries(window.INGREDIENTS_DB)
      .filter(([id, item]) => id !== ingId && item.cat === db.cat && isIngAllowed(id))
      .slice(0, 3)
      .map(([id, item]) => ({ id, name: item.name }));
  }

  // Продукты, которые реально продаются на развес / поштучно (мясо, рыба, свежие овощи/фрукты, сыр, орехи).
  // Фасованное (крупы, молочка, консервы, масла, хлеб) всегда считается упаковками.
  const WEIGHT_OR_PIECE_IDS = new Set([
    // Мясо, птица, фарш, рыба, гастрономия (кроме консервов)
    'chicken_breast', 'chicken_thigh', 'chicken_drumstick', 'chicken_liver',
    'turkey_fillet', 'beef', 'beef_mince', 'chicken_mince',
    'pork_loin', 'pork_neck', 'pork_mince',
    'salmon', 'pollock', 'shrimp', 'mackerel', 'cod', 'herring', 'ham', 'sausages',
    // Свежие овощи и фрукты (в дополнение к db.soldByWeight)
    'sweet_potato', 'garlic', 'cabbage', 'broccoli', 'cauliflower',
    'zucchini', 'eggplant', 'mushrooms', 'greens', 'avocado',
    'lemon', 'chinese_cabbage', 'radish', 'pumpkin', 'celery',
    // Весовые сыры и орехи/семена
    'cheese', 'cheese_light', 'feta', 'parmesan', 'nuts', 'seeds',
  ]);

  function canBuyByWeightOrPiece(ingId, db) {
    if (!db) return true;
    return Boolean(db.soldByWeight) || WEIGHT_OR_PIECE_IDS.has(ingId);
  }

  function optimizePlanForBudget(plan, profile, { usePromos = true, customRecipes = [], ownedIds = null } = {}) {
    const store = getStore(profile.storeId);
    const storeCid = store.country || profile.country || 'ru';
    const cMeta = getCountryMeta(storeCid);
    const storeFactor = getStorePriceFactor(store);
    const promos = usePromos ? getStorePromos(store.id) : null;
    const budget = Number(profile.weeklyBudget) || cMeta.defaultWeeklyBudget || 6000;
    const targets = plan.targets || calcDailyTargets(profile);
    const tastePrefs = profile.tastePrefs || {};
    const swipes = profile.swipes || {};

    const extraOwned = ownedIds ? Object.keys(ownedIds).filter(k => ownedIds[k]) : [];
    const fridgeSet = expandFridgeIds([
      ...(profile.fridgeIds || []),
      ...extraOwned,
      ...Object.keys(profile.carryoverStock || {}).filter(k => (profile.carryoverStock[k] || 0) > 0),
    ]);
    const fridgeOwnedIds = { ...(ownedIds || {}) };
    fridgeSet.forEach(id => { fridgeOwnedIds[id] = true; });

    const periodDays = Number(profile.periodDays) || 7;
    const periodFactor = periodDays / 7;
    const userCountryPrices = (profile.priceOverrides && profile.priceOverrides[storeCid]) || null;

    const byGramsMode = profile.priceCalcMode === 'grams';
    const estimateIngPackCost = (ingId, needQty) => {
      if (!needQty || needQty <= 0) return 0;
      const db = window.INGREDIENTS_DB[ingId];
      if (!db) return 0;
      let boughtQty = needQty;
      if (!(byGramsMode && canBuyByWeightOrPiece(ingId, db))) {
        if (db.packQty && !db.soldByWeight) {
          boughtQty = Math.max(1, Math.ceil(needQty / db.packQty)) * db.packQty;
        } else if (db.soldByWeight) {
          boughtQty = Math.max(100, Math.ceil(needQty / 50) * 50);
        }
      }
      const isPerUnit = db.pricePerUnit != null;
      const crowdP = getCrowdPrice(storeCid, store.id, ingId);
      const storeJsonP = getStoreJsonPrice(storeCid, store.id, ingId);
      const customUnitPrice = (userCountryPrices && userCountryPrices[ingId] != null && Number(userCountryPrices[ingId]) > 0)
        ? Number(userCountryPrices[ingId])
        : (crowdP != null && crowdP > 0
            ? crowdP
            : (storeJsonP != null && storeJsonP > 0 ? storeJsonP : null));
      let reg;
      if (customUnitPrice != null) {
        reg = roundMoneyVal(isPerUnit ? boughtQty * customUnitPrice : (boughtQty / 100) * customUnitPrice, storeCid);
      } else {
        const cFactor = getIngredientCountryFactor(ingId, storeCid);
        const catStoreFactor = getStoreCategoryFactor(store, db.cat);
        const base = (isPerUnit ? boughtQty * db.pricePerUnit : (boughtQty / 100) * db.pricePer100) * cFactor;
        reg = roundMoneyVal(base * catStoreFactor, storeCid);
      }
      const disc = (promos && promos[ingId]) ? promos[ingId] : 0;
      return disc > 0 ? roundMoneyVal(reg * (1 - disc / 100), storeCid) : reg;
    };

    const estimateSwapPackDelta = (curRecipe, candRecipe, entry, cartById) => {
      const mult = (entry.portionFactor || 1) * (entry.calScale || 1) * periodFactor;
      const deltaQty = {};
      for (const ing of (curRecipe.ingredients || [])) {
        if (!ing.qty || ing.qty <= 0) continue;
        deltaQty[ing.id] = (deltaQty[ing.id] || 0) - ing.qty * mult;
      }
      for (const ing of (candRecipe.ingredients || [])) {
        if (!ing.qty || ing.qty <= 0) continue;
        deltaQty[ing.id] = (deltaQty[ing.id] || 0) + ing.qty * mult;
      }

      let checkoutDelta = 0; // positive = money saved on receipt
      for (const [ingId, dQty] of Object.entries(deltaQty)) {
        if (Math.abs(dQty) < 0.01 || fridgeSet.has(ingId)) continue;
        const cartItem = cartById[ingId];
        if (cartItem && cartItem.owned) continue;
        const db = window.INGREDIENTS_DB[ingId];
        if (!db) continue;

        const curNeeded = cartItem ? cartItem.qty : 0;
        const newNeeded = Math.max(0, curNeeded + dQty);
        const curPackCost = cartItem ? cartItem.price : 0;
        if (newNeeded <= 0.01) {
          checkoutDelta += curPackCost;
        } else if (dQty > 0 && cartItem && dQty <= (cartItem.leftoverQty || 0)) {
          // Fits completely inside the leftover of an already-bought pack -> 0 extra receipt cost
          continue;
        } else {
          const newPackCost = estimateIngPackCost(ingId, newNeeded);
          checkoutDelta += (curPackCost - newPackCost);
        }
      }
      return checkoutDelta;
    };

    for (let iter = 0; iter < 60; iter++) {
      const summary = computePlanSummary(plan, profile, fridgeOwnedIds, { usePromos, customRecipes, skipExtras: true });
      if (summary.remainingToBuyTotal <= budget) break;

      const cartIngs = new Set((summary.shoppingList || []).map(i => i.id));
      const cartById = {};
      (summary.shoppingList || []).forEach(i => { cartById[i.id] = i; });

      const tryPass = (allowRep, rescueMode = false) => {
        const usedWeekIds = new Set();
        plan.days.forEach(d => Object.values(d.meals || {}).forEach(e => { if (e && e.recipeId) usedWeekIds.add(e.recipeId); }));
        const topSwaps = [];

        plan.days.forEach((day, dIdx) => {
          Object.entries(day.meals).forEach(([mealKey, entry]) => {
            if (entry.skipped) return;
            const curRecipe = findRecipe(entry.recipeId, customRecipes);
            if (!curRecipe) return;
            const curCost = calcRecipeBaseCost(curRecipe, storeFactor, promos, fridgeSet) * entry.portionFactor * entry.calScale;
            const curLux = (curRecipe.ingredients || []).filter(i => LUXURY_INGREDIENTS.has(i.id)).length;
            const pool = getCandidatePool(getSlotPoolKey(mealKey), profile);

            const otherDayRecipes = [];
            Object.entries(day.meals).forEach(([mk, e2]) => {
              if (mk === mealKey || !e2 || e2.skipped) return;
              const r2 = findRecipe(e2.recipeId, customRecipes);
              if (r2) otherDayRecipes.push(r2);
            });
            const curDayEval = rescueMode ? null : evaluateDayCombo([...otherDayRecipes, curRecipe], targets);
            const sameDayIds = new Set(otherDayRecipes.map(r2 => r2.id));

            for (const cand of pool) {
              if (cand.id === curRecipe.id) continue;
              if (sameDayIds.has(cand.id)) continue;
              if (!allowRep && usedWeekIds.has(cand.id)) continue;
              const candCost = calcRecipeBaseCost(cand, storeFactor, promos, fridgeSet) * entry.portionFactor * entry.calScale;
              const packDelta = estimateSwapPackDelta(curRecipe, cand, entry, cartById);
              if (rescueMode) {
                if (packDelta <= 1 && candCost >= curCost) continue;
              } else {
                if (candCost >= curCost * 0.99 && packDelta <= 5 * storeFactor) continue;
              }

              const candLux = (cand.ingredients || []).filter(i => LUXURY_INGREDIENTS.has(i.id)).length;
              const reusedIngs = (cand.ingredients || []).filter(i => cartIngs.has(i.id)).length;
              const newIngs = Math.max(0, (cand.ingredients || []).length - reusedIngs);

              let prefPenalty = 0;
              if (swipes[cand.id] === 'dislike') prefPenalty += 120 * storeFactor;
              if (!rescueMode) {
                for (const cid of getRecipeTasteCategories(cand)) {
                  if (tastePrefs[cid] === 'dislike') prefPenalty += 45 * storeFactor;
                }
              }

              let gain;
              if (rescueMode) {
                gain = packDelta * 1.2
                  + (curCost - candCost) * 0.4
                  + (curLux - candLux) * (35 * storeFactor)
                  + (reusedIngs - newIngs) * (15 * storeFactor)
                  - prefPenalty;
              } else {
                const candDayEval = evaluateDayCombo([...otherDayRecipes, cand], targets);
                const macroDelta = (curDayEval.valid && candDayEval.valid)
                  ? (curDayEval.macroError - candDayEval.macroError) * 35 * storeFactor
                  : 0;
                const proteinPenalty = Math.max(0, candDayEval.proteinRepeatPenalty - curDayEval.proteinRepeatPenalty) * 0.8 * storeFactor;
                gain = (curCost - candCost) * 0.5
                  + packDelta * 0.85
                  + (curLux - candLux) * (45 * storeFactor)
                  + (reusedIngs - newIngs) * (18 * storeFactor)
                  + macroDelta
                  - prefPenalty
                  - proteinPenalty;
              }

              if (gain > 0) {
                topSwaps.push({ dIdx, mealKey, recipeId: cand.id, gain });
              }
            }
          });
        });

        if (topSwaps.length === 0) return null;
        topSwaps.sort((a, b) => b.gain - a.gain);
        const checkLimit = Math.min(rescueMode ? 18 : 6, topSwaps.length);
        let bestVerified = null;
        let bestNewTotal = summary.remainingToBuyTotal;

        for (let i = 0; i < checkLimit; i++) {
          const cand = topSwaps[i];
          const dayMeals = plan.days[cand.dIdx].meals;
          const origEntry = { ...dayMeals[cand.mealKey] };
          const origScales = {};
          Object.keys(dayMeals).forEach(k => { origScales[k] = dayMeals[k].calScale; });

          dayMeals[cand.mealKey] = { ...origEntry, recipeId: cand.recipeId };
          recalcDayCalScale(dayMeals, targets, customRecipes);
          const testSum = computePlanSummary(plan, profile, fridgeOwnedIds, { usePromos, customRecipes, skipExtras: true });

          // Restore before picking the winner
          dayMeals[cand.mealKey] = origEntry;
          Object.keys(origScales).forEach(k => { dayMeals[k].calScale = origScales[k]; });

          if (testSum.remainingToBuyTotal < bestNewTotal) {
            bestNewTotal = testSum.remainingToBuyTotal;
            bestVerified = cand;
          }
        }
        return bestVerified;
      };

      // 1) Сбалансированный проход; 2) С повторами; 3) Жёсткий бюджет-режим (максимум экономии на чеке)
      let bestSwap = tryPass(Boolean(profile.allowRepeats), false);
      if (!bestSwap && !profile.allowRepeats) {
        bestSwap = tryPass(true, false);
      }
      if (!bestSwap) {
        bestSwap = tryPass(true, true);
      }

      if (!bestSwap) break;
      const prev = plan.days[bestSwap.dIdx].meals[bestSwap.mealKey];
      if (prev.isSoupPotCookDay && plan.days[bestSwap.dIdx + 1]?.meals?.[bestSwap.mealKey]?.isSoupPotRepeat) {
        plan.days[bestSwap.dIdx + 1].meals[bestSwap.mealKey].isSoupPotRepeat = false;
      }
      if (prev.isSoupPotRepeat && plan.days[bestSwap.dIdx - 1]?.meals?.[bestSwap.mealKey]?.isSoupPotCookDay) {
        plan.days[bestSwap.dIdx - 1].meals[bestSwap.mealKey].isSoupPotCookDay = false;
        plan.days[bestSwap.dIdx - 1].meals[bestSwap.mealKey].soupPotDays = 1;
      }
      plan.days[bestSwap.dIdx].meals[bestSwap.mealKey] = {
        ...prev,
        recipeId: bestSwap.recipeId,
        isBatchRepeat: false,
        isBatchCookDay: false,
        isSoupPotRepeat: false,
        isSoupPotCookDay: false,
        soupPotDays: 1,
      };
      recalcDayCalScale(plan.days[bestSwap.dIdx].meals, targets, customRecipes);
    }

    return plan;
  }

  // ===== 2. УМНЫЙ ГЕНЕРАТОР БЛЮДА ПО ЗАПРОСУ («Хочу шаурму ПП до 200 ₽») =====
  function generateCustomDish(queryText, mealKey, maxPrice, profile) {
    const q = (queryText || '').trim().toLowerCase();
    const store = getStore(profile.storeId);
    const promos = getStorePromos(store.id);

    // 1. Сначала ищем в расширенной библиотеке «хотелок»
    for (const tpl of (window.CRAVING_TEMPLATES || [])) {
      if (tpl.keywords.some(kw => q.includes(kw))) {
        const clone = structuredClone(tpl.recipe);
        clone.id = `custom_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        clone.meal = mealKey || clone.meal;
        // Если задан жёсткий лимит цены - слегка оптимизируем дорогие ингредиенты
        const cMeta = getCountryMeta(store.country || profile.country || 'ru');
        const storeFactor = getStorePriceFactor(store);
        const minThreshold = 60 * (cMeta.priceScale || 1);
        if (maxPrice && maxPrice > minThreshold) {
          const curCost = calcRecipeBaseCost(clone, storeFactor, promos, null, store.country || profile.country);
          if (curCost > maxPrice) {
            const ratio = Math.max(0.65, maxPrice / curCost);
            clone.ingredients = clone.ingredients.map(i => ({
              ...i,
              qty: window.INGREDIENTS_DB[i.id]?.unit === 'шт' ? Math.max(1, Math.round(i.qty * ratio)) : Math.max(15, Math.round((i.qty * ratio) / 5) * 5),
            }));
            clone.kcal = Math.round(clone.kcal * ratio);
            clone.p = Math.round(clone.p * ratio);
            clone.f = Math.round(clone.f * ratio);
            clone.c = Math.round(clone.c * ratio);
          }
        }
        return clone;
      }
    }

    // 2. Ищем совпадение по ключевым словам в основной базе
    const tokens = q.split(/[\s,.-]+/).filter(w => w.length >= 3);
    let bestMatch = null;
    let bestHits = 0;
    for (const r of window.RECIPES_DB) {
      const hay = (r.name + ' ' + r.ingredients.map(i => window.INGREDIENTS_DB[i.id]?.name || '').join(' ')).toLowerCase();
      let hits = 0;
      for (const t of tokens) {
        if (hay.includes(t)) hits++;
      }
      if (hits > bestHits) {
        bestHits = hits;
        bestMatch = r;
      }
    }
    if (bestMatch && bestHits > 0) {
      const clone = structuredClone(bestMatch);
      clone.id = `custom_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      clone.meal = mealKey || clone.meal;
      return clone;
    }

    // 3. Синтезируем персональное блюдо на лету из упомянутых продуктов или сбалансированной основы
    const matchedIngs = [];
    for (const [id, db] of Object.entries(window.INGREDIENTS_DB)) {
      const firstWord = db.name.toLowerCase().split(' ')[0].slice(0, 5);
      if (q.includes(firstWord)) {
        matchedIngs.push({ id, qty: db.unit === 'шт' ? 2 : 110 });
      }
    }

    if (matchedIngs.length < 2) {
      if (profile.diet === 'vegan') {
        matchedIngs.push({ id: 'chickpeas', qty: 120 }, { id: 'rice', qty: 70 }, { id: 'tomato', qty: 90 }, { id: 'olive_oil', qty: 8 });
      } else if (profile.diet === 'vegetarian') {
        matchedIngs.push({ id: 'eggs', qty: 2 }, { id: 'cheese', qty: 35 }, { id: 'tomato', qty: 90 }, { id: 'bread', qty: 50 });
      } else {
        matchedIngs.push({ id: 'chicken_breast', qty: 140 }, { id: 'rice', qty: 75 }, { id: 'cucumber', qty: 80 }, { id: 'olive_oil', qty: 8 });
      }
    }

    const titleCap = queryText.trim()
      ? queryText.trim().charAt(0).toUpperCase() + queryText.trim().slice(1)
      : 'Домашнее блюдо по запросу';

    return {
      id: `custom_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: `${titleCap} (ПП-версия)`,
      meal: mealKey || 'lunch',
      emoji: '✨',
      diets: ['omnivore', 'pescatarian', 'vegetarian', 'vegan'],
      allergens: [],
      dislikes: [],
      appliances: ['stove', 'oven'],
      time: 20,
      kidFriendly: true,
      batchFriendly: false,
      tasteGroup: 'По твоему запросу',
      kcal: 455, p: 32, f: 14, c: 48,
      ingredients: matchedIngs.slice(0, 6),
      steps: [
        'Подготовьте и нарежьте все основные ингредиенты.',
        'Приготовьте белковую основу и гарнир на сковороде или в духовке с минимальным количеством масла (12-15 минут).',
        'Подавайте со свежими овощами и любимыми специями.'
      ]
    };
  }

  // ===== АГРЕГАЦИЯ КОРЗИНЫ, АКЦИЙ, ХОЛОДИЛЬНИКА И СРАВНЕНИЯ МАГАЗИНОВ =====
  function computePlanSummary(plan, profile, ownedIds = {}, { usePromos = true, customRecipes = [], recipeEdits = null, skipExtras = false } = {}) {
    const store = getStore(profile.storeId);
    const storeFactor = getStorePriceFactor(store);
    const promos = usePromos ? getStorePromos(store.id) : null;
    const fridgeSet = expandFridgeIds(profile.fridgeIds || []);
    const ingredientsMap = {};

    let totalKcal = 0, totalP = 0, totalF = 0, totalC = 0;

    const daySummaries = plan.days.map(day => {
      let dCost = 0, dKcal = 0, dP = 0, dF = 0, dC = 0;

      Object.entries(day.meals).forEach(([, entry]) => {
        if (entry.skipped) return;
        const rawRecipe = findRecipe(entry.recipeId, customRecipes);
        if (!rawRecipe) return;
        const recipe = resolveRecipe(rawRecipe, recipeEdits, profile.dislikes);

        const scale = entry.calScale || 1;
        const extraGuests = Number(entry.extraGuests) || 0;
        const pFactor = Math.max(1, (entry.portionFactor || 1) + extraGuests);
        const totalMult = scale * pFactor;

        dKcal += Math.round(recipe.kcal * scale);
        dP += Math.round(recipe.p * scale);
        dF += Math.round(recipe.f * scale);
        dC += Math.round(recipe.c * scale);

        const mealCost = Math.round(calcRecipeBaseCost(recipe, storeFactor, promos) * totalMult);
        dCost += mealCost;

        for (const ing of recipe.ingredients) {
          if (!ing.qty || ing.qty <= 0) continue;
          const db = window.INGREDIENTS_DB[ing.id];
          if (!db && !ing.customName) continue;
          const estDb = db || estimateCustomIngBaseDb(ing.customName);
          if (!ingredientsMap[ing.id]) {
            ingredientsMap[ing.id] = {
              id: ing.id,
              name: db ? db.name : ing.customName,
              cat: db ? db.cat : (ing.customCat || 'Из моих рецептов'),
              unit: db ? db.unit : (ing.customUnit || 'г'),
              qty: 0,
              basePriceRegular: 0,
              isCustomIng: !db,
              estDbId: (!db && estDb) ? estDb._id : null,
            };
          }
          const addQty = ing.qty * totalMult;
          ingredientsMap[ing.id].qty += addQty;
          const priceSrc = db || estDb;
          if (priceSrc) {
            if (priceSrc.pricePerUnit != null) {
              ingredientsMap[ing.id].basePriceRegular += addQty * priceSrc.pricePerUnit;
            } else {
              ingredientsMap[ing.id].basePriceRegular += (addQty / 100) * priceSrc.pricePer100;
            }
          }
        }
      });

      totalKcal += dKcal;
      totalP += dP;
      totalF += dF;
      totalC += dC;

      return { dCost, dKcal, dP, dF, dC };
    });

    let promoSavings = 0;
    let fridgeSavings = 0;
    let carryoverSavings = 0;
    let eatenTotalCost = 0;
    let baseCheckoutSum = 0;
    let freshTotal = 0;
    let pantryTotal = 0;
    const carryoverStock = profile.carryoverStock || {};
    const periodDays = Number(profile.periodDays) || 7;
    const periodFactor = periodDays / 7;
    const periodMeta = getPeriodMeta(periodDays);
    const byGramsMode = profile.priceCalcMode === 'grams';
    const freshCats = new Set(['Овощи и фрукты', 'Молочка и яйца', 'Хлеб и выпечка', 'Мясо и рыба']);

    const shoppingList = Object.values(ingredientsMap).map(item => {
      const db = window.INGREDIENTS_DB[item.id];
      const rawPeriodQty = item.qty * periodFactor;
      const neededQty = item.unit === 'шт'
        ? Math.ceil(rawPeriodQty)
        : Math.ceil(rawPeriodQty / 10) * 10;

      // Вычитаем остатки, перенесённые с прошлого периода
      const availCarry = Math.max(0, Number(carryoverStock[item.id] || 0));
      const usedFromCarry = Math.min(neededQty, availCarry);
      const netNeededQty = Math.max(0, neededQty - usedFromCarry);

      let boughtQty = 0;
      let packsCount = null;
      let packLabel = null;
      let shortfallQty = 0;
      let leftoverQty = Math.max(0, availCarry - usedFromCarry);
      const coveredByCarryover = netNeededQty === 0 && usedFromCarry > 0;

      if (netNeededQty > 0) {
        if (byGramsMode && canBuyByWeightOrPiece(item.id, db)) {
          boughtQty = netNeededQty;
        } else if (db && db.packQty && !db.soldByWeight) {
          const floorPacks = Math.floor(netNeededQty / db.packQty);
          const remainder = netNeededQty - floorPacks * db.packQty;
          const skipExtraPack = item.unit !== 'шт' &&
            floorPacks >= 1 &&
            remainder > 0 &&
            remainder <= db.packQty * 0.12 &&
            remainder <= netNeededQty * 0.10 &&
            remainder <= 50;
          packsCount = skipExtraPack
            ? floorPacks
            : Math.max(1, Math.ceil(netNeededQty / db.packQty));
          boughtQty = packsCount * db.packQty;
          packLabel = db.packLabel;
          if (boughtQty >= netNeededQty) {
            leftoverQty += boughtQty - netNeededQty;
          } else {
            shortfallQty = netNeededQty - boughtQty;
          }
        } else if (db && db.soldByWeight) {
          boughtQty = Math.max(100, Math.ceil(netNeededQty / 50) * 50);
          leftoverQty += Math.max(0, boughtQty - netNeededQty);
        } else {
          boughtQty = netNeededQty;
        }
      }

      const priceDb = db || (item.estDbId ? window.INGREDIENTS_DB[item.estDbId] : null);
      const cid = store.country || 'ru';
      const cFactor = getIngredientCountryFactor(db ? item.id : (item.estDbId || item.id), cid);
      const catStoreFactor = getStoreCategoryFactor(store, item.cat);
      if (usedFromCarry > 0 && priceDb) {
        const carryBase = (priceDb.pricePerUnit != null
          ? usedFromCarry * priceDb.pricePerUnit
          : (usedFromCarry / 100) * priceDb.pricePer100) * cFactor;
        carryoverSavings = roundMoneyVal(carryoverSavings + carryBase * catStoreFactor, cid);
      }

      const unitBaseCost = (boughtQty > 0 && priceDb)
        ? (priceDb.pricePerUnit != null ? boughtQty * priceDb.pricePerUnit : (boughtQty / 100) * priceDb.pricePer100) * cFactor
        : 0;
      baseCheckoutSum += unitBaseCost;

      const userCountryPrices = (profile.priceOverrides && profile.priceOverrides[cid]) || null;
      const crowdUnitPrice = getCrowdPrice(cid, store.id, item.id);
      const storeJsonPrice = getStoreJsonPrice(cid, store.id, item.id);
      const isUserOrCrowdPrice = Boolean(
        (userCountryPrices && userCountryPrices[item.id] != null && Number(userCountryPrices[item.id]) > 0) ||
        (crowdUnitPrice != null && crowdUnitPrice > 0)
      );
      const customUnitPrice = (userCountryPrices && userCountryPrices[item.id] != null && Number(userCountryPrices[item.id]) > 0)
        ? Number(userCountryPrices[item.id])
        : (crowdUnitPrice != null && crowdUnitPrice > 0
            ? crowdUnitPrice
            : (storeJsonPrice != null && storeJsonPrice > 0 ? storeJsonPrice : null));
      const isPerUnit = priceDb ? (priceDb.pricePerUnit != null) : (item.unit === 'шт');

      const regularCheckoutPrice = customUnitPrice != null
        ? roundMoneyVal(boughtQty > 0 ? (isPerUnit ? boughtQty * customUnitPrice : (boughtQty / 100) * customUnitPrice) : 0, cid)
        : roundMoneyVal(unitBaseCost * catStoreFactor, cid);
      const regularEatenPrice = customUnitPrice != null
        ? roundMoneyVal((isPerUnit ? neededQty * customUnitPrice : (neededQty / 100) * customUnitPrice), cid)
        : roundMoneyVal(item.basePriceRegular * cFactor * periodFactor * catStoreFactor, cid);

      const discountPct = (boughtQty > 0 && promos && promos[item.id]) ? promos[item.id] : 0;
      const finalPrice = discountPct > 0
        ? roundMoneyVal(regularCheckoutPrice * (1 - discountPct / 100), cid)
        : regularCheckoutPrice;
      const finalEatenPrice = discountPct > 0
        ? roundMoneyVal(regularEatenPrice * (1 - discountPct / 100), cid)
        : regularEatenPrice;

      if (discountPct > 0) promoSavings = roundMoneyVal(promoSavings + (regularCheckoutPrice - finalPrice), cid);
      eatenTotalCost = roundMoneyVal(eatenTotalCost + finalEatenPrice, cid);

      const isFresh = freshCats.has(item.cat) && item.id !== 'berries' && item.id !== 'broccoli' && item.id !== 'green_beans' && item.id !== 'tuna_can';
      if (isFresh) freshTotal = roundMoneyVal(freshTotal + finalPrice, cid);
      else pantryTotal = roundMoneyVal(pantryTotal + finalPrice, cid);

      const isFromFridge = fridgeSet.has(item.id);
      const isOwned = coveredByCarryover || Boolean(ownedIds[item.id]);
      if (isFromFridge) fridgeSavings = roundMoneyVal(fridgeSavings + finalPrice, cid);

      const leftoverEstValue = leftoverQty > 0 && db
        ? roundMoneyVal((db.pricePerUnit != null ? leftoverQty * db.pricePerUnit : (leftoverQty / 100) * db.pricePer100) * cFactor * catStoreFactor, cid)
        : 0;

      return {
        ...item,
        qty: neededQty,
        usedFromCarry,
        netNeededQty,
        coveredByCarryover,
        boughtQty,
        packsCount,
        packLabel,
        shortfallQty,
        leftoverQty,
        leftoverEstValue,
        isFresh,
        soldByWeight: Boolean(db?.soldByWeight),
        price: finalPrice,
        oldPrice: regularCheckoutPrice,
        eatenPrice: finalEatenPrice,
        discountPct,
        hasCustomPrice: isUserOrCrowdPrice,
        fromFridge: isFromFridge,
        owned: isOwned,
      };
    }).sort((a, b) => a.cat.localeCompare(b.cat) || b.price - a.price);

    // Сводка остатков на следующую неделю (все неиспользованные остатки упаковок + остатки из прошлого переноса)
    const nextWeekLeftoversMap = {};
    shoppingList.forEach(item => {
      if (item.leftoverQty > 0) {
        nextWeekLeftoversMap[item.id] = {
          id: item.id,
          name: item.name,
          cat: item.cat,
          unit: item.unit,
          qty: item.leftoverQty,
          value: item.leftoverEstValue,
        };
      }
    });
    const storeCid = store.country || 'ru';
    Object.entries(carryoverStock).forEach(([id, qty]) => {
      if (qty > 0 && !ingredientsMap[id] && window.INGREDIENTS_DB[id]) {
        const db = window.INGREDIENTS_DB[id];
        const cFactor = getIngredientCountryFactor(id, storeCid);
        const catStoreFactor = getStoreCategoryFactor(store, db.cat);
        const val = roundMoneyVal((db.pricePerUnit != null ? qty * db.pricePerUnit : (qty / 100) * db.pricePer100) * cFactor * catStoreFactor, storeCid);
        nextWeekLeftoversMap[id] = {
          id,
          name: db.name,
          cat: db.cat,
          unit: db.unit,
          qty,
          value: val,
        };
      }
    });
    const nextWeekLeftovers = Object.values(nextWeekLeftoversMap)
      .map(item => ({
        ...item,
        freshness: getFridgeItemFreshness(item.id, profile?.fridgeFreshness),
      }))
      .sort((a, b) => (a.freshness.rank - b.freshness.rank) || (b.value - a.value));
    const nextWeekLeftoversTotal = nextWeekLeftovers.reduce((s, i) => s + i.value, 0);

    const exactCartTotal = roundMoneyVal(shoppingList.reduce((sum, i) => sum + i.price, 0), storeCid);
    const remainingToBuyTotal = roundMoneyVal(shoppingList
      .filter(i => !i.owned)
      .reduce((sum, i) => sum + i.price, 0), storeCid);
    const leftoverValue = roundMoneyVal(nextWeekLeftoversTotal, storeCid);

    const dayCount = Math.max(1, (plan.days || []).length);
    if (skipExtras) {
      return {
        store,
        periodDays,
        periodMeta,
        priceCalcMode: byGramsMode ? 'grams' : 'packs',
        freshTotal,
        pantryTotal,
        promos: promos || {},
        promoSavings,
        fridgeSavings,
        carryoverSavings,
        nextWeekLeftovers,
        totalCost: exactCartTotal,
        eatenCost: eatenTotalCost,
        leftoverValue,
        remainingToBuyTotal,
        avgDayKcal: Math.round(totalKcal / dayCount),
        avgDayP: Math.round(totalP / dayCount),
        avgDayF: Math.round(totalF / dayCount),
        avgDayC: Math.round(totalC / dayCount),
        daySummaries,
        shoppingList,
        storeComparison: [],
        favoriteStoresSummary: [],
        multiStoreSplit: null,
        prepTips: [],
        sharedBaseMap: {},
      };
    }

    const defaultCompareIds = store.country === 'us'
      ? ['aldi_us', 'costco_us', 'walmart_us', 'traderjoes_us', 'kroger_us', 'wholefoods_us']
      : (store.country === 'me'
        ? ['hdl_me', 'nasdiskont_me', 'conto_me', 'franca_me', 'voli_me', 'aroma_me', 'glovo_me']
        : (store.country === 'rs'
          ? ['svetofor_rs', 'lidl_rs', 'dis_rs', 'univerexport_rs', 'maxi_rs', 'wolt_rs']
          : ['chizhik', 'pyaterochka', 'lenta', 'perekrestok', 'vkusvill']));

    const favIdsRaw = Array.isArray(profile.favoriteStoreIds) ? profile.favoriteStoreIds : [];
    const favStoreIds = [...new Set([store.id, ...favIdsRaw])]
      .filter(id => window.STORES_DATA.some(s => s.id === id && (s.country || 'ru') === storeCid));

    const calcItemPriceInStore = (it, st, stPromos) => {
      if (!it.boughtQty) return { price: 0, discountPct: 0 };
      const db = window.INGREDIENTS_DB[it.id];
      if (!db) return { price: 0, discountPct: 0 };
      const stCid = st.country || 'ru';
      const userPrices = (profile.priceOverrides && profile.priceOverrides[stCid]) || null;
      const crowdP = getCrowdPrice(stCid, st.id, it.id);
      const storeJsonP = getStoreJsonPrice(stCid, st.id, it.id);
      const customP = (userPrices && userPrices[it.id] != null && Number(userPrices[it.id]) > 0)
        ? Number(userPrices[it.id])
        : (crowdP != null && crowdP > 0
            ? crowdP
            : (storeJsonP != null && storeJsonP > 0 ? storeJsonP : null));
      const isPerUnit = db.pricePerUnit != null;
      let reg;
      if (customP != null) {
        reg = roundMoneyVal(isPerUnit ? it.boughtQty * customP : (it.boughtQty / 100) * customP, stCid);
      } else {
        const catStoreFactor = getStoreCategoryFactor(st, db.cat);
        const cf = getIngredientCountryFactor(it.id, stCid);
        const uBase = (isPerUnit ? it.boughtQty * db.pricePerUnit : (it.boughtQty / 100) * db.pricePer100) * cf;
        reg = roundMoneyVal(uBase * catStoreFactor, stCid);
      }
      const disc = (stPromos && stPromos[it.id]) ? stPromos[it.id] : 0;
      const price = disc > 0 ? roundMoneyVal(reg * (1 - disc / 100), stCid) : reg;
      return { price, discountPct: disc };
    };

    const compareIds = [...new Set([...favStoreIds, ...defaultCompareIds])];

    const storeComparison = compareIds
      .map(id => {
        const st = getStore(id);
        const isCurrent = st.id === store.id;
        let price = exactCartTotal;
        if (!isCurrent) {
          const stPromos = usePromos ? getStorePromos(st.id) : null;
          price = roundMoneyVal(shoppingList.reduce((acc, it) => acc + calcItemPriceInStore(it, st, stPromos).price, 0), st.country || 'ru');
        }
        return {
          ...st,
          price,
          diff: roundMoneyVal(price - exactCartTotal, storeCid),
          isCurrent,
          isFavorite: favStoreIds.includes(st.id),
        };
      })
      .sort((a, b) => a.price - b.price);

    const favoriteStoresSummary = favStoreIds.map(id => storeComparison.find(s => s.id === id)).filter(Boolean);

    let multiStoreSplit = null;
    if (favStoreIds.length >= 2) {
      const favObjs = favStoreIds.map(id => {
        const st = getStore(id);
        return { st, promos: usePromos ? getStorePromos(st.id) : null };
      });
      const groupsMap = {};
      favObjs.forEach(({ st }) => { groupsMap[st.id] = { store: st, items: [], subtotal: 0, remainingSubtotal: 0 }; });
      let splitTotal = 0;
      let splitRemaining = 0;

      shoppingList.forEach(it => {
        let best = null;
        for (const { st, promos: stP } of favObjs) {
          const res = calcItemPriceInStore(it, st, stP);
          if (!best || res.price < best.price) {
            best = { st, price: res.price, discountPct: res.discountPct };
          }
        }
        if (best) {
          const g = groupsMap[best.st.id];
          g.items.push({ ...it, splitPrice: best.price, splitDiscountPct: best.discountPct, assignedStoreId: best.st.id });
          g.subtotal = roundMoneyVal(g.subtotal + best.price, storeCid);
          splitTotal = roundMoneyVal(splitTotal + best.price, storeCid);
          if (!it.owned) {
            g.remainingSubtotal = roundMoneyVal(g.remainingSubtotal + best.price, storeCid);
            splitRemaining = roundMoneyVal(splitRemaining + best.price, storeCid);
          }
        }
      });

      const groups = Object.values(groupsMap).filter(g => g.items.length > 0).sort((a, b) => b.items.length - a.items.length);
      multiStoreSplit = {
        groups,
        total: splitTotal,
        remainingTotal: splitRemaining,
        savingsVsCurrent: roundMoneyVal(Math.max(0, exactCartTotal - splitTotal), storeCid),
      };
    }

    const prepTips = [];
    if (store.country === 'me') {
      prepTips.push('🇲🇪 В Черногории супермаркеты закрыты по воскресеньям - планируй основную закупку в пятницу или субботу.');
    }
    const soupPots = [];
    const batchDishes = [];
    plan.days.forEach(d => {
      Object.values(d.meals).forEach(e => {
        if (e.isSoupPotCookDay) {
          const r = findRecipe(e.recipeId, customRecipes);
          if (r) soupPots.push(`«${r.name}» (${d.dayShort} + след. день)`);
        } else if (e.isBatchCookDay) {
          const r = findRecipe(e.recipeId, customRecipes);
          if (r && !batchDishes.includes(r.name)) batchDishes.push(r.name);
        }
      });
    });
    if (soupPots.length > 0) {
      prepTips.push(`🍲 Суп варим одной кастрюлей сразу на 2 дня: ${soupPots.join(', ')} - во 2-й день просто разогреть за 5 мин.`);
    }
    if (batchDishes.length > 0) {
      prepTips.push(`Готовка на 2 дня включена для: ${batchDishes.slice(0, 3).join(', ')} - сэкономит ~1.5 часа на неделе.`);
    }
    if (ingredientsMap.chicken_breast || ingredientsMap.turkey_fillet) {
      prepTips.push('Разделайте и замаринуйте птицу сразу после магазина в 2 контейнера - вечером останется только обжарить или запечь.');
    }
    if (ingredientsMap.buckwheat || ingredientsMap.rice || ingredientsMap.bulgur) {
      prepTips.push('Отварите базовую крупу (гречку или рис) на 2-3 дня вперёд - это ускорит сборку обедов до 10 минут.');
    }
    if (ingredientsMap.carrot || ingredientsMap.cabbage || ingredientsMap.broccoli) {
      prepTips.push('Вымойте и просушите овощи/зелень заранее, чтобы салаты и гарниры собирались за 3 минуты.');
    }
    if (prepTips.length === 0) {
      prepTips.push('Проверьте специи, соль и масло дома перед походом в магазин - вычеркните их в «Корзине», чтобы не переплачивать.');
    }

    return {
      store,
      periodDays,
      periodMeta,
      priceCalcMode: byGramsMode ? 'grams' : 'packs',
      freshTotal,
      pantryTotal,
      promos: promos || {},
      promoSavings,
      fridgeSavings,
      carryoverSavings,
      nextWeekLeftovers,
      totalCost: exactCartTotal,
      eatenCost: eatenTotalCost,
      leftoverValue,
      remainingToBuyTotal,
      avgDayKcal: Math.round(totalKcal / dayCount),
      avgDayP: Math.round(totalP / dayCount),
      avgDayF: Math.round(totalF / dayCount),
      avgDayC: Math.round(totalC / dayCount),
      daySummaries,
      shoppingList,
      storeComparison,
      favoriteStoresSummary,
      multiStoreSplit,
      prepTips,
      sharedBaseMap: detectSharedBasePrep(plan, customRecipes),
    };
  }

  // ===== 3. СОВМЕСТНАЯ КОРЗИНА (УЛЬТРА-КОМПАКТНАЯ ССЫЛКА v2 - В 20+ РАЗ КОРОЧЕ!) =====
  const DIET_ORDER = ['omnivore', 'pescatarian', 'vegetarian', 'vegan'];
  const SLOT_TO_CHAR = {
    breakfast: 'b',
    second_breakfast: 'f',
    lunch: 'l',
    lunch_2: 'm',
    dinner: 'd',
    snack: 's',
    afternoon_snack: 'a',
    extra_1: '1',
    extra_2: '2',
    extra_3: '3',
    extra_4: '4',
    extra_5: '5',
    extra_6: '6',
    extra_7: '7',
    extra_8: '8',
    extra_9: '9',
  };
  const CHAR_TO_SLOT = Object.fromEntries(Object.entries(SLOT_TO_CHAR).map(([k, v]) => [v, k]));

  function encodeShareState(state) {
    const hasCustomInPlan = (state.customRecipes || []).length > 0 && state.plan?.days?.some(d =>
      Object.values(d.meals || {}).some(m => !window.RECIPES_DB.some(r => r.id === m.recipeId))
    );
    if (!hasCustomInPlan && state.plan?.days?.length) {
      try {
        const p = state.profile || {};
        const storeIdx = Math.max(0, window.STORES_DATA.findIndex(s => s.id === p.storeId));
        const dietIdx = Math.max(0, DIET_ORDER.indexOf(p.diet || 'omnivore'));
        const t = state.plan.targets || { kcal: 2000, p: 130, f: 65, c: 220 };
        const b36 = n => Math.max(0, Math.round(Number(n) || 0)).toString(36);

        const stObj = window.STORES_DATA[storeIdx] || window.STORES_DATA[0];
        const bStep = getCountryMeta(stObj?.country || p.country || 'ru').budgetStep || 100;
        const header = [
          b36(storeIdx),
          b36(p.adults || 1),
          b36(p.hasKids ? (p.kidsCount || 1) : 0),
          b36(Math.round((Number(p.weeklyBudget) || 6000) / bStep)),
          b36(Number(p.periodDays) || 7),
          b36(dietIdx),
          state.usePromos !== false ? '1' : '0',
          b36(t.kcal),
          b36(t.p),
          b36(t.f),
          b36(t.c),
        ].join('.');

        const recipeIdxMap = {};
        window.RECIPES_DB.forEach((r, idx) => { recipeIdxMap[r.id] = idx; });

        const daysPart = state.plan.days.map(day => {
          const entries = Object.entries(day.meals || {});
          const scale100 = Math.round(((entries[0]?.[1]?.calScale) || state.plan.calScale || 1) * 100);
          const mealTokens = entries.map(([mk, e]) => {
            const sc = SLOT_TO_CHAR[mk] || 'l';
            const rIdx = recipeIdxMap[e.recipeId];
            if (rIdx == null) throw new Error('missing recipe idx');
            let tok = `${sc}${b36(rIdx)}`;
            const flags =
              (e.skipped ? 1 : 0) |
              (e.isSoupPotCookDay ? 2 : 0) |
              (e.isSoupPotRepeat ? 4 : 0) |
              (e.isBatchCookDay ? 8 : 0) |
              (e.isBatchRepeat ? 16 : 0);
            const g = Math.max(0, Number(e.extraGuests) || 0);
            if (flags || g) {
              tok += `_${b36(flags)}${g ? `z${b36(g)}` : ''}`;
            }
            return tok;
          }).join('.');
          return `${b36(scale100)},${mealTokens}`;
        }).join('-');

        const ingKeys = Object.keys(window.INGREDIENTS_DB);
        const ingIdxMap = {};
        ingKeys.forEach((k, idx) => { ingIdxMap[k] = idx; });

        const ownedPart = Object.keys(state.ownedIngredients || {})
          .filter(k => state.ownedIngredients[k] && ingIdxMap[k] != null)
          .map(k => b36(ingIdxMap[k]))
          .join('.');

        const fridgePart = (p.fridgeIds || [])
          .filter(k => ingIdxMap[k] != null)
          .map(k => b36(ingIdxMap[k]))
          .join('.');

        const familyKeys = p.familyMeals
          ? Object.entries(p.familyMeals)
              .filter(([k, v]) => v && SLOT_TO_CHAR[k])
              .map(([k]) => SLOT_TO_CHAR[k])
              .join('')
          : '';

        return familyKeys
          ? `v2.${header}~${daysPart}~${ownedPart}~${fridgePart}~${familyKeys}`
          : `v2.${header}~${daysPart}~${ownedPart}~${fridgePart}`;
      } catch (_) {
        // fallback to legacy base64 below
      }
    }

    const payload = {
      p: {
        storeId: state.profile.storeId,
        adults: state.profile.adults,
        hasKids: state.profile.hasKids,
        kidsCount: state.profile.kidsCount,
        weeklyBudget: state.profile.weeklyBudget,
        periodDays: state.profile.periodDays || 7,
        diet: state.profile.diet,
        fridgeIds: state.profile.fridgeIds || [],
      },
      pl: state.plan,
      ow: Object.keys(state.ownedIngredients || {}).filter(k => state.ownedIngredients[k]),
      cr: state.customRecipes || [],
      up: state.usePromos !== false,
    };
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  // Telegram startapp допускает только [A-Za-z0-9_-] (до 512 символов)
  const TG_START_ENC = { '.': 'A', '~': 'B', ',': 'C', '-': 'D', '_': 'E' };
  const TG_START_DEC = { A: '.', B: '~', C: ',', D: '-', E: '_' };

  function encodeStartAppParam(state) {
    const raw = encodeShareState(state);
    if (!raw) return '';
    if (raw.startsWith('v2.')) {
      const safe = 't2_' + raw.slice(3).replace(/[.~,\-_]/g, ch => TG_START_ENC[ch] || ch);
      return safe.length <= 512 ? safe : '';
    }
    const b64Safe = 'b64_' + raw;
    return b64Safe.length <= 512 ? b64Safe : '';
  }

  function decodeShareState(encoded) {
    try {
      if (!encoded) return null;
      if (encoded.startsWith('t2_')) {
        encoded = 'v2.' + encoded.slice(3).replace(/[ABCDE]/g, ch => TG_START_DEC[ch] || ch);
      } else if (encoded.startsWith('b64_')) {
        encoded = encoded.slice(4);
      }
      if (encoded && encoded.startsWith('v2.')) {
        const body = encoded.slice(3);
        const [headerStr, daysStr, ownedStr = '', fridgeStr = '', familyStr = ''] = body.split('~');
        const h = headerStr.split('.').map(x => parseInt(x, 36) || 0);
        const store = window.STORES_DATA[h[0]] || window.STORES_DATA[0];
        const sCountry = store?.country || 'ru';
        const bStep = getCountryMeta(sCountry).budgetStep || 100;
        const adults = Math.max(1, h[1] || 1);
        const kidsCount = Math.max(0, h[2] || 0);
        const hasKids = kidsCount > 0;
        const weeklyBudget = (h[3] || Math.round(getCountryMeta(sCountry).defaultWeeklyBudget / bStep)) * bStep;
        const periodDays = Math.max(1, h[4] || 7);
        const diet = DIET_ORDER[h[5]] || 'omnivore';
        const usePromos = h[6] !== 0;
        const targets = { kcal: h[7] || 2000, p: h[8] || 130, f: h[9] || 65, c: h[10] || 220 };

        const ingKeys = Object.keys(window.INGREDIENTS_DB);
        const fridgeIds = fridgeStr ? fridgeStr.split('.').map(x => ingKeys[parseInt(x, 36)]).filter(Boolean) : [];
        const ow = ownedStr ? ownedStr.split('.').map(x => ingKeys[parseInt(x, 36)]).filter(Boolean) : [];

        const familyMeals = {};
        if (familyStr) {
          for (const ch of familyStr) {
            const sk = CHAR_TO_SLOT[ch];
            if (sk) familyMeals[sk] = true;
          }
        }

        const profilePartial = { country: sCountry, storeId: store.id, adults, hasKids, kidsCount, weeklyBudget, periodDays, diet, fridgeIds, ...(Object.keys(familyMeals).length ? { familyMeals } : {}) };
        const dayChunks = (daysStr || '').split('-');
        const days = dayChunks.map((chunk, dIdx) => {
          const [scaleStr, mealsStr = ''] = chunk.split(',');
          const calScale = Number(((parseInt(scaleStr, 36) || 100) / 100).toFixed(2));
          const meals = {};
          mealsStr.split('.').filter(Boolean).forEach(tok => {
            const [mainPart, flagPart = ''] = tok.split('_');
            const mk = CHAR_TO_SLOT[mainPart[0]] || 'lunch';
            const rIdx = parseInt(mainPart.slice(1), 36);
            const rec = window.RECIPES_DB[rIdx];
            if (!rec) return;
            const sep = flagPart.includes('z') ? 'z' : (flagPart.length > 1 && flagPart.includes('g') ? 'g' : null);
            const [fStr, gStr] = sep ? flagPart.split(sep) : [flagPart, ''];
            const flags = fStr ? (parseInt(fStr, 36) || 0) : 0;
            const extraGuests = gStr ? (parseInt(gStr, 36) || 0) : 0;
            meals[mk] = {
              recipeId: rec.id,
              portionFactor: getPortionFactor(mk, profilePartial),
              calScale,
              skipped: Boolean(flags & 1),
              isSoupPotCookDay: Boolean(flags & 2),
              soupPotDays: (flags & 2) ? 2 : 1,
              isSoupPotRepeat: Boolean(flags & 4),
              isBatchCookDay: Boolean(flags & 8),
              isBatchRepeat: Boolean(flags & 16),
              extraGuests,
            };
          });
          return {
            dayIndex: dIdx,
            dayName: DAYS[dIdx] || `День ${dIdx + 1}`,
            dayShort: DAYS_SHORT[dIdx] || `Д${dIdx + 1}`,
            meals,
          };
        });

        return {
          p: profilePartial,
          pl: { generatedAt: Date.now(), storeId: store.id, targets, calScale: days[0]?.meals?.lunch?.calScale || 1, days },
          ow,
          cr: [],
          up: usePromos,
        };
      }

      const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const json = new TextDecoder().decode(bytes);
      return JSON.parse(json);
    } catch (_) {
      return null;
    }
  }

  // ===== 4. КАЛЕНДАРЬ НАПОМИНАНИЙ (.ics) + УМНАЯ РАЗМОРОЗКА =====
  const DEFROST_MEAT_FISH_IDS = new Set([
    'chicken_breast', 'chicken_thigh', 'turkey_fillet', 'beef_mince', 'chicken_mince',
    'pork_loin', 'beef', 'pork_neck', 'pork_mince', 'chicken_drumstick', 'chicken_liver',
    'salmon', 'pollock', 'shrimp', 'mackerel', 'cod',
  ]);
  const DEFROST_FROZEN_PLANT_IDS = new Set(['berries', 'green_beans', 'broccoli', 'cauliflower']);

  function parseReminderTime(val, fallback = '08:00') {
    if (typeof val === 'number' && Number.isFinite(val)) {
      const h = Math.max(0, Math.min(23, Math.floor(val)));
      return { hour: h, minute: 0, str: `${String(h).padStart(2, '0')}:00` };
    }
    const m = String(val || fallback).trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return parseReminderTime(fallback, '08:00');
    const hour = Math.max(0, Math.min(23, Number(m[1])));
    const minute = Math.max(0, Math.min(59, Number(m[2])));
    return { hour, minute, str: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` };
  }

  function analyzeDayDefrost(day, profile = {}, ownedIngredients = {}, customRecipes = [], recipeEdits = null, includeFrozenVeg = false) {
    if (!day || !day.meals) return [];
    const fridgeSet = new Set(expandFridgeIds(profile.fridgeIds || []));
    const carryObj = profile.carryoverStock || {};
    const ownedObj = ownedIngredients || {};
    const dislikes = profile.dislikes || [];

    const byId = {};
    Object.entries((day && day.meals) || {}).forEach(([mKey, entry]) => {
      if (!entry || entry.skipped) return;
      // Если блюдо уже сварено заранее (повтор из кастрюли или заготовки), размораживать ничего не нужно
      if (entry.isSoupPotRepeat || entry.isBatchRepeat) return;
      const rawR = findRecipe(entry.recipeId, customRecipes);
      if (!rawR) return;
      const r = resolveRecipe(rawR, recipeEdits, dislikes);
      const effMult = Math.max(1, (entry.portionFactor || 1) + (Number(entry.extraGuests) || 0)) * (entry.calScale || 1);

      r.ingredients.forEach(ing => {
        const isMeatFish = DEFROST_MEAT_FISH_IDS.has(ing.id);
        const isPlant = DEFROST_FROZEN_PLANT_IDS.has(ing.id);
        if (!isMeatFish && !(includeFrozenVeg && isPlant)) return;
        const db = window.INGREDIENTS_DB[ing.id];
        if (!db) return;

        const inFridge = fridgeSet.has(ing.id) || Number(carryObj[ing.id]) > 0;
        // Если мясо/рыба уже дома и отмечены как охлаждённые (не в морозилке) — разморозка не нужна
        if (isMeatFish && inFridge) {
          const fr = getFridgeItemFreshness(ing.id, profile.fridgeFreshness);
          if (fr.level !== 'frozen') return;
        }

        if (!byId[ing.id]) {
          byId[ing.id] = {
            id: ing.id,
            name: db.name,
            qty: 0,
            unit: db.unit || 'г',
            isPlant,
            inFridge,
            isFrozen: isMeatFish && inFridge,
            isBought: Boolean(ownedObj[ing.id]),
            dishes: [],
          };
        }
        byId[ing.id].qty += (Number(ing.qty) || 0) * effMult;
        if (!byId[ing.id].dishes.includes(r.name)) {
          byId[ing.id].dishes.push(r.name);
        }
      });
    });

    return Object.values(byId)
      .map(item => ({ ...item, qty: Math.round(item.qty) }))
      .sort((a, b) => Number(a.isPlant) - Number(b.isPlant) || b.qty - a.qty);
  }

  const MEAL_EMOJI = {
    breakfast: '🍳',
    lunch: '🍲',
    dinner: '🍽',
    snack: '🥜',
  };

  function buildDayReminderSummary(day, profile = {}, ownedIngredients = {}, customRecipes = [], recipeEdits = null, includeFrozenVeg = false) {
    if (!day || !day.meals) {
      return { dayName: '', kcal: 0, p: 0, f: 0, c: 0, meals: [], morningText: '', defrostItems: [], defrostText: '' };
    }
    const dislikes = profile.dislikes || [];
    let kcal = 0, p = 0, f = 0, c = 0;
    const meals = [];

    Object.entries((day && day.meals) || {}).forEach(([mKey, entry]) => {
      if (!entry || entry.skipped) return;
      const rawR = findRecipe(entry.recipeId, customRecipes);
      if (!rawR) return;
      const r = resolveRecipe(rawR, recipeEdits, dislikes);
      const scale = entry.calScale || 1;
      const mKcal = Math.round(r.kcal * scale);
      const mP = Math.round(r.p * scale);
      const mF = Math.round(r.f * scale);
      const mC = Math.round(r.c * scale);
      kcal += mKcal;
      p += mP;
      f += mF;
      c += mC;
      const timeLabel = entry.isSoupPotRepeat ? '5 мин · разогреть' : `${r.time} мин`;
      meals.push({
        mealKey: mKey,
        emoji: MEAL_EMOJI[mKey] || '🍽',
        label: getMealLabel(mKey),
        name: r.name,
        timeLabel,
        kcal: mKcal,
      });
    });

    const mealLines = meals.map(m => `${m.emoji} ${m.label}: ${m.name} (${m.timeLabel}, ${m.kcal} ккал)`);
    const macroLine = `Итого за день: ${kcal} ккал · Б ${p}г / Ж ${f}г / У ${c}г`;
    const morningText = mealLines.length > 0 ? `${mealLines.join('\n')}\n\n${macroLine}` : '';

    const defrostItems = analyzeDayDefrost(day, profile, ownedIngredients, customRecipes, recipeEdits, includeFrozenVeg);
    const defrostLines = defrostItems.map(item => {
      const qtyStr = formatQty(item.qty, item.unit);
      const statusTag = item.inFridge ? ' (уже дома)' : (item.isBought ? ' (куплено)' : '');
      return `• ${item.name} - ${qtyStr}${statusTag}`;
    });
    const defrostText = defrostLines.length > 0
      ? `Переложи из морозилки в холодильник на завтра:\n${defrostLines.join('\n')}`
      : '';

    return {
      dayName: day.dayName,
      kcal,
      p,
      f,
      c,
      meals,
      morningText,
      defrostItems,
      defrostText,
    };
  }

  function escapeIcsText(str) {
    return String(str || '')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  }

  function buildIcsCalendar(plan, profile, optionsOrHour = 8, customRecipesArg = []) {
    const opts = (typeof optionsOrHour === 'object' && optionsOrHour !== null)
      ? optionsOrHour
      : { morningTime: optionsOrHour, customRecipes: customRecipesArg };

    const morningEnabled = opts.morningEnabled !== false;
    const defrostEnabled = opts.defrostEnabled !== false;
    const mTime = parseReminderTime(opts.morningTime, '08:00');
    const dTime = parseReminderTime(opts.defrostTime, '20:30');
    const includeFrozenVeg = Boolean(opts.includeFrozenVeg);
    const ownedIngredients = opts.ownedIngredients || {};
    const customRecipes = opts.customRecipes || customRecipesArg || [];
    const recipeEdits = opts.recipeEdits || null;

    const pad = n => String(n).padStart(2, '0');
    const formatDate = (d, h, m) =>
      `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(h)}${pad(m)}00`;

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Sytyi Bag//Meal Planner RU//RU',
      'CALSCALE:GREGORIAN',
      'X-WR-CALNAME:Сытый Бэг - Меню и разморозка',
    ];

    const start = new Date();
    start.setDate(start.getDate() + 1); // начинаем с завтрашнего дня
    const stamp = Date.now();

    plan.days.forEach((day, idx) => {
      const evDate = new Date(start);
      evDate.setDate(start.getDate() + idx);
      const dayInfo = buildDayReminderSummary(day, profile, ownedIngredients, customRecipes, recipeEdits, includeFrozenVeg);

      if (morningEnabled && dayInfo.meals.length > 0) {
        lines.push('BEGIN:VEVENT');
        lines.push(`UID:sytyi-morning-${idx}-${stamp}@sytyiplan`);
        lines.push(`DTSTART:${formatDate(evDate, mTime.hour, mTime.minute)}`);
        lines.push(`DTEND:${formatDate(evDate, mTime.hour, Math.min(59, mTime.minute + 15))}`);
        lines.push(`SUMMARY:${escapeIcsText(`🍽 Меню на ${day.dayName} (${dayInfo.kcal} ккал)`)}`);
        lines.push(`DESCRIPTION:${escapeIcsText(dayInfo.morningText)}`);
        lines.push('BEGIN:VALARM');
        lines.push('ACTION:DISPLAY');
        lines.push(`DESCRIPTION:${escapeIcsText(`Меню на ${day.dayName}`)}`);
        lines.push('TRIGGER:-PT0M');
        lines.push('END:VALARM');
        lines.push('END:VEVENT');
      }

      if (defrostEnabled && dayInfo.defrostItems.length > 0) {
        const prevDate = new Date(evDate);
        prevDate.setDate(evDate.getDate() - 1);
        const first = dayInfo.defrostItems[0];
        const moreCount = dayInfo.defrostItems.length - 1;
        const summaryTitle = moreCount > 0
          ? `❄️ Достать на завтра: ${first.name} (${formatQty(first.qty, first.unit)}) и ещё ${moreCount}`
          : `❄️ Достать на завтра: ${first.name} (${formatQty(first.qty, first.unit)})`;
        lines.push('BEGIN:VEVENT');
        lines.push(`UID:sytyi-defrost-${idx}-${stamp}@sytyiplan`);
        lines.push(`DTSTART:${formatDate(prevDate, dTime.hour, dTime.minute)}`);
        lines.push(`DTEND:${formatDate(prevDate, dTime.hour, Math.min(59, dTime.minute + 15))}`);
        lines.push(`SUMMARY:${escapeIcsText(summaryTitle)}`);
        lines.push(`DESCRIPTION:${escapeIcsText(dayInfo.defrostText)}`);
        lines.push('BEGIN:VALARM');
        lines.push('ACTION:DISPLAY');
        lines.push(`DESCRIPTION:${escapeIcsText(summaryTitle)}`);
        lines.push('TRIGGER:-PT0M');
        lines.push('END:VALARM');
        lines.push('END:VEVENT');
      }
    });

    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }

  // ===== 5. ДНЕВНИК КБЖУ ЗА ДЕНЬ (ФАКТ, ДОБОРЫ И УМНЫЕ ПОДСКАЗКИ) =====
  function calcDayFact(day, dayIndex, targets, { customRecipes = [], recipeEdits = null, dayLogs = null, dayExtras = null } = {}) {
    let plannedKcal = 0, plannedP = 0, plannedF = 0, plannedC = 0;
    let eatenKcal = 0, eatenP = 0, eatenF = 0, eatenC = 0;
    let mealsTotal = 0, mealsEaten = 0;

    const logs = (dayLogs && dayLogs[dayIndex]) || {};
    const extras = (dayExtras && dayExtras[dayIndex]) || [];

    Object.entries((day && day.meals) || {}).forEach(([mKey, entry]) => {
      if (!entry || entry.skipped) return;
      const raw = findRecipe(entry.recipeId, customRecipes);
      if (!raw) return;
      const r = resolveRecipe(raw, recipeEdits, null);
      const scale = entry.calScale || 1;
      const mK = Math.round(r.kcal * scale);
      const mP = Math.round(r.p * scale);
      const mF = Math.round(r.f * scale);
      const mC = Math.round(r.c * scale);

      plannedKcal += mK;
      plannedP += mP;
      plannedF += mF;
      plannedC += mC;
      mealsTotal++;

      const log = logs[mKey];
      if (log && log.eaten) {
        const grams = Number(log.grams) || 0;
        if (grams > 0) {
          const cInfo = calcRecipeCookedPer100(r, scale);
          eatenKcal += Math.round(cInfo.per100.kcal * grams / 100);
          eatenP += Math.round(cInfo.per100.p * grams / 100);
          eatenF += Math.round(cInfo.per100.f * grams / 100);
          eatenC += Math.round(cInfo.per100.c * grams / 100);
        } else {
          const mult = Number(log.mult) || 1;
          eatenKcal += Math.round(mK * mult);
          eatenP += Math.round(mP * mult);
          eatenF += Math.round(mF * mult);
          eatenC += Math.round(mC * mult);
        }
        mealsEaten++;
      }
    });

    let extrasKcal = 0, extrasP = 0, extrasF = 0, extrasC = 0;
    extras.forEach(ex => {
      extrasKcal += Math.round(ex.kcal || 0);
      extrasP += Math.round(ex.p || 0);
      extrasF += Math.round(ex.f || 0);
      extrasC += Math.round(ex.c || 0);
    });

    eatenKcal += extrasKcal;
    eatenP += extrasP;
    eatenF += extrasF;
    eatenC += extrasC;

    // Если пользователь ещё не отметил ни одного блюда, для подсказки «чем добрать» смотрим на план + доборы
    const refKcal = mealsEaten > 0 ? eatenKcal : (plannedKcal + extrasKcal);
    const refP = mealsEaten > 0 ? eatenP : (plannedP + extrasP);
    const refF = mealsEaten > 0 ? eatenF : (plannedF + extrasF);
    const refC = mealsEaten > 0 ? eatenC : (plannedC + extrasC);

    const remKcal = Math.round((targets?.kcal || 2000) - eatenKcal);
    const remP = Math.round((targets?.p || 120) - eatenP);
    const remF = Math.round((targets?.f || 65) - eatenF);
    const remC = Math.round((targets?.c || 200) - eatenC);

    // Определяем, какого нутриента сильнее всего не хватает (в %)
    const defP = ((targets?.p || 120) - refP) / Math.max(1, targets?.p || 120);
    const defF = ((targets?.f || 65) - refF) / Math.max(1, targets?.f || 65);
    const defC = ((targets?.c || 200) - refC) / Math.max(1, targets?.c || 200);
    let topDeficit = 'c';
    if (defP >= defC && defP >= defF && defP > 0.05) topDeficit = 'p';
    else if (defF >= defC && defF >= defP && defF > 0.08) topDeficit = 'f';

    const suggestions = (window.EXTRAS_DB || [])
      .filter(item => item.macroTag === topDeficit)
      .slice(0, 4);

    return {
      planned: { kcal: plannedKcal, p: plannedP, f: plannedF, c: plannedC },
      eaten: { kcal: eatenKcal, p: eatenP, f: eatenF, c: eatenC },
      extras: { kcal: extrasKcal, p: extrasP, f: extrasF, c: extrasC, count: extras.length },
      remaining: { kcal: remKcal, p: remP, f: remF, c: remC },
      mealsTotal,
      mealsEaten,
      topDeficit,
      suggestions,
    };
  }

  // ===== 6. УМНАЯ РАСКЛАДКА ПО ТАРЕЛКАМ ДЛЯ ПАРЫ / СЕМЬИ (ПОХУДЕНИЕ + МАССНАБОР) =====
  function getIngredientRole(ingId) {
    const db = window.INGREDIENTS_DB[ingId];
    if (!db) return 'veg';
    if (db.cat === 'Мясо и рыба' || ingId === 'eggs' || ingId.startsWith('cottage_cheese') || ingId === 'tofu' || ingId.startsWith('cheese') || ingId === 'mozzarella' || ingId === 'feta') return 'protein';
    if (db.cat === 'Бакалея и крупы' || db.cat === 'Хлеб и выпечка' || ingId === 'potato' || ingId === 'sweet_potato' || ingId === 'banana' || ingId === 'honey') return 'carb';
    if (db.cat === 'Масла и соусы' || db.cat === 'Орехи и снеки' || ingId === 'avocado' || ingId === 'butter' || ingId.startsWith('sour_cream') || ingId === 'cream' || ingId === 'cream_cheese') return 'fat';
    return 'veg';
  }

  function calcMemberPlateBreakdown(recipe, entry, profile) {
    if (!recipe || !entry || !profile) return null;
    const targets = calcDailyTargets(profile);
    if (!targets.members || targets.members.length < 2 || (entry.portionFactor || 1) <= 1) return null;

    const primary = targets.members[0];
    const scale = entry.calScale || 1;
    const roleTotals = {};

    const memberMults = targets.members.map(m => {
      const pMult = Math.max(0.75, Math.min(1.65, m.p / Math.max(1, primary.p)));
      const cMult = Math.max(0.65, Math.min(2.6, m.c / Math.max(1, primary.c)));
      const fMult = Math.max(0.70, Math.min(2.0, m.f / Math.max(1, primary.f)));
      const vMult = Math.max(0.85, Math.min(1.35, m.kcal / Math.max(1, primary.kcal)));
      return { member: m, mults: { protein: pMult, carb: cMult, fat: fMult, veg: vMult } };
    });

    // Суммарные веса ролей, чтобы разложить именно общую кастрюлю без потерь
    ['protein', 'carb', 'fat', 'veg'].forEach(role => {
      roleTotals[role] = memberMults.reduce((s, mm) => s + mm.mults[role], 0);
    });

    const totalPotMult = (entry.portionFactor || 1) * scale;

    return memberMults.map(({ member, mults }) => {
      let plateKcal = 0, plateP = 0, plateF = 0, plateC = 0;
      const items = [];

      recipe.ingredients.forEach(ing => {
        if (!ing.qty || ing.qty <= 0) return;
        const db = window.INGREDIENTS_DB[ing.id];
        if (!db) return;
        const role = getIngredientRole(ing.id);
        const potQty = ing.qty * totalPotMult;
        const share = mults[role] / Math.max(0.01, roleTotals[role]);
        const rawQty = potQty * share;
        const qty = db.unit === 'шт'
          ? Math.max(1, Math.round(rawQty))
          : (rawQty < 15 ? Math.max(5, Math.round(rawQty / 5) * 5) : Math.round(rawQty / 5) * 5);
        const m = calcIngMacros(ing.id, qty);
        plateKcal += m.kcal;
        plateP += m.p;
        plateF += m.f;
        plateC += m.c;
        items.push({ id: ing.id, name: db.name, qty, unit: db.unit, role });
      });

      return {
        name: member.name,
        gender: member.gender,
        goal: member.goal,
        targetKcal: member.kcal,
        sharePct: member.sharePct,
        mealKcal: Math.round(plateKcal),
        mealP: Math.round(plateP),
        mealF: Math.round(plateF),
        mealC: Math.round(plateC),
        items,
      };
    });
  }

  function getMemberDailyBoosters(profile, dayIndex = 0) {
    const targets = calcDailyTargets(profile);
    if (!targets.members || targets.members.length < 2) return [];
    const primary = targets.members[0];
    const boosters = [];

    const alSet = new Set(profile.allergies || []);
    const diet = profile.diet || 'omnivore';
    const allPresets = [
      { title: 'Банан + арахисовая паста + хлебцы', emoji: '🍌', kcal: 345, p: 11, f: 14, c: 46, items: 'Банан 120 г · Арахисовая паста 25 г · Хлебцы 30 г', allergens: ['peanut', 'gluten'], diets: ['omnivore', 'pescatarian', 'vegetarian', 'vegan'] },
      { title: 'Творог 5% + мёд + грецкие орехи', emoji: '🥣', kcal: 395, p: 30, f: 21, c: 22, items: 'Творог 5% 150 г · Мёд 20 г · Орехи 25 г', allergens: ['lactose', 'honey', 'nuts'], diets: ['omnivore', 'pescatarian', 'vegetarian'] },
      { title: 'Протеиновый коктейль с бананом и овсянкой', emoji: '💪', kcal: 420, p: 31, f: 8, c: 56, items: 'Молоко 250 мл · Банан 120 г · Овсянка 40 г · Протеин 25 г', allergens: ['lactose', 'gluten'], diets: ['omnivore', 'pescatarian', 'vegetarian'] },
      { title: 'Тосты с сыром и авокадо + финики', emoji: '🥑', kcal: 410, p: 14, f: 18, c: 48, items: 'Хлеб 60 г · Сыр 30 г · Авокадо 50 г · Финики 35 г', allergens: ['gluten', 'lactose'], diets: ['omnivore', 'pescatarian', 'vegetarian'] },
      { title: 'Нут с рисом и авокадо', emoji: '🥗', kcal: 395, p: 14, f: 14, c: 54, items: 'Нут 120 г · Рис 55 г (сух.) · Авокадо 45 г', allergens: [], diets: ['omnivore', 'pescatarian', 'vegetarian', 'vegan'] },
      { title: 'Гречка с куриной грудкой и авокадо', emoji: '🍗', kcal: 390, p: 32, f: 12, c: 38, items: 'Гречка 60 г (сух.) · Куриная грудка 100 г · Авокадо 40 г', allergens: [], diets: ['omnivore'] },
      { title: 'Рис с индейкой и оливковым маслом + банан', emoji: '🍚', kcal: 410, p: 28, f: 10, c: 52, items: 'Рис 60 г (сух.) · Индейка 100 г · Банан 100 г', allergens: [], diets: ['omnivore'] },
    ];
    const presets = allPresets.filter(pr =>
      !(pr.allergens || []).some(a => alSet.has(a)) &&
      (!pr.diets || pr.diets.includes(diet))
    );
    const safePresets = presets.length > 0 ? presets : allPresets.filter(pr => !pr.diets || pr.diets.includes(diet));

    targets.members.forEach((m, idx) => {
      const gap = m.kcal - primary.kcal;
      if (m.goal === 'gain' || gap >= 550) {
        const pick = safePresets[(dayIndex + idx) % safePresets.length];
        boosters.push({
          memberName: m.name,
          gender: m.gender,
          goal: m.goal,
          targetKcal: m.kcal,
          ...pick,
        });
      }
    });

    return boosters;
  }

  // ===== 7. АКТУАЛЬНЫЕ ЦЕНЫ РФ (РОССТАТ), КУРСЫ (RS/ME/US) И НАРОДНЫЙ МОНИТОРИНГ =====
  const LIVE_PRICES_KEY = 'sytyi_live_prices_v3';
  const LIVE_FX_KEY = 'sytyi_live_fx_v1';
  const CROWD_PRICES_PREFIX = 'sytyi_crowd_prices_v1_';
  const CROWD_WORKER_URL = 'https://sytyi-bag-perek.bogdanshuktomov.workers.dev';
  const LIVE_TTL_MS = 2 * 3600 * 1000;
  const CROWD_TTL_MS = 6 * 3600 * 1000;
  const BASE_FX_PER_RUB = { RSD: 1.15, EUR: 0.0097, USD: 0.0105 };
  const STORE_PRICES_DEFAULT_DATE = '2026-12-15';
  const STORE_PRICES_MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  function formatSliceDateLabel(isoDate) {
    const m = String(isoDate || '').match(/(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return 'от 15 декабря 2026';
    const monthName = STORE_PRICES_MONTHS_GEN[Number(m[2]) - 1] || '';
    return monthName ? `от ${Number(m[3])} ${monthName} ${m[1]}` : `от ${m[3]}.${m[2]}.${m[1]}`;
  }
  const STORE_PRICES_UPDATED_LABEL = formatSliceDateLabel(STORE_PRICES_DEFAULT_DATE);
  let livePriceMeta = { updatedAt: null, periodLabel: '', storeDateLabel: STORE_PRICES_UPDATED_LABEL, fxRate: null, fxUpdatedAt: null, fxSource: '', crowdCount: 0, updatedCount: 0, directCount: 0, source: '' };
  const crowdPricesCache = {};
  const STORE_PRICES_PREFIX = 'sytyi_store_prices_v1_';
  let storePricesByCountry = {};
  const STORE_JSON_KG_PRICED_IDS = new Set([
    'garlic', 'broccoli', 'lemon', 'mushrooms', 'eggs',
    'cabbage', 'chinese_cabbage', 'pumpkin', 'zucchini', 'eggplant', 'sweet_potato',
    'cheese', 'milk', 'milk_05', 'kefir', 'plant_milk', 'flour',
    'chicken_breast', 'turkey_fillet', 'shrimp', 'salmon', 'chicken_mince',
    'pollock', 'chicken_thigh', 'beef_mince', 'mackerel', 'beef', 'pork_loin', 'chicken_liver',
  ]);

  function restoreBaseIngredientPrices() {
    for (const db of Object.values(window.INGREDIENTS_DB || {})) {
      if (!db) continue;
      if (db._origPricePerUnit != null) db.pricePerUnit = db._origPricePerUnit;
      if (db._origPricePer100 != null) db.pricePer100 = db._origPricePer100;
    }
  }

  function applyFxPayload(fxPayload) {
    if (!fxPayload || !fxPayload.scaleMultipliers || !window.COUNTRIES) return;
    const mults = fxPayload.scaleMultipliers;
    for (const cid of ['rs', 'me', 'us']) {
      const c = window.COUNTRIES[cid];
      if (!c) continue;
      if (c._origPriceScale == null) c._origPriceScale = c.priceScale;
      const m = Number(mults[cid]);
      if (Number.isFinite(m) && m >= 0.72 && m <= 1.45) {
        c.priceScale = Number((c._origPriceScale * m).toFixed(5));
      }
    }
    livePriceMeta = {
      ...livePriceMeta,
      fxUpdatedAt: fxPayload.updatedAt || Date.now(),
      fxSource: fxPayload.source || 'FX',
    };
  }

  function getCrowdPrice(country, storeId, ingId) {
    if (!country || !storeId || !ingId) return null;
    const key = `${country}:${storeId}`;
    const entry = crowdPricesCache[key];
    const item = entry && entry.medians && entry.medians[ingId];
    return (item && Number(item.price) > 0) ? Number(item.price) : null;
  }

  const STORE_PRICE_NAME_ALIASES = {
    rs: { 'Lidl Srbija': 'Lidl', 'Svetofor': 'Svetofor (Mere)' },
    me: { 'Idea CG': 'Idea', 'Laković / HDL': 'HDL Laković', 'Mega Market': 'Mega Promet' },
    us: { 'Aldi': 'ALDI', 'Kroger': 'Kroger / Food 4 Less', 'Whole Foods Market': 'Whole Foods' },
  };

  function applyStorePricesPayload(country, rawJson) {
    if (!country || !rawJson || typeof rawJson !== 'object') return 0;
    const storeByName = {};
    for (const s of (window.STORES_DATA || [])) {
      if (s && s.country === country && s.name) storeByName[s.name] = s.id;
    }
    const countryAliases = STORE_PRICE_NAME_ALIASES[country] || {};
    const ingByName = {};
    for (const [id, db] of Object.entries(window.INGREDIENTS_DB || {})) {
      if (db && db.name) ingByName[db.name] = id;
    }
    const next = {};
    let count = 0;
    for (const [storeName, items] of Object.entries(rawJson)) {
      const storeId = storeByName[storeName] || storeByName[countryAliases[storeName]];
      if (!storeId || !items || typeof items !== 'object') continue;
      const storeMap = {};
      for (const [ingName, rawPrice] of Object.entries(items)) {
        if (rawPrice == null || !(Number(rawPrice) > 0)) continue;
        const ingId = ingByName[ingName];
        const db = ingId && window.INGREDIENTS_DB[ingId];
        if (!ingId || !db) continue;
        const isKgOr10 = Boolean(db.soldByWeight) || STORE_JSON_KG_PRICED_IDS.has(ingId) || !db.packQty;
        let divisor;
        if (ingId === 'spices' || ingId === 'sesame') {
          divisor = 1;
        } else if (country === 'us') {
          if (ingId === 'eggs') divisor = 12;
          else if (ingId === 'lemon') divisor = 1.2;
          else if (ingId === 'flour') divisor = 22.68;
          else if (isKgOr10 && !['milk', 'milk_05', 'kefir', 'plant_milk'].includes(ingId)) divisor = 4.536;
          else if (['milk', 'milk_05', 'kefir', 'plant_milk'].includes(ingId)) divisor = 9.46;
          else divisor = db.packQty / 100;
        } else {
          divisor = isKgOr10 ? 10 : (db.packQty / 100);
        }
        storeMap[ingId] = Number((Number(rawPrice) / divisor).toFixed(country === 'us' || country === 'me' ? 3 : 2));
        count++;
      }
      next[storeId] = storeMap;
    }
    storePricesByCountry[country] = next;
    if (count > 0) {
      livePriceMeta = {
        ...livePriceMeta,
        updatedAt: livePriceMeta.updatedAt || Date.now(),
        storeDateLabel: livePriceMeta.storeDateLabel || STORE_PRICES_UPDATED_LABEL,
        source: 'Файлы сетей',
      };
    }
    return count;
  }

  function getStoreJsonPrice(country, storeId, ingId) {
    if (!country || !storeId || !ingId) return null;
    const val = storePricesByCountry?.[country]?.[storeId]?.[ingId];
    return (val != null && Number(val) > 0) ? Number(val) : null;
  }

  async function syncCrowdPrices(country = 'ru', storeId = 'pyaterochka', { force = false } = {}) {
    if (!country || !storeId) return 0;
    const cacheKey = `${country}:${storeId}`;
    const lsKey = `${CROWD_PRICES_PREFIX}${country}_${storeId}`;
    if (!force && typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(lsKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.fetchedAt && (Date.now() - parsed.fetchedAt) < CROWD_TTL_MS && parsed.medians) {
            crowdPricesCache[cacheKey] = parsed;
            const cnt = Object.keys(parsed.medians).length;
            livePriceMeta = { ...livePriceMeta, crowdCount: cnt };
            return cnt;
          }
        }
      } catch (_) {}
    }

    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    try {
      const url = `${CROWD_WORKER_URL}/v1/prices?country=${encodeURIComponent(country)}&store=${encodeURIComponent(storeId)}`;
      const r = await fetch(url, { signal: ctrl.signal, cache: force ? 'no-cache' : 'default' });
      if (!r.ok) return 0;
      const data = await r.json();
      if (data && data.medians && typeof data.medians === 'object') {
        const payload = { medians: data.medians, updatedAt: data.updatedAt || null, fetchedAt: Date.now() };
        crowdPricesCache[cacheKey] = payload;
        try {
          if (typeof localStorage !== 'undefined') localStorage.setItem(lsKey, JSON.stringify(payload));
        } catch (_) {}
        const cnt = Object.keys(data.medians).length;
        livePriceMeta = { ...livePriceMeta, crowdCount: cnt };
        return cnt;
      }
    } catch (_) {
      // silent fallback
    } finally {
      clearTimeout(t);
    }
    return 0;
  }

  async function reportCrowdPrice({ uid, country = 'ru', storeId, ingredientId, price }) {
    if (!uid || !storeId || !ingredientId || !(Number(price) > 0)) return false;
    const db = window.INGREDIENTS_DB[ingredientId];
    const cMeta = getCountryMeta(country);
    const store = getStore(storeId);
    const baseUnit = db ? (db.pricePerUnit != null ? db.pricePerUnit : db.pricePer100) : 0;
    const baseRef = baseUnit > 0
      ? baseUnit * getIngredientCountryFactor(ingredientId, country) * (store?.multiplier || 1.0) * (cMeta?.priceScale || 1.0)
      : 0;
    try {
      const r = await fetch(`${CROWD_WORKER_URL}/v1/price-report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: String(uid),
          country,
          storeId,
          ingredientId,
          price: Number(price),
          baseRef: baseRef > 0 ? Number(baseRef.toFixed(4)) : undefined,
        }),
      });
      return r.ok;
    } catch (_) {
      return false;
    }
  }

  function getLivePriceMeta() {
    return livePriceMeta;
  }

  async function syncLivePrices({ force = false, country = null, storeId = null } = {}) {
    const targetCid = ['ru', 'rs', 'me', 'us'].includes(country) ? country : 'ru';
    restoreBaseIngredientPrices();
    try {
      if (!force && typeof localStorage !== 'undefined') {
        const rawStore = localStorage.getItem(`${STORE_PRICES_PREFIX}${targetCid}`);
        if (rawStore) {
          const cachedStore = JSON.parse(rawStore);
          if (cachedStore && cachedStore.updatedAt && (Date.now() - cachedStore.updatedAt) < LIVE_TTL_MS && cachedStore.data) {
            if (cachedStore.sliceDate) {
              livePriceMeta = { ...livePriceMeta, storeDateLabel: formatSliceDateLabel(cachedStore.sliceDate) };
            }
            applyStorePricesPayload(targetCid, cachedStore.data);
          }
        }
        const rawFx = localStorage.getItem(LIVE_FX_KEY);
        if (rawFx) {
          const cachedFx = JSON.parse(rawFx);
          if (cachedFx && cachedFx.updatedAt && (Date.now() - cachedFx.updatedAt) < LIVE_TTL_MS && cachedFx.scaleMultipliers) {
            applyFxPayload(cachedFx);
          }
        }
      }
    } catch (_) {}

    const fetchJson = async (url, timeoutMs = 6500) => {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const r = await fetch(url, { signal: ctrl.signal, cache: force ? 'no-cache' : 'default' });
        if (!r.ok) return null;
        return await r.json();
      } catch (_) {
        return null;
      } finally {
        clearTimeout(t);
      }
    };

    const dataPrefix = (typeof document !== 'undefined' && document.querySelector('script[src*="data/stores.js"]'))
      ? './data/'
      : './';

    // 1) Сначала загружаем приоритетный JSON цен по сетям (store-prices-{ru,rs,me,us}.json) и метаданные даты среза
    if (force || !storePricesByCountry[targetCid] || Object.keys(storePricesByCountry[targetCid]).length === 0) {
      const bustStore = force ? `?t=${Date.now()}` : '';
      const fname = `store-prices-${targetCid}.json${bustStore}`;
      const metaName = `store-prices-meta.json${bustStore}`;
      const [storeJson, storeMetaJson] = await Promise.all([
        fetchJson(`${dataPrefix}${fname}`, 3500),
        fetchJson(`${dataPrefix}${metaName}`, 2500),
      ]);
      const sliceDate = (storeMetaJson && typeof storeMetaJson[targetCid] === 'string') ? storeMetaJson[targetCid] : STORE_PRICES_DEFAULT_DATE;
      livePriceMeta = { ...livePriceMeta, storeDateLabel: formatSliceDateLabel(sliceDate) };
      if (storeJson && typeof storeJson === 'object') {
        applyStorePricesPayload(targetCid, storeJson);
        livePriceMeta = { ...livePriceMeta, updatedAt: Date.now() };
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(`${STORE_PRICES_PREFIX}${targetCid}`, JSON.stringify({ updatedAt: Date.now(), sliceDate, data: storeJson }));
          }
        } catch (_) {}
      }
    }

    // Синхронизация курсов валют для RS / ME / US
    if (force || !livePriceMeta.fxUpdatedAt) {
      let fxPayload = null;
      if (!force) {
        const repoFx = await fetchJson(`${dataPrefix}live-prices-fx.json`, 3000);
        if (repoFx && repoFx.scaleMultipliers) fxPayload = repoFx;
      }
      if (!fxPayload) {
        const liveFx = await fetchJson('https://open.er-api.com/v6/latest/RUB', 5000);
        const r = liveFx && liveFx.rates;
        if (r && r.RSD > 0 && r.EUR > 0 && r.USD > 0) {
          const clampM = (cur, val) => Number(Math.max(0.72, Math.min(1.45, val / BASE_FX_PER_RUB[cur])).toFixed(4));
          fxPayload = {
            source: 'open.er-api.com',
            updatedAt: Date.now(),
            scaleMultipliers: {
              rs: clampM('RSD', Number(r.RSD)),
              me: clampM('EUR', Number(r.EUR)),
              us: clampM('USD', Number(r.USD)),
            },
          };
        }
      }
      if (!fxPayload) {
        const fallbackFx = await fetchJson(`${dataPrefix}live-prices-fx.json`, 3000);
        if (fallbackFx && fallbackFx.scaleMultipliers) fxPayload = fallbackFx;
      }
      if (fxPayload) {
        applyFxPayload(fxPayload);
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(LIVE_FX_KEY, JSON.stringify(fxPayload));
          }
        } catch (_) {}
      }
    }

    if (country && storeId) {
      await syncCrowdPrices(country, storeId, { force });
    }

    return livePriceMeta;
  }

  function formatQty(qty, unit) {
    if (unit === 'г' && qty >= 1000) return `${(qty / 1000).toFixed(1).replace('.0', '')} кг`;
    if (unit === 'мл' && qty >= 1000) return `${(qty / 1000).toFixed(1).replace('.0', '')} л`;
    return `${qty} ${unit}`;
  }

  // ===== КОЭФФИЦИЕНТЫ УЖАРКИ / РАЗВАРКИ ДЛЯ СВОИХ РЕЦЕПТОВ (сырое -> готовое) =====
  const COOK_YIELD_BY_ID = {
    // Жидкости и мука - НЕ развариваются как крупы (×1.0)
    plant_milk: 1.0, milk: 1.0, milk_05: 1.0, kefir: 1.0, ryazhenka: 1.0, coconut_milk: 1.0, cream: 1.0,
    flour: 1.0, rice_flour: 1.0,
    pasta: 2.5, oats: 3.0, buckwheat: 2.6, rice: 2.6, bulgur: 2.5, couscous: 2.4, pearl_barley: 2.8, millet: 2.9, quinoa: 2.6,
    lentils: 2.3, dry_peas: 2.4, chickpeas: 2.2,
    chicken_breast: 0.74, chicken_thigh: 0.72, chicken_drumstick: 0.68, chicken_liver: 0.76, turkey_fillet: 0.75,
    beef: 0.70, beef_mince: 0.73, pork_mince: 0.73, chicken_mince: 0.76, pork_loin: 0.72, pork_neck: 0.70,
    salmon: 0.80, pollock: 0.76, cod: 0.77, shrimp: 0.75, mackerel: 0.78,
    potato: 0.88, sweet_potato: 0.85, pumpkin: 0.84, carrot: 0.85, cabbage: 0.82, chinese_cabbage: 0.85,
    zucchini: 0.80, broccoli: 0.88, cauliflower: 0.88, tomato: 0.85, mushrooms: 0.65,
    eggplant: 0.78, onion: 0.80, bell_pepper: 0.85,
  };

  function getIngredientYield(item) {
    if (!item) return 0.95;
    const rawId = String(item.id || '').replace(/^ing_/, '');
    if (COOK_YIELD_BY_ID[rawId] != null) return COOK_YIELD_BY_ID[rawId];
    const name = String(item.name || '').toLowerCase();
    if (name.includes('молок') || name.includes('кефир') || name.includes('ряженк') || name.includes('сливк') || name.includes('мука') || name.includes('йогурт') || name.includes('соус')) return 1.0;
    if (name.includes('макарон') || name.includes('лапш') || name.includes('спагетти')) return 2.5;
    if (name.includes('гречк') || name.includes('рис') || name.includes('булгур') || name.includes('киноа') || name.includes('перлов') || name.includes('пшен')) return 2.6;
    if (name.includes('овсян')) return 3.0;
    if (name.includes('чечевиц') || name.includes('нут')) return 2.3;
    if (name.includes('куриц') || name.includes('филе') || name.includes('индейк') || name.includes('фарш') || name.includes('говядин') || name.includes('свинин') || name.includes('рыб') || name.includes('лосос') || name.includes('кревет')) return 0.75;
    if (name.includes('гриб') || name.includes('шампиньон')) return 0.65;
    if (name.includes('кабач') || name.includes('морков') || name.includes('капуст') || name.includes('баклаж') || name.includes('броккол') || name.includes('картоф')) return 0.85;
    if (item.unit === 'шт') return 0.92;
    return 0.96;
  }

  function calcCustomRecipeMacros(items, cookedWeightOverrideG = 0) {
    let rawWeightG = 0;
    let estCookedG = 0;
    let totalKcal = 0, totalP = 0, totalF = 0, totalC = 0;

    for (const it of (items || [])) {
      const qty = Math.max(0, Number(it.qty) || 0);
      if (qty <= 0) continue;
      const isUnit = it.unit === 'шт';
      const mult = isUnit ? qty : (qty / 100);
      const itemRawG = isUnit ? qty * 55 : qty;
      const yld = getIngredientYield(it);

      rawWeightG += itemRawG;
      estCookedG += itemRawG * yld;
      totalKcal += (Number(it.kcal) || 0) * mult;
      totalP += (Number(it.p) || 0) * mult;
      totalF += (Number(it.f) || 0) * mult;
      totalC += (Number(it.c) || 0) * mult;
    }

    rawWeightG = Math.round(rawWeightG);
    estCookedG = Math.max(1, Math.round(estCookedG));
    const finalCookedG = Number(cookedWeightOverrideG) > 0 ? Math.round(Number(cookedWeightOverrideG)) : estCookedG;
    const per100Mult = finalCookedG > 0 ? (100 / finalCookedG) : 0;

    return {
      rawWeightG,
      estCookedG,
      finalCookedG,
      yieldRatio: rawWeightG > 0 ? Number((finalCookedG / rawWeightG).toFixed(2)) : 1,
      total: {
        kcal: Math.round(totalKcal),
        p: Number(totalP.toFixed(1)),
        f: Number(totalF.toFixed(1)),
        c: Number(totalC.toFixed(1)),
      },
      per100: {
        kcal: Math.round(totalKcal * per100Mult),
        p: Number((totalP * per100Mult).toFixed(1)),
        f: Number((totalF * per100Mult).toFixed(1)),
        c: Number((totalC * per100Mult).toFixed(1)),
      },
    };
  }

  const CUSTOM_PRICE_MATCHERS = [
    [/куриц|курин|филе кур|chicken/i, 'chicken_breast'],
    [/индейк|turkey/i, 'turkey_fillet'],
    [/говяд|фарш|beef|свинин|pork|сосиск/i, 'beef'],
    [/лосос|сёмг|семг|форел|salmon/i, 'salmon'],
    [/кревет|shrimp/i, 'shrimp'],
    [/тунец|тунц|tuna/i, 'tuna_can'],
    [/творог|cottage/i, 'cottage_cheese'],
    [/моцарел|mozzarella/i, 'mozzarella'],
    [/сыр|sir|cheese|фета|брынз|пармезан/i, 'cheese'],
    [/яйц|egg/i, 'eggs'],
    [/йогурт|yogurt/i, 'greek_yogurt'],
    [/кефир|kefir/i, 'kefir'],
    [/сметан|sour/i, 'sour_cream'],
    [/молок|milk/i, 'milk'],
    [/макарон|паста|спагет|лапш|tagliatelle|pasta/i, 'pasta'],
    [/рис|rice/i, 'rice'],
    [/гречк|buckwheat/i, 'buckwheat'],
    [/овсян|oat/i, 'oats'],
    [/киноа|quinoa/i, 'quinoa'],
    [/хлеб|батон|тост|лаваш|тортиль|bread/i, 'bread'],
    [/авокадо|avocado/i, 'avocado'],
    [/банан|banana/i, 'banana'],
    [/яблок|apple/i, 'apple'],
    [/томат|помидор|соус|soße|tomato/i, 'tomato'],
    [/огур|cucumber/i, 'cucumber'],
    [/картоф|potato/i, 'potato'],
    [/орех|миндал|кешью|фундук|nut/i, 'nuts'],
    [/арахис|peanut/i, 'peanut_butter'],
    [/масл|oil|butter/i, 'olive_oil'],
  ];

  function estimateCustomIngBaseDb(customName) {
    const nm = String(customName || '');
    if (!nm) return null;
    for (const [rx, id] of CUSTOM_PRICE_MATCHERS) {
      if (rx.test(nm) && window.INGREDIENTS_DB[id]) {
        return { ...window.INGREDIENTS_DB[id], _id: id };
      }
    }
    return null;
  }

  function calcRecipeCookedPer100(recipe, scale = 1) {
    if (!recipe) {
      return { per100: { kcal: 0, p: 0, f: 0, c: 0 }, portionCookedG: 200, baseCookedG: 200 };
    }
    if (recipe.per100 && Number(recipe.per100.kcal) > 0) {
      const baseG = Math.max(50, Math.round(Number(recipe.eatenG) || 250));
      const portionCookedG = Math.max(40, Math.round((baseG * scale) / 5) * 5);
      return {
        per100: {
          kcal: Math.round(Number(recipe.per100.kcal) || 0),
          p: Number((Number(recipe.per100.p) || 0).toFixed(1)),
          f: Number((Number(recipe.per100.f) || 0).toFixed(1)),
          c: Number((Number(recipe.per100.c) || 0).toFixed(1)),
        },
        portionCookedG,
        baseCookedG: baseG,
      };
    }

    const rName = String(recipe.name || '').toLowerCase();
    const isNoBoilDish = /смузи|коктейл|пудинг|йогурт|овсяноблин|блин|панкейк|оладь|кекс|сырник|запеканк|тост|сэндвич|салат|рулет/.test(rName);
    let cookedG = 0;
    for (const ing of (recipe.ingredients || [])) {
      const qty = Math.max(0, Number(ing.qty) || 0);
      if (qty <= 0) continue;
      const db = window.INGREDIENTS_DB[ing.id];
      const unit = db ? db.unit : (ing.customUnit || 'г');
      const name = db ? db.name : (ing.customName || '');
      const rawG = unit === 'шт' ? qty * 55 : qty;
      let yld = getIngredientYield({ id: ing.id, name, unit });
      if (isNoBoilDish && yld > 1.0) yld = 1.0;
      cookedG += rawG * yld;
    }
    // Для супов добавляем бульон к готовому весу
    if (/суп|борщ|щи|уха|солянк|рассольник|бульон|окрошк|свекольник/.test(rName)) {
      cookedG += 180;
    }
    const baseCookedG = Math.max(80, Math.round(cookedG / 5) * 5);
    const portionCookedG = Math.max(40, Math.round((baseCookedG * scale) / 5) * 5);
    const k100 = Math.round(((Number(recipe.kcal) || 0) * 100) / baseCookedG);
    const p100 = Number((((Number(recipe.p) || 0) * 100) / baseCookedG).toFixed(1));
    const f100 = Number((((Number(recipe.f) || 0) * 100) / baseCookedG).toFixed(1));
    const c100 = Number((((Number(recipe.c) || 0) * 100) / baseCookedG).toFixed(1));

    return {
      per100: { kcal: k100, p: p100, f: f100, c: c100 },
      portionCookedG,
      baseCookedG,
    };
  }

  function findRecipesByFridge(ownedIds = {}, profile = {}, { mealFilter = 'all', customRecipes = [], limit = 24 } = {}) {
    const rawIds = [
      ...(profile?.fridgeIds || []),
      ...Object.keys(ownedIds || {}).filter(k => ownedIds[k]),
      ...Object.keys(profile?.carryoverStock || {}).filter(k => (profile.carryoverStock[k] || 0) > 0),
    ];
    const fridgeSet = expandFridgeIds(rawIds);
    const store = getStore(profile?.storeId);
    const storeCid = store?.country || profile?.country || 'ru';
    const storeFactor = getStorePriceFactor(store);
    const promos = getStorePromos(store?.id);
    const selectedAppliances = getSelectedAppliancesSet(profile);
    const customStops = (profile?.customStops || []).map(s => String(s || '').trim().toLowerCase()).filter(Boolean);
    const userPrices = (profile?.priceOverrides && profile.priceOverrides[storeCid]) || null;

    const allRecipes = [...(window.RECIPES_DB || []), ...(customRecipes || [])];
    const results = [];

    for (const r of allRecipes) {
      if (!r || !Array.isArray(r.ingredients) || r.ingredients.length === 0) continue;
      if (mealFilter && mealFilter !== 'all' && r.meal !== mealFilter) continue;
      if (profile?.diet && Array.isArray(r.diets) && !r.diets.includes(profile.diet)) continue;
      if (hasAllergenConflict(r, profile?.allergies)) continue;
      if (hasCustomStopConflict(r, customStops)) continue;
      if (!hasRequiredAppliances(r, selectedAppliances)) continue;

      let matchCount = 0;
      const missingIds = [];
      const missingNames = [];
      let missingCost = 0;
      for (const ing of r.ingredients) {
        if (!ing || !ing.id || !ing.qty || ing.qty <= 0) continue;
        if (fridgeSet.has(ing.id)) {
          matchCount++;
        } else {
          missingIds.push(ing.id);
          const db = window.INGREDIENTS_DB[ing.id];
          if (db) {
            missingNames.push(db.name);
            const crowdP = getCrowdPrice(storeCid, store?.id, ing.id);
            const jsonP = getStoreJsonPrice(storeCid, store?.id, ing.id);
            const customP = (userPrices && userPrices[ing.id] != null && Number(userPrices[ing.id]) > 0)
              ? Number(userPrices[ing.id])
              : (crowdP != null && crowdP > 0 ? crowdP : (jsonP != null && jsonP > 0 ? jsonP : null));
            const isPerUnit = db.pricePerUnit != null;
            if (customP != null) {
              missingCost += isPerUnit ? ing.qty * customP : (ing.qty / 100) * customP;
            } else {
              const { price } = getIngredientUnitPrice(ing.id, storeFactor, promos, null, storeCid);
              missingCost += isPerUnit ? ing.qty * price : (ing.qty / 100) * price;
            }
          } else if (ing.customName) {
            missingNames.push(ing.customName);
          }
        }
      }
      const totalCount = matchCount + missingIds.length;
      if (totalCount === 0) continue;
      const matchPct = Math.round((matchCount / totalCount) * 100);
      results.push({
        recipe: r,
        matchCount,
        totalCount,
        matchPct,
        missingIds,
        missingNames,
        missingCost: roundMoneyVal(missingCost, storeCid),
      });
    }

    results.sort((a, b) =>
      (b.matchPct - a.matchPct) ||
      (a.missingIds.length - b.missingIds.length) ||
      (a.missingCost - b.missingCost) ||
      ((a.recipe.time || 30) - (b.recipe.time || 30))
    );
    return {
      items: results.slice(0, limit),
      fridgeCount: fridgeSet.size,
      totalCandidates: results.length,
    };
  }

  function formatRub(val) {
    return formatMoney(val, activeCountry);
  }

  return {
    DAYS,
    DAYS_SHORT,
    MEAL_LABELS,
    getMealLabel,
    PERIOD_OPTIONS,
    TASTE_CATEGORIES,
    getRecipeTasteCategories,
    getSoupShelfLife,
    getPeriodMeta,
    getStore,
    getCountryMeta,
    getStorePriceFactor,
    getStoreCategoryFactor,
    expandFridgeIds,
    getIngredientShelfInfo,
    getFridgeItemFreshness,
    cycleFridgeFreshnessLevel,
    buildFridgeFreshnessSets,
    formatMoney,
    findRecipe,
    calcIngMacros,
    calcCustomRecipeMacros,
    calcRecipeCookedPer100,
    resolveRecipe,
    getSwapOptions,
    getLightenRecipeEdits,
    calcPlanNutritionQuality,
    getStorePromos,
    calcPersonTargets,
    calcDailyTargets,
    calcRecommendedBudget,
    calcRecipeBaseCost,
    getPortionFactor,
    countMatchingRecipes,
    filterRecipes,
    getCandidatePool,
    getSlotPoolKey,
    findRecipesByFridge,
    generateWeekPlan,
    swapMeal,
    replaceMealRecipe,
    addMealSlotToDay,
    replaceStopListMeals,
    makeLazyDay,
    detectSharedBasePrep,
    getStoreSubOptions,
    optimizePlanForBudget,
    generateCustomDish,
    computePlanSummary,
    calcDayFact,
    calcMemberPlateBreakdown,
    getMemberDailyBoosters,
    syncLivePrices,
    syncCrowdPrices,
    getCrowdPrice,
    reportCrowdPrice,
    getLivePriceMeta,
    encodeShareState,
    encodeStartAppParam,
    decodeShareState,
    parseReminderTime,
    analyzeDayDefrost,
    buildDayReminderSummary,
    buildIcsCalendar,
    formatQty,
    formatRub,
  };
})();
