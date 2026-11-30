// Расширенная база +180 выверенных рецептов (РФ, Сербия/Балканы, ПП, масснабор, эконом, веган, аэрогриль)
// КБЖУ каждого блюда рассчитывается точно по window.INGREDIENTS_DB для 100% совпадения с заменами и корзиной
(() => {
  const DB = window.INGREDIENTS_DB || {};

  function calcMacros(ings) {
    let kcal = 0, p = 0, f = 0, c = 0;
    for (const [id, qty] of ings) {
      const db = DB[id];
      if (!db) continue;
      const mult = db.unit === 'шт' ? qty : (qty / 100);
      kcal += (db.kcal || 0) * mult;
      p += (db.p || 0) * mult;
      f += (db.f || 0) * mult;
      c += (db.c || 0) * mult;
    }
    return {
      kcal: Math.max(80, Math.round(kcal)),
      p: Math.max(1, Math.round(p)),
      f: Math.max(1, Math.round(f)),
      c: Math.max(1, Math.round(c)),
    };
  }

  function detectMeta(ings) {
    const ids = ings.map(([id]) => id);
    const hasMeat = ids.some(i => ['chicken_breast', 'chicken_thigh', 'turkey_fillet', 'beef_mince', 'chicken_mince', 'pork_loin'].includes(i));
    const hasFish = ids.some(i => ['salmon', 'pollock', 'tuna_can', 'shrimp', 'mackerel'].includes(i));
    const hasDairy = ids.some(i => i.startsWith('cottage_cheese') || i.startsWith('milk') || i.startsWith('greek_yogurt') || i.startsWith('sour_cream') || i.startsWith('cheese') || ['kefir', 'feta', 'mozzarella', 'butter', 'cream', 'cream_cheese'].includes(i));
    const hasEggs = ids.includes('eggs');
    const hasHoney = ids.includes('honey');

    const diets = ['omnivore'];
    if (!hasMeat) diets.push('pescatarian');
    if (!hasMeat && !hasFish) diets.push('vegetarian');
    if (!hasMeat && !hasFish && !hasDairy && !hasEggs && !hasHoney) diets.push('vegan');

    const allergens = [];
    if (hasDairy) allergens.push('lactose');
    if (hasEggs) allergens.push('eggs');
    if (ids.includes('nuts')) allergens.push('nuts');
    if (ids.includes('peanut_butter')) allergens.push('peanut');
    if (ids.some(i => ['pasta', 'bread', 'lavash', 'flour', 'bulgur', 'crispbread'].includes(i))) allergens.push('gluten');
    if (ids.includes('shrimp')) allergens.push('seafood');
    if (hasFish && !ids.includes('shrimp')) allergens.push('fish');
    if (hasHoney) allergens.push('honey');
    if (ids.some(i => ['tofu', 'soy_sauce'].includes(i))) allergens.push('soy');
    if (ids.some(i => ['orange', 'lemon'].includes(i))) allergens.push('citrus');
    if (ids.includes('sesame')) allergens.push('sesame');

    const dislikes = [];
    if (ids.includes('mushrooms')) dislikes.push('mushrooms');
    if (ids.includes('onion')) dislikes.push('onion');
    if (ids.includes('garlic')) dislikes.push('garlic');
    if (ids.includes('olives')) dislikes.push('olives');
    if (ids.includes('eggplant')) dislikes.push('eggplant');
    if (ids.includes('pork_loin')) dislikes.push('pork');
    if (ids.includes('beef_mince')) dislikes.push('red_meat');
    if (ids.includes('tofu')) dislikes.push('tofu');

    return { diets, allergens, dislikes };
  }

  function buildRecipe(meal, idx, def) {
    const [name, time, tasteGroup, apps, ings, steps] = def;
    const macros = calcMacros(ings);
    const meta = detectMeta(ings);
    return {
      id: `ext_${meal[0]}_${idx + 1}`,
      name,
      meal,
      emoji: meal === 'breakfast' ? '🍳' : (meal === 'lunch' ? '🍲' : (meal === 'dinner' ? '🥗' : '🍎')),
      diets: meta.diets,
      allergens: meta.allergens,
      dislikes: meta.dislikes,
      appliances: apps,
      time,
      kidFriendly: !meta.dislikes.includes('mushrooms') && !meta.dislikes.includes('olives'),
      batchFriendly: meal === 'lunch' || meal === 'dinner',
      tasteGroup,
      ...macros,
      ingredients: ings.map(([id, qty]) => ({ id, qty })),
      steps: steps || [
        'Подготовь и нарежь все ингредиенты по списку.',
        'Приготовь основу выбранным способом (плита, духовка или аэрогриль) до готовности.',
        'Собери блюдо, добавь зелень или специи по вкусу и подавай.',
      ],
    };
  }

  // ===== ЗАВТРАКИ (+45) =====
  const BREAKFASTS = [
    ['Овсянка на молоке 0.5% с яблоком и корицей', 10, 'Каши и боулы', ['stove', 'microwave'], [['oats', 55], ['milk_05', 200], ['apple', 110], ['honey', 10]]],
    ['Овсяноблин с сыром лёгким и томатами', 10, 'Яйца и сытные', ['stove'], [['oats', 40], ['eggs', 2], ['milk', 40], ['cheese_light', 35], ['tomato', 80]]],
    ['Овсяноблин с творожным сыром и сёмгой', 12, 'Премиум-завтраки', ['stove'], [['oats', 40], ['eggs', 2], ['cream_cheese', 30], ['salmon', 50], ['cucumber', 60]]],
    ['Овсяноблин с бананом и арахисовой пастой', 10, 'Сладкие ПП', ['stove'], [['oats', 45], ['eggs', 2], ['banana', 90], ['peanut_butter', 15]]],
    ['Яичница-глазунья с фасолью и тостами', 10, 'Яйца и сытные', ['stove'], [['eggs', 2], ['beans', 100], ['bread', 50], ['tomato', 80], ['olive_oil', 5]]],
    ['Омлет со шпинатом, фетой и томатами', 10, 'Яйца и сытные', ['stove'], [['eggs', 3], ['spinach', 40], ['feta', 35], ['tomato', 80], ['olive_oil', 5]]],
    ['Омлет с брокколи и лёгким сыром', 12, 'Высокобелковые', ['stove'], [['eggs', 3], ['broccoli', 90], ['cheese_light', 30], ['milk_05', 40]]],
    ['Омлет-рулет с куриным филе и зеленью', 12, 'Высокобелковые', ['stove'], [['eggs', 3], ['chicken_breast', 70], ['greens', 15], ['cucumber', 70]]],
    ['Скрэмбл на тосте с авокадо и кунжутом', 8, 'Тосты и сэндвичи', ['stove'], [['eggs', 2], ['bread', 60], ['avocado', 55], ['sesame', 5]]],
    ['Яйца пашот на гречке с пармезаном/сыром', 12, 'Сытные завтраки', ['stove'], [['eggs', 2], ['buckwheat', 55], ['cheese', 25], ['greens', 10]]],
    ['Творожная запеканка с ягодами в микроволновке', 7, 'Творожные', ['microwave'], [['cottage_cheese_05', 180], ['eggs', 1], ['rice_flour', 25], ['berries', 70], ['honey', 10]]],
    ['Творожные сырники на рисовой муке без масла', 15, 'Творожные', ['stove', 'oven'], [['cottage_cheese_05', 180], ['eggs', 1], ['rice_flour', 30], ['greek_yogurt_2', 40]]],
    ['Ленивые вареники из творога 5% с йогуртом', 12, 'Творожные', ['stove'], [['cottage_cheese', 160], ['eggs', 1], ['flour', 35], ['greek_yogurt_2', 50]]],
    ['Творог 0.5% с бананом, семенами чиа и мёдом', 4, 'Быстрые до 5 мин', ['none'], [['cottage_cheese_05', 180], ['banana', 100], ['chia', 10], ['honey', 10]]],
    ['Творог 5% солёный с зеленью, огурцом и хлебцами', 5, 'Высокобелковые', ['none'], [['cottage_cheese', 170], ['cucumber', 90], ['greens', 15], ['crispbread', 25]]],
    ['Гибаница-лайт на лаваше с творогом и яйцом (Балканы)', 15, 'Балканская кухня', ['oven', 'airfryer', 'stove'], [['lavash', 65], ['cottage_cheese', 130], ['feta', 35], ['eggs', 2], ['greek_yogurt_2', 40]]],
    ['Шакшука зелёная со шпинатом и кабачком', 15, 'Яйца и сытные', ['stove'], [['eggs', 2], ['zucchini', 100], ['spinach', 45], ['feta', 30], ['olive_oil', 5]]],
    ['Сэндвич-гриль с индейкой, моцареллой и томатом', 10, 'Тосты и сэндвичи', ['grill_pan', 'stove'], [['bread', 70], ['turkey_fillet', 80], ['mozzarella', 35], ['tomato', 60]]],
    ['Горячий ролл из лаваша с яйцом, сыром и курицей', 10, 'Стритфуд ПП', ['stove', 'grill_pan'], [['lavash', 60], ['eggs', 2], ['chicken_breast', 60], ['cheese_light', 30], ['tomato', 50]]],
    ['Рисовая каша на кокосовом молоке с бананом', 15, 'Каши и боулы', ['stove'], [['rice', 55], ['coconut_milk', 120], ['banana', 90], ['nuts', 10]]],
    ['Киноа-боул на завтрак с ягодами и орехами', 15, 'Веган и фитнес', ['stove'], [['quinoa', 55], ['plant_milk', 150], ['berries', 80], ['nuts', 15]]],
    ['Гречка с яйцом, авокадо и томатами черри', 12, 'Сытные завтраки', ['stove'], [['buckwheat', 60], ['eggs', 2], ['avocado', 50], ['tomato', 80]]],
    ['Банановые панкейки без сахара на овсянке', 12, 'Сладкие ПП', ['stove'], [['banana', 110], ['eggs', 2], ['oats', 45], ['greek_yogurt_2', 40]]],
    ['Яблочные оладьи на кефире с корицей', 15, 'Сладкие ПП', ['stove'], [['apple', 120], ['kefir', 120], ['eggs', 1], ['flour', 55], ['olive_oil', 5]]],
    ['Чиа-пудинг на овсяном молоке с бананом', 5, 'Веган и фитнес', ['none'], [['chia', 25], ['plant_milk', 200], ['banana', 90], ['berries', 60]]],
    ['Смузи-боул ягодный с овсянкой и семечками', 6, 'Быстрые до 5 мин', ['blender'], [['berries', 120], ['banana', 100], ['greek_yogurt_2', 120], ['oats', 30], ['seeds', 15]]],
    ['Протеиновый смузи-завтрак с арахисовой пастой', 5, 'Масснабор', ['blender'], [['milk', 250], ['banana', 120], ['oats', 45], ['peanut_butter', 20], ['cottage_cheese_05', 100]]],
    ['Тосты с тунцом, яйцом и свежим огурцом', 8, 'Высокобелковые', ['none', 'stove'], [['bread', 65], ['tuna_can', 80], ['eggs', 1], ['cucumber', 70], ['greek_yogurt_2', 20]]],
    ['Тосты с хумусом из нута, авокадо и кунжутом', 8, 'Веган и фитнес', ['blender', 'none'], [['bread', 70], ['chickpeas', 90], ['avocado', 50], ['lemon', 15], ['sesame', 5]]],
    ['Фриттата с шампиньонами, перцем и сыром', 15, 'Яйца и сытные', ['oven', 'stove'], [['eggs', 3], ['mushrooms', 80], ['bell_pepper', 70], ['cheese_light', 30], ['olive_oil', 5]]],
    ['Запечённый авокадо с яйцом и зеленью', 15, 'Кето и низкоуглеводные', ['oven', 'airfryer'], [['avocado', 120], ['eggs', 2], ['cheese_light', 20], ['greens', 10]]],
    ['Булгур с томатами, фетой и яйцом всмятку', 15, 'Средиземноморская', ['stove'], [['bulgur', 55], ['eggs', 2], ['feta', 35], ['tomato', 80], ['olive_oil', 5]]],
    ['Сырники с морковью и яблоком в духовке', 20, 'Творожные', ['oven'], [['cottage_cheese', 160], ['carrot', 60], ['apple', 60], ['eggs', 1], ['rice_flour', 30]]],
    ['Тофу-оладьи с зеленью и овощами', 15, 'Веган и фитнес', ['stove'], [['tofu', 130], ['flour', 35], ['onion', 30], ['tomato', 80], ['olive_oil', 5]]],
    ['Овсянка «Сникерс» с какао/шоколадом и арахисом', 10, 'Сладкие ПП', ['stove'], [['oats', 55], ['milk', 180], ['peanut_butter', 15], ['dark_choc', 15], ['banana', 60]]],
    ['Овсянка сытная с яйцом, сыром и шампиньонами', 12, 'Сытные завтраки', ['stove'], [['oats', 50], ['eggs', 2], ['mushrooms', 70], ['cheese_light', 25]]],
    ['Горячие бутерброды с курицей и моцареллой в аэрогриле', 8, 'Аэрогриль', ['airfryer', 'oven'], [['bread', 65], ['chicken_breast', 75], ['mozzarella', 35], ['tomato', 60]]],
    ['Конвертики из лаваша с творогом, бананом и мёдом', 8, 'Сладкие ПП', ['stove', 'grill_pan'], [['lavash', 55], ['cottage_cheese_05', 140], ['banana', 80], ['honey', 10]]],
    ['Яйца в перце на сковороде с сыром', 12, 'Яйца и сытные', ['stove'], [['eggs', 2], ['bell_pepper', 100], ['cheese_light', 30], ['bread', 45], ['olive_oil', 5]]],
    ['Кабачковые вафли / оладьи с греческим йогуртом', 15, 'Овощные завтраки', ['stove', 'grill_pan'], [['zucchini', 160], ['eggs', 2], ['flour', 40], ['greek_yogurt_2', 50]]],
    ['Греческий йогурт с яблоком, орехами и овсянкой', 4, 'Быстрые до 5 мин', ['none'], [['greek_yogurt', 180], ['apple', 110], ['oats', 30], ['nuts', 15], ['honey', 10]]],
    ['Скрэмбл с креветками и шпинатом на хлебцах', 10, 'Премиум-завтраки', ['stove'], [['eggs', 2], ['shrimp', 80], ['spinach', 40], ['crispbread', 25], ['olive_oil', 5]]],
    ['Творожный крем-боул с апельсином и семечками', 5, 'Быстрые до 5 мин', ['none'], [['cottage_cheese_05', 180], ['orange', 120], ['seeds', 15], ['honey', 10]]],
    ['Пшённо-рисовая / рисовая молочная каша с тыквенными семечками', 15, 'Каши и боулы', ['stove'], [['rice', 55], ['milk', 220], ['butter', 8], ['seeds', 15], ['honey', 10]]],
    ['Омлет по-балкански с брынзой и печёным перцем', 12, 'Балканская кухня', ['stove'], [['eggs', 3], ['feta', 40], ['bell_pepper', 90], ['tomato', 70], ['bread', 45]]],
  ];

  // ===== ОБЕДЫ (+55) =====
  const LUNCHES = [
    ['ПП-плескавица из говядины с печёным картофелем и салатом (Сербия)', 25, 'Балканская кухня', ['stove', 'grill_pan', 'oven'], [['beef_mince', 150], ['onion', 40], ['potato', 180], ['tomato', 80], ['cucumber', 80], ['olive_oil', 6]]],
    ['Мучкалица с куриным филе, перцем и томатами (Сербия)', 25, 'Балканская кухня', ['stove'], [['chicken_breast', 160], ['bell_pepper', 110], ['tomato', 120], ['onion', 50], ['garlic', 5], ['rice', 65], ['olive_oil', 6]]],
    ['Пасуль-похлёбка с красной фасолью и овощами (Балканы)', 25, 'Балканская кухня', ['stove', 'multicooker'], [['beans', 180], ['carrot', 60], ['onion', 50], ['bell_pepper', 70], ['tomato_paste', 60], ['bread', 50], ['olive_oil', 6]]],
    ['Курица терияки с рисом и брокколи', 20, 'Азиатская', ['stove'], [['chicken_breast', 150], ['rice', 75], ['broccoli', 110], ['soy_sauce', 20], ['honey', 8], ['sesame', 5], ['olive_oil', 5]]],
    ['Индейка в сливочно-грибном соусе с гречкой', 25, 'Домашняя классика', ['stove'], [['turkey_fillet', 150], ['mushrooms', 100], ['cream', 60], ['buckwheat', 70], ['onion', 40], ['olive_oil', 5]]],
    ['Куриные бёдра запечённые с бататом и розмарином', 35, 'Духовка и аэрогриль', ['oven', 'airfryer'], [['chicken_thigh', 160], ['sweet_potato', 180], ['bell_pepper', 80], ['olive_oil', 6], ['garlic', 5]]],
    ['Паста с индейкой, шпинатом и вялеными томатами', 20, 'Паста и Италия', ['stove'], [['pasta', 75], ['turkey_fillet', 130], ['spinach', 45], ['sun_dried_tomato', 25], ['cheese_light', 25], ['olive_oil', 5]]],
    ['Паста с тунцом, оливками и томатами в соку', 18, 'Паста и Италия', ['stove'], [['pasta', 75], ['tuna_can', 120], ['tomato_paste', 100], ['olives', 25], ['garlic', 5], ['olive_oil', 5]]],
    ['Паста с курицей, брокколи и лёгким сыром', 20, 'Паста и Италия', ['stove'], [['pasta', 75], ['chicken_breast', 140], ['broccoli', 100], ['cream', 50], ['cheese_light', 25]]],
    ['Рисовая лапша вок с креветками и овощами', 18, 'Азиатская', ['stove'], [['gf_pasta', 70], ['shrimp', 130], ['bell_pepper', 70], ['carrot', 60], ['soy_sauce', 20], ['olive_oil', 6]]],
    ['Гречка по-купечески с куриным фаршем и морковью', 25, 'Домашняя классика', ['stove', 'multicooker'], [['buckwheat', 75], ['chicken_mince', 150], ['carrot', 60], ['onion', 45], ['tomato_paste', 40], ['olive_oil', 5]]],
    ['Плов с индейкой и нутом в мультиварке', 35, 'Домашняя классика', ['multicooker', 'stove'], [['rice', 75], ['turkey_fillet', 140], ['chickpeas', 60], ['carrot', 70], ['onion', 45], ['olive_oil', 6]]],
    ['Суп-пюре из брокколи с сыром и куриной грудкой', 25, 'Супы', ['stove', 'blender'], [['broccoli', 180], ['potato', 90], ['chicken_breast', 100], ['cheese_light', 30], ['milk_05', 80]]],
    ['Томатный суп с чечевицей и базиликом/зеленью', 25, 'Супы', ['stove'], [['lentils', 70], ['tomato_paste', 140], ['carrot', 50], ['onion', 40], ['garlic', 5], ['olive_oil', 5], ['bread', 45]]],
    ['Грибной крем-суп с курицей и гренками', 25, 'Супы', ['stove', 'blender'], [['mushrooms', 150], ['potato', 90], ['chicken_breast', 100], ['cream', 50], ['bread', 40]]],
    ['Рыбный суп из минтая с картофелем и морковью', 25, 'Супы', ['stove'], [['pollock', 160], ['potato', 130], ['carrot', 60], ['onion', 40], ['greens', 15]]],
    ['Свекольник тёплый / борщ вегетарианский с фасолью', 30, 'Супы', ['stove'], [['beet', 120], ['cabbage', 110], ['potato', 90], ['beans', 100], ['carrot', 50], ['sour_cream_10', 30]]],
    ['Щи из свежей капусты с индейкой и сметаной 10%', 30, 'Супы', ['stove'], [['turkey_fillet', 130], ['cabbage', 140], ['potato', 100], ['carrot', 50], ['tomato', 70], ['sour_cream_10', 25]]],
    ['Куриный суп с булгуром и овощами', 25, 'Супы', ['stove'], [['chicken_breast', 130], ['bulgur', 50], ['carrot', 60], ['onion', 40], ['bell_pepper', 60], ['greens', 15]]],
    ['Котлеты из индейки на пару с булгуром и салатом', 25, 'Высокобелковые', ['steamer', 'oven', 'stove'], [['turkey_fillet', 160], ['onion', 35], ['bulgur', 70], ['cucumber', 80], ['tomato', 80]]],
    ['Тефтели из куриного фарша в томатном соусе с рисом', 30, 'Домашняя классика', ['stove', 'oven'], [['chicken_mince', 150], ['rice', 75], ['tomato_paste', 100], ['carrot', 50], ['onion', 40]]],
    ['Фаршированные перцы с говядиной и рисом', 35, 'Домашняя классика', ['stove', 'multicooker', 'oven'], [['bell_pepper', 180], ['beef_mince', 130], ['rice', 55], ['tomato_paste', 80], ['sour_cream_10', 25]]],
    ['Ленивые голубцы с куриным фаршем и сметаной 10%', 30, 'Домашняя классика', ['stove', 'oven'], [['chicken_mince', 150], ['cabbage', 150], ['rice', 50], ['carrot', 50], ['tomato_paste', 70], ['sour_cream_10', 25]]],
    ['Свиная вырезка на гриле с гречкой и кабачком', 25, 'Сытные обеды', ['grill_pan', 'stove'], [['pork_loin', 150], ['buckwheat', 70], ['zucchini', 120], ['olive_oil', 5]]],
    ['Сёмга запечённая с лимоном, киноа и стручковой фасолью', 25, 'Рыба и морепродукты', ['oven', 'airfryer'], [['salmon', 140], ['quinoa', 65], ['green_beans', 110], ['lemon', 20]]],
    ['Минтай в сырной корочке с картофельным пюре', 30, 'Рыба и морепродукты', ['oven'], [['pollock', 170], ['cheese_light', 30], ['potato', 180], ['milk_05', 50], ['carrot', 50]]],
    ['Скумбрия запечённая с овощами и рисом', 30, 'Рыба и морепродукты', ['oven'], [['mackerel', 150], ['rice', 70], ['onion', 45], ['tomato', 80], ['lemon', 20]]],
    ['Поке-боул с креветками, авокадо, огурцом и рисом', 18, 'Боулы и тренды', ['stove'], [['shrimp', 130], ['rice', 70], ['avocado', 55], ['cucumber', 80], ['corn_can', 45], ['soy_sauce', 15]]],
    ['Буррито-боул с курицей, фасолью, кукурузой и рисом', 20, 'Боулы и тренды', ['stove'], [['chicken_breast', 140], ['rice', 65], ['beans', 80], ['corn_can', 55], ['tomato', 70], ['greek_yogurt_2', 30]]],
    ['Средиземноморский боул с нутом, киноа и фетой', 20, 'Вегетарианские', ['stove'], [['quinoa', 65], ['chickpeas', 110], ['feta', 40], ['cucumber', 80], ['tomato', 80], ['olives', 20], ['olive_oil', 6]]],
    ['Карри с чечевицей, бататом и кокосовым молоком', 25, 'Веган и фитнес', ['stove'], [['lentils', 70], ['sweet_potato', 140], ['coconut_milk', 100], ['tomato_paste', 80], ['spinach', 40]]],
    ['Жаркое с тофу, баклажанами, перцем и рисом', 22, 'Веган и фитнес', ['stove'], [['tofu', 150], ['eggplant', 120], ['bell_pepper', 80], ['rice', 70], ['soy_sauce', 20], ['olive_oil', 6]]],
    ['Лапша с тофу в арахисовом соусе и брокколи', 18, 'Веган и фитнес', ['stove'], [['gf_pasta', 75], ['tofu', 130], ['broccoli', 100], ['peanut_butter', 18], ['soy_sauce', 15]]],
    ['Гречка с шампиньонами, нутом и шпинатом', 20, 'Веган и фитнес', ['stove'], [['buckwheat', 75], ['mushrooms', 110], ['chickpeas', 100], ['spinach', 40], ['olive_oil', 6]]],
    ['Куриные стрипсы в аэрогриле с картофельными дольками', 22, 'Аэрогриль', ['airfryer', 'oven'], [['chicken_breast', 160], ['potato', 190], ['olive_oil', 6], ['greek_yogurt_2', 40], ['cucumber', 80]]],
    ['Индейка с овощами-гриль и булгуром', 22, 'Аэрогриль', ['grill_pan', 'airfryer'], [['turkey_fillet', 155], ['bulgur', 70], ['zucchini', 90], ['bell_pepper', 80], ['olive_oil', 6]]],
    ['Шаурма домашняя с индейкой и йогуртовым соусом', 15, 'Стритфуд ПП', ['stove', 'grill_pan'], [['lavash', 75], ['turkey_fillet', 140], ['cabbage', 70], ['tomato', 70], ['cucumber', 60], ['greek_yogurt_2', 45]]],
    ['Кесадилья с курицей, фасолью и лёгким сыром', 15, 'Стритфуд ПП', ['stove', 'grill_pan'], [['lavash', 70], ['chicken_breast', 130], ['beans', 70], ['cheese_light', 40], ['bell_pepper', 60]]],
    ['Пицца-ролл на лаваше с курицей, грибами и моцареллой', 15, 'Стритфуд ПП', ['oven', 'airfryer'], [['lavash', 70], ['chicken_breast', 120], ['mushrooms', 70], ['mozzarella', 45], ['tomato_paste', 40]]],
    ['Говядина тушёная с фасолью и гречкой', 30, 'Масснабор', ['stove', 'multicooker'], [['beef_mince', 150], ['beans', 100], ['buckwheat', 80], ['tomato_paste', 70], ['onion', 40]]],
    ['Паста с говяжьим фаршем, шпинатом и моцареллой', 22, 'Масснабор', ['stove'], [['pasta', 85], ['beef_mince', 140], ['spinach', 40], ['mozzarella', 35], ['tomato_paste', 80]]],
    ['Куриное филе в горчично-медовом соусе с рисом', 20, 'Сытные обеды', ['stove', 'oven'], [['chicken_breast', 160], ['rice', 75], ['mustard', 12], ['honey', 8], ['green_beans', 100], ['olive_oil', 5]]],
    ['Рагу овощное с картофелем, кабачком и индейкой', 28, 'Домашняя классика', ['stove', 'multicooker'], [['turkey_fillet', 150], ['potato', 140], ['zucchini', 110], ['carrot', 60], ['tomato', 80], ['olive_oil', 5]]],
    ['Картофель запечённый с творогом, зеленью и скумбрией', 30, 'Эконом и сытно', ['oven'], [['potato', 200], ['mackerel', 130], ['cottage_cheese_05', 60], ['greens', 15], ['cucumber', 80]]],
    ['Рис с яйцом, зелёной фасолью и курицей по-азиатски', 18, 'Азиатская', ['stove'], [['rice', 75], ['chicken_breast', 130], ['eggs', 1], ['green_beans', 90], ['soy_sauce', 18], ['olive_oil', 5]]],
    ['Булгур с куриными бёдрами, морковью и томатами', 28, 'Домашняя классика', ['stove', 'multicooker'], [['bulgur', 70], ['chicken_thigh', 145], ['carrot', 60], ['tomato', 90], ['onion', 40]]],
    ['Запеканка из картофеля с куриным фаршем и сыром', 35, 'Домашняя классика', ['oven'], [['potato', 180], ['chicken_mince', 150], ['cheese_light', 35], ['milk_05', 50], ['onion', 40]]],
    ['Суп-харчо лайт с курицей, рисом и чесноком', 30, 'Супы', ['stove'], [['chicken_thigh', 130], ['rice', 55], ['tomato_paste', 90], ['onion', 45], ['garlic', 8], ['greens', 15]]],
    ['Салат-обед Нисуаз с тунцом, картофелем и яйцом', 18, 'Средиземноморская', ['stove'], [['tuna_can', 120], ['potato', 130], ['eggs', 2], ['green_beans', 90], ['tomato', 80], ['olives', 20], ['olive_oil', 6]]],
    ['Салат-обед Цезарь ПП с курицей, йогуртом и сыром', 15, 'Высокобелковые', ['stove'], [['chicken_breast', 160], ['spinach', 70], ['tomato', 80], ['bread', 45], ['cheese_light', 30], ['greek_yogurt_2', 40], ['mustard', 8]]],
    ['Запечённый баклажан с фаршем из индейки и моцареллой', 30, 'Духовка и аэрогриль', ['oven', 'airfryer'], [['eggplant', 180], ['turkey_fillet', 150], ['tomato', 80], ['mozzarella', 40], ['garlic', 5], ['olive_oil', 5]]],
    ['Нут тушёный со шпинатом, томатами и рисом', 20, 'Веган и фитнес', ['stove'], [['chickpeas', 150], ['rice', 65], ['tomato_paste', 90], ['spinach', 50], ['onion', 40], ['olive_oil', 5]]],
    ['Курица с апельсином и киноа на сковороде', 22, 'Боулы и тренды', ['stove'], [['chicken_breast', 155], ['quinoa', 65], ['orange', 80], ['soy_sauce', 15], ['broccoli', 90], ['olive_oil', 5]]],
    ['Паста с грибами, чесноком и сыром фета', 18, 'Вегетарианские', ['stove'], [['pasta', 75], ['mushrooms', 120], ['feta', 45], ['spinach', 40], ['garlic', 5], ['olive_oil', 5]]],
    ['Гречка с печенью/говядиной и салатом из капусты', 25, 'Эконом и сытно', ['stove'], [['buckwheat', 75], ['beef_mince', 135], ['cabbage', 110], ['carrot', 45], ['olive_oil', 6]]],
  ];

  // ===== УЖИНЫ (+50) =====
  const DINNERS = [
    ['Шопский салат с брынзой и куриным филе-гриль (Сербия)', 15, 'Балканская кухня', ['grill_pan', 'stove'], [['chicken_breast', 150], ['tomato', 110], ['cucumber', 100], ['bell_pepper', 70], ['feta', 45], ['olive_oil', 6]]],
    ['Филе индейки с брокколи и фасолью на пару', 20, 'Лёгкие ужины', ['steamer', 'stove'], [['turkey_fillet', 165], ['broccoli', 140], ['green_beans', 100], ['olive_oil', 5]]],
    ['Минтай запечённый в фольге с кабачком и лимоном', 22, 'Рыба и морепродукты', ['oven', 'airfryer'], [['pollock', 185], ['zucchini', 150], ['carrot', 60], ['lemon', 20], ['olive_oil', 5]]],
    ['Сёмга на гриле с салатом из шпината и огурца', 18, 'Рыба и морепродукты', ['grill_pan', 'oven'], [['salmon', 140], ['spinach', 60], ['cucumber', 100], ['tomato', 80], ['lemon', 15]]],
    ['Креветки с чесноком, кабачком и зеленью на сковороде', 12, 'Быстрые до 15 мин', ['stove'], [['shrimp', 150], ['zucchini', 160], ['garlic', 6], ['olive_oil', 6], ['lemon', 15]]],
    ['Салат с тунцом, авокадо, яйцом и шпинатом', 10, 'Быстрые до 15 мин', ['none', 'stove'], [['tuna_can', 130], ['avocado', 60], ['eggs', 2], ['spinach', 55], ['cucumber', 80]]],
    ['Куриное филе запечённое под шапкой из томата и моцареллы', 25, 'Духовка и аэрогриль', ['oven', 'airfryer'], [['chicken_breast', 165], ['tomato', 90], ['mozzarella', 40], ['cucumber', 90]]],
    ['Куриные рубленые котлеты с тушёной капустой', 25, 'Эконом и сытно', ['stove'], [['chicken_breast', 155], ['eggs', 1], ['cabbage', 200], ['carrot', 50], ['tomato_paste', 40], ['olive_oil', 5]]],
    ['Тёплый салат с индейкой, шампиньонами и стручковой фасолью', 18, 'Лёгкие ужины', ['stove'], [['turkey_fillet', 150], ['mushrooms', 100], ['green_beans', 110], ['spinach', 40], ['olive_oil', 6]]],
    ['Тёплый салат с говядиной, перцем и огурцом', 18, 'Высокобелковые', ['stove'], [['beef_mince', 135], ['bell_pepper', 90], ['cucumber', 90], ['tomato', 80], ['soy_sauce', 15], ['sesame', 5]]],
    ['Запеканка из брокколи, курицы и яиц с сыром', 28, 'Духовка и аэрогриль', ['oven'], [['chicken_breast', 150], ['broccoli', 150], ['eggs', 2], ['milk_05', 60], ['cheese_light', 30]]],
    ['Запеканка из кабачка с творогом 0.5% и зеленью', 28, 'Вегетарианские', ['oven'], [['zucchini', 200], ['cottage_cheese_05', 150], ['eggs', 2], ['cheese_light', 25], ['greens', 15]]],
    ['Скумбрия в духовке с салатом из свёклы и грецких орехов', 28, 'Рыба и морепродукты', ['oven'], [['mackerel', 150], ['beet', 140], ['nuts', 15], ['greek_yogurt_2', 30]]],
    ['Овощное соте с баклажанами, нутом и фетой', 22, 'Вегетарианские', ['stove'], [['eggplant', 150], ['chickpeas', 120], ['tomato', 100], ['bell_pepper', 80], ['feta', 40], ['olive_oil', 5]]],
    ['Тофу-стирфрай с брокколи, грибами и кунжутом', 15, 'Веган и фитнес', ['stove'], [['tofu', 160], ['broccoli', 130], ['mushrooms', 100], ['soy_sauce', 18], ['sesame', 8], ['olive_oil', 5]]],
    ['Тёплый салат с чечевицей, запечённой свёклой и авокадо', 22, 'Веган и фитнес', ['stove', 'oven'], [['lentils', 65], ['beet', 120], ['avocado', 55], ['spinach', 45], ['lemon', 15]]],
    ['Кабачковые лодочки с куриным фаршем и лёгким сыром', 30, 'Духовка и аэрогриль', ['oven', 'airfryer'], [['zucchini', 200], ['chicken_mince', 150], ['tomato', 70], ['cheese_light', 35]]],
    ['Омлет-ужин с тунцом, шпинатом и огурцом', 10, 'Быстрые до 15 мин', ['stove'], [['eggs', 3], ['tuna_can', 85], ['spinach', 45], ['cucumber', 90]]],
    ['Курица в аэрогриле с цветным салатом и йогуртовой заправкой', 18, 'Аэрогриль', ['airfryer', 'oven'], [['chicken_breast', 165], ['cabbage', 120], ['cucumber', 80], ['bell_pepper', 70], ['greek_yogurt_2', 40]]],
    ['Индейка тушёная в сметане 10% с зелёной фасолью', 22, 'Лёгкие ужины', ['stove'], [['turkey_fillet', 160], ['green_beans', 150], ['sour_cream_10', 40], ['garlic', 5], ['onion', 40]]],
    ['Салат с креветками, апельсином, авокадо и шпинатом', 12, 'Премиум-ужины', ['stove'], [['shrimp', 140], ['orange', 90], ['avocado', 55], ['spinach', 60], ['olive_oil', 5]]],
    ['Свиная вырезка запечённая с капустой и яблоком', 30, 'Домашняя классика', ['oven', 'stove'], [['pork_loin', 145], ['cabbage', 170], ['apple', 80], ['onion', 40], ['olive_oil', 5]]],
    ['Фасоль стручковая с яйцом, сыром и куриной грудкой', 15, 'Быстрые до 15 мин', ['stove'], [['chicken_breast', 140], ['green_beans', 150], ['eggs', 2], ['cheese_light', 25]]],
    ['Творожная запеканка с яблоком и корицей на ужин', 25, 'Творожные', ['oven', 'microwave'], [['cottage_cheese_05', 200], ['eggs', 1], ['apple', 100], ['rice_flour', 20], ['greek_yogurt_2', 35]]],
    ['Творог 0.5% с греческим йогуртом, ягодами и семенами чиа', 4, 'Быстрые до 5 мин', ['none'], [['cottage_cheese_05', 200], ['greek_yogurt_2', 60], ['berries', 80], ['chia', 10]]],
    ['Салат с курицей, фасолью, кукурузой и огурцом', 12, 'Сытные ужины', ['stove'], [['chicken_breast', 145], ['beans', 90], ['corn_can', 55], ['cucumber', 90], ['greek_yogurt_2', 35]]],
    ['Рыбные котлеты из минтая с салатом из огурцов и редиса/капусты', 25, 'Рыба и морепродукты', ['stove', 'oven'], [['pollock', 180], ['eggs', 1], ['oats', 20], ['cabbage', 120], ['cucumber', 80], ['olive_oil', 5]]],
    ['Салат Греческий с увеличенной порцией феты и яйцом', 10, 'Средиземноморская', ['none'], [['feta', 75], ['eggs', 2], ['tomato', 110], ['cucumber', 110], ['bell_pepper', 70], ['olives', 25], ['olive_oil', 6]]],
    ['Рататуй с тофу и нутом в духовке', 30, 'Веган и фитнес', ['oven'], [['zucchini', 120], ['eggplant', 120], ['tomato', 100], ['tofu', 120], ['chickpeas', 90], ['olive_oil', 6]]],
    ['Крем-суп из кабачка и шпината с креветками', 20, 'Лёгкие ужины', ['stove', 'blender'], [['zucchini', 180], ['spinach', 45], ['shrimp', 130], ['cream', 40], ['garlic', 5]]],
    ['Куриные бёдра без кожи с тушёными грибами и перцем', 25, 'Сытные ужины', ['stove'], [['chicken_thigh', 155], ['mushrooms', 120], ['bell_pepper', 100], ['onion', 40]]],
    ['Запечённый батат с творогом, зеленью и тунцом', 28, 'Сытные ужины', ['oven', 'airfryer'], [['sweet_potato', 170], ['tuna_can', 120], ['cottage_cheese_05', 70], ['greens', 15]]],
    ['Индейка на гриле с салатом из свёклы, феты и шпината', 18, 'Высокобелковые', ['grill_pan', 'stove'], [['turkey_fillet', 160], ['beet', 120], ['feta', 35], ['spinach', 50], ['olive_oil', 5]]],
    ['Шампиньоны фаршированные курицей и моцареллой в аэрогриле', 20, 'Аэрогриль', ['airfryer', 'oven'], [['mushrooms', 160], ['chicken_breast', 140], ['mozzarella', 40], ['greek_yogurt_2', 25], ['cucumber', 90]]],
    ['Баклажаны-гриль с творожным сыром, чесноком и индейкой', 20, 'Лёгкие ужины', ['grill_pan', 'oven'], [['eggplant', 160], ['turkey_fillet', 150], ['cream_cheese', 35], ['tomato', 80], ['garlic', 5]]],
    ['Ленивый ролл в лаваше с тунцом, огурцом и йогуртом', 8, 'Быстрые до 15 мин', ['none'], [['lavash', 60], ['tuna_can', 120], ['cucumber', 80], ['spinach', 35], ['greek_yogurt_2', 35]]],
    ['Курица с брокколи в соево-горчичном соусе', 18, 'Высокобелковые', ['stove'], [['chicken_breast', 165], ['broccoli', 160], ['soy_sauce', 15], ['mustard', 10], ['sesame', 5], ['olive_oil', 5]]],
    ['Яичный салат с авокадо, огурцом и креветками', 12, 'Кето и низкоуглеводные', ['stove'], [['eggs', 2], ['shrimp', 120], ['avocado', 65], ['cucumber', 100], ['greek_yogurt_2', 30]]],
    ['Фарш из говядины с кабачком и томатами на сковороде', 20, 'Сытные ужины', ['stove'], [['beef_mince', 145], ['zucchini', 170], ['tomato', 110], ['onion', 40], ['garlic', 5]]],
    ['Сёмга на пару с брокколи и греческим йогуртом', 18, 'Рыба и морепродукты', ['steamer', 'stove'], [['salmon', 145], ['broccoli', 160], ['greek_yogurt_2', 40], ['lemon', 15]]],
    ['Овощной салат с нутом, авокадо и семенами тыквы', 10, 'Веган и фитнес', ['none'], [['chickpeas', 150], ['avocado', 60], ['tomato', 100], ['cucumber', 100], ['seeds', 20], ['lemon', 15]]],
    ['Котлеты из чечевицы с морковью и овощным салатом', 25, 'Веган и фитнес', ['stove', 'oven'], [['lentils', 75], ['carrot', 70], ['onion', 40], ['tomato', 90], ['cucumber', 90], ['olive_oil', 6]]],
    ['Тёплый салат с куриным филе, бататом и шпинатом', 25, 'Боулы и тренды', ['oven', 'airfryer'], [['chicken_breast', 150], ['sweet_potato', 130], ['spinach', 55], ['feta', 25], ['olive_oil', 5]]],
    ['Минтай тушёный с морковью, луком и томатами', 22, 'Эконом и сытно', ['stove'], [['pollock', 185], ['carrot', 80], ['onion', 50], ['tomato_paste', 80], ['olive_oil', 5]]],
    ['Омлет с сыром моцарелла, томатами и зеленью', 10, 'Быстрые до 15 мин', ['stove'], [['eggs', 3], ['mozzarella', 45], ['tomato', 100], ['spinach', 40]]],
    ['Салат из печёных овощей (баклажан, перец, томат) с курицей', 25, 'Балканская кухня', ['oven', 'grill_pan'], [['chicken_breast', 155], ['eggplant', 110], ['bell_pepper', 90], ['tomato', 90], ['garlic', 5], ['olive_oil', 6]]],
    ['Творожные сырники солёные с зеленью и лёгким сыром', 15, 'Творожные', ['stove', 'oven'], [['cottage_cheese_05', 180], ['eggs', 1], ['cheese_light', 30], ['rice_flour', 25], ['greens', 15]]],
    ['Куриный салат с яблоком, огурцом и греческим йогуртом', 12, 'Лёгкие ужины', ['stove'], [['chicken_breast', 155], ['apple', 90], ['cucumber', 90], ['greek_yogurt_2', 45], ['nuts', 10]]],
    ['Филе индейки с вялеными томатами и шпинатом', 18, 'Средиземноморская', ['stove'], [['turkey_fillet', 165], ['sun_dried_tomato', 25], ['spinach', 60], ['garlic', 5], ['olive_oil', 5]]],
    ['Тушёная фасоль с грибами, луком и зеленью', 18, 'Веган и фитнес', ['stove'], [['beans', 180], ['mushrooms', 130], ['onion', 50], ['tomato_paste', 60], ['olive_oil', 5]]],
  ];

  // ===== ПЕРЕКУСЫ (+30) =====
  const SNACKS = [
    ['Творог 0.5% с яблоком и корицей', 3, 'Высокобелковые', ['none'], [['cottage_cheese_05', 150], ['apple', 120]]],
    ['Греческий йогурт 2% с ягодами и семенами чиа', 3, 'Фитнес-перекус', ['none'], [['greek_yogurt_2', 140], ['berries', 75], ['chia', 10]]],
    ['Хлебцы с творожным сыром и свежим огурцом', 3, 'Быстрые', ['none'], [['crispbread', 30], ['cream_cheese', 35], ['cucumber', 70]]],
    ['Хлебцы с авокадо и варёным яйцом', 8, 'Сытные перекусы', ['stove'], [['crispbread', 25], ['avocado', 50], ['eggs', 1]]],
    ['Банан с арахисовой пастой и кунжутом', 2, 'Масснабор', ['none'], [['banana', 120], ['peanut_butter', 20], ['sesame', 5]]],
    ['Яблоко с арахисовой пастой', 3, 'Сладкие ПП', ['none'], [['apple', 150], ['peanut_butter', 20]]],
    ['Кефир 2.5% с бананом и овсянкой (смузи)', 4, 'Быстрые', ['blender'], [['kefir', 220], ['banana', 90], ['oats', 20]]],
    ['Сыр лёгкий 17% с яблоком и орехами', 2, 'Высокобелковые', ['none'], [['cheese_light', 45], ['apple', 110], ['nuts', 15]]],
    ['Рулетики из лаваша с творожным сыром и сёмгой', 5, 'Премиум-перекус', ['none'], [['lavash', 40], ['cream_cheese', 30], ['salmon', 40], ['cucumber', 40]]],
    ['Овощные палочки (морковь, перец) с йогуртовым дипом', 5, 'Лёгкие', ['none'], [['carrot', 90], ['bell_pepper', 80], ['greek_yogurt_2', 70], ['garlic', 3]]],
    ['Творожный десерт с горьким шоколадом и ягодами', 4, 'Сладкие ПП', ['none'], [['cottage_cheese_05', 140], ['berries', 60], ['dark_choc', 15]]],
    ['Апельсин с греческим йогуртом и орехами', 3, 'Фитнес-перекус', ['none'], [['orange', 150], ['greek_yogurt_2', 110], ['nuts', 12]]],
    ['Сэндвич-мини с индейкой и огурцом на цельнозерновом хлебе', 5, 'Высокобелковые', ['none'], [['bread', 45], ['turkey_fillet', 60], ['cucumber', 50]]],
    ['Два варёных яйца со свежим томатом и огурцом', 10, 'Кето и низкоуглеводные', ['stove'], [['eggs', 2], ['tomato', 80], ['cucumber', 80]]],
    ['Горький шоколад 70% с орехами и яблоком', 2, 'Сладкие ПП', ['none'], [['dark_choc', 20], ['nuts', 20], ['apple', 120]]],
    ['Ягодный смузи на овсяном молоке с чиа', 4, 'Веган и фитнес', ['blender'], [['plant_milk', 200], ['berries', 100], ['banana', 70], ['chia', 10]]],
    ['Хлебцы с тунцом и огурцом', 4, 'Высокобелковые', ['none'], [['crispbread', 25], ['tuna_can', 75], ['cucumber', 60]]],
    ['Печёное яблоко с творогом 5% и мёдом в микроволновке', 6, 'Сладкие ПП', ['microwave', 'oven'], [['apple', 150], ['cottage_cheese', 80], ['honey', 10]]],
    ['Хрустящий нут запечённый со специями в аэрогриле', 15, 'Веган и фитнес', ['airfryer', 'oven'], [['chickpeas', 120], ['olive_oil', 5]]],
    ['Тост с сыром фета, томатом и оливками', 4, 'Средиземноморская', ['none'], [['bread', 45], ['feta', 40], ['tomato', 70], ['olives', 15]]],
    ['Творог 5% с бананом и мёдом', 3, 'Масснабор', ['none'], [['cottage_cheese', 150], ['banana', 100], ['honey', 12]]],
    ['Кефир 2.5% с семенами чиа и ягодами', 3, 'Лёгкие', ['none'], [['kefir', 250], ['berries', 70], ['chia', 10]]],
    ['Орехи и семечки с апельсином', 2, 'Веган и фитнес', ['none'], [['nuts', 20], ['seeds', 15], ['orange', 140]]],
    ['Мини-ролл из лаваша с лёгким сыром и томатом', 5, 'Быстрые', ['stove', 'microwave'], [['lavash', 45], ['cheese_light', 40], ['tomato', 60]]],
    ['Греческий йогурт 4% с мёдом и грецкими орехами (Балканы)', 2, 'Балканская кухня', ['none'], [['greek_yogurt', 150], ['honey', 15], ['nuts', 18]]],
    ['Бананово-овсяный кекс в кружке за 3 минуты', 4, 'Сладкие ПП', ['microwave'], [['banana', 80], ['oats', 30], ['eggs', 1], ['dark_choc', 10]]],
    ['Салат-перекус из огурца, авокадо и кунжута', 5, 'Веган и фитнес', ['none'], [['cucumber', 120], ['avocado', 70], ['sesame', 8], ['lemon', 10]]],
    ['Тост с арахисовой пастой и бананом', 4, 'Масснабор', ['none'], [['bread', 50], ['peanut_butter', 20], ['banana', 80]]],
    ['Творожный мусс с йогуртом и апельсином', 4, 'Высокобелковые', ['blender', 'none'], [['cottage_cheese_05', 140], ['greek_yogurt_2', 60], ['orange', 100]]],
    ['Моцарелла с томатами (Капрезе-перекус)', 4, 'Средиземноморская', ['none'], [['mozzarella', 60], ['tomato', 120], ['olive_oil', 5]]],
  ];

  const extended = [
    ...BREAKFASTS.map((d, i) => buildRecipe('breakfast', i, d)),
    ...LUNCHES.map((d, i) => buildRecipe('lunch', i, d)),
    ...DINNERS.map((d, i) => buildRecipe('dinner', i, d)),
    ...SNACKS.map((d, i) => buildRecipe('snack', i, d)),
  ];

  if (Array.isArray(window.RECIPES_DB)) {
    window.RECIPES_DB.push(...extended);
  }
})();
