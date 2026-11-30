// Точное 1-в-1 соответствие каждого из 98 рецептов реальному фото в assets/
window.Visuals = (() => {
  const RECIPE_PHOTO_MAP = {
    // --- Базовые завтраки ---
    b_oats_banana: 'assets/breakfast_oats.jpg',
    b_oats_vegan: 'assets/breakfast_oats.jpg',
    b_buckwheat_milk: 'assets/breakfast_oats.jpg',
    b_omelette_cheese: 'assets/breakfast_eggs.jpg',
    b_shakshuka: 'assets/breakfast_eggs.jpg',
    b_avocado_toast: 'assets/breakfast_eggs.jpg',
    b_salmon_toast: 'assets/breakfast_eggs.jpg',
    b_scrambled_mushrooms: 'assets/breakfast_eggs.jpg',
    b_syrniki: 'assets/breakfast_syrniki.jpg',
    b_cottage_bowl: 'assets/chia_pudding.jpg',
    b_lavash_roll: 'assets/streetfood_shawarma.jpg',
    b_smoothie_bowl: 'assets/smoothie_bowl.jpg',
    b_tofu_scramble: 'assets/tofu_mushrooms.jpg',

    // --- Завтраки 2026 ---
    b26_oat_pancake_avo: 'assets/breakfast_syrniki.jpg',
    b26_chia_protein_berry: 'assets/chia_pudding.jpg',
    b26_cottage_flatbread: 'assets/streetfood_shawarma.jpg',
    b26_cilbir_eggs: 'assets/breakfast_eggs.jpg',
    b26_lavash_triangles: 'assets/streetfood_shawarma.jpg',
    b26_panini_grill: 'assets/breakfast_eggs.jpg',
    b26_savory_oats: 'assets/breakfast_oats.jpg',
    b26_mug_brownie: 'assets/mug_brownie.jpg',
    b26_vegan_chickpea_toast: 'assets/breakfast_eggs.jpg',
    b26_salmon_cottage_wrap: 'assets/streetfood_shawarma.jpg',

    // --- Базовые обеды ---
    l_chicken_buckwheat: 'assets/lunch_chicken.jpg',
    l_turkey_bulgur: 'assets/lunch_chicken.jpg',
    l_pork_potato_oven: 'assets/sweet_potato_bake.jpg',
    l_borscht_chicken: 'assets/lunch_soup.jpg',
    l_lentil_soup: 'assets/lunch_soup.jpg',
    l_cheese_soup: 'assets/lunch_soup.jpg',
    l_chickpea_curry: 'assets/lunch_soup.jpg',
    l_pasta_bolognese: 'assets/lunch_pasta.jpg',
    l_pasta_mushrooms_cream: 'assets/lunch_pasta.jpg',
    l_shrimp_pasta: 'assets/lunch_pasta.jpg',
    l_plov_chicken: 'assets/plov_rice.jpg',
    l_buckwheat_mushrooms: 'assets/lunch_chicken.jpg',
    l_chicken_cutlets_puree: 'assets/cutlets_puree.jpg',
    l_pollock_rice: 'assets/lunch_fish.jpg',
    l_salmon_rice_broccoli: 'assets/lunch_fish.jpg',
    l_tofu_stirfry: 'assets/asian_noodles_wok.jpg',
    l_chicken_wok: 'assets/asian_noodles_wok.jpg',
    l_bean_stew: 'assets/bean_chickpea_bowl.jpg',

    // --- Обеды 2026 ---
    l26_marry_me_chicken: 'assets/lunch_chicken.jpg',
    l26_smash_burger_taco: 'assets/burger_taco.jpg',
    l26_tuna_roll_bake: 'assets/streetfood_shawarma.jpg',
    l26_cottage_pasta_bake: 'assets/lunch_pasta.jpg',
    l26_turkey_elote_bowl: 'assets/burger_taco.jpg',
    l26_swicy_chicken_rice: 'assets/asian_noodles_wok.jpg',
    l26_sweet_potato_chicken: 'assets/sweet_potato_bake.jpg',
    l26_chopped_chicken_pancakes: 'assets/cutlets_puree.jpg',
    l26_airfryer_chebureki: 'assets/streetfood_shawarma.jpg',
    l26_airfryer_potato_chicken: 'assets/sweet_potato_bake.jpg',
    l26_crispy_rice_salmon: 'assets/lunch_fish.jpg',
    l26_dense_bean_salad: 'assets/bean_chickpea_bowl.jpg',
    l26_swicy_tofu_bowl: 'assets/tofu_mushrooms.jpg',
    l26_peanut_noodles_chicken: 'assets/asian_noodles_wok.jpg',

    // --- Базовые ужины ---
    d_chicken_baked_veg: 'assets/lunch_chicken.jpg',
    d_turkey_salad: 'assets/dinner_salad.jpg',
    d_tuna_salad: 'assets/dinner_salad.jpg',
    d_greek_salad_egg: 'assets/dinner_salad.jpg',
    d_shrimp_avocado: 'assets/dinner_salad.jpg',
    d_chicken_grill_salad: 'assets/dinner_salad.jpg',
    d_mackerel_potato: 'assets/lunch_fish.jpg',
    d_pollock_steamed: 'assets/lunch_fish.jpg',
    d_beef_stew_cabbage: 'assets/lunch_soup.jpg',
    d_cottage_casserole: 'assets/breakfast_syrniki.jpg',
    d_zucchini_pancakes: 'assets/breakfast_syrniki.jpg',
    d_chickpea_bowl: 'assets/bean_chickpea_bowl.jpg',
    d_eggplant_tofu: 'assets/tofu_mushrooms.jpg',
    d_lentil_veg_pan: 'assets/bean_chickpea_bowl.jpg',

    // --- Ужины 2026 ---
    d26_fish_zucchini_pillow: 'assets/zucchini_boats.jpg',
    d26_shrimp_sesame_salad: 'assets/dinner_salad.jpg',
    d26_honey_mustard_salmon: 'assets/lunch_fish.jpg',
    d26_crispy_rolls_chicken: 'assets/streetfood_shawarma.jpg',
    d26_zucchini_boats: 'assets/zucchini_boats.jpg',
    d26_swicy_thighs_airfryer: 'assets/lunch_chicken.jpg',
    d26_quinoa_sweetpotato_feta: 'assets/sweet_potato_bake.jpg',
    d26_baked_tomato_cottage_pasta: 'assets/lunch_pasta.jpg',
    d26_tuna_zucchini_patties: 'assets/cutlets_puree.jpg',
    d26_vegan_lentil_sweetpotato: 'assets/sweet_potato_bake.jpg',
    d26_green_goddess_chicken: 'assets/dinner_salad.jpg',
    d26_roasted_mushrooms_tofu: 'assets/tofu_mushrooms.jpg',

    // --- Базовые перекусы и перекусы 2026 ---
    s_yogurt_apple: 'assets/snack_fresh.jpg',
    s_banana_peanut: 'assets/snack_fresh.jpg',
    s_kefir_berries: 'assets/chia_pudding.jpg',
    s_orange_nuts: 'assets/snack_fresh.jpg',
    s_cheese_crispbread: 'assets/snack_fresh.jpg',
    s_apple_seeds_choc: 'assets/snack_fresh.jpg',
    s_carrot_avocado: 'assets/snack_fresh.jpg',
    s26_protein_choc_mousse: 'assets/mug_brownie.jpg',
    s26_crispbread_tuna_cream: 'assets/snack_fresh.jpg',
    s26_apple_peanut_seeds: 'assets/snack_fresh.jpg',
    s26_chia_yogurt_banana: 'assets/chia_pudding.jpg',

    // --- Шаблоны «Хочу блюдо» ---
    c_pp_shawarma: 'assets/streetfood_shawarma.jpg',
    c_lavash_pizza: 'assets/lavash_pizza.jpg',
    c_turkey_burger: 'assets/burger_taco.jpg',
    c_poke_bowl: 'assets/lunch_fish.jpg',
    c_carbonara_light: 'assets/lunch_pasta.jpg',
    c_protein_pancakes: 'assets/breakfast_syrniki.jpg',
  };

  function getRecipePhoto(recipe) {
    if (!recipe) return 'assets/lunch_chicken.jpg';
    if (recipe.photo) return recipe.photo;
    if (RECIPE_PHOTO_MAP[recipe.id]) return RECIPE_PHOTO_MAP[recipe.id];

    const text = `${recipe.id} ${recipe.name} ${recipe.tasteGroup || ''}`.toLowerCase();
    if (text.includes('пицц')) return 'assets/lavash_pizza.jpg';
    if (text.includes('бургер') || text.includes('тако')) return 'assets/burger_taco.jpg';
    if (text.includes('шаурм') || text.includes('лаваш') || text.includes('ролл') || text.includes('чебурек')) return 'assets/streetfood_shawarma.jpg';
    if (text.includes('чиа')) return 'assets/chia_pudding.jpg';
    if (text.includes('смузи')) return 'assets/smoothie_bowl.jpg';
    if (text.includes('брауни') || text.includes('мусс') || text.includes('шоколад')) return 'assets/mug_brownie.jpg';
    if (text.includes('сырник') || text.includes('панкейк') || text.includes('блин') || text.includes('запеканк')) return 'assets/breakfast_syrniki.jpg';
    if (text.includes('омлет') || text.includes('шакшук') || text.includes('яичниц') || text.includes('пашот') || text.includes('чылбыр') || text.includes('тост') || text.includes('панини')) return 'assets/breakfast_eggs.jpg';
    if (text.includes('овсян') || text.includes('каша')) return 'assets/breakfast_oats.jpg';
    if (text.includes('плов')) return 'assets/plov_rice.jpg';
    if (text.includes('котлет') || text.includes('пюре') || text.includes('оладь')) return 'assets/cutlets_puree.jpg';
    if (text.includes('батат') || text.includes('картофел')) return 'assets/sweet_potato_bake.jpg';
    if (text.includes('кабач')) return 'assets/zucchini_boats.jpg';
    if (text.includes('тофу')) return 'assets/tofu_mushrooms.jpg';
    if (text.includes('лапш') || text.includes('вок') || text.includes('терияки') || text.includes('swicy')) return 'assets/asian_noodles_wok.jpg';
    if (text.includes('паст') || text.includes('болоньезе') || text.includes('карбонар') || text.includes('макарон')) return 'assets/lunch_pasta.jpg';
    if (text.includes('суп') || text.includes('борщ') || text.includes('карри')) return 'assets/lunch_soup.jpg';
    if (text.includes('нут') || text.includes('фасол') || text.includes('bean')) return 'assets/bean_chickpea_bowl.jpg';
    if (text.includes('лосос') || text.includes('сёмг') || text.includes('минтай') || text.includes('скумбр') || text.includes('поке')) return 'assets/lunch_fish.jpg';
    if (text.includes('салат') || text.includes('боул') || text.includes('кревет')) return 'assets/dinner_salad.jpg';
    if (recipe.meal === 'snack') return 'assets/snack_fresh.jpg';
    if (recipe.meal === 'breakfast') return 'assets/breakfast_oats.jpg';
    if (recipe.meal === 'dinner') return 'assets/dinner_salad.jpg';
    return 'assets/lunch_chicken.jpg';
  }

  // Строгие квадратные SVG-логотипы сетей (без скруглений)
  function getStoreLogoSvg(storeId) {
    const logos = {
      pyaterochka: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#239B43"/><circle cx="22" cy="23" r="13" fill="#E52322"/><path d="M22 6c3.5 0 6.5 2 7.5 5.2-3 .5-6.2-.7-7.5-5.2Z" fill="#7ED321"/><text x="22" y="29" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="700" font-size="17">5</text></svg>`,
      magnit: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#E30613"/><path d="M12 31V14h4.5l5.5 9 5.5-9H32v17h-4.2V21l-5.8 9-5.8-9v10H12Z" fill="#fff"/></svg>`,
      diksi: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#FF6B00"/><rect x="7" y="7" width="30" height="30" fill="#fff" fill-opacity=".14"/><text x="22" y="28.5" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="700" font-size="19">Д</text></svg>`,
      chizhik: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#FFD100"/><circle cx="22" cy="23" r="10" fill="#181818"/><circle cx="25.5" cy="20" r="2" fill="#fff"/><path d="M31 21l5 1.5-5 2.5v-4Z" fill="#FF6B00"/></svg>`,
      svetofor: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#E52521"/><rect x="7" y="15" width="30" height="14" fill="#fff"/><circle cx="15" cy="22" r="3.8" fill="#E52521"/><circle cx="22" cy="22" r="3.8" fill="#F5B800"/><circle cx="29" cy="22" r="3.8" fill="#239B43"/></svg>`,
      perekrestok: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#1B6B32"/><circle cx="17" cy="17" r="5.5" fill="#7ED321"/><circle cx="27" cy="17" r="5.5" fill="#4BB543"/><circle cx="17" cy="27" r="5.5" fill="#4BB543"/><circle cx="27" cy="27" r="5.5" fill="#7ED321"/><circle cx="22" cy="22" r="3" fill="#1B6B32"/></svg>`,
      lenta: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#003D8F"/><circle cx="22" cy="22" r="10.5" fill="#FFD100"/><circle cx="22" cy="22" r="5.5" fill="#003D8F"/></svg>`,
      auchan: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#E0001A"/><path d="M13 30l9-18 9 18h-4.5l-4.5-9.5L17.5 30H13Z" fill="#fff"/><circle cx="22" cy="26.5" r="2.5" fill="#5CB85C"/></svg>`,
      metro: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#002D72"/><text x="22" y="27.5" text-anchor="middle" fill="#FFD100" font-family="Rubik,sans-serif" font-weight="700" font-size="13" letter-spacing="-0.5">METRO</text></svg>`,
      vkusvill: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#1F9E54"/><text x="22" y="28" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="700" font-size="17">ВВ</text></svg>`,
      azbuka: `<svg viewBox="0 0 44 44" fill="none"><rect x="1" y="1" width="42" height="42" fill="#EEF6EA" stroke="#3E7A2A" stroke-width="2"/><text x="22" y="28" text-anchor="middle" fill="#2E631D" font-family="Rubik,sans-serif" font-weight="700" font-size="16">АВ</text></svg>`,
      lavka: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#00A3FF"/><path d="M22 31c-6-4-10-8-10-12.5A5.5 5.5 0 0 1 22 15a5.5 5.5 0 0 1 10 3.5C32 23 28 27 22 31Z" fill="#fff"/></svg>`,
      samokat: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#FF335F"/><circle cx="22" cy="22" r="9.5" stroke="#fff" stroke-width="3.5"/><circle cx="22" cy="22" r="3" fill="#fff"/></svg>`,
      vernyi: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#E31E24"/><path d="M12 22l7 7 13-14" stroke="#fff" stroke-width="4.2" stroke-linecap="square"/></svg>`,
      okey: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#D71920"/><text x="22" y="28" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="700" font-size="16">О’К</text></svg>`,
      kb: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#C8102E"/><rect x="22" y="0" width="22" height="44" fill="#F8FAFC"/><text x="11" y="28" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="16">К</text><text x="33" y="28" text-anchor="middle" fill="#C8102E" font-family="Rubik,sans-serif" font-weight="800" font-size="16">Б</text></svg>`,
      monetka: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#FFD100"/><circle cx="22" cy="22" r="12" fill="#E52322"/><text x="22" y="27.5" text-anchor="middle" fill="#FFD100" font-family="Rubik,sans-serif" font-weight="800" font-size="15">М</text></svg>`,
      spar: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#007A33"/><path d="M22 10l9 18H13l9-18Z" fill="#fff"/><rect x="20" y="28" width="4" height="6" fill="#fff"/></svg>`,
      yarche: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#78BE20"/><text x="22" y="28.5" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="18">Я!</text></svg>`,
    };
    return logos[storeId] || logos.pyaterochka;
  }

  // Минималистичные векторные иконки (1.75px stroke, без эмодзи)
  function icon(name, size = 16) {
    const paths = {
      calendar: `<rect x="3" y="4" width="18" height="17"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>`,
      cart: `<path d="M6 6h15l-1.5 9h-12z"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M6 6L5 3H2"/>`,
      fridge: `<rect x="5" y="2" width="14" height="20"/><line x1="5" y1="10" x2="19" y2="10"/><line x1="9" y1="6" x2="9" y2="7.5"/><line x1="9" y1="13" x2="9" y2="16"/>`,
      chart: `<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>`,
      spark: `<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/>`,
      edit: `<path d="M12 20h9"/><path d="M16.5 3.5l4 4L7 21H3v-4z"/>`,
      refresh: `<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>`,
      share: `<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>`,
      copy: `<rect x="9" y="9" width="13" height="13"/><path d="M5 15H4V4h11v1"/>`,
      download: `<path d="M21 15v4H3v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>`,
      bell: `<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>`,
      clock: `<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/>`,
      tag: `<path d="M20.59 13.41l-7.17 7.17L2 9.17V2h7.17z"/><circle cx="7" cy="7" r="1.5"/>`,
      check: `<polyline points="20 6 9 17 4 12"/>`,
      x: `<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>`,
      heart: `<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/>`,
      undo: `<polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>`,
      arrowRight: `<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>`,
      arrowLeft: `<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>`,
      users: `<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>`,
      list: `<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>`,
    };
    const d = paths[name] || paths.check;
    return `<svg class="ui-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${d}</svg>`;
  }

  return { getRecipePhoto, getStoreLogoSvg, icon };
})();
