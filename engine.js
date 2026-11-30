// Движок расчёта рациона, КБЖУ, акций, холодильника, кастомных блюд и экспорта
window.RationEngine = (() => {
  const DAYS = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
  const DAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const MEAL_LABELS = {
    breakfast: 'Завтрак',
    lunch: 'Обед',
    dinner: 'Ужин',
    snack: 'Перекус',
  };

  const PERIOD_OPTIONS = [
    { days: 7, label: '1 неделя', short: '7 дн.', genitive: 'неделю' },
    { days: 14, label: '2 недели', short: '14 дн.', genitive: '2 недели' },
    { days: 30, label: 'Месяц', short: '30 дн.', genitive: 'месяц' },
  ];

  function getPeriodMeta(days) {
    return PERIOD_OPTIONS.find(p => p.days === Number(days)) || PERIOD_OPTIONS[0];
  }

  function getStore(storeId) {
    return window.STORES_DATA.find(s => s.id === storeId) || window.STORES_DATA[0];
  }

  function findRecipe(recipeId, customRecipes = []) {
    return (
      window.RECIPES_DB.find(r => r.id === recipeId) ||
      (window.CRAVING_TEMPLATES || []).map(t => t.recipe).find(r => r.id === recipeId) ||
      (customRecipes || []).find(r => r.id === recipeId) ||
      null
    );
  }

  // ===== 1. АКЦИИ И СКИДКИ НЕДЕЛИ ПО МАГАЗИНУ =====
  function getStorePromos(storeId) {
    const allKeys = Object.keys(window.INGREDIENTS_DB);
    // Детерминированный выбор акций текущей недели для конкретного магазина
    const weekSeed = Math.floor(Date.now() / (7 * 24 * 3600 * 1000));
    let hash = weekSeed;
    for (let i = 0; i < storeId.length; i++) {
      hash = (hash * 31 + storeId.charCodeAt(i)) % 99991;
    }
    const promos = {};
    const count = 14;
    const discounts = [15, 20, 22, 25, 28, 30];
    for (let i = 0; i < count; i++) {
      hash = (hash * 1103515245 + 12345) & 0x7fffffff;
      const key = allKeys[hash % allKeys.length];
      if (!promos[key]) {
        promos[key] = discounts[(hash >> 4) % discounts.length];
      }
    }
    return promos;
  }

  function getIngredientUnitPrice(ingId, storeMultiplier, promos = null, priceOverrides = null) {
    const db = window.INGREDIENTS_DB[ingId];
    if (!db) return { price: 0, oldPrice: 0, discountPct: 0 };

    const base = db.pricePerUnit != null ? db.pricePerUnit : db.pricePer100;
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

  // Расчёт дневной нормы КБЖУ по формуле Миффлина — Сан-Жеора
  function calcDailyTargets(profile) {
    const age = Number(profile.age) || 28;
    const weight = Number(profile.weight) || (profile.gender === 'male' ? 78 : 62);
    const height = Number(profile.height) || (profile.gender === 'male' ? 178 : 165);
    const activity = Number(profile.activity) || 1.375;

    const bmr = profile.gender === 'male'
      ? 10 * weight + 6.25 * height - 5 * age + 5
      : 10 * weight + 6.25 * height - 5 * age - 161;

    let tdee = Math.round(bmr * activity);
    if (profile.goal === 'lose') tdee = Math.round(tdee * 0.84);
    if (profile.goal === 'gain') tdee = Math.round(tdee * 1.14);
    tdee = Math.max(1300, Math.min(3600, tdee));

    let pRatio = 0.28, fRatio = 0.28, cRatio = 0.44;
    if (profile.goal === 'lose') { pRatio = 0.32; fRatio = 0.28; cRatio = 0.40; }
    if (profile.goal === 'gain') { pRatio = 0.28; fRatio = 0.24; cRatio = 0.48; }

    return {
      kcal: tdee,
      p: Math.round((tdee * pRatio) / 4),
      f: Math.round((tdee * fRatio) / 9),
      c: Math.round((tdee * cRatio) / 4),
    };
  }

  // Стоимость 1 базовой взрослой порции рецепта
  function calcRecipeBaseCost(recipe, storeMultiplier = 1.0, promos = null) {
    let total = 0;
    for (const item of recipe.ingredients) {
      const db = window.INGREDIENTS_DB[item.id];
      if (!db) continue;
      const { price } = getIngredientUnitPrice(item.id, storeMultiplier, promos);
      if (db.pricePerUnit != null) {
        total += item.qty * price;
      } else {
        total += (item.qty / 100) * price;
      }
    }
    return Math.round(total);
  }

  function getPortionFactor(mealKey, profile) {
    const adults = Math.max(1, Number(profile.adults) || 1);
    const kids = profile.hasKids ? Math.max(1, Number(profile.kidsCount) || 1) : 0;
    const isFamilyTotal = adults > 1 || kids > 0;
    const isShared = isFamilyTotal && profile.familyMeals && profile.familyMeals[mealKey];
    if (isShared) {
      return Number((adults + kids * 0.6).toFixed(2));
    }
    return 1;
  }

  function getCalorieScale(profile, targets) {
    const activeMeals = Object.entries(profile.myMeals).filter(([, v]) => v).map(([k]) => k);
    let baseDaily = 0;
    if (activeMeals.includes('breakfast')) baseDaily += 400;
    if (activeMeals.includes('lunch')) baseDaily += 540;
    if (activeMeals.includes('dinner')) baseDaily += 410;
    if (activeMeals.includes('snack')) baseDaily += 210;
    if (baseDaily === 0) return 1;
    const raw = targets.kcal / baseDaily;
    return Number(Math.max(0.85, Math.min(1.35, raw)).toFixed(2));
  }

  function filterRecipes(mealKey, profile, { ignoreTime = false, ignoreSwipeDislikes = false } = {}) {
    const customStops = (profile.customStops || []).map(s => s.trim().toLowerCase()).filter(Boolean);
    const selectedAppliances = new Set(profile.appliances || ['stove']);
    selectedAppliances.add('none');

    return window.RECIPES_DB.filter(r => {
      if (r.meal !== mealKey) return false;
      if (!r.diets.includes(profile.diet)) return false;

      for (const a of (profile.allergies || [])) {
        if (r.allergens.includes(a)) return false;
      }
      for (const d of (profile.dislikes || [])) {
        if (r.dislikes.includes(d)) return false;
      }

      if (customStops.length > 0) {
        const haystack = [
          r.name.toLowerCase(),
          ...r.ingredients.map(i => (window.INGREDIENTS_DB[i.id]?.name || '').toLowerCase())
        ].join(' ');
        for (const stop of customStops) {
          if (haystack.includes(stop)) return false;
        }
      }

      const hasAppliance = r.appliances.some(app => selectedAppliances.has(app));
      if (!hasAppliance) return false;

      if (!ignoreTime && profile.maxCookTime && profile.maxCookTime < 99) {
        if (r.time > profile.maxCookTime) return false;
      }

      if (!ignoreSwipeDislikes && profile.swipes && profile.swipes[r.id] === 'dislike') {
        return false;
      }

      return true;
    });
  }

  function getCandidatePool(mealKey, profile) {
    let pool = filterRecipes(mealKey, profile);
    if (pool.length < 2) pool = filterRecipes(mealKey, profile, { ignoreTime: true });
    if (pool.length < 2) pool = filterRecipes(mealKey, profile, { ignoreTime: true, ignoreSwipeDislikes: true });
    if (pool.length === 0) {
      pool = window.RECIPES_DB.filter(r =>
        r.meal === mealKey &&
        r.diets.includes(profile.diet) &&
        !(profile.allergies || []).some(a => r.allergens.includes(a))
      );
    }
    if (pool.length === 0) pool = window.RECIPES_DB.filter(r => r.meal === mealKey);
    return pool;
  }

  // Оценка рецепта с учётом вкусов, бюджета, акций недели и «что в холодильнике»
  function scoreRecipe(recipe, profile, storeMultiplier, targetMealCost, usedCounts, promos) {
    let score = 50;

    if (profile.swipes) {
      if (profile.swipes[recipe.id] === 'like') score += 35;
      if (profile.swipes[recipe.id] === 'dislike') score -= 45;
    }

    if (profile.hasKids && recipe.kidFriendly) score += 12;

    // Бонус за продукты из холодильника и остатки с прошлой недели
    const fridgeSet = new Set([
      ...(profile.fridgeIds || []),
      ...Object.keys(profile.carryoverStock || {}).filter(k => (profile.carryoverStock[k] || 0) > 0),
    ]);
    if (fridgeSet.size > 0) {
      let matches = 0;
      for (const ing of recipe.ingredients) {
        if (fridgeSet.has(ing.id)) matches++;
      }
      score += matches * 26;
    }

    // Бонус за акционные товары недели
    if (promos) {
      let promoMatches = 0;
      for (const ing of recipe.ingredients) {
        if (promos[ing.id]) promoMatches++;
      }
      score += promoMatches * 10;
    }

    const cost = calcRecipeBaseCost(recipe, storeMultiplier, promos);
    if (cost <= targetMealCost) {
      score += 18;
    } else {
      const overRatio = (cost - targetMealCost) / Math.max(1, targetMealCost);
      score -= Math.min(40, Math.round(overRatio * 35));
    }

    const count = usedCounts[recipe.id] || 0;
    score -= count * 28;
    score += Math.random() * 8;
    return score;
  }

  function generateWeekPlan(profile, { usePromos = true } = {}) {
    const store = getStore(profile.storeId);
    const promos = usePromos ? getStorePromos(store.id) : null;
    const targets = calcDailyTargets(profile);
    const calScale = getCalorieScale(profile, targets);

    const activeMeals = ['breakfast', 'lunch', 'dinner', 'snack'].filter(m => profile.myMeals[m]);
    if (activeMeals.length === 0) activeMeals.push('breakfast', 'lunch', 'dinner');

    // Считаем ориентировочный бюджет на 1 базовую порцию приёма пищи с учётом периода закупки
    const periodDays = Number(profile.periodDays) || 7;
    const periodFactor = periodDays / 7;
    let totalWeeklyPortions = 0;
    for (const m of activeMeals) {
      totalWeeklyPortions += 7 * getPortionFactor(m, profile) * calScale;
    }
    const weeklyBudgetEq = (profile.weeklyBudget || 6000) / periodFactor;
    const targetMealCost = weeklyBudgetEq / Math.max(1, totalWeeklyPortions);

    const pools = {};
    for (const m of activeMeals) {
      pools[m] = getCandidatePool(m, profile);
    }

    const usedCounts = {};
    const days = [];

    for (let d = 0; d < 7; d++) {
      const dayMeals = {};

      for (const m of activeMeals) {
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
            dayMeals[m] = {
              recipeId: prevEntry.recipeId,
              portionFactor: prevEntry.portionFactor,
              calScale,
              isBatchRepeat: true,
            };
            days[d - 1].meals[m].isBatchCookDay = true;
            continue;
          }
        }

        const pool = pools[m];
        const scored = pool.map(r => ({
          recipe: r,
          score: scoreRecipe(r, profile, store.multiplier, targetMealCost, usedCounts, promos)
        })).sort((a, b) => b.score - a.score);

        const pickIdx = scored.length > 1 && Math.random() < 0.25 ? 1 : 0;
        const chosen = scored[pickIdx].recipe;
        usedCounts[chosen.id] = (usedCounts[chosen.id] || 0) + 1;

        dayMeals[m] = {
          recipeId: chosen.id,
          portionFactor: getPortionFactor(m, profile),
          calScale,
          isBatchRepeat: false,
          isBatchCookDay: false,
        };
      }

      days.push({
        dayIndex: d,
        dayName: DAYS[d],
        dayShort: DAYS_SHORT[d],
        meals: dayMeals,
      });
    }

    return {
      generatedAt: Date.now(),
      storeId: store.id,
      targets,
      calScale,
      days,
    };
  }

  function swapMeal(plan, dayIndex, mealKey, profile) {
    const pool = getCandidatePool(mealKey, profile);
    const currentId = plan.days[dayIndex].meals[mealKey].recipeId;
    const alternatives = pool.filter(r => r.id !== currentId);
    if (alternatives.length === 0) return plan;

    const used = {};
    plan.days.forEach(d => {
      Object.values(d.meals).forEach(entry => {
        used[entry.recipeId] = (used[entry.recipeId] || 0) + 1;
      });
    });

    alternatives.sort((a, b) => {
      const diffUse = (used[a.id] || 0) - (used[b.id] || 0);
      if (diffUse !== 0) return diffUse;
      return Math.random() - 0.5;
    });

    plan.days[dayIndex].meals[mealKey] = {
      ...plan.days[dayIndex].meals[mealKey],
      recipeId: alternatives[0].id,
      isBatchRepeat: false,
      isBatchCookDay: false,
    };
    return plan;
  }

  function optimizePlanForBudget(plan, profile, { usePromos = true, customRecipes = [] } = {}) {
    const store = getStore(profile.storeId);
    const promos = usePromos ? getStorePromos(store.id) : null;
    const budget = Number(profile.weeklyBudget) || 6000;

    for (let iter = 0; iter < 14; iter++) {
      const summary = computePlanSummary(plan, profile, {}, { usePromos, customRecipes });
      if (summary.totalCost <= budget) break;

      let bestSwap = null;
      let maxSaving = 0;

      plan.days.forEach((day, dIdx) => {
        Object.entries(day.meals).forEach(([mealKey, entry]) => {
          const curRecipe = findRecipe(entry.recipeId, customRecipes);
          if (!curRecipe) return;
          const curCost = calcRecipeBaseCost(curRecipe, store.multiplier, promos) * entry.portionFactor * entry.calScale;
          const pool = getCandidatePool(mealKey, profile);

          for (const cand of pool) {
            if (cand.id === curRecipe.id) continue;
            const candCost = calcRecipeBaseCost(cand, store.multiplier, promos) * entry.portionFactor * entry.calScale;
            const saving = curCost - candCost;
            if (saving > maxSaving) {
              maxSaving = saving;
              bestSwap = { dIdx, mealKey, recipeId: cand.id };
            }
          }
        });
      });

      if (!bestSwap || maxSaving < 15) break;
      plan.days[bestSwap.dIdx].meals[bestSwap.mealKey].recipeId = bestSwap.recipeId;
      plan.days[bestSwap.dIdx].meals[bestSwap.mealKey].isBatchRepeat = false;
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
        // Если задан жёсткий лимит цены — слегка оптимизируем дорогие ингредиенты
        if (maxPrice && maxPrice > 60) {
          const curCost = calcRecipeBaseCost(clone, store.multiplier, promos);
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
        'Приготовьте белковую основу и гарнир на сковороде или в духовке с минимальным количеством масла (12–15 минут).',
        'Подавайте со свежими овощами и любимыми специями.'
      ]
    };
  }

  // ===== АГРЕГАЦИЯ КОРЗИНЫ, АКЦИЙ, ХОЛОДИЛЬНИКА И СРАВНЕНИЯ МАГАЗИНОВ =====
  function computePlanSummary(plan, profile, ownedIds = {}, { usePromos = true, customRecipes = [] } = {}) {
    const store = getStore(profile.storeId);
    const promos = usePromos ? getStorePromos(store.id) : null;
    const fridgeSet = new Set(profile.fridgeIds || []);
    const ingredientsMap = {};

    let totalKcal = 0, totalP = 0, totalF = 0, totalC = 0;

    const daySummaries = plan.days.map(day => {
      let dCost = 0, dKcal = 0, dP = 0, dF = 0, dC = 0;

      Object.entries(day.meals).forEach(([, entry]) => {
        const recipe = findRecipe(entry.recipeId, customRecipes);
        if (!recipe) return;

        const scale = entry.calScale || 1;
        const pFactor = entry.portionFactor || 1;
        const totalMult = scale * pFactor;

        dKcal += Math.round(recipe.kcal * scale);
        dP += Math.round(recipe.p * scale);
        dF += Math.round(recipe.f * scale);
        dC += Math.round(recipe.c * scale);

        const mealCost = Math.round(calcRecipeBaseCost(recipe, store.multiplier, promos) * totalMult);
        dCost += mealCost;

        for (const ing of recipe.ingredients) {
          const db = window.INGREDIENTS_DB[ing.id];
          if (!db) continue;
          if (!ingredientsMap[ing.id]) {
            ingredientsMap[ing.id] = {
              id: ing.id,
              name: db.name,
              cat: db.cat,
              unit: db.unit,
              qty: 0,
              basePriceRegular: 0,
            };
          }
          const addQty = ing.qty * totalMult;
          ingredientsMap[ing.id].qty += addQty;
          if (db.pricePerUnit != null) {
            ingredientsMap[ing.id].basePriceRegular += addQty * db.pricePerUnit;
          } else {
            ingredientsMap[ing.id].basePriceRegular += (addQty / 100) * db.pricePer100;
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
      let leftoverQty = Math.max(0, availCarry - usedFromCarry);
      const coveredByCarryover = netNeededQty === 0 && usedFromCarry > 0;

      if (netNeededQty > 0) {
        if (db && db.packQty && !db.soldByWeight) {
          packsCount = Math.max(1, Math.ceil(netNeededQty / db.packQty));
          boughtQty = packsCount * db.packQty;
          packLabel = db.packLabel;
          leftoverQty += Math.max(0, boughtQty - netNeededQty);
        } else if (db && db.soldByWeight) {
          boughtQty = Math.max(100, Math.ceil(netNeededQty / 50) * 50);
          leftoverQty += Math.max(0, boughtQty - netNeededQty);
        } else {
          boughtQty = netNeededQty;
        }
      }

      if (usedFromCarry > 0 && db) {
        const carryBase = db.pricePerUnit != null
          ? usedFromCarry * db.pricePerUnit
          : (usedFromCarry / 100) * db.pricePer100;
        carryoverSavings += Math.round(carryBase * store.multiplier);
      }

      const unitBaseCost = boughtQty > 0
        ? (db.pricePerUnit != null ? boughtQty * db.pricePerUnit : (boughtQty / 100) * db.pricePer100)
        : 0;
      baseCheckoutSum += unitBaseCost;

      const regularCheckoutPrice = Math.round(unitBaseCost * store.multiplier);
      const regularEatenPrice = Math.round(item.basePriceRegular * periodFactor * store.multiplier);

      const discountPct = (boughtQty > 0 && promos && promos[item.id]) ? promos[item.id] : 0;
      const finalPrice = discountPct > 0
        ? Math.round(regularCheckoutPrice * (1 - discountPct / 100))
        : regularCheckoutPrice;
      const finalEatenPrice = discountPct > 0
        ? Math.round(regularEatenPrice * (1 - discountPct / 100))
        : regularEatenPrice;

      if (discountPct > 0) promoSavings += (regularCheckoutPrice - finalPrice);
      eatenTotalCost += finalEatenPrice;

      const isFresh = freshCats.has(item.cat) && item.id !== 'berries' && item.id !== 'broccoli' && item.id !== 'green_beans' && item.id !== 'tuna_can';
      if (isFresh) freshTotal += finalPrice;
      else pantryTotal += finalPrice;

      const isFromFridge = fridgeSet.has(item.id);
      const isOwned = coveredByCarryover || Boolean(ownedIds[item.id]);
      if (isFromFridge) fridgeSavings += finalPrice;

      const leftoverEstValue = leftoverQty > 0 && db
        ? Math.round((db.pricePerUnit != null ? leftoverQty * db.pricePerUnit : (leftoverQty / 100) * db.pricePer100) * store.multiplier)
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
        leftoverQty,
        leftoverEstValue,
        isFresh,
        soldByWeight: Boolean(db?.soldByWeight),
        price: finalPrice,
        oldPrice: regularCheckoutPrice,
        eatenPrice: finalEatenPrice,
        discountPct,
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
    Object.entries(carryoverStock).forEach(([id, qty]) => {
      if (qty > 0 && !ingredientsMap[id] && window.INGREDIENTS_DB[id]) {
        const db = window.INGREDIENTS_DB[id];
        const val = Math.round((db.pricePerUnit != null ? qty * db.pricePerUnit : (qty / 100) * db.pricePer100) * store.multiplier);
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
    const nextWeekLeftovers = Object.values(nextWeekLeftoversMap).sort((a, b) => b.value - a.value);
    const nextWeekLeftoversTotal = nextWeekLeftovers.reduce((s, i) => s + i.value, 0);

    const exactCartTotal = shoppingList.reduce((sum, i) => sum + i.price, 0);
    const remainingToBuyTotal = shoppingList
      .filter(i => !i.owned)
      .reduce((sum, i) => sum + i.price, 0);
    const leftoverValue = nextWeekLeftoversTotal;

    const storeComparison = ['chizhik', 'pyaterochka', 'lenta', 'perekrestok', 'vkusvill']
      .map(id => {
        const st = getStore(id);
        const isCurrent = st.id === store.id;
        const price = isCurrent ? exactCartTotal : Math.round(baseCheckoutSum * st.multiplier * (usePromos ? 0.94 : 1));
        return {
          ...st,
          price,
          diff: price - exactCartTotal,
          isCurrent,
        };
      })
      .sort((a, b) => a.price - b.price);

    const prepTips = [];
    const batchDishes = [];
    plan.days.forEach(d => {
      Object.values(d.meals).forEach(e => {
        if (e.isBatchCookDay) {
          const r = findRecipe(e.recipeId, customRecipes);
          if (r && !batchDishes.includes(r.name)) batchDishes.push(r.name);
        }
      });
    });
    if (batchDishes.length > 0) {
      prepTips.push(`Готовка на 2 дня включена для: ${batchDishes.slice(0, 3).join(', ')} — сэкономит ~1.5 часа на неделе.`);
    }
    if (ingredientsMap.chicken_breast || ingredientsMap.turkey_fillet) {
      prepTips.push('Разделайте и замаринуйте птицу сразу после магазина в 2 контейнера — вечером останется только обжарить или запечь.');
    }
    if (ingredientsMap.buckwheat || ingredientsMap.rice || ingredientsMap.bulgur) {
      prepTips.push('Отварите базовую крупу (гречку или рис) на 2–3 дня вперёд — это ускорит сборку обедов до 10 минут.');
    }
    if (ingredientsMap.carrot || ingredientsMap.cabbage || ingredientsMap.broccoli) {
      prepTips.push('Вымойте и просушите овощи/зелень заранее, чтобы салаты и гарниры собирались за 3 минуты.');
    }
    if (prepTips.length === 0) {
      prepTips.push('Проверьте специи, соль и масло дома перед походом в магазин — вычеркните их в «Корзине», чтобы не переплачивать.');
    }

    return {
      store,
      periodDays,
      periodMeta,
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
      avgDayKcal: Math.round(totalKcal / 7),
      avgDayP: Math.round(totalP / 7),
      avgDayF: Math.round(totalF / 7),
      avgDayC: Math.round(totalC / 7),
      daySummaries,
      shoppingList,
      storeComparison,
      prepTips,
    };
  }

  // ===== 3. СОВМЕСТНАЯ КОРЗИНА (ШАРИНГ ПО ССЫЛКЕ) =====
  function encodeShareState(state) {
    const payload = {
      p: {
        storeId: state.profile.storeId,
        adults: state.profile.adults,
        hasKids: state.profile.hasKids,
        kidsCount: state.profile.kidsCount,
        weeklyBudget: state.profile.weeklyBudget,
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

  function decodeShareState(encoded) {
    try {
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

  // ===== 4. КАЛЕНДАРЬ НАПОМИНАНИЙ (.ics) + УТРЕННИЙ ПЛАН =====
  function buildIcsCalendar(plan, profile, morningHour = 8, customRecipes = []) {
    const pad = n => String(n).padStart(2, '0');
    const formatDate = (d, h, m) =>
      `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(h)}${pad(m)}00`;

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Sytyi Plan//Meal Planner RU//RU',
      'CALSCALE:GREGORIAN',
    ];

    const start = new Date();
    start.setDate(start.getDate() + 1); // начинаем с завтрашнего дня

    const meatFishIds = new Set(['chicken_breast', 'chicken_thigh', 'turkey_fillet', 'beef_mince', 'chicken_mince', 'pork_loin', 'salmon', 'pollock', 'shrimp', 'mackerel']);

    plan.days.forEach((day, idx) => {
      const evDate = new Date(start);
      evDate.setDate(start.getDate() + idx);

      const mealTexts = [];
      let needsDefrost = [];

      Object.entries(day.meals).forEach(([mKey, entry]) => {
        const r = findRecipe(entry.recipeId, customRecipes);
        if (!r) return;
        mealTexts.push(`${MEAL_LABELS[mKey]}: ${r.name}`);
        r.ingredients.forEach(ing => {
          if (meatFishIds.has(ing.id)) {
            const nm = window.INGREDIENTS_DB[ing.id]?.name;
            if (nm && !needsDefrost.includes(nm)) needsDefrost.push(nm);
          }
        });
      });

      // Утреннее напоминание с меню дня
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:sytyi-morning-${idx}-${Date.now()}@sytyiplan`);
      lines.push(`DTSTART:${formatDate(evDate, morningHour, 0)}`);
      lines.push(`DTEND:${formatDate(evDate, morningHour, 15)}`);
      lines.push(`SUMMARY:Меню на ${day.dayName}`);
      lines.push(`DESCRIPTION:${mealTexts.join('\\n')}`);
      lines.push('END:VEVENT');

      // Вечернее напоминание накануне о разморозке (если на следующий день мясо/рыба)
      if (needsDefrost.length > 0) {
        const prevDate = new Date(evDate);
        prevDate.setDate(evDate.getDate() - 1);
        lines.push('BEGIN:VEVENT');
        lines.push(`UID:sytyi-defrost-${idx}-${Date.now()}@sytyiplan`);
        lines.push(`DTSTART:${formatDate(prevDate, 20, 30)}`);
        lines.push(`DTEND:${formatDate(prevDate, 20, 45)}`);
        lines.push(`SUMMARY:Достать из морозилки на завтра: ${needsDefrost[0]}`);
        lines.push(`DESCRIPTION:Завтра готовим по плану. Не забудьте переложить из морозилки в холодильник: ${needsDefrost.join(', ')}.`);
        lines.push('END:VEVENT');
      }
    });

    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }

  function formatQty(qty, unit) {
    if (unit === 'г' && qty >= 1000) return `${(qty / 1000).toFixed(1).replace('.0', '')} кг`;
    if (unit === 'мл' && qty >= 1000) return `${(qty / 1000).toFixed(1).replace('.0', '')} л`;
    return `${qty} ${unit}`;
  }

  function formatRub(val) {
    return `${Math.round(val).toLocaleString('ru-RU')} ₽`;
  }

  return {
    DAYS,
    DAYS_SHORT,
    MEAL_LABELS,
    PERIOD_OPTIONS,
    getPeriodMeta,
    getStore,
    findRecipe,
    getStorePromos,
    calcDailyTargets,
    calcRecipeBaseCost,
    getPortionFactor,
    getCandidatePool,
    generateWeekPlan,
    swapMeal,
    optimizePlanForBudget,
    generateCustomDish,
    computePlanSummary,
    encodeShareState,
    decodeShareState,
    buildIcsCalendar,
    formatQty,
    formatRub,
  };
})();
