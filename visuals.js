// Точное 1-в-1 соответствие каждого из 98 рецептов реальному фото в assets/
window.Visuals = (() => {
  const RECIPE_PHOTO_MAP = {
    // --- Базовые завтраки (индивидуальные фото Nano Banana 2.1) ---
    b_oats_banana: 'b_oats_banana.jpg',
    b_oats_vegan: 'b_oats_vegan.jpg',
    b_buckwheat_milk: 'b_buckwheat_milk.jpg',
    b_omelette_cheese: 'b_omelette_cheese.jpg',
    b_shakshuka: 'b_shakshuka.jpg',
    b_avocado_toast: 'b_avocado_toast.jpg',
    b_salmon_toast: 'b_salmon_toast.jpg',
    b_scrambled_mushrooms: 'b_scrambled_mushrooms.jpg',
    b_syrniki: 'b_syrniki.jpg',
    b_cottage_bowl: 'b_cottage_bowl.jpg',
    b_lavash_roll: 'b_lavash_roll.jpg',
    b_smoothie_bowl: 'b_smoothie_bowl.jpg',
    b_tofu_scramble: 'b_tofu_scramble.jpg',

    // --- Завтраки 2026 (индивидуальные фото Nano Banana 2.1) ---
    b26_oat_pancake_avo: 'b26_oat_pancake_avo.jpg',
    b26_chia_protein_berry: 'b26_chia_protein_berry.jpg',
    b26_cottage_flatbread: 'b26_cottage_flatbread.jpg',
    b26_cilbir_eggs: 'b26_cilbir_eggs.jpg',
    b26_lavash_triangles: 'b26_lavash_triangles.jpg',
    b26_panini_grill: 'b26_panini_grill.jpg',
    b26_savory_oats: 'b26_savory_oats.jpg',
    b26_mug_brownie: 'b26_mug_brownie.jpg',
    b26_vegan_chickpea_toast: 'b26_vegan_chickpea_toast.jpg',
    b26_salmon_cottage_wrap: 'b26_salmon_cottage_wrap.jpg',

    // --- Расширенные завтраки №24-68 (все 68/68 завтраков с индивидуальными фото!) ---
    ext_b_1: 'ext_b_1.jpg',
    ext_b_2: 'ext_b_2.jpg',
    ext_b_3: 'ext_b_3.jpg',
    ext_b_4: 'ext_b_4.jpg',
    ext_b_5: 'ext_b_5.jpg',
    ext_b_6: 'ext_b_6.jpg',
    ext_b_7: 'ext_b_7.jpg',
    ext_b_8: 'ext_b_8.jpg',
    ext_b_9: 'ext_b_9.jpg',
    ext_b_10: 'ext_b_10.jpg',
    ext_b_11: 'ext_b_11.jpg',
    ext_b_12: 'ext_b_12.jpg',
    ext_b_13: 'ext_b_13.jpg',
    ext_b_14: 'ext_b_14.jpg',
    ext_b_15: 'ext_b_15.jpg',
    ext_b_16: 'ext_b_16.jpg',
    ext_b_17: 'ext_b_17.jpg',
    ext_b_18: 'ext_b_18.jpg',
    ext_b_19: 'ext_b_19.jpg',
    ext_b_20: 'ext_b_20.jpg',
    ext_b_21: 'ext_b_21.jpg',
    ext_b_22: 'ext_b_22.jpg',
    ext_b_23: 'ext_b_23.jpg',
    ext_b_24: 'ext_b_24.jpg',
    ext_b_25: 'ext_b_25.jpg',
    ext_b_26: 'ext_b_26.jpg',
    ext_b_27: 'ext_b_27.jpg',
    ext_b_28: 'ext_b_28.jpg',
    ext_b_29: 'ext_b_29.jpg',
    ext_b_30: 'ext_b_30.jpg',
    ext_b_31: 'ext_b_31.jpg',
    ext_b_32: 'ext_b_32.jpg',
    ext_b_33: 'ext_b_33.jpg',
    ext_b_34: 'ext_b_34.jpg',
    ext_b_35: 'ext_b_35.jpg',
    ext_b_36: 'ext_b_36.jpg',
    ext_b_37: 'ext_b_37.jpg',
    ext_b_38: 'ext_b_38.jpg',
    ext_b_39: 'ext_b_39.jpg',
    ext_b_40: 'ext_b_40.jpg',
    ext_b_41: 'ext_b_41.jpg',
    ext_b_42: 'ext_b_42.jpg',
    ext_b_43: 'ext_b_43.jpg',
    ext_b_44: 'ext_b_44.jpg',
    ext_b_45: 'ext_b_45.jpg',

    // --- Базовые обеды ---
    l_chicken_buckwheat: 'l_chicken_buckwheat.jpg',
    l_turkey_bulgur: 'l_turkey_bulgur.jpg',
    l_pork_potato_oven: 'l_pork_potato_oven.jpg',
    l_borscht_chicken: 'l_borscht_chicken.jpg',
    l_lentil_soup: 'l_lentil_soup.jpg',
    l_cheese_soup: 'l_cheese_soup.jpg',
    l_chickpea_curry: 'l_chickpea_curry.jpg',
    l_pasta_bolognese: 'l_pasta_bolognese.jpg',
    l_pasta_mushrooms_cream: 'l_pasta_mushrooms_cream.jpg',
    l_shrimp_pasta: 'l_shrimp_pasta.jpg',
    l_plov_chicken: 'l_plov_chicken.jpg',
    l_buckwheat_mushrooms: 'l_buckwheat_mushrooms.jpg',
    l_chicken_cutlets_puree: 'l_chicken_cutlets_puree.jpg',
    l_pollock_rice: 'l_pollock_rice.jpg',
    l_salmon_rice_broccoli: 'l_salmon_rice_broccoli.jpg',
    l_tofu_stirfry: 'l_tofu_stirfry.jpg',
    l_chicken_wok: 'l_chicken_wok.jpg',
    l_bean_stew: 'l_bean_stew.jpg',

    // --- Обеды 2026 ---
    l26_marry_me_chicken: 'l26_marry_me_chicken.jpg',
    l26_smash_burger_taco: 'l26_smash_burger_taco.jpg',
    l26_tuna_roll_bake: 'l26_tuna_roll_bake.jpg',
    l26_cottage_pasta_bake: 'l26_cottage_pasta_bake.jpg',
    l26_turkey_elote_bowl: 'l26_turkey_elote_bowl.jpg',
    l26_swicy_chicken_rice: 'l26_swicy_chicken_rice.jpg',
    l26_sweet_potato_chicken: 'l26_sweet_potato_chicken.jpg',
    l26_chopped_chicken_pancakes: 'l26_chopped_chicken_pancakes.jpg',
    l26_airfryer_chebureki: 'l26_airfryer_chebureki.jpg',
    l26_airfryer_potato_chicken: 'l26_airfryer_potato_chicken.jpg',
    l26_crispy_rice_salmon: 'l26_crispy_rice_salmon.jpg',
    l26_dense_bean_salad: 'l26_dense_bean_salad.jpg',
    l26_swicy_tofu_bowl: 'l26_swicy_tofu_bowl.jpg',
    l26_peanut_noodles_chicken: 'l26_peanut_noodles_chicken.jpg',

    // --- Расширенные обеды (индивидуальные фото Nano Banana 2.1) ---
    ext_l_1: 'ext_l_1.jpg',
    ext_l_2: 'ext_l_2.jpg',
    ext_l_3: 'ext_l_3.jpg',
    ext_l_4: 'ext_l_4.jpg',
    ext_l_5: 'ext_l_5.jpg',
    ext_l_6: 'ext_l_6.jpg',
    ext_l_7: 'ext_l_7.jpg',
    ext_l_8: 'ext_l_8.jpg',
    ext_l_9: 'ext_l_9.jpg',
    ext_l_10: 'ext_l_10.jpg',
    ext_l_11: 'ext_l_11.jpg',
    ext_l_12: 'ext_l_12.jpg',
    ext_l_13: 'ext_l_13.jpg',
    ext_l_14: 'ext_l_14.jpg',
    ext_l_15: 'ext_l_15.jpg',
    ext_l_16: 'ext_l_16.jpg',
    ext_l_17: 'ext_l_17.jpg',
    ext_l_18: 'ext_l_18.jpg',
    ext_l_19: 'ext_l_19.jpg',
    ext_l_20: 'ext_l_20.jpg',
    ext_l_21: 'ext_l_21.jpg',
    ext_l_22: 'ext_l_22.jpg',
    ext_l_23: 'ext_l_23.jpg',
    ext_l_24: 'ext_l_24.jpg',
    ext_l_25: 'ext_l_25.jpg',
    ext_l_26: 'ext_l_26.jpg',
    ext_l_27: 'ext_l_27.jpg',
    ext_l_28: 'ext_l_28.jpg',
    ext_l_29: 'ext_l_29.jpg',
    ext_l_30: 'ext_l_30.jpg',
    ext_l_31: 'ext_l_31.jpg',
    ext_l_32: 'ext_l_32.jpg',
    ext_l_33: 'ext_l_33.jpg',
    ext_l_34: 'ext_l_34.jpg',
    ext_l_35: 'ext_l_35.jpg',
    ext_l_36: 'ext_l_36.jpg',
    ext_l_37: 'ext_l_37.jpg',
    ext_l_38: 'ext_l_38.jpg',
    ext_l_39: 'ext_l_39.jpg',
    ext_l_40: 'ext_l_40.jpg',
    ext_l_41: 'ext_l_41.jpg',
    ext_l_42: 'ext_l_42.jpg',
    ext_l_43: 'ext_l_43.jpg',
    ext_l_44: 'ext_l_44.jpg',
    ext_l_45: 'ext_l_45.jpg',
    ext_l_46: 'ext_l_46.jpg',
    ext_l_47: 'ext_l_47.jpg',
    ext_l_48: 'ext_l_48.jpg',
    ext_l_49: 'ext_l_49.jpg',
    ext_l_50: 'ext_l_50.jpg',
    ext_l_51: 'ext_l_51.jpg',
    ext_l_52: 'ext_l_52.jpg',
    ext_l_53: 'ext_l_53.jpg',
    ext_l_54: 'ext_l_54.jpg',
    ext_l_55: 'ext_l_55.jpg',

    // --- Базовые ужины ---
    d_chicken_baked_veg: 'd_chicken_baked_veg.jpg',
    d_turkey_salad: 'd_turkey_salad.jpg',
    d_tuna_salad: 'd_tuna_salad.jpg',
    d_greek_salad_egg: 'd_greek_salad_egg.jpg',
    d_shrimp_avocado: 'd_shrimp_avocado.jpg',
    d_chicken_grill_salad: 'd_chicken_grill_salad.jpg',
    d_mackerel_potato: 'd_mackerel_potato.jpg',
    d_pollock_steamed: 'd_pollock_steamed.jpg',
    d_beef_stew_cabbage: 'd_beef_stew_cabbage.jpg',
    d_cottage_casserole: 'd_cottage_casserole.jpg',
    d_zucchini_pancakes: 'd_zucchini_pancakes.jpg',
    d_chickpea_bowl: 'd_chickpea_bowl.jpg',
    d_eggplant_tofu: 'd_eggplant_tofu.jpg',
    d_lentil_veg_pan: 'd_lentil_veg_pan.jpg',

    // --- Ужины 2026 ---
    d26_fish_zucchini_pillow: 'd26_fish_zucchini_pillow.jpg',
    d26_shrimp_sesame_salad: 'd26_shrimp_sesame_salad.jpg',
    d26_honey_mustard_salmon: 'd26_honey_mustard_salmon.jpg',
    d26_crispy_rolls_chicken: 'd26_crispy_rolls_chicken.jpg',
    d26_zucchini_boats: 'd26_zucchini_boats.jpg',
    d26_swicy_thighs_airfryer: 'd26_swicy_thighs_airfryer.jpg',
    d26_quinoa_sweetpotato_feta: 'd26_quinoa_sweetpotato_feta.jpg',
    d26_baked_tomato_cottage_pasta: 'd26_baked_tomato_cottage_pasta.jpg',
    d26_tuna_zucchini_patties: 'd26_tuna_zucchini_patties.jpg',
    d26_vegan_lentil_sweetpotato: 'd26_vegan_lentil_sweetpotato.jpg',
    d26_green_goddess_chicken: 'd26_green_goddess_chicken.jpg',
    d26_roasted_mushrooms_tofu: 'd26_roasted_mushrooms_tofu.jpg',

    // --- Базовые перекусы и перекусы 2026 ---
    s_yogurt_apple: 's_yogurt_apple.jpg',
    s_banana_peanut: 's_banana_peanut.jpg',
    s_kefir_berries: 's_kefir_berries.jpg',
    s_orange_nuts: 's_orange_nuts.jpg',
    s_cheese_crispbread: 's_cheese_crispbread.jpg',
    s_apple_seeds_choc: 's_apple_seeds_choc.jpg',
    s_carrot_avocado: 's_carrot_avocado.jpg',
    s26_protein_choc_mousse: 's26_protein_choc_mousse.jpg',
    s26_crispbread_tuna_cream: 's26_crispbread_tuna_cream.jpg',
    s26_apple_peanut_seeds: 's26_apple_peanut_seeds.jpg',
    s26_chia_yogurt_banana: 's26_chia_yogurt_banana.jpg',

    // --- Шаблоны «Хочу блюдо» ---
    c_pp_shawarma: 'streetfood_shawarma.jpg',
    c_lavash_pizza: 'lavash_pizza.jpg',
    c_turkey_burger: 'burger_taco.jpg',
    c_poke_bowl: 'lunch_fish.jpg',
    c_carbonara_light: 'lunch_pasta.jpg',
    c_protein_pancakes: 'breakfast_syrniki.jpg',

    // --- Расширенные ужины (индивидуальные фото Nano Banana 2.1) ---
    ext_d_1: 'ext_d_1.jpg',
    ext_d_10: 'ext_d_10.jpg',
    ext_d_11: 'ext_d_11.jpg',
    ext_d_12: 'ext_d_12.jpg',
    ext_d_13: 'ext_d_13.jpg',
    ext_d_14: 'ext_d_14.jpg',
    ext_d_15: 'ext_d_15.jpg',
    ext_d_16: 'ext_d_16.jpg',
    ext_d_17: 'ext_d_17.jpg',
    ext_d_18: 'ext_d_18.jpg',
    ext_d_19: 'ext_d_19.jpg',
    ext_d_2: 'ext_d_2.jpg',
    ext_d_20: 'ext_d_20.jpg',
    ext_d_21: 'ext_d_21.jpg',
    ext_d_22: 'ext_d_22.jpg',
    ext_d_23: 'ext_d_23.jpg',
    ext_d_24: 'ext_d_24.jpg',
    ext_d_25: 'ext_d_25.jpg',
    ext_d_26: 'ext_d_26.jpg',
    ext_d_27: 'ext_d_27.jpg',
    ext_d_28: 'ext_d_28.jpg',
    ext_d_29: 'ext_d_29.jpg',
    ext_d_3: 'ext_d_3.jpg',
    ext_d_30: 'ext_d_30.jpg',
    ext_d_31: 'ext_d_31.jpg',
    ext_d_32: 'ext_d_32.jpg',
    ext_d_33: 'ext_d_33.jpg',
    ext_d_34: 'ext_d_34.jpg',
    ext_d_35: 'ext_d_35.jpg',
    ext_d_36: 'ext_d_36.jpg',
    ext_d_37: 'ext_d_37.jpg',
    ext_d_38: 'ext_d_38.jpg',
    ext_d_39: 'ext_d_39.jpg',
    ext_d_4: 'ext_d_4.jpg',
    ext_d_40: 'ext_d_40.jpg',
    ext_d_41: 'ext_d_41.jpg',
    ext_d_42: 'ext_d_42.jpg',
    ext_d_43: 'ext_d_43.jpg',
    ext_d_44: 'ext_d_44.jpg',
    ext_d_45: 'ext_d_45.jpg',
    ext_d_46: 'ext_d_46.jpg',
    ext_d_47: 'ext_d_47.jpg',
    ext_d_48: 'ext_d_48.jpg',
    ext_d_49: 'ext_d_49.jpg',
    ext_d_5: 'ext_d_5.jpg',
    ext_d_50: 'ext_d_50.jpg',
    ext_d_6: 'ext_d_6.jpg',
    ext_d_7: 'ext_d_7.jpg',
    ext_d_8: 'ext_d_8.jpg',
    ext_d_9: 'ext_d_9.jpg',

    // --- Расширенные перекусы (индивидуальные фото Nano Banana 2.1) ---
    ext_s_1: 'ext_s_1.jpg',
    ext_s_10: 'ext_s_10.jpg',
    ext_s_11: 'ext_s_11.jpg',
    ext_s_12: 'ext_s_12.jpg',
    ext_s_13: 'ext_s_13.jpg',
    ext_s_14: 'ext_s_14.jpg',
    ext_s_15: 'ext_s_15.jpg',
    ext_s_16: 'ext_s_16.jpg',
    ext_s_17: 'ext_s_17.jpg',
    ext_s_18: 'ext_s_18.jpg',
    ext_s_19: 'ext_s_19.jpg',
    ext_s_2: 'ext_s_2.jpg',
    ext_s_20: 'ext_s_20.jpg',
    ext_s_21: 'ext_s_21.jpg',
    ext_s_22: 'ext_s_22.jpg',
    ext_s_23: 'ext_s_23.jpg',
    ext_s_24: 'ext_s_24.jpg',
    ext_s_25: 'ext_s_25.jpg',
    ext_s_26: 'ext_s_26.jpg',
    ext_s_27: 'ext_s_27.jpg',
    ext_s_28: 'ext_s_28.jpg',
    ext_s_29: 'ext_s_29.jpg',
    ext_s_3: 'ext_s_3.jpg',
    ext_s_30: 'ext_s_30.jpg',
    ext_s_4: 'ext_s_4.jpg',
    ext_s_5: 'ext_s_5.jpg',
    ext_s_6: 'ext_s_6.jpg',
    ext_s_7: 'ext_s_7.jpg',
    ext_s_8: 'ext_s_8.jpg',
    ext_s_9: 'ext_s_9.jpg',
  };

  function getRecipePhoto(recipe) {
    if (!recipe) return 'lunch_chicken.jpg';
    if (recipe.photo) return recipe.photo;
    if (RECIPE_PHOTO_MAP[recipe.id]) return RECIPE_PHOTO_MAP[recipe.id];

    const text = `${recipe.id} ${recipe.name} ${recipe.tasteGroup || ''}`.toLowerCase();
    if (text.includes('пицц')) return 'lavash_pizza.jpg';
    if (text.includes('бургер') || text.includes('тако')) return 'burger_taco.jpg';
    if (text.includes('шаурм') || text.includes('лаваш') || text.includes('ролл') || text.includes('чебурек')) return 'streetfood_shawarma.jpg';
    if (text.includes('чиа')) return 'chia_pudding.jpg';
    if (text.includes('смузи')) return 'smoothie_bowl.jpg';
    if (text.includes('брауни') || text.includes('мусс') || text.includes('шоколад')) return 'mug_brownie.jpg';
    if (text.includes('суп') || text.includes('борщ') || text.includes('щи ') || text.includes('харчо') || text.includes('карри')) return 'lunch_soup.jpg';
    if (text.includes('сырник') || text.includes('панкейк') || text.includes('блин') || text.includes('запеканк')) return 'breakfast_syrniki.jpg';
    if (text.includes('омлет') || text.includes('шакшук') || text.includes('яичниц') || text.includes('пашот') || text.includes('чылбыр') || text.includes('тост') || text.includes('панини')) return 'breakfast_eggs.jpg';
    if (text.includes('овсян') || text.includes('каша')) return 'breakfast_oats.jpg';
    if (text.includes('плов')) return 'plov_rice.jpg';
    if (text.includes('котлет') || text.includes('пюре') || text.includes('оладь')) return 'cutlets_puree.jpg';
    if (text.includes('батат') || text.includes('картофел')) return 'sweet_potato_bake.jpg';
    if (text.includes('кабач')) return 'zucchini_boats.jpg';
    if (text.includes('тофу')) return 'tofu_mushrooms.jpg';
    if (text.includes('лапш') || /(^|[^а-яa-z])вок([^а-яa-z]|$)/.test(text) || text.includes('терияки') || text.includes('swicy')) return 'asian_noodles_wok.jpg';
    if ((!text.includes('арахисов') && text.includes('паст')) || text.includes('болоньезе') || text.includes('карбонар') || text.includes('макарон')) return 'lunch_pasta.jpg';
    if (text.includes('лосос') || text.includes('сёмг') || text.includes('минтай') || text.includes('скумбр') || text.includes('поке')) return 'lunch_fish.jpg';
    if (text.includes('салат') || text.includes('боул') || text.includes('кревет')) return 'dinner_salad.jpg';
    if (text.includes('нут') || text.includes('фасол') || text.includes('bean')) return 'bean_chickpea_bowl.jpg';
    if (recipe.meal === 'snack') return 'snack_fresh.jpg';
    if (recipe.meal === 'breakfast') return 'breakfast_oats.jpg';
    if (recipe.meal === 'dinner') return 'dinner_salad.jpg';
    return 'lunch_chicken.jpg';
  }

  // Официальные логотипы сетей (45 из 59 магазинов; для остальных — SVG-фолбэк ниже)
  const STORE_LOGO_MAP = {
    // Россия (19/19)
    pyaterochka: 'store_pyaterochka.svg',
    magnit: 'store_magnit.svg',
    diksi: 'store_diksi.svg',
    chizhik: 'store_chizhik.png',
    svetofor: 'store_svetofor.png',
    perekrestok: 'store_perekrestok.svg',
    lenta: 'store_lenta.svg',
    auchan: 'store_auchan.svg',
    metro: 'store_metro.svg',
    vkusvill: 'store_vkusvill.svg',
    azbuka: 'store_azbuka.png',
    lavka: 'store_lavka.svg',
    samokat: 'store_samokat.png',
    vernyi: 'store_vernyi.png',
    okey: 'store_okey.png',
    kb: 'store_kb.svg',
    monetka: 'store_monetka.png',
    spar: 'store_spar.svg',
    yarche: 'store_yarche.png',
    // Сербия (10/13)
    lidl_rs: 'store_lidl_rs.svg',
    maxi_rs: 'store_maxi_rs.svg',
    idea_rs: 'store_idea_rs.svg',
    univerexport_rs: 'store_univerexport_rs.svg',
    dis_rs: 'store_dis_rs.png',
    roda_rs: 'store_roda_rs.svg',
    aroma_rs: 'store_aroma_rs.png',
    aman_rs: 'store_aman_rs.png',
    mercator_rs: 'store_mercator_rs.svg',
    svetofor_rs: 'store_svetofor.png',
    // Черногория (6/12)
    voli_me: 'store_voli_me.svg',
    conto_me: 'store_conto_me.png',
    megapromet_me: 'store_megapromet_me.svg',
    idea_me: 'store_idea_rs.svg',
    citymarket_me: 'store_citymarket_me.png',
    aroma_me: 'store_aroma_rs.png',
    // США (10/15)
    walmart_us: 'store_walmart_us.svg',
    winco_us: 'store_winco_us.svg',
    costco_us: 'store_costco_us.svg',
    traderjoes_us: 'store_traderjoes_us.svg',
    safeway_us: 'store_safeway_us.svg',
    target_us: 'store_target_us.svg',
    wholefoods_us: 'store_wholefoods_us.svg',
    aldi_us: 'store_aldi_us.svg',
    kroger_us: 'store_kroger_us.svg',
    publix_us: 'store_publix_us.svg',
  };

  // Логотипы сетей: реальный бренд-файл или строгий квадратный SVG-фолбэк
  function getStoreLogoSvg(storeId) {
    if (STORE_LOGO_MAP[storeId]) {
      return `<img class="store-logo-img" src="${STORE_LOGO_MAP[storeId]}" alt="" loading="lazy" decoding="async">`;
    }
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
      // Сербия
      lidl_rs: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#0050AA"/><circle cx="22" cy="22" r="14" fill="#FFF000" stroke="#E60A14" stroke-width="2.5"/><text x="22" y="26.5" text-anchor="middle" fill="#0050AA" font-family="Rubik,sans-serif" font-weight="800" font-size="12">LIDL</text></svg>`,
      maxi_rs: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#E30613"/><text x="22" y="27" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="13">MAXI</text></svg>`,
      idea_rs: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#D81E28"/><text x="22" y="27" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="13">IDEA</text></svg>`,
      univerexport_rs: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#0056A6"/><text x="22" y="27.5" text-anchor="middle" fill="#FFD100" font-family="Rubik,sans-serif" font-weight="800" font-size="15">UE</text></svg>`,
      dis_rs: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#E31E24"/><text x="22" y="27.5" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="15">DIS</text></svg>`,
      roda_rs: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#E2001A"/><text x="22" y="27" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="12.5">RODA</text></svg>`,
      aroma_rs: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#2B8A3E"/><text x="22" y="27.5" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="14">AR</text></svg>`,
      aman_rs: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#1E40AF"/><text x="22" y="27" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="12">AMAN</text></svg>`,
      mercator_rs: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#004E9E"/><text x="22" y="27.5" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="15">M</text></svg>`,
      svetofor_rs: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#E52521"/><rect x="7" y="15" width="30" height="14" fill="#fff"/><circle cx="15" cy="22" r="3.8" fill="#E52521"/><circle cx="22" cy="22" r="3.8" fill="#F5B800"/><circle cx="29" cy="22" r="3.8" fill="#239B43"/></svg>`,
      sunce_rs: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#F59E0B"/><circle cx="22" cy="18" r="7" fill="#FFFBEB"/><text x="22" y="36" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="10">SUNCE</text></svg>`,
      wolt_rs: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#009DE0"/><text x="22" y="27.5" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="14">Wolt</text></svg>`,
      glovo_rs: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#FFC244"/><text x="22" y="27.5" text-anchor="middle" fill="#00A082" font-family="Rubik,sans-serif" font-weight="800" font-size="13">Glovo</text></svg>`,
      // Черногория
      voli_me: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#E30613"/><circle cx="22" cy="22" r="14" stroke="#fff" stroke-width="2"/><text x="22" y="27" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="12.5">VOLI</text></svg>`,
      hdl_me: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#D91E2A"/><rect x="4" y="12" width="36" height="20" rx="3" fill="#FFD100"/><text x="22" y="27" text-anchor="middle" fill="#D91E2A" font-family="Rubik,sans-serif" font-weight="800" font-size="14">HDL</text></svg>`,
      nasdiskont_me: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#C8102E"/><text x="22" y="21" text-anchor="middle" fill="#FFD100" font-family="Rubik,sans-serif" font-weight="800" font-size="11">NAŠ</text><text x="22" y="32" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="9">DISKONT</text></svg>`,
      conto_me: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#FF6B00"/><text x="22" y="27" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="11">CONTO</text></svg>`,
      franca_me: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#D32F2F"/><rect x="5" y="5" width="34" height="34" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><text x="22" y="27" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="10.5">FRANCA</text></svg>`,
      megapromet_me: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#0056A6"/><text x="22" y="21.5" text-anchor="middle" fill="#FFD100" font-family="Rubik,sans-serif" font-weight="800" font-size="11">MEGA</text><text x="22" y="32" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="700" font-size="8.5">PROMET</text></svg>`,
      idea_me: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#D81E28"/><text x="22" y="27" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="13">IDEA</text></svg>`,
      citymarket_me: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#2B8A3E"/><text x="22" y="21.5" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="11.5">CITY</text><text x="22" y="32" text-anchor="middle" fill="#A5D6A7" font-family="Rubik,sans-serif" font-weight="800" font-size="9">MARKET</text></svg>`,
      aroma_me: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#1E7E34"/><text x="22" y="27.5" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="14">AR</text></svg>`,
      mixmarkt_me: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#004B93"/><rect x="4" y="13" width="36" height="18" rx="3" fill="#fff"/><text x="22" y="26.5" text-anchor="middle" fill="#E30613" font-family="Rubik,sans-serif" font-weight="800" font-size="13">MIX</text></svg>`,
      cogimar_me: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#003B73"/><path d="M10 27c4-4 8-4 12 0s8 4 12 0" stroke="#4FC3F7" stroke-width="2.5" stroke-linecap="round"/><text x="22" y="21" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="11">CGM</text></svg>`,
      glovo_me: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#FFC244"/><text x="22" y="27.5" text-anchor="middle" fill="#00A082" font-family="Rubik,sans-serif" font-weight="800" font-size="13">Glovo</text></svg>`,
      // США
      walmart_us: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#0071DC"/><g stroke="#FFC220" stroke-width="3.6" stroke-linecap="round"><line x1="22" y1="9" x2="22" y2="15"/><line x1="22" y1="29" x2="22" y2="35"/><line x1="10.7" y1="15.5" x2="15.9" y2="18.5"/><line x1="28.1" y1="25.5" x2="33.3" y2="28.5"/><line x1="33.3" y1="15.5" x2="28.1" y2="18.5"/><line x1="15.9" y1="25.5" x2="10.7" y2="28.5"/></g></svg>`,
      winco_us: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#006838"/><rect x="4" y="13" width="36" height="18" rx="3" fill="#FFD100"/><text x="22" y="26.5" text-anchor="middle" fill="#006838" font-family="Rubik,sans-serif" font-weight="800" font-size="11.5">WinCo</text></svg>`,
      groceryoutlet_us: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#E31837"/><circle cx="22" cy="22" r="14" fill="#fff"/><text x="22" y="27" text-anchor="middle" fill="#E31837" font-family="Rubik,sans-serif" font-weight="800" font-size="14">GO</text></svg>`,
      costco_us: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#005DAA"/><rect x="0" y="26" width="44" height="18" fill="#E31837"/><text x="22" y="21" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="10.5">COSTCO</text><rect x="8" y="32" width="28" height="3.5" fill="#fff"/></svg>`,
      traderjoes_us: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#BA1F33"/><rect x="4" y="4" width="36" height="36" rx="4" stroke="#F7E7CE" stroke-width="2"/><text x="22" y="28" text-anchor="middle" fill="#F7E7CE" font-family="Rubik,sans-serif" font-weight="800" font-size="16">TJ’s</text></svg>`,
      safeway_us: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#E31837"/><circle cx="22" cy="22" r="13.5" stroke="#fff" stroke-width="2.5"/><text x="22" y="28.5" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="19">S</text></svg>`,
      raleys_us: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#C62828"/><text x="22" y="28" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="16">R·B</text></svg>`,
      target_us: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#CC0000"/><circle cx="22" cy="22" r="13.5" fill="#fff"/><circle cx="22" cy="22" r="9" fill="#CC0000"/><circle cx="22" cy="22" r="4.5" fill="#fff"/></svg>`,
      sprouts_us: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#2E7D32"/><path d="M22 32V19" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M22 21c-6 0-10-4-10-9 5 0 10 3 10 9Z" fill="#A5D6A7"/><path d="M22 19c6 0 10-4 10-9-5 0-10 3-10 9Z" fill="#fff"/></svg>`,
      nugget_us: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#1B5E20"/><circle cx="22" cy="22" r="13" fill="#F9A825"/><text x="22" y="27.5" text-anchor="middle" fill="#1B5E20" font-family="Rubik,sans-serif" font-weight="800" font-size="14">NM</text></svg>`,
      wholefoods_us: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#00674B"/><path d="M25 9c3 0 5 1.8 5.5 4.2-2.6.4-4.8-.6-5.5-4.2Z" fill="#81C784"/><text x="22" y="29" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="15">WF</text></svg>`,
      aldi_us: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#004B93"/><rect x="4" y="4" width="36" height="36" stroke="#FF6B00" stroke-width="3"/><text x="22" y="27" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="12.5">ALDI</text></svg>`,
      kroger_us: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#0056A3"/><circle cx="22" cy="22" r="13" fill="#fff" fill-opacity=".16"/><text x="22" y="28.5" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="19">K</text></svg>`,
      publix_us: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#3F8E33"/><circle cx="22" cy="22" r="13.5" stroke="#fff" stroke-width="2.5"/><text x="22" y="28.5" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="19">P</text></svg>`,
      amazonfresh_us: `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="#232F3E"/><text x="22" y="23" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="13">fresh</text><path d="M11 29c6.5 4.2 15.5 4.2 22 0" stroke="#7ED321" stroke-width="3" stroke-linecap="round"/></svg>`,
    };
    if (logos[storeId]) return logos[storeId];
    const st = (window.STORES_DATA || []).find(s => s.id === storeId);
    const col = st?.color || '#168A56';
    const sh = (st?.short || '?').slice(0, 3);
    return `<svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" fill="${col}"/><text x="22" y="27.5" text-anchor="middle" fill="#fff" font-family="Rubik,sans-serif" font-weight="800" font-size="15">${sh}</text></svg>`;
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
      plus: `<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>`,
      trash: `<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>`,
      camera: `<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>`,
      book: `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>`,
    };
    const d = paths[name] || paths.check;
    return `<svg class="ui-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  }

  // Векторные флаги стран (работают на Windows, Android, iOS и Telegram без зависимости от шрифтов эмодзи)
  function getCountryFlagSvg(countryId) {
    const flags = {
      ru: `<svg class="country-flag-svg" viewBox="0 0 24 16" fill="none" aria-hidden="true"><rect width="24" height="5.34" fill="#FFFFFF"/><rect y="5.33" width="24" height="5.34" fill="#0039A6"/><rect y="10.66" width="24" height="5.34" fill="#D52B1E"/></svg>`,
      rs: `<svg class="country-flag-svg" viewBox="0 0 24 16" fill="none" aria-hidden="true"><rect width="24" height="5.34" fill="#C6363C"/><rect y="5.33" width="24" height="5.34" fill="#0C4076"/><rect y="10.66" width="24" height="5.34" fill="#FFFFFF"/><path d="M5.5 4.2h3.4v4.4c0 1.4-1.7 2.2-1.7 2.2s-1.7-.8-1.7-2.2V4.2Z" fill="#C6363C" stroke="#E5B73B" stroke-width="0.7"/><circle cx="7.2" cy="7.2" r="0.9" fill="#FFFFFF"/></svg>`,
      me: `<svg class="country-flag-svg" viewBox="0 0 24 16" fill="none" aria-hidden="true"><rect width="24" height="16" fill="#D4AF37"/><rect x="1.5" y="1.5" width="21" height="13" fill="#C40308"/><path d="M12 4.2l1.2 1.6h1.8l-1 1.6 1 2.4-2-.8-1 1.8-1-1.8-2 .8 1-2.4-1-1.6h1.8L12 4.2Z" fill="#D4AF37"/><rect x="10.8" y="6.6" width="2.4" height="2.6" rx="0.4" fill="#1D5B9B"/></svg>`,
      us: `<svg class="country-flag-svg" viewBox="0 0 24 16" fill="none" aria-hidden="true"><rect width="24" height="16" fill="#FFFFFF"/><rect width="24" height="1.23" fill="#B22234"/><rect y="2.46" width="24" height="1.23" fill="#B22234"/><rect y="4.92" width="24" height="1.23" fill="#B22234"/><rect y="7.38" width="24" height="1.23" fill="#B22234"/><rect y="9.84" width="24" height="1.23" fill="#B22234"/><rect y="12.3" width="24" height="1.23" fill="#B22234"/><rect y="14.77" width="24" height="1.23" fill="#B22234"/><rect width="10.2" height="8.61" fill="#3C3B6E"/><g fill="#FFFFFF"><circle cx="2" cy="1.8" r="0.55"/><circle cx="4.4" cy="1.8" r="0.55"/><circle cx="6.8" cy="1.8" r="0.55"/><circle cx="9" cy="1.8" r="0.55"/><circle cx="3.2" cy="3.6" r="0.55"/><circle cx="5.6" cy="3.6" r="0.55"/><circle cx="8" cy="3.6" r="0.55"/><circle cx="2" cy="5.4" r="0.55"/><circle cx="4.4" cy="5.4" r="0.55"/><circle cx="6.8" cy="5.4" r="0.55"/><circle cx="9" cy="5.4" r="0.55"/><circle cx="3.2" cy="7.1" r="0.55"/><circle cx="5.6" cy="7.1" r="0.55"/><circle cx="8" cy="7.1" r="0.55"/></g></svg>`,
    };
    return flags[countryId] || (window.COUNTRIES && window.COUNTRIES[countryId]?.flag) || '🌍';
  }

  return { getRecipePhoto, getStoreLogoSvg, getCountryFlagSvg, icon };
})();
