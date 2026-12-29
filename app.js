(() => {
  const STORAGE_KEY = 'sytyi_plan_state_v3';
  const WORKER_BASE_URL = 'https://sytyi-bag-perek.bogdanshuktomov.workers.dev';
  const TG_BOT_USERNAME = 'sytyibag_bot'; // Бот в @BotFather
  const TG_APP_SHORT_NAME = 'app'; // Короткое имя Mini App из /newapp
  let storageQuotaWarned = false;

  const uiIcon = (name, cls = 'ui-icon-sm') => `<img class="${cls}" src="icon_${name}.png" alt="" decoding="async" />`;
  const macroPills = (kcal, p, f, c, { showKcal = true, large = false, unit = '' } = {}) => {
    const cls = large ? 'macro-pill lg' : 'macro-pill';
    const u = unit ? ` ${unit}` : '';
    return `<span class="macro-pills tabular">${
      showKcal ? `<span class="${cls} k">${Math.round(kcal)} ккал</span>` : ''
    }<span class="${cls} p">Б ${Math.round(p)}${u}</span><span class="${cls} f">Ж ${Math.round(f)}${u}</span><span class="${cls} c">У ${Math.round(c)}${u}</span></span>`;
  };

  const STEP_META = [
    { name: 'Магазин', title: 'Выбери свой магазин', sub: 'Подстроим цены и упаковки под твой магазин' },
    { name: 'Цель и КБЖУ', title: 'Твоя цель и режим питания', sub: 'Рассчитаем точную норму КБЖУ и приёмы пищи на каждый день.' },
    { name: 'Вкусы и фильтры', title: 'Что ты любишь есть?', sub: 'Отметь направления, технику дома и при желании стоп-лист.' },
    { name: 'Что есть дома', title: 'Что уже есть дома?', sub: 'Отметь продукты в холодильнике - подстроим меню и вычтем их из чека (необязательно).' },
    { name: 'Семья и бюджет', title: 'Кто будет питаться и бюджет', sub: 'Подстроим размер порций, период закупки и чек на кассе' },
  ];

  const POPULAR_FRIDGE_IDS = [
    'chicken_breast', 'beef', 'beef_mince', 'turkey_fillet', 'pork_loin', 'pollock',
    'eggs', 'cottage_cheese', 'milk', 'cheese', 'sour_cream',
    'potato', 'carrot', 'onion', 'cabbage', 'zucchini', 'tomato', 'cucumber',
    'buckwheat', 'rice', 'pasta', 'oats', 'bread', 'banana', 'apple', 'mushrooms'
  ];

  const FRIDGE_CAT_TABS = [
    { id: 'popular', label: `${uiIcon('flame')} Частое` },
    { id: 'Мясо и рыба', label: `${uiIcon('diet_omnivore')} Мясо/рыба` },
    { id: 'Молочка и яйца', label: `${uiIcon('dairy')} Молочка` },
    { id: 'крупы_хлеб', label: `${uiIcon('carbs_wheat')} Крупы/хлеб` },
    { id: 'Овощи и фрукты', label: `${uiIcon('veggies')} Овощи/фрукты` },
    { id: 'прочее', label: `${uiIcon('spices')} Соусы/орехи` },
  ];

  const INGREDIENT_SEARCH_ALIASES = {
    chicken_breast: 'курица грудка филе курицы птица',
    chicken_thigh: 'курица бедро бедрышки окорочка птица',
    chicken_drumstick: 'курица голень ножки окорочка крылья птица',
    chicken_liver: 'курица печенка субпродукты',
    chicken_mince: 'курица фарш птица',
    turkey_fillet: 'индейка грудка птица',
    beef: 'говядина телятина мясо стейк гуляш вырезка',
    beef_mince: 'говядина фарш мясо котлеты',
    pork_loin: 'свинина мясо карбонад корейка',
    pork_neck: 'свинина шейка окорок лопатка мясо',
    pork_mince: 'свинина говядина домашний фарш мясо',
    salmon: 'рыба лосось семга форель красная',
    pollock: 'рыба минтай белая',
    cod: 'рыба треска хек пикша судак тилапия пангасиус белая',
    mackerel: 'рыба скумбрия',
    herring: 'рыба селедка сельдь',
    tuna_can: 'рыба тунец консервы',
    shrimp: 'креветки морепродукты кальмар',
    ham: 'ветчина колбаса карбонад буженина нарезка',
    sausages: 'сосиски сардельки шпикачки колбаса',
    eggs: 'яйцо яйца десяток',
    cottage_cheese: 'творог пачка',
    cottage_cheese_05: 'творог обезжиренный',
    cottage_cheese_9: 'творог жирный',
    milk: 'молоко',
    plant_milk: 'растительное миндальное кокосовое соевое молоко',
    greek_yogurt: 'йогурт натуральный теос',
    kefir: 'кефир простокваша биолакт',
    ryazhenka: 'ряженка варенец простокваша',
    sour_cream: 'сметана',
    cheese: 'сыр российский голландский гауда ламбер',
    parmesan: 'сыр пармезан твердый',
    feta: 'брынза сиртаки сербский сыр',
    cream_cheese: 'творожный сливочный сыр альметте хохланд филадельфия',
    butter: 'сливочное масло пачка',
    oats: 'овсянка геркулес каша',
    buckwheat: 'греча гречневая крупа ядрица',
    rice: 'рис басмати жасмин круглозерный бурый',
    pasta: 'макароны спагетти рожки пенне фузилли паста вермишель лапша',
    gf_pasta: 'фунчоза соба удон рисовая гречневая лапша',
    potato: 'картошка картофель',
    sweet_potato: 'батат сладкий картофель',
    tomato: 'помидоры помидор черри томат',
    tomato_paste: 'протертые резаные томаты пассата помидоры',
    tomato_paste_conc: 'томатная паста кетчуп соус',
    cucumber: 'огурец огурцы',
    bell_pepper: 'болгарский сладкий паприка перец',
    cabbage: 'капуста белокочанная свежая',
    cauliflower: 'цветная капуста соцветия',
    chinese_cabbage: 'пекинская китайская капуста салат',
    broccoli: 'брокколи капуста',
    zucchini: 'кабачки цукини',
    eggplant: 'баклажаны синенькие',
    mushrooms: 'грибы шампиньоны вешенки лесные',
    greens: 'укроп петрушка кинза зеленый лук базилик зелень',
    spinach: 'шпинат руккола айсберг романо листовой салат микс',
    beet: 'свекла буряк',
    pear: 'груша груши',
    apple: 'яблоко яблоки',
    banana: 'банан бананы',
    orange: 'апельсин мандарины грейпфрут цитрусовые',
    bread: 'хлеб батон тостовый белый серый',
    rye_bread: 'черный ржаной дарницкий бородинский хлеб',
    lavash: 'лаваш армянский пита',
    tortilla: 'тортилья лепешка лепешки тако буррито ролл',
    olive_oil: 'оливковое растительное масло',
    sunflower_oil: 'подсолнечное растительное масло для жарки',
    spices: 'соль перец чеснок сушеный паприка карри хмели приправы',
  };

  function getFilteredHomeIds(rawQuery, activeCat = 'popular', selectedSet = new Set()) {
    const q = String(rawQuery || '').trim().toLowerCase().replace(/ё/g, 'е');
    if (q) {
      const tokens = q.split(/\s+/).filter(Boolean);
      return Object.entries(window.INGREDIENTS_DB)
        .filter(([id, db]) => {
          const hay = `${db.name} ${db.cat || ''} ${INGREDIENT_SEARCH_ALIASES[id] || ''}`.toLowerCase().replace(/ё/g, 'е');
          return tokens.every(tok => {
            if (hay.includes(tok)) return true;
            // Русская морфология: отсекаем окончания для слов от 5 букв (говядина -> говядин, курица -> куриц, помидоры -> помидор)
            if (tok.length >= 5) {
              const stem = tok.slice(0, tok.length >= 7 ? -2 : -1);
              if (stem.length >= 4 && hay.includes(stem)) return true;
            }
            return false;
          });
        })
        .map(([id]) => id)
        .slice(0, 36);
    }

    if (!activeCat || activeCat === 'popular') {
      const selFirst = [...selectedSet].filter(id => window.INGREDIENTS_DB[id]);
      const rest = POPULAR_FRIDGE_IDS.filter(id => !selectedSet.has(id) && window.INGREDIENTS_DB[id]);
      return [...selFirst, ...rest];
    }

    return Object.entries(window.INGREDIENTS_DB)
      .filter(([, db]) => {
        if (activeCat === 'крупы_хлеб') return db.cat === 'Бакалея и крупы' || db.cat === 'Хлеб и выпечка';
        if (activeCat === 'прочее') return db.cat === 'Масла и соусы' || db.cat === 'Орехи и снеки';
        return db.cat === activeCat;
      })
      .map(([id]) => id);
  }

  const getTodayWeekIndex = () => (new Date().getDay() + 6) % 7;

  const getTodayPlanIndex = (plan) => {
    if (!plan || !Array.isArray(plan.days) || plan.days.length === 0) return 0;
    if (plan.startDate) {
      const [y, m, dayNum] = String(plan.startDate).split('-').map(Number);
      if (y && m && dayNum) {
        const now = new Date();
        const startMs = new Date(y, m - 1, dayNum).getTime();
        const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const diff = Math.round((todayMs - startMs) / 86400000);
        if (diff >= 0 && diff < plan.days.length) return diff;
        return 0;
      }
    }
    return Math.min(plan.days.length - 1, getTodayWeekIndex());
  };

  const DIARY_DOW_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const DIARY_DOW_FULL = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
  const DIARY_MONTH_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

  const formatYmd = (d) => {
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  };

  const getTodayYmd = () => formatYmd(new Date());

  const isYmdString = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

  const parseYmd = (ymd) => {
    const [y, m, d] = String(ymd || '').split('-').map(Number);
    if (!y || !m || !d) return new Date();
    return new Date(y, m - 1, d);
  };

  const addDaysYmd = (ymd, delta) => {
    const d = parseYmd(ymd);
    d.setDate(d.getDate() + (Number(delta) || 0));
    return formatYmd(d);
  };

  const diffDaysYmd = (fromYmd, toYmd) => {
    const a = parseYmd(fromYmd);
    const b = parseYmd(toYmd);
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  };

  const getDateMeta = (ymd) => {
    const d = parseYmd(ymd);
    const now = new Date();
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dow = d.getDay();
    const isToday = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    return {
      ymd: formatYmd(d),
      dateStr: `${dd}.${mm}`,
      dayNum: d.getDate(),
      monthShort: DIARY_MONTH_SHORT[d.getMonth()],
      dayShort: DIARY_DOW_SHORT[dow],
      dayName: DIARY_DOW_FULL[dow],
      isToday,
      dateObj: d,
    };
  };

  const getDayDateInfo = (idx, plan) => {
    const now = new Date();
    let d;
    if (plan && plan.startDate) {
      const [y, m, dayNum] = String(plan.startDate).split('-').map(Number);
      d = (y && m && dayNum)
        ? new Date(y, m - 1, dayNum + idx)
        : new Date(now.getFullYear(), now.getMonth(), now.getDate() + idx);
    } else {
      const todayDow = (now.getDay() + 6) % 7;
      d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - todayDow + idx);
    }
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const ymd = `${d.getFullYear()}-${mm}-${dd}`;
    const isToday = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    return { dateStr: `${dd}.${mm}`, dayNum: d.getDate(), monthShort: DIARY_MONTH_SHORT[d.getMonth()], ymd, isToday, dateObj: d };
  };

  function findPlanDayIndexByYmd(plan, ymd) {
    if (!plan?.days?.length || !isYmdString(ymd)) return -1;
    for (let i = 0; i < plan.days.length; i++) {
      if (getDayDateInfo(i, plan).ymd === ymd) return i;
    }
    return -1;
  }

  function getActiveDiaryYmd(plan = state?.plan) {
    if (isYmdString(state?.activeDiaryDate)) return state.activeDiaryDate;
    if (plan?.days?.length) {
      const idx = Math.max(0, Math.min(plan.days.length - 1, Number(state?.activeDay) || 0));
      return getDayDateInfo(idx, plan).ymd;
    }
    return getTodayYmd();
  }

  function resolveDiaryYmd(dayRef, plan = state?.plan) {
    if (isYmdString(dayRef)) return dayRef;
    if (typeof dayRef === 'number' && Number.isFinite(dayRef)) {
      if (plan?.days?.length) return getDayDateInfo(dayRef, plan).ymd;
      return addDaysYmd(getTodayYmd(), dayRef);
    }
    if (typeof dayRef === 'string' && /^\d+$/.test(dayRef)) {
      const idx = Number(dayRef);
      if (plan?.days?.length) return getDayDateInfo(idx, plan).ymd;
      return addDaysYmd(getTodayYmd(), idx);
    }
    return getActiveDiaryYmd(plan);
  }

  function migrateDiaryKeysToDates(targetState) {
    if (!targetState || typeof targetState !== 'object') return targetState;
    const plan = targetState.plan || null;
    const legacyRe = /^(\d+)(?:_m(\d+))?$/;
    const mapLegacyKey = (key) => {
      const m = legacyRe.exec(String(key));
      if (!m) return key;
      const idx = Number(m[1]);
      const mIdx = m[2] ? Number(m[2]) : 0;
      const ymd = plan ? getDayDateInfo(idx, plan).ymd : addDaysYmd(getTodayYmd(), idx);
      return mIdx > 0 ? `${ymd}_m${mIdx}` : ymd;
    };

    if (targetState.dayLogs && typeof targetState.dayLogs === 'object') {
      const nextLogs = {};
      Object.entries(targetState.dayLogs).forEach(([k, val]) => {
        const nk = mapLegacyKey(k);
        if (!nextLogs[nk]) nextLogs[nk] = val;
        else if (isYmdString(k.split('_')[0])) nextLogs[nk] = val; // предпочитаем уже-датный ключ
      });
      targetState.dayLogs = nextLogs;
    }

    if (targetState.dayExtras && typeof targetState.dayExtras === 'object') {
      const nextExtras = {};
      Object.entries(targetState.dayExtras).forEach(([k, val]) => {
        if (!Array.isArray(val)) return;
        const nk = mapLegacyKey(k);
        if (!nextExtras[nk]) nextExtras[nk] = val;
        else if (isYmdString(k.split('_')[0])) nextExtras[nk] = val;
      });
      targetState.dayExtras = nextExtras;
    }

    if (targetState.waterLogs && typeof targetState.waterLogs === 'object') {
      const nextWater = {};
      Object.entries(targetState.waterLogs).forEach(([k, val]) => {
        const m = /^(\d+)$/.exec(String(k));
        const nk = m ? (plan ? getDayDateInfo(Number(m[1]), plan).ymd : addDaysYmd(getTodayYmd(), Number(m[1]))) : k;
        if (nextWater[nk] == null || isYmdString(k)) nextWater[nk] = val;
      });
      targetState.waterLogs = nextWater;
    }

    return targetState;
  }

  function findTodayPlanIndex(plan) {
    if (!plan?.days?.length) return 0;
    for (let i = 0; i < plan.days.length; i++) {
      if (getDayDateInfo(i, plan).isToday) return i;
    }
    return 0;
  }

  function getCurrentMealSlotByTime() {
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    if (mins < 11 * 60 + 30) return 'breakfast';
    if (mins < 16 * 60 + 30) return 'lunch';
    return 'dinner';
  }

  function launchMiniConfetti() {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const canvas = document.createElement('canvas');
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;';
      document.body.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      if (!ctx) { canvas.remove(); return; }
      const colors = ['#168A56', '#22C55E', '#6EE7B7', '#F59E0B', '#34D399'];
      const cx = canvas.width * 0.5;
      const cy = canvas.height * 0.38;
      const parts = Array.from({ length: 34 }, (_, i) => {
        const ang = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.3;
        const spd = 4 + Math.random() * 6.5;
        return {
          x: cx, y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 3.2,
          size: 5 + Math.random() * 5,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.25,
          color: colors[i % colors.length],
          alpha: 1,
        };
      });
      const start = performance.now();
      const tick = (t) => {
        const dt = t - start;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        parts.forEach(p => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.24;
          p.rot += p.vrot;
          p.alpha = Math.max(0, 1 - dt / 900);
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
          ctx.restore();
        });
        if (dt < 920) requestAnimationFrame(tick);
        else canvas.remove();
      };
      requestAnimationFrame(tick);
    } catch (_) {}
  }

  const MINI_CAL_SVG = `<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="12" height="11" rx="2"/><path d="M5 1.5v3M11 1.5v3M2 6.5h12"/><circle cx="5.5" cy="9.5" r="0.8" fill="currentColor" stroke="none"/><circle cx="8" cy="9.5" r="0.8" fill="currentColor" stroke="none"/><circle cx="10.5" cy="9.5" r="0.8" fill="currentColor" stroke="none"/></svg>`;
  const SHOP_CART_SVG = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4h2.6l2.1 10.2a1.8 1.8 0 0 0 1.76 1.44h8.68a1.8 1.8 0 0 0 1.75-1.38L21 7.2H5.8"/><circle cx="9.2" cy="19.6" r="1.7" fill="currentColor" stroke="none"/><circle cx="17.6" cy="19.6" r="1.7" fill="currentColor" stroke="none"/></svg>`;

  const ensureDiaryStripRange = (activeYmd) => {
    const padBefore = 14;
    const padAfter = 21;
    if (!state._diaryStripRange || !isYmdString(state._diaryStripRange.startYmd) || !isYmdString(state._diaryStripRange.endYmd)) {
      state._diaryStripRange = {
        startYmd: addDaysYmd(activeYmd, -padBefore),
        endYmd: addDaysYmd(activeYmd, padAfter),
      };
      return state._diaryStripRange;
    }
    const { startYmd, endYmd } = state._diaryStripRange;
    if (diffDaysYmd(startYmd, activeYmd) < 7) {
      state._diaryStripRange.startYmd = addDaysYmd(activeYmd, -padBefore);
    }
    if (diffDaysYmd(activeYmd, endYmd) < 7) {
      state._diaryStripRange.endYmd = addDaysYmd(activeYmd, padAfter);
    }
    return state._diaryStripRange;
  };

  const renderSingleDiaryDatePill = (ymd, plan, summary, activeYmd, relMult, mIdx, mode = 'menu') => {
    const meta = getDateMeta(ymd);
    const planIdx = findPlanDayIndexByYmd(plan, ymd);
    const hasPlan = planIdx >= 0 && Boolean(summary?.daySummaries?.[planIdx]);
    const periodDays = Math.max(1, Math.min(60, Math.round(Number(summary?.periodDays || state.profile.periodDays) || 7)));
    const shopDayIdx = plan?.days && periodDays <= plan.days.length ? (periodDays - 1) : -1;
    const isShopDay = hasPlan && planIdx === shopDayIdx;

    const dKey = mIdx > 0 ? `${ymd}_m${mIdx}` : ymd;
    const extras = (state.dayExtras && state.dayExtras[dKey]) || [];
    const loggedExtrasKcal = extras.reduce((s, ex) => s + Math.round(Number(ex.kcal) || 0), 0);

    let metaHtml;
    let hasLogged = loggedExtrasKcal > 0;
    if (mode === 'diary') {
      const rawDay = hasPlan ? plan.days[planIdx] : null;
      const scaledPillDay = !rawDay ? null : (relMult === 1 ? rawDay : {
        ...rawDay,
        meals: Object.fromEntries(
          Object.entries(rawDay.meals).map(([k, v]) => [k, { ...v, calScale: (v.calScale || 1) * relMult }])
        ),
      });
      const pillFact = window.RationEngine.calcDayFact(scaledPillDay, dKey, plan?.targets || { kcal: 2000, p: 100, f: 70, c: 200 }, {
        customRecipes: state.customRecipes,
        recipeEdits: state.recipeEdits,
        dayLogs: state.dayLogs,
        dayExtras: state.dayExtras,
      });
      const eatenKcal = Math.round(pillFact.eaten.kcal || 0);
      if (eatenKcal > 0) hasLogged = true;
      if (eatenKcal > 0 || hasPlan) {
        metaHtml = `<strong>${eatenKcal}</strong> ккал`;
      } else {
        metaHtml = `<strong class="day-pill-empty-dash">—</strong> пусто`;
      }
    } else if (hasPlan) {
      metaHtml = `<strong>${Math.round(summary.daySummaries[planIdx].dKcal * relMult)}</strong> ккал`;
    } else if (loggedExtrasKcal > 0) {
      metaHtml = `<strong>${loggedExtrasKcal}</strong> ккал`;
    } else {
      metaHtml = `<strong class="day-pill-empty-dash">—</strong> пусто`;
    }

    return `
      <button class="day-pill day-card ${ymd === activeYmd ? 'active is-active' : ''} ${meta.isToday ? 'is-today' : ''} ${hasPlan ? 'has-plan' : 'is-unplanned'} ${hasLogged ? 'has-logged' : ''}" data-diary-ymd="${ymd}" aria-label="${meta.dayName}, ${meta.dateStr}${hasPlan ? '' : ', меню не рассчитывалось'}" title="${hasPlan ? (isShopDay ? 'День закупки на следующий цикл' : meta.dayName) : 'Меню не рассчитывалось — можно добавлять свою еду'}">
        ${isShopDay ? `<span class="shop-badge day-pill-shop-badge" aria-hidden="true">${SHOP_CART_SVG}</span>` : ''}
        <span class="day-dow">${meta.dayShort}</span>
        <span class="day-num tabular">${meta.dayNum}</span>
        <span class="day-date">${meta.isToday ? 'сегодня' : meta.monthShort}</span>
        <span class="day-kcal tabular">${metaHtml}</span>
      </button>
    `;
  };

  const renderDiaryDatePills = (plan, summary, activeYmd, relMult, mIdx, mode = 'menu') => {
    const range = ensureDiaryStripRange(activeYmd);
    const total = Math.max(1, diffDaysYmd(range.startYmd, range.endYmd) + 1);
    const pills = [];
    for (let i = 0; i < total; i++) {
      const ymd = addDaysYmd(range.startYmd, i);
      pills.push(renderSingleDiaryDatePill(ymd, plan, summary, activeYmd, relMult, mIdx, mode));
    }
    return `
      <div class="day-pills day-strip is-diary-strip" data-diary-strip="1">
        ${pills.join('')}
      </div>
    `;
  };

  const renderDayPills = (plan, summary, dayIdx, relMult) => {
    const periodDays = Math.max(1, Math.min(60, Math.round(Number(summary?.periodDays || state.profile.periodDays) || 7)));
    const shopDayIdx = periodDays <= plan.days.length ? (periodDays - 1) : -1;
    return `
      <div class="day-pills day-strip">
        ${plan.days.map((d, idx) => {
          const info = getDayDateInfo(idx, plan);
          const isShopDay = idx === shopDayIdx;
          return `
            <button class="day-pill day-card ${idx === dayIdx ? 'active is-active' : ''} ${info.isToday ? 'is-today' : ''}" data-day="${idx}" aria-label="${d.dayName}, ${info.dateStr}${isShopDay ? ', день закупки на следующий цикл' : ''}" title="${isShopDay ? 'День закупки на следующий цикл' : ''}">
              ${isShopDay ? `<span class="shop-badge day-pill-shop-badge" aria-hidden="true">${SHOP_CART_SVG}</span>` : ''}
              <span class="day-dow">${d.dayShort}</span>
              <span class="day-num tabular">${info.dayNum}</span>
              <span class="day-date">${info.isToday ? 'сегодня' : info.monthShort}</span>
              <span class="day-kcal tabular"><strong>${Math.round(summary.daySummaries[idx].dKcal * relMult)}</strong> ккал</span>
            </button>
          `;
        }).join('')}
      </div>
    `;
  };

  const defaultState = {
    view: 'wizard',
    step: 1,
    activeTab: 'menu',
    activeDay: 0,
    activeDiaryDate: '',
    defrostDismissedDate: '',
    weekNumber: 1,
    usePromos: false,
    reminderHour: 8,
    reminders: {
      tgEnabled: false,
      pushEnabled: false,
      pushId: '',
      pushSecret: '',
      morningEnabled: true,
      morningTime: '08:00',
      defrostEnabled: true,
      defrostTime: '20:30',
      sundayPrepEnabled: true,
      sundayPrepTime: '11:00',
      includeFrozenVeg: false,
      lastSyncedAt: 0,
    },
    fridgeSearch: '',
    isSharedView: false,
    geoLoading: false,
    showAllStores: false,
    cityCandidates: [],
    activeMemberIdx: 0,
    activeDiaryMember: 0,
    advFiltersOpen: false,
    location: {
      city: '',
      source: '',
      availability: null, // null = не фильтруем, object = { storeId: { available, distance, reason } }
    },
    profile: {
      country: 'ru', // 'ru' | 'rs'
      storeId: 'pyaterochka',
      adults: 1,
      hasKids: false,
      kidsCount: 1,
      myMeals: { breakfast: true, lunch: true, dinner: true, snack: false },
      familyMeals: { breakfast: false, lunch: true, dinner: true, snack: false },
      periodDays: 7,
      weeklyBudget: 6000,
      macroMode: 'auto', // 'auto' | 'custom'
      customP: 140,
      customF: 65,
      customC: 190,
      gender: 'male',
      goal: 'maintain',
      age: 28,
      weight: 76,
      height: 178,
      activity: 1.375,
      members: [], // индивидуальные профили при adults > 1
      diet: 'omnivore',
      tastePrefs: {}, // { [catId]: 'like' | 'dislike' }
      swipes: {},
      swipeHistory: [],
      allergies: [],
      dislikes: [],
      customStops: [],
      appliances: ['stove', 'oven', 'microwave'],
      maxCookTime: 35,
      batchCooking: true,
      priceCalcMode: 'packs', // 'packs' | 'grams'
      fridgeIds: [],
      carryoverStock: {}, // { ingredientId: remainingQty } с прошлой недели
      fridgeFreshness: {}, // { ingredientId: 'urgent' | 'soon' | 'fresh' }
    },
    plan: null,
    customRecipes: [],
    ownedIngredients: {},
    recipeEdits: {}, // { [recipeId]: { [ingIdx]: { id, qty } } }
    dayLogs: {},     // { [dayIdx]: { [mealKey]: { eaten: true, mult: 1 } } }
    dayExtras: {},   // { [dayIdx]: [{ uid, name, emoji, qty, unit, kcal, p, f, c }] }
    customFoods: [], // сохранённые пользователем продукты для добора
    recentFoods: [], // частые и недавние продукты (дедуплицированы, для дневника и рецептов)
    foodHistory: {}, // { [YYYY-MM-DD]: { kcal, p, f, c, targetKcal, water, items: [...] } }
  };

  const tg = window.Telegram?.WebApp || null;
  const isTelegramEnv = Boolean(tg && (tg.initData || (tg.platform && tg.platform !== 'unknown')));

  let pendingShareToast = '';
  let state = loadState();
  checkIncomingShareLink();
  if (state.view === 'dashboard' && state.plan?.days?.length) {
    state.activeDay = findTodayPlanIndex(state.plan);
  }
  state.activeDiaryDate = getTodayYmd();

  function applyTheme() {
    const mode = state.themeMode || 'auto';
    let isDark = false;
    if (mode === 'dark') isDark = true;
    else if (mode === 'light') isDark = false;
    else {
      if (isTelegramEnv && tg?.colorScheme) isDark = tg.colorScheme === 'dark';
      else isDark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    document.documentElement.classList.toggle('theme-dark', isDark);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    document.getElementById('btn-header-theme-toggle')?.setAttribute('aria-checked', String(isDark));
    const bgHex = isDark ? '#111613' : '#FAF8F4';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', bgHex);
    if (isTelegramEnv && tg) {
      try {
        tg.setHeaderColor?.(bgHex);
        tg.setBackgroundColor?.(bgHex);
        tg.setBottomBarColor?.(bgHex);
      } catch (_) {}
    }
  }

  applyTheme();

  let modalCloseTimer = null;

  function isModalOpen() {
    const modal = document.getElementById('recipe-modal');
    return Boolean(modal && !modal.classList.contains('hidden') && !modal.classList.contains('is-closing'));
  }

  function openRecipeModalShell() {
    const modal = document.getElementById('recipe-modal');
    if (!modal) return;
    if (modalCloseTimer) {
      clearTimeout(modalCloseTimer);
      modalCloseTimer = null;
    }
    const wasOpen = !modal.classList.contains('hidden') && !modal.classList.contains('is-closing');
    modal.classList.remove('is-closing', 'is-swipe-closing');
    const sheet = modal.querySelector('.modal-sheet');
    if (sheet) {
      sheet.style.removeProperty('transform');
      sheet.style.removeProperty('transition');
    }
    modal.style.removeProperty('opacity');
    modal.style.removeProperty('transition');
    if (wasOpen) {
      modal.classList.add('is-steady');
    } else {
      modal.classList.remove('is-steady');
      modal.classList.remove('hidden');
    }
    document.body.classList.add('modal-open');
    syncTgBackButton();
  }

  let activeBarcodeStop = null;
  let zxingPromise = null;
  let detailedStepsLoaded = false;
  let detailedStepsPromise = null;

  function loadDetailedRecipeSteps() {
    if (detailedStepsLoaded) return Promise.resolve(true);
    if (detailedStepsPromise) return detailedStepsPromise;
    const isNestedData = Boolean(document.querySelector('script[src*="data/stores.js"]'));
    const src = isNestedData ? 'data/recipes_steps_detailed.js' : 'recipes_steps_detailed.js';
    detailedStepsPromise = new Promise(resolve => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => { detailedStepsLoaded = true; resolve(true); };
      s.onerror = () => { detailedStepsPromise = null; resolve(false); };
      document.head.appendChild(s);
    });
    return detailedStepsPromise;
  }

  function loadZxingLib() {
    if (window.ZXing) return Promise.resolve(window.ZXing);
    if (zxingPromise) return zxingPromise;
    zxingPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
      s.async = true;
      s.onload = () => (window.ZXing ? resolve(window.ZXing) : reject(new Error('zxing_missing')));
      s.onerror = () => { zxingPromise = null; reject(new Error('zxing_load_failed')); };
      document.head.appendChild(s);
    });
    return zxingPromise;
  }

  async function decodeBarcodeFromFile(file) {
    const imgUrl = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = imgUrl;
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });

      if ('BarcodeDetector' in window) {
        try {
          const detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] });
          const found = await detector.detect(img);
          const raw = found?.[0]?.rawValue || '';
          const digits = raw.replace(/\D/g, '');
          if (/^\d{8,14}$/.test(digits)) return digits;
        } catch (_) {}
      }

      const ZXing = await loadZxingLib();
      const hints = new Map();
      if (ZXing.DecodeHintType && ZXing.BarcodeFormat) {
        hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [
          ZXing.BarcodeFormat.EAN_13,
          ZXing.BarcodeFormat.EAN_8,
          ZXing.BarcodeFormat.UPC_A,
          ZXing.BarcodeFormat.UPC_E,
          ZXing.BarcodeFormat.CODE_128,
        ]);
        hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
      }
      const reader = new ZXing.BrowserMultiFormatReader(hints);
      const res = await reader.decodeFromImageElement(img);
      const digits = String(res?.getText?.() || '').replace(/\D/g, '');
      return /^\d{8,14}$/.test(digits) ? digits : '';
    } finally {
      URL.revokeObjectURL(imgUrl);
    }
  }

  let activeCookWakeLock = null;
  let activeCookTimer = null; // { intervalId, totalSec, remSec, paused, label }

  function stopCookModeResources() {
    if (activeCookTimer?.intervalId) {
      clearInterval(activeCookTimer.intervalId);
    }
    activeCookTimer = null;
    if (activeCookWakeLock) {
      try { activeCookWakeLock.release?.(); } catch (_) {}
      activeCookWakeLock = null;
    }
  }

  function linkifyStepTimers(rawText) {
    const escaped = escapeHtml(rawText);
    return escaped.replace(/(\d{1,3})(?:\s*[–\-]\s*(\d{1,3}))?\s*(мин(?:ут[уыа]?)?|час(?:а|ов)?)/gi, (full, n1, n2, unit) => {
      const val = Number(n2 || n1);
      if (!Number.isFinite(val) || val <= 0 || val > 240) return full;
      const isHour = /^час/i.test(unit);
      const sec = isHour ? val * 3600 : val * 60;
      const lbl = `${n1}${n2 ? `–${n2}` : ''} ${isHour ? 'ч' : 'мин'}`;
      return `<button type="button" class="cook-timer-chip" data-cook-timer-sec="${sec}" data-cook-timer-label="${lbl}" title="Запустить таймер">⏱ ${full}</button>`;
    });
  }

  function formatTimerMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function bindCookModeControls(scopeEl) {
    if (!scopeEl) return;
    const renderTimerBar = () => {
      let bar = scopeEl.querySelector('.cook-active-timer-bar');
      if (!activeCookTimer) {
        if (bar) bar.remove();
        return;
      }
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'cook-active-timer-bar';
        const hint = scopeEl.querySelector('.recipe-cook-hint');
        if (hint) hint.after(bar);
        else scopeEl.prepend(bar);
      }
      bar.classList.toggle('is-paused', Boolean(activeCookTimer.paused));
      bar.innerHTML = `
        <div class="cook-active-timer-left">
          ${uiIcon('clock')}
          <div>
            <div class="cook-active-timer-time tabular">${formatTimerMMSS(activeCookTimer.remSec)}</div>
            <div style="font-size:11px; color:var(--ink-muted); font-weight:700;">${escapeHtml(activeCookTimer.label || 'Таймер готовки')}</div>
          </div>
        </div>
        <div class="cook-active-timer-actions">
          <button type="button" class="btn-secondary" data-timer-toggle style="min-height:32px; padding:4px 10px; font-size:12px;">${activeCookTimer.paused ? '▶' : '⏸'}</button>
          <button type="button" class="btn-secondary" data-timer-stop style="min-height:32px; padding:4px 10px; font-size:12px; color:#DC2626;">✕</button>
        </div>
      `;
      bar.querySelector('[data-timer-toggle]')?.addEventListener('click', () => {
        if (!activeCookTimer) return;
        activeCookTimer.paused = !activeCookTimer.paused;
        triggerHaptic('selection');
        renderTimerBar();
      });
      bar.querySelector('[data-timer-stop]')?.addEventListener('click', () => {
        if (activeCookTimer?.intervalId) clearInterval(activeCookTimer.intervalId);
        activeCookTimer = null;
        renderTimerBar();
      });
    };

    scopeEl.querySelectorAll('[data-cook-timer-sec]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sec = Number(btn.dataset.cookTimerSec) || 60;
        const label = btn.dataset.cookTimerLabel || `${Math.round(sec / 60)} мин`;
        if (activeCookTimer?.intervalId) clearInterval(activeCookTimer.intervalId);
        activeCookTimer = {
          totalSec: sec,
          remSec: sec,
          paused: false,
          label: `Таймер: ${label}`,
          intervalId: setInterval(() => {
            if (!activeCookTimer || activeCookTimer.paused) return;
            activeCookTimer.remSec -= 1;
            if (activeCookTimer.remSec <= 0) {
              clearInterval(activeCookTimer.intervalId);
              const doneLabel = activeCookTimer.label;
              activeCookTimer = null;
              triggerHaptic('success');
              showToast(`⏰ Готово! ${doneLabel}`);
            }
            renderTimerBar();
          }, 1000),
        };
        triggerHaptic('light');
        showToast(`Таймер запущен на ${label}`);
        renderTimerBar();
      });
    });

    const wlBtn = scopeEl.querySelector('[data-cook-wakelock]');
    if (wlBtn) {
      wlBtn.classList.toggle('active', Boolean(activeCookWakeLock));
      wlBtn.addEventListener('click', async () => {
        if (!('wakeLock' in navigator)) {
          showToast('Твой браузер не поддерживает удержание экрана.');
          return;
        }
        if (activeCookWakeLock) {
          try { await activeCookWakeLock.release(); } catch (_) {}
          activeCookWakeLock = null;
          wlBtn.classList.remove('active');
          showToast('Автоблокировка экрана снова включена.');
        } else {
          try {
            activeCookWakeLock = await navigator.wakeLock.request('screen');
            activeCookWakeLock.addEventListener?.('release', () => {
              activeCookWakeLock = null;
              wlBtn.classList.remove('active');
            });
            wlBtn.classList.add('active');
            triggerHaptic('light');
            showToast('☀️ Экран не погаснет, пока открыт рецепт.');
          } catch (_) {
            showToast('Не удалось удержать экран включённым.');
          }
        }
      });
    }

    if (activeCookTimer) renderTimerBar();
  }

  let liveCartPollTimer = null;

  function stopLiveCartPolling() {
    if (liveCartPollTimer) {
      clearInterval(liveCartPollTimer);
      liveCartPollTimer = null;
    }
  }

  function closeRecipeModal(viaSwipe = false) {
    stopCookModeResources();
    stopLiveCartPolling();
    if (typeof activeBarcodeStop === 'function') {
      try { activeBarcodeStop(); } catch (_) {}
      activeBarcodeStop = null;
    }
    const modal = document.getElementById('recipe-modal');
    if (!modal || modal.classList.contains('hidden') || modal.classList.contains('is-closing')) {
      return false;
    }
    if (modalCloseTimer) {
      clearTimeout(modalCloseTimer);
      modalCloseTimer = null;
    }
    const finishClose = () => {
      modalCloseTimer = null;
      modal.classList.add('hidden');
      modal.classList.remove('is-closing', 'is-swipe-closing', 'is-steady', 'kb-open', 'is-compact-sheet');
      modal.style.removeProperty('--modal-vv-height');
      modal.style.removeProperty('--modal-vv-top');
      modal.style.removeProperty('--modal-kb-offset');
      modal.style.removeProperty('opacity');
      modal.style.removeProperty('transition');
      const sheet = modal.querySelector('.modal-sheet');
      if (sheet) {
        sheet.style.removeProperty('transform');
        sheet.style.removeProperty('transition');
      }
      document.body.classList.remove('modal-open');
      syncTgBackButton();
    };

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      finishClose();
      return true;
    }

    modal.classList.remove('is-steady');
    modal.classList.add('is-closing');
    if (viaSwipe) modal.classList.add('is-swipe-closing');
    syncTgBackButton();
    modalCloseTimer = setTimeout(finishClose, 210);
    return true;
  }

  function syncTgBackButton() {
    if (!isTelegramEnv || !tg?.BackButton) return;
    try {
      const shouldShow =
        isModalOpen() ||
        Boolean(state.storeMode) ||
        (state.view === 'dashboard' && state.activeTab === 'settings') ||
        (state.view === 'wizard' && state.step > 1);
      if (shouldShow) tg.BackButton.show();
      else tg.BackButton.hide();
    } catch (_) {}
  }

  function syncTgSafeAreas() {
    if (!isTelegramEnv || !tg) return;
    try {
      const rootStyle = document.documentElement.style;
      if (tg.viewportStableHeight) {
        rootStyle.setProperty('--tg-viewport-stable-height', `${tg.viewportStableHeight}px`);
      }
      const sa = tg.safeAreaInset || {};
      const csa = tg.contentSafeAreaInset || {};
      rootStyle.setProperty('--tg-safe-area-inset-top', `${sa.top || 0}px`);
      rootStyle.setProperty('--tg-safe-area-inset-bottom', `${sa.bottom || 0}px`);
      rootStyle.setProperty('--tg-content-safe-area-inset-top', `${csa.top || 0}px`);
      rootStyle.setProperty('--tg-content-safe-area-inset-bottom', `${csa.bottom || 0}px`);
    } catch (_) {}
  }

  function scrollModalInputIntoView(target) {
    const modal = document.getElementById('recipe-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    const el = target || document.activeElement;
    if (!el || !['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || !modal.contains(el)) return;
    const isCompact = modal.classList.contains('is-compact-sheet');
    const scroller = (isCompact && document.getElementById('modal-body')) || modal.querySelector('.modal-sheet');
    if (!scroller) return;
    const vv = window.visualViewport;
    const vvBottom = vv ? (vv.offsetTop + vv.height) : window.innerHeight;
    const scrollerRect = scroller.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const headerStd = document.getElementById('modal-header-std');
    const headerH = (!isCompact && headerStd && !headerStd.classList.contains('hidden')) ? headerStd.getBoundingClientRect().height : 0;
    const safeTop = scrollerRect.top + headerH + 14;
    const safeBottom = Math.min(scrollerRect.bottom, vvBottom) - 20;
    if (elRect.top < safeTop || elRect.bottom > safeBottom) {
      const visibleH = Math.max(120, safeBottom - safeTop);
      const desiredTop = safeTop + visibleH * 0.25;
      const delta = elRect.top - desiredTop;
      scroller.scrollTo({
        top: Math.max(0, scroller.scrollTop + delta),
        left: 0,
        behavior: 'smooth',
      });
    }
  }

  function syncModalKeyboardViewport() {
    const modal = document.getElementById('recipe-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    const vv = window.visualViewport;
    if (!vv) return;
    const vvHeight = Math.round(vv.height);
    const vvTop = Math.max(0, Math.round(vv.offsetTop || 0));
    const layoutH = window.innerHeight || vvHeight;
    const baseH = Math.max(Number(tg?.viewportStableHeight) || 0, layoutH, vvHeight);
    const kbOffset = Math.max(0, Math.round(layoutH - (vvHeight + vvTop)));
    const kbOpen = (baseH - vvHeight) > 120 || kbOffset > 120;
    if (vvHeight > 120) {
      modal.style.setProperty('--modal-vv-height', `${vvHeight}px`);
      modal.style.setProperty('--modal-vv-top', `${vvTop}px`);
    }
    modal.style.setProperty('--modal-kb-offset', `${kbOpen ? Math.max(kbOffset, baseH - vvHeight) : 0}px`);
    modal.classList.toggle('kb-open', kbOpen);
    if (kbOpen) {
      if (window.scrollX !== 0 || window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
      requestAnimationFrame(() => scrollModalInputIntoView());
    }
  }

  if (typeof window !== 'undefined') {
    const modalRoot = document.getElementById('recipe-modal');
    if (modalRoot && typeof MutationObserver !== 'undefined') {
      new MutationObserver(() => {
        document.body.classList.toggle('modal-open', !modalRoot.classList.contains('hidden'));
      }).observe(modalRoot, { attributes: true, attributeFilter: ['class'] });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isModalOpen()) {
        e.preventDefault();
        closeRecipeModal();
      }
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncModalKeyboardViewport);
      window.visualViewport.addEventListener('scroll', syncModalKeyboardViewport);
    }
    document.getElementById('recipe-modal')?.addEventListener('focusin', (e) => {
      const target = e.target;
      if (!target || !['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      setTimeout(() => {
        syncModalKeyboardViewport();
        if (window.scrollX !== 0 || window.scrollY !== 0) {
          window.scrollTo(0, 0);
        }
        scrollModalInputIntoView(target);
      }, 120);
      setTimeout(() => {
        syncModalKeyboardViewport();
        scrollModalInputIntoView(target);
      }, 340);
    });
  }

  if (isTelegramEnv && tg) {
    try {
      document.documentElement.classList.add('is-tg-app');
      document.body.classList.add('is-tg-app');
      tg.ready();
      tg.expand();
      tg.setHeaderColor?.('#FAF8F4');
      tg.setBackgroundColor?.('#FAF8F4');
      tg.setBottomBarColor?.('#FAF8F4');
      tg.disableVerticalSwipes?.();
      syncTgSafeAreas();

      tg.onEvent?.('viewportChanged', syncTgSafeAreas);
      tg.onEvent?.('themeChanged', () => applyTheme());
      tg.onEvent?.('safeAreaChanged', syncTgSafeAreas);
      tg.onEvent?.('contentSafeAreaChanged', syncTgSafeAreas);

      if (tg.BackButton) {
        tg.BackButton.onClick(() => {
          if (closeRecipeModal()) {
            haptic('light');
            return;
          }
          if (state.storeMode) {
            state.storeMode = false;
            state.storeSubOpenId = null;
            haptic('light');
            render();
            return;
          }
          if (state.view === 'dashboard' && state.activeTab === 'settings') {
            state.activeTab = state._prevNonSettingsTab || 'menu';
            state._animateCards = true;
            haptic('light');
            render();
            return;
          }
          if (state.view === 'wizard' && state.step > 1) {
            state.step -= 1;
            haptic('light');
            render();
          }
        });
      }

      // Автоматически отслеживаем открытие/закрытие модалки рецептов для tg.BackButton
      const modalEl = document.getElementById('recipe-modal');
      if (modalEl && typeof MutationObserver !== 'undefined') {
        new MutationObserver(() => syncTgBackButton()).observe(modalEl, {
          attributes: true,
          attributeFilter: ['class'],
        });
      }
    } catch (_) {}
  }

  function haptic(style = 'light') {
    try {
      if (!tg?.HapticFeedback) return;
      if (style === 'selection') {
        tg.HapticFeedback.selectionChanged?.();
      } else if (style === 'success' || style === 'warning' || style === 'error') {
        tg.HapticFeedback.notificationOccurred?.(style);
      } else {
        tg.HapticFeedback.impactOccurred?.(style);
      }
    } catch (_) {}
  }

  // ===== Telegram CloudStorage синхронизация (с чанкингом по 3500 символов) =====
  const TG_CLOUD_PREFIX = 'sb_v3_';
  const TG_CLOUD_CHUNK_SIZE = 3500;
  let cloudSaveTimer = null;
  let cloudHydrated = false;

  function canUseTgCloud() {
    return Boolean(isTelegramEnv && tg?.CloudStorage && (!tg.isVersionAtLeast || tg.isVersionAtLeast('6.9')));
  }

  function buildCloudPayload() {
    const rawDayLogs = state.dayLogs || {};
    const rawDayExtras = state.dayExtras || {};
    const rawWaterLogs = state.waterLogs || {};
    const dayLogKeys = Object.keys(rawDayLogs).sort().slice(-30);
    const trimmedDayLogs = {};
    for (const k of dayLogKeys) trimmedDayLogs[k] = rawDayLogs[k];
    const dayExtraKeys = Object.keys(rawDayExtras).sort().slice(-30);
    const trimmedDayExtras = {};
    for (const k of dayExtraKeys) trimmedDayExtras[k] = rawDayExtras[k];
    const waterKeys = Object.keys(rawWaterLogs).sort().slice(-30);
    const trimmedWaterLogs = {};
    for (const k of waterKeys) trimmedWaterLogs[k] = rawWaterLogs[k];
    return {
      updatedAt: state._updatedAt || Date.now(),
      view: state.view,
      activeTab: state.activeTab,
      weekNumber: state.weekNumber,
      usePromos: state.usePromos,
      reminderHour: state.reminderHour,
      reminders: state.reminders,
      profile: state.profile,
      plan: state.plan,
      customRecipes: state.customRecipes || [],
      ownedIngredients: state.ownedIngredients || {},
      recipeEdits: state.recipeEdits || {},
      dayLogs: trimmedDayLogs,
      dayExtras: trimmedDayExtras,
      waterLogs: trimmedWaterLogs,
      customFoods: (state.customFoods || []).slice(0, 60),
      recentFoods: (state.recentFoods || []).slice(0, 40),
    };
  }

  let _lastCloudChunkCount = 0;

  function scheduleCloudSync() {
    if (!canUseTgCloud() || state.isSharedView) return;
    clearTimeout(cloudSaveTimer);
    cloudSaveTimer = setTimeout(() => {
      try {
        const json = JSON.stringify(buildCloudPayload());
        const chunks = [];
        for (let i = 0; i < json.length; i += TG_CLOUD_CHUNK_SIZE) {
          chunks.push(json.slice(i, i + TG_CLOUD_CHUNK_SIZE));
        }
        if (chunks.length > 25) return; // защита от переполнения
        const meta = JSON.stringify({ n: chunks.length, ts: state._updatedAt || Date.now() });
        let remaining = chunks.length;
        let failed = false;
        const onChunkDone = (err) => {
          if (err) {
            failed = true;
            return;
          }
          remaining -= 1;
          if (remaining === 0 && !failed) {
            // Записываем meta только ПОСЛЕ успешного сохранения всех чанков (атомарный коммит)
            tg.CloudStorage.setItem(`${TG_CLOUD_PREFIX}meta`, meta, () => {});
            if (_lastCloudChunkCount > chunks.length) {
              const staleKeys = [];
              for (let k = chunks.length; k < _lastCloudChunkCount; k++) {
                staleKeys.push(`${TG_CLOUD_PREFIX}c_${k}`);
              }
              if (staleKeys.length && tg.CloudStorage.removeItems) {
                tg.CloudStorage.removeItems(staleKeys, () => {});
              }
            }
            _lastCloudChunkCount = chunks.length;
          }
        };
        chunks.forEach((chunk, idx) => {
          tg.CloudStorage.setItem(`${TG_CLOUD_PREFIX}c_${idx}`, chunk, onChunkDone);
        });
      } catch (_) {}
    }, 1200);
  }

  function hydrateFromTgCloud() {
    if (!canUseTgCloud() || state.isSharedView || cloudHydrated) return;
    cloudHydrated = true;
    try {
      tg.CloudStorage.getItem(`${TG_CLOUD_PREFIX}meta`, (err, metaStr) => {
        if (err || !metaStr) return;
        let meta = null;
        try { meta = JSON.parse(metaStr); } catch (_) { return; }
        if (!meta || !meta.n || meta.n < 1 || meta.n > 25) return;

        const localTs = Number(state._updatedAt) || 0;
        const cloudTs = Number(meta.ts) || 0;
        // Подгружаем из облака, если локально ещё нет плана или облако свежее
        if (state.plan && localTs >= cloudTs) return;

        const keys = Array.from({ length: meta.n }, (_, i) => `${TG_CLOUD_PREFIX}c_${i}`);
        tg.CloudStorage.getItems(keys, (err2, items) => {
          if (err2 || !items) return;
          let full = '';
          for (const k of keys) {
            if (typeof items[k] !== 'string') return;
            full += items[k];
          }
          try {
            const parsed = JSON.parse(full);
            if (!parsed || !parsed.profile) return;
            const migratedHour = Number.isFinite(Number(parsed.reminderHour))
              ? `${String(Math.max(0, Math.min(23, Number(parsed.reminderHour)))).padStart(2, '0')}:00`
              : '08:00';
            state = migrateDiaryKeysToDates({
              ...structuredClone(defaultState),
              ...state,
              ...parsed,
              reminders: {
                ...structuredClone(defaultState.reminders),
                ...(parsed.reminders || (parsed.reminderHour ? { morningTime: migratedHour } : {})),
              },
              profile: { ...structuredClone(defaultState.profile), ...(parsed.profile || {}) },
              _updatedAt: cloudTs || Date.now(),
            });
            state.activeDiaryDate = getTodayYmd();
            if (state.plan?.days?.length) {
              state.activeDay = findTodayPlanIndex(state.plan);
            }
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
            render();
            requestAnimationFrame(() => scrollDayPillCenter(false));
            setTimeout(() => maybeShowDailyDefrostNotice(), 320);
            if (state.plan) showToast('☁️ План синхронизирован из Telegram');
          } catch (_) {}
        });
      });
    } catch (_) {}
  }

  function sanitizeMacroPer100(val) {
    let n = Number(val) || 0;
    if (n <= 0) return 0;
    while (n > 100) n = n / 10;
    return Number(n.toFixed(1));
  }

  function normalizeLoadedState(parsed) {
    const migratedHour = Number.isFinite(Number(parsed.reminderHour))
      ? `${String(Math.max(0, Math.min(23, Number(parsed.reminderHour)))).padStart(2, '0')}:00`
      : '08:00';
    const loaded = {
      ...structuredClone(defaultState),
      ...parsed,
      reminders: {
        ...structuredClone(defaultState.reminders),
        ...(parsed.reminders || (parsed.reminderHour ? { morningTime: migratedHour } : {})),
      },
      profile: { ...structuredClone(defaultState.profile), ...(parsed.profile || {}) },
    };
    if (!loaded.plan && loaded.view === 'wizard') loaded.step = 1;

    const healFood = (it) => {
      if (!it || it.unit === 'шт') return it;
      if (it.p > 100 || it.f > 100 || it.c > 100) {
        it.p = sanitizeMacroPer100(it.p);
        it.f = sanitizeMacroPer100(it.f);
        it.c = sanitizeMacroPer100(it.c);
      }
      return it;
    };
    if (Array.isArray(loaded.customFoods)) loaded.customFoods = loaded.customFoods.map(healFood);
    if (Array.isArray(loaded.recentFoods)) loaded.recentFoods = loaded.recentFoods.map(healFood);
    if (loaded.dayExtras && typeof loaded.dayExtras === 'object') {
      Object.values(loaded.dayExtras).forEach(arr => {
        if (!Array.isArray(arr)) return;
        arr.forEach(ex => {
          if (!ex || ex.unit === 'шт') return;
          const qty = Number(ex.qty) || 0;
          if (ex.per100 && (ex.per100.p > 100 || ex.per100.f > 100 || ex.per100.c > 100)) {
            ex.per100.p = sanitizeMacroPer100(ex.per100.p);
            ex.per100.f = sanitizeMacroPer100(ex.per100.f);
            ex.per100.c = sanitizeMacroPer100(ex.per100.c);
            if (qty > 0) {
              ex.p = Math.round(ex.per100.p * qty / 100);
              ex.f = Math.round(ex.per100.f * qty / 100);
              ex.c = Math.round(ex.per100.c * qty / 100);
            }
          } else if (qty > 0 && (ex.p > qty * 1.05 || ex.f > qty * 1.05 || ex.c > qty * 1.05)) {
            if (ex.p > qty * 1.05) ex.p = Math.round(sanitizeMacroPer100((ex.p / qty) * 100) * qty / 100);
            if (ex.f > qty * 1.05) ex.f = Math.round(sanitizeMacroPer100((ex.f / qty) * 100) * qty / 100);
            if (ex.c > qty * 1.05) ex.c = Math.round(sanitizeMacroPer100((ex.c / qty) * 100) * qty / 100);
          }
        });
      });
    }
    migrateDiaryKeysToDates(loaded);
    return loaded;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      return normalizeLoadedState(parsed);
    } catch (_) {
      return structuredClone(defaultState);
    }
  }

  // ===== Офлайн-бэкап профиля (Экспорт / Импорт JSON) =====
  function buildFullBackupPayload() {
    return {
      updatedAt: state._updatedAt || Date.now(),
      view: state.view,
      activeTab: state.activeTab,
      weekNumber: state.weekNumber,
      usePromos: state.usePromos,
      themeMode: state.themeMode || 'auto',
      hideDashHero: Boolean(state.hideDashHero),
      hideMiniHeader: Boolean(state.hideMiniHeader),
      tourDone: Boolean(state.tourDone),
      reminderHour: state.reminderHour,
      reminders: state.reminders,
      location: state.location,
      profile: state.profile,
      plan: state.plan,
      customRecipes: state.customRecipes || [],
      ownedIngredients: state.ownedIngredients || {},
      recipeEdits: state.recipeEdits || {},
      dayLogs: state.dayLogs || {},
      dayExtras: state.dayExtras || {},
      waterLogs: state.waterLogs || {},
      customFoods: state.customFoods || [],
      recentFoods: state.recentFoods || [],
      foodHistory: state.foodHistory || {},
      weightHistory: state.weightHistory || [],
    };
  }

  async function exportStateBackup() {
    try {
      const envelope = {
        app: 'sytyi-bag',
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        data: buildFullBackupPayload(),
      };
      const json = JSON.stringify(envelope, null, 2);
      const filename = `sytyi-bag-backup-${getTodayYmd()}.json`;
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });

      const isMobileShareEnv = Boolean(isTelegramEnv || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent));
      if (isMobileShareEnv && typeof File !== 'undefined' && typeof navigator.canShare === 'function') {
        try {
          const file = new File([blob], filename, { type: 'application/json' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              files: [file],
              title: 'Резервная копия «Сытый Бэг»',
              text: 'Файл резервной копии профиля, меню и дневника «Сытый Бэг».',
            });
            haptic('success');
            showToast('💾 Резервная копия отправлена!');
            return;
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      haptic('success');
      showToast(`💾 Бэкап сохранён: ${filename}`);
    } catch (_) {
      showToast('Не удалось сформировать файл резервной копии.');
    }
  }

  function validateBackupPayload(rawObj) {
    if (!rawObj || typeof rawObj !== 'object') {
      return { ok: false, error: 'Файл не содержит корректного JSON-объекта.' };
    }
    const isEnvelope = rawObj.app === 'sytyi-bag' && rawObj.data && typeof rawObj.data === 'object';
    const data = isEnvelope ? rawObj.data : rawObj;
    if (!data || typeof data !== 'object' || !data.profile || typeof data.profile !== 'object') {
      return { ok: false, error: 'Это не резервная копия «Сытого Бэга» (не найден профиль).' };
    }
    return {
      ok: true,
      data,
      exportedAt: isEnvelope && rawObj.exportedAt ? String(rawObj.exportedAt) : '',
    };
  }

  function openImportBackupConfirmModal(backupData, exportedAt) {
    document.getElementById('modal-hero').classList.add('hidden');
    document.getElementById('modal-header-std').classList.remove('hidden');
    document.getElementById('modal-emoji').textContent = '📦';
    document.getElementById('modal-title').textContent = 'Восстановить бэкап?';
    document.getElementById('modal-subtitle').textContent = exportedAt
      ? `Копия от ${new Date(exportedAt).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`
      : 'Проверка файла перед импортом';

    const storeObj = (window.STORES_DATA || []).find(s => s.id === backupData.profile?.storeId);
    const storeName = storeObj?.name || backupData.profile?.storeId || 'Не указан';
    const budget = Number(backupData.profile?.weeklyBudget) || 6000;
    const country = backupData.profile?.country || 'ru';
    const planDays = Array.isArray(backupData.plan?.days) ? backupData.plan.days.length : 0;
    const diaryDays = Object.keys(backupData.dayLogs || {}).length;
    const customRecs = Array.isArray(backupData.customRecipes) ? backupData.customRecipes.length : 0;
    const weightRecs = Array.isArray(backupData.weightHistory) ? backupData.weightHistory.length : 0;

    document.getElementById('modal-body').innerHTML = `
      <div class="backup-preview-box tabular">
        <div class="backup-preview-row"><span>Магазин</span><strong>${escapeHtml(storeName)}</strong></div>
        <div class="backup-preview-row"><span>Бюджет</span><strong>${window.RationEngine.formatMoney(budget, country)}</strong></div>
        <div class="backup-preview-row"><span>Дней в плане</span><strong>${planDays > 0 ? planDays : 'нет плана'}</strong></div>
        <div class="backup-preview-row"><span>Записей дневника</span><strong>${diaryDays} дн.</strong></div>
        <div class="backup-preview-row"><span>Своих рецептов</span><strong>${customRecs}</strong></div>
        <div class="backup-preview-row"><span>Замеров веса</span><strong>${weightRecs}</strong></div>
      </div>
      <div style="font-size:12.5px; color:var(--ink-muted); line-height:1.45; margin:12px 0 16px;">
        Текущие локальные данные будут заменены данными из файла.
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <button type="button" id="btn-cancel-import-backup" class="btn-secondary" style="justify-content:center; min-height:44px; font-weight:800;">
          Отмена
        </button>
        <button type="button" id="btn-confirm-import-backup" class="btn-primary" style="justify-content:center; min-height:44px; font-weight:800;">
          Восстановить
        </button>
      </div>
    `;

    document.getElementById('btn-cancel-import-backup')?.addEventListener('click', () => {
      closeRecipeModal();
    });

    document.getElementById('btn-confirm-import-backup')?.addEventListener('click', () => {
      try {
        const hydrated = normalizeLoadedState(backupData);
        hydrated._updatedAt = Date.now();
        hydrated.isSharedView = false;
        hydrated.activeDiaryDate = getTodayYmd();
        hydrated.activeDay = hydrated.plan?.days?.length ? findTodayPlanIndex(hydrated.plan) : 0;
        hydrated.view = hydrated.plan ? 'dashboard' : 'wizard';
        hydrated.activeTab = 'menu';
        hydrated._prevNonSettingsTab = 'menu';
        state = hydrated;
        applyTheme();
        saveState();
        scheduleCloudSync();
        closeRecipeModal();
        render();
        haptic('success');
        showToast('✅ Данные восстановлены из резервной копии!');
      } catch (_) {
        showToast('Ошибка при применении резервной копии.');
      }
    });

    openRecipeModalShell({ compact: true });
  }

  async function handleImportBackupFile(file) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      showToast('Файл слишком большой (максимум 10 МБ).');
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupPayload(parsed);
      if (!check.ok) {
        showToast(check.error);
        return;
      }
      haptic('light');
      openImportBackupConfirmModal(check.data, check.exportedAt);
    } catch (_) {
      showToast('Не удалось прочитать JSON-файл. Проверь, что выбран файл бэкапа.');
    }
  }

  function extractIncomingShareParam() {
    const fromUnsafe = tg?.initDataUnsafe?.start_param || '';
    if (fromUnsafe) return fromUnsafe;

    try {
      const fromInitData = new URLSearchParams(tg?.initData || '').get('start_param') || '';
      if (fromInitData) return fromInitData;
    } catch (_) {}

    try {
      const qs = new URLSearchParams(location.search);
      const qsStart = qs.get('tgWebAppStartParam') || qs.get('startapp') || qs.get('s') || '';
      if (qsStart) return qsStart;
    } catch (_) {}

    try {
      const rawHash = (location.hash || '').replace(/^#/, '');
      if (rawHash) {
        const hs = new URLSearchParams(rawHash);
        const hStart = hs.get('tgWebAppStartParam') || hs.get('startapp') || hs.get('s') || hs.get('share') || '';
        if (hStart) return hStart;
        const hData = hs.get('tgWebAppData') || '';
        if (hData) {
          const nested = new URLSearchParams(hData).get('start_param') || '';
          if (nested) return nested;
        }
      }
    } catch (_) {}

    return '';
  }

  function checkIncomingShareLink() {
    const encoded = extractIncomingShareParam().trim();
    if (!encoded) return false;

    const decoded = window.RationEngine.decodeShareState(encoded);
    if (decoded && decoded.pl && decoded.p) {
      state.profile = { ...state.profile, ...decoded.p };
      state.plan = decoded.pl;
      state.customRecipes = decoded.cr || [];
      state.usePromos = decoded.up !== false;
      state.ownedIngredients = {};
      (decoded.ow || []).forEach(id => { state.ownedIngredients[id] = true; });
      state.recipeEdits = {};
      state.storeMode = false;
      state.storeSubOpenId = null;
      state.storeSubNotes = {};
      state.view = 'dashboard';
      state.activeTab = 'shopping';
      state.isSharedView = true;
      pendingShareToast = '👥 Открыта совместная корзина семьи';
      return true;
    }
    pendingShareToast = '⚠️ Не удалось прочитать ссылку на корзину';
    return false;
  }

  const REMINDERS_WORKER_URL = WORKER_BASE_URL;
  const VAPID_PUBLIC_KEY = 'BB9DcXuM19EMMCjRVlYu9ZW50Q6y1yxGUeJ95wnv4wYgCnt9Col7XXWegq4q9u70bDiyV-qgNDwnfbC6UgL-Y7o';
  let remindersSyncTimer = null;

  function getRemindersConfig() {
    if (!state.reminders || typeof state.reminders !== 'object') {
      state.reminders = structuredClone(defaultState.reminders);
    }
    if (!state.reminders.pushId) {
      state.reminders.pushId = 'sb_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    }
    if (!state.reminders.pushSecret) {
      const arr = new Uint8Array(16);
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(arr);
      state.reminders.pushSecret = Array.from(arr, b => b.toString(16).padStart(2, '0')).join('') || Math.random().toString(36).slice(2);
    }
    return {
      tgEnabled: Boolean(state.reminders.tgEnabled),
      pushEnabled: Boolean(state.reminders.pushEnabled),
      pushId: String(state.reminders.pushId || ''),
      pushSecret: String(state.reminders.pushSecret || ''),
      morningEnabled: state.reminders.morningEnabled !== false,
      morningTime: state.reminders.morningTime || '08:00',
      defrostEnabled: state.reminders.defrostEnabled !== false,
      defrostTime: state.reminders.defrostTime || '20:30',
      sundayPrepEnabled: state.reminders.sundayPrepEnabled !== false,
      sundayPrepTime: state.reminders.sundayPrepTime || '11:00',
      includeFrozenVeg: Boolean(state.reminders.includeFrozenVeg),
      lastSyncedAt: Number(state.reminders.lastSyncedAt) || 0,
    };
  }

  function isPwaPushSupported() {
    return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }

  function isIosSafariNotStandalone() {
    const ua = navigator.userAgent || '';
    const isIos = /iP(hone|ad|od)/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
    return isIos && !standalone;
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
    return outputArray;
  }

  async function ensurePwaPushSubscription() {
    if (!isPwaPushSupported()) return { ok: false, error: 'unsupported' };
    if (Notification.permission === 'denied') return { ok: false, error: 'denied' };
    if (Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return { ok: false, error: perm === 'denied' ? 'denied' : 'dismissed' };
    }
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
    }
    return { ok: true, subscription: sub.toJSON() };
  }

  async function syncPwaPushReminders({ silent = false, subscription = null } = {}) {
    if (state.isSharedView || !state.plan) return { ok: false, error: 'no_plan' };
    const cfg = getRemindersConfig();
    let sub = subscription;
    if (cfg.pushEnabled && !sub && isPwaPushSupported()) {
      try {
        const reg = await navigator.serviceWorker.ready;
        const existing = await reg.pushManager.getSubscription();
        if (existing) sub = existing.toJSON();
      } catch (_) {}
    }
    if (cfg.pushEnabled && !sub) {
      const res = await ensurePwaPushSubscription();
      if (!res.ok) {
        state.reminders.pushEnabled = false;
        saveState();
        if (!silent) {
          if (res.error === 'denied') showToast('⚠️ Уведомления запрещены в настройках браузера.');
          else if (res.error === 'unsupported') showToast('ℹ️ Push в PWA не поддерживается этим браузером.');
          else showToast('Разрешение на уведомления не выдано.');
        }
        return res;
      }
      sub = res.subscription;
    }
    try {
      const resp = await fetch(`${REMINDERS_WORKER_URL}/v1/push/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pushId: cfg.pushId,
          pushSecret: cfg.pushSecret,
          subscription: sub || null,
          pushEnabled: cfg.pushEnabled,
          tzOffset: new Date().getTimezoneOffset(),
          morningEnabled: cfg.morningEnabled,
          morningTime: cfg.morningTime,
          defrostEnabled: cfg.defrostEnabled,
          defrostTime: cfg.defrostTime,
          sundayPrepEnabled: cfg.sundayPrepEnabled,
          sundayPrepTime: cfg.sundayPrepTime,
          sundayPrepText: cfg.sundayPrepEnabled ? buildSundayPrepText() : '',
          days: buildRemindersDaysPayload(),
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (data.ok) {
        state.reminders.lastSyncedAt = Date.now();
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
        if (!silent) {
          showToast(cfg.pushEnabled
            ? '✅ PWA-уведомления включены и сохранены!'
            : 'PWA-уведомления отключены.');
        }
        return data;
      }
      if (!silent) showToast('⚠️ Не удалось сохранить расписание уведомлений.');
      return data;
    } catch (_) {
      if (!silent) showToast('⚠️ Ошибка сети при сохранении уведомлений.');
      return { ok: false, error: 'network' };
    }
  }

  async function sendTestPwaPushReminder() {
    if (!state.plan) return;
    const cfg = getRemindersConfig();
    const res = await ensurePwaPushSubscription();
    if (!res.ok) {
      if (isIosSafariNotStandalone()) {
        showToast('На iPhone: «Поделиться» → «На экран Домой», затем включите пуши.');
      } else if (res.error === 'denied') {
        showToast('⚠️ Уведомления запрещены в настройках браузера.');
      } else {
        showToast('⚠️ Разрешите уведомления в браузере для теста.');
      }
      return;
    }
    const todayIdx = getTodayWeekIndex();
    const todayInfo = window.RationEngine.buildDayReminderSummary(
      state.plan.days[todayIdx],
      state.profile,
      state.ownedIngredients,
      state.customRecipes,
      state.recipeEdits,
      cfg.includeFrozenVeg
    );
    try {
      const resp = await fetch(`${REMINDERS_WORKER_URL}/v1/push/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pushId: cfg.pushId,
          subscription: res.subscription,
          todayDay: {
            dayName: todayInfo.dayName,
            kcal: todayInfo.kcal,
            p: todayInfo.p,
            f: todayInfo.f,
            c: todayInfo.c,
            meals: todayInfo.meals,
            morningText: todayInfo.morningText,
          },
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (data.ok) {
        showToast('🔔 Тестовый пуш отправлен! Проверьте шторку уведомлений.');
        return;
      }
    } catch (_) {}

    // Fallback на локальное уведомление через SW, если нет сети
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification('Сытый Бэг — Напоминание', {
        body: todayInfo.morningText?.slice(0, 140) || 'Пора готовить по плану.',
        icon: './brand_logo.png',
      });
      showToast('🔔 Локальное уведомление отправлено.');
    } catch (_) {
      showToast('⚠️ Не удалось отправить тестовое уведомление.');
    }
  }

  function buildSundayPrepText() {
    if (!state.plan) return '';
    try {
      const sum = window.RationEngine.computePlanSummary(state.plan, state.profile, state.ownedIngredients, {
        usePromos: state.usePromos,
        customRecipes: state.customRecipes,
        recipeEdits: state.recipeEdits,
      });
      if (!sum || !Array.isArray(sum.prepTips) || !sum.prepTips.length) return '';
      return sum.prepTips.map(t => `• ${t}`).join('\n');
    } catch (_) {
      return '';
    }
  }

  function buildRemindersDaysPayload() {
    if (!state.plan || !Array.isArray(state.plan.days) || !state.plan.days.length) return [];
    const cfg = getRemindersConfig();
    const now = new Date();
    const todayIdx = getTodayPlanIndex(state.plan);
    const out = [];
    for (let offset = 0; offset < 7; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const dayPlanIdx = (todayIdx + offset) % state.plan.days.length;
      const dayObj = state.plan.days[dayPlanIdx];
      const info = window.RationEngine.buildDayReminderSummary(
        dayObj,
        state.profile,
        state.ownedIngredients,
        state.customRecipes,
        state.recipeEdits,
        cfg.includeFrozenVeg
      );
      out.push({
        date: `${yyyy}-${mm}-${dd}`,
        dayName: info.dayName,
        kcal: info.kcal,
        p: info.p,
        f: info.f,
        c: info.c,
        meals: info.meals,
        defrostItems: info.defrostItems.map(x => ({
          name: x.name,
          qtyStr: window.RationEngine.formatQty(x.qty, x.unit),
          inFridge: Boolean(x.inFridge),
          isBought: Boolean(x.isBought),
        })),
        morningText: info.morningText,
        defrostText: info.defrostText,
      });
    }
    return out;
  }

  async function syncTelegramReminders({ silent = false } = {}) {
    if (!isTelegramEnv || !tg?.initData || state.isSharedView || !state.plan) return { ok: false, error: 'not_tg' };
    const cfg = getRemindersConfig();
    try {
      const resp = await fetch(`${REMINDERS_WORKER_URL}/v1/reminders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initData: tg.initData,
          tzOffset: new Date().getTimezoneOffset(),
          tgEnabled: cfg.tgEnabled,
          morningEnabled: cfg.morningEnabled,
          morningTime: cfg.morningTime,
          defrostEnabled: cfg.defrostEnabled,
          defrostTime: cfg.defrostTime,
          sundayPrepEnabled: cfg.sundayPrepEnabled,
          sundayPrepTime: cfg.sundayPrepTime,
          sundayPrepText: cfg.sundayPrepEnabled ? buildSundayPrepText() : '',
          days: buildRemindersDaysPayload(),
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (data.ok) {
        state.reminders.lastSyncedAt = Date.now();
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
        if (!silent) {
          showToast(cfg.tgEnabled
            ? '✅ Напоминания сохранены в @sytyibag_bot!'
            : 'Напоминания в Telegram отключены.');
        }
        return data;
      }
      if (!silent) showToast('⚠️ Не удалось синхронизировать с ботом.');
      return data;
    } catch (_) {
      if (!silent) showToast('⚠️ Ошибка сети при сохранении напоминаний.');
      return { ok: false, error: 'network' };
    }
  }

  function scheduleRemindersSync() {
    if (state.isSharedView || !state.plan) return;
    const canTg = Boolean(isTelegramEnv && tg?.initData && state.reminders?.tgEnabled);
    const canPush = Boolean(state.reminders?.pushEnabled && isPwaPushSupported());
    if (!canTg && !canPush) return;
    clearTimeout(remindersSyncTimer);
    remindersSyncTimer = setTimeout(() => {
      if (canTg) syncTelegramReminders({ silent: true });
      if (canPush) syncPwaPushReminders({ silent: true });
    }, 1500);
  }

  async function sendTestTelegramReminder() {
    if (!isTelegramEnv || !tg?.initData || !state.plan) return;
    const cfg = getRemindersConfig();
    const todayIdx = getTodayWeekIndex();
    const nextIdx = (todayIdx + 1) % state.plan.days.length;
    const todayInfo = window.RationEngine.buildDayReminderSummary(
      state.plan.days[todayIdx],
      state.profile,
      state.ownedIngredients,
      state.customRecipes,
      state.recipeEdits,
      cfg.includeFrozenVeg
    );
    const nextInfo = window.RationEngine.buildDayReminderSummary(
      state.plan.days[nextIdx],
      state.profile,
      state.ownedIngredients,
      state.customRecipes,
      state.recipeEdits,
      cfg.includeFrozenVeg
    );
    try {
      const resp = await fetch(`${REMINDERS_WORKER_URL}/v1/reminders/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initData: tg.initData,
          todayDay: {
            dayName: todayInfo.dayName,
            kcal: todayInfo.kcal,
            p: todayInfo.p,
            f: todayInfo.f,
            c: todayInfo.c,
            meals: todayInfo.meals,
            morningText: todayInfo.morningText,
          },
          nextDay: {
            dayName: nextInfo.dayName,
            defrostItems: nextInfo.defrostItems.map(x => ({
              name: x.name,
              qtyStr: window.RationEngine.formatQty(x.qty, x.unit),
              inFridge: Boolean(x.inFridge),
              isBought: Boolean(x.isBought),
            })),
            defrostText: nextInfo.defrostText,
          },
          morningText: todayInfo.morningText,
          defrostText: nextInfo.defrostText,
          sundayPrepText: cfg.sundayPrepEnabled ? buildSundayPrepText() : '',
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (data.ok) {
        haptic('success');
        showToast('📩 Тестовое сообщение отправлено в @sytyibag_bot!');
      } else if (data.error === 'need_bot_start') {
        haptic('warning');
        showToast('Сначала нажми «Старт» в @sytyibag_bot, чтобы бот мог писать первым.');
        try {
          tg.openTelegramLink?.('https://t.me/sytyibag_bot?start=reminders');
        } catch (_) {}
      } else {
        showToast('⚠️ Не удалось отправить тест в Telegram.');
      }
    } catch (_) {
      showToast('⚠️ Ошибка сети при отправке теста.');
    }
  }

  function syncActivePlanToFoodHistory() {
    if (!state.foodHistory || typeof state.foodHistory !== 'object') state.foodHistory = {};
    const baseTargets = state.plan?.targets || window.RationEngine.calcDailyTargets(state.profile);
    const hasMembers = Array.isArray(baseTargets.members) && baseTargets.members.length > 1;
    const memberCount = hasMembers ? baseTargets.members.length : 1;

    // Собираем все даты: из текущего плана + все даты с записями в dayLogs/dayExtras/waterLogs
    const planByYmd = new Map();
    if (state.plan && Array.isArray(state.plan.days)) {
      state.plan.days.forEach((day, dayIdx) => {
        const ymd = getDayDateInfo(dayIdx, state.plan)?.ymd;
        if (ymd) planByYmd.set(ymd, day);
      });
    }
    const allYmds = new Set(planByYmd.keys());
    const collectYmds = (obj) => {
      if (!obj || typeof obj !== 'object') return;
      Object.keys(obj).forEach(k => {
        const base = String(k).split('_')[0];
        if (isYmdString(base)) allYmds.add(base);
      });
    };
    collectYmds(state.dayLogs);
    collectYmds(state.dayExtras);
    collectYmds(state.waterLogs);

    for (let mIdx = 0; mIdx < memberCount; mIdx++) {
      const activeMember = hasMembers ? baseTargets.members[mIdx] : null;
      const targets = activeMember ? { kcal: activeMember.kcal, p: activeMember.p, f: activeMember.f, c: activeMember.c } : baseTargets;
      const relMult = activeMember ? (activeMember.relToPrimary || 1) : 1;

      allYmds.forEach(ymd => {
        const day = planByYmd.get(ymd) || null;
        const dKey = mIdx > 0 ? `${ymd}_m${mIdx}` : ymd;
        const histKey = dKey;
        const dayLogs = (state.dayLogs && state.dayLogs[dKey]) || {};
        const dayExtras = (state.dayExtras && state.dayExtras[dKey]) || [];
        const water = mIdx === 0 ? Math.max(0, Number(state.waterLogs?.[ymd]) || 0) : 0;

        const items = [];
        let totKcal = 0, totP = 0, totF = 0, totC = 0;

        if (day && day.meals) {
          Object.entries(day.meals).forEach(([mealKey, entry]) => {
            if (!entry || entry.skipped) return;
            const log = dayLogs[mealKey];
            if (!log || !log.eaten) return;
            const rawR = window.RationEngine.findRecipe(entry.recipeId, state.customRecipes);
            if (!rawR) return;
            const r = window.RationEngine.resolveRecipe(rawR, state.recipeEdits, state.profile.dislikes);
            const scale = (entry.calScale || 1) * relMult;
            const cInfo = window.RationEngine.calcRecipeCookedPer100(r, scale);
            const mult = Number(log.mult) || 1;
            const grams = Number(log.grams) > 0
              ? Math.round(Number(log.grams))
              : Math.max(10, Math.round((cInfo.portionCookedG * mult) / 5) * 5);
            const kcal = Number(log.grams) > 0 ? Math.round(cInfo.per100.kcal * grams / 100) : Math.round(r.kcal * scale * mult);
            const p = Number(log.grams) > 0 ? Math.round(cInfo.per100.p * grams / 100) : Math.round(r.p * scale * mult);
            const f = Number(log.grams) > 0 ? Math.round(cInfo.per100.f * grams / 100) : Math.round(r.f * scale * mult);
            const c = Number(log.grams) > 0 ? Math.round(cInfo.per100.c * grams / 100) : Math.round(r.c * scale * mult);
            totKcal += kcal; totP += p; totF += f; totC += c;
            items.push({
              label: entry.extraMealLabel || window.RationEngine.getMealLabel(mealKey),
              name: r.name,
              qtyStr: `${grams} г`,
              kcal, p, f, c,
            });
          });
        }

        dayExtras.forEach(ex => {
          const kcal = Math.round(Number(ex.kcal) || 0);
          const p = Math.round(Number(ex.p) || 0);
          const f = Math.round(Number(ex.f) || 0);
          const c = Math.round(Number(ex.c) || 0);
          totKcal += kcal; totP += p; totF += f; totC += c;
          const lbl = (ex.mealKey && ex.mealKey !== 'extra')
            ? window.RationEngine.getMealLabel(ex.mealKey)
            : 'Перекус';
          items.push({
            label: lbl,
            name: ex.name,
            qtyStr: `${ex.qty} ${ex.unit || 'г'}`,
            kcal, p, f, c,
          });
        });

        if (items.length > 0 || water > 0) {
          state.foodHistory[histKey] = {
            ymd,
            kcal: totKcal,
            p: totP,
            f: totF,
            c: totC,
            targetKcal: Math.round(targets.kcal || 2000),
            water,
            items,
          };
        } else if (state.foodHistory[histKey]) {
          delete state.foodHistory[histKey];
        }
      });
    }
  }

  function resetOwnedFromFridge() {
    state.ownedIngredients = {};
    const exp = window.RationEngine.expandFridgeIds
      ? window.RationEngine.expandFridgeIds(state.profile.fridgeIds || [])
      : new Set(state.profile.fridgeIds || []);
    exp.forEach(id => { state.ownedIngredients[id] = true; });
  }

  function saveState() {
    syncActivePlanToFoodHistory();
    state._updatedAt = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      if (!storageQuotaWarned) {
        storageQuotaWarned = true;
        try {
          showToast('Память браузера заполнена — часть изменений может не сохраниться. Очистите старые данные в настройках.');
        } catch (_) {}
      }
    }
    scheduleCloudSync();
    scheduleRemindersSync();
  }

  function ensureMembers() {
    const p = state.profile;
    const count = Math.max(1, Number(p.adults) || 1);
    if (!Array.isArray(p.members)) p.members = [];
    if (p.members.length === 0) {
      const tgFirstName = isTelegramEnv ? (tg?.initDataUnsafe?.user?.first_name || '').trim() : '';
      p.members.push({
        name: tgFirstName || 'Человек 1',
        gender: p.gender || 'male',
        goal: p.goal || 'maintain',
        age: p.age || 28,
        weight: p.weight || 76,
        height: p.height || 178,
        activity: p.activity || 1.375,
        macroMode: p.macroMode || 'auto',
        customP: p.customP || 140,
        customF: p.customF || 65,
        customC: p.customC || 190,
      });
    } else {
      // Синхронизируем 1-го участника с базовыми полями
      p.members[0] = {
        ...p.members[0],
        name: p.members[0].name || 'Человек 1',
        gender: p.gender,
        goal: p.goal,
        age: p.age,
        weight: p.weight,
        height: p.height,
        activity: p.activity,
        macroMode: p.members[0].macroMode || p.macroMode || 'auto',
        customP: p.members[0].customP ?? p.customP ?? 140,
        customF: p.members[0].customF ?? p.customF ?? 65,
        customC: p.members[0].customC ?? p.customC ?? 190,
      };
    }
    while (p.members.length < count) {
      const idx = p.members.length;
      const altFemale = (idx === 1 && p.gender === 'male');
      p.members.push({
        name: `Человек ${idx + 1}`,
        gender: altFemale ? 'female' : 'male',
        goal: 'maintain',
        age: 28,
        weight: altFemale ? 60 : 78,
        height: altFemale ? 166 : 178,
        activity: 1.375,
        macroMode: 'auto',
        customP: altFemale ? 105 : 140,
        customF: altFemale ? 55 : 65,
        customC: altFemale ? 150 : 190,
      });
    }
    if (state.activeMemberIdx >= count) state.activeMemberIdx = 0;
  }

  let toastTimer = null;
  let toastHideTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    el.textContent = msg;
    const wasHidden = el.classList.contains('hidden');
    if (wasHidden) {
      el.classList.remove('is-visible');
      el.classList.remove('hidden');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => el.classList.add('is-visible'));
      });
    } else {
      el.classList.add('is-visible');
    }
    toastTimer = setTimeout(() => {
      el.classList.remove('is-visible');
      toastHideTimer = setTimeout(() => el.classList.add('hidden'), 240);
    }, 2600);
  }

  function getSwipeDeck() {
    const p = state.profile;
    const pool = ['breakfast', 'lunch', 'dinner'].flatMap(m =>
      window.RationEngine.filterRecipes(m, p, { ignoreTime: true, ignoreSwipeDislikes: true, allowSoftSwap: true })
    );
    return (pool.length ? pool : window.RECIPES_DB.filter(r => r.diets.includes(p.diet) && r.meal !== 'snack')).slice(0, 18);
  }

  let _lastDiaryRingSnap = null;
  let _diaryRingNumRaf = 0;

  function animateDiaryRing(root, isFreshTabEnter) {
    if (_diaryRingNumRaf) {
      cancelAnimationFrame(_diaryRingNumRaf);
      _diaryRingNumRaf = 0;
    }
    const ringSvg = root.querySelector('.diary-ring-svg');
    if (!ringSvg) {
      _lastDiaryRingSnap = null;
      return;
    }

    const ringWrap = ringSvg.closest('.diary-ring-wrap');
    const arcs = Array.from(ringSvg.querySelectorAll('.diary-ring-arc'));
    const ctx = ringSvg.dataset.ringCtx || '';
    const targetKcal = Math.max(0, Number(ringSvg.dataset.ringKcal) || 0);
    const targetPct = Math.max(0, Number(ringSvg.dataset.ringPct) || 0);

    const nextSnap = {
      ctx,
      kcal: targetKcal,
      pct: targetPct,
      offsets: {},
      empties: {},
    };
    arcs.forEach(el => {
      const key = el.dataset.ringKey;
      nextSnap.offsets[key] = Number(el.dataset.ringTarget) || 0;
      nextSnap.empties[key] = el.dataset.ringEmpty === '1';
    });

    const prevSnap = _lastDiaryRingSnap;
    _lastDiaryRingSnap = nextSnap;

    const prefersReduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (prefersReduced) return;

    const isFresh = isFreshTabEnter || !prevSnap || prevSnap.ctx !== ctx;

    let hasChange = isFresh && (targetKcal > 0 || arcs.some(el => el.dataset.ringEmpty !== '1'));
    if (!isFresh && prevSnap) {
      hasChange = prevSnap.kcal !== targetKcal || prevSnap.pct !== targetPct || arcs.some(el => {
        const key = el.dataset.ringKey;
        return Math.abs((prevSnap.offsets[key] ?? 0) - nextSnap.offsets[key]) > 0.15
          || Boolean(prevSnap.empties[key]) !== nextSnap.empties[key];
      });
    }
    if (!hasChange) return;

    // 1. Freeze arcs at their starting offsets (0 for fresh entrance/day switch, previous values for live update)
    arcs.forEach(el => {
      const key = el.dataset.ringKey;
      const fullLen = Number(el.dataset.ringFull) || 0;
      const startOffset = isFresh ? fullLen : (prevSnap?.offsets?.[key] ?? fullLen);
      const startEmpty = isFresh ? true : Boolean(prevSnap?.empties?.[key]);
      const endEmpty = nextSnap.empties[key];

      el.classList.remove('is-draining');
      el.style.transition = 'none';
      el.style.strokeDashoffset = startOffset.toFixed(2);
      el.style.opacity = startEmpty ? '0' : '1';
      if (!startEmpty && endEmpty) {
        el.classList.add('is-draining');
      }
    });

    ringSvg.classList.remove('is-entering', 'is-updating');
    if (ringWrap) ringWrap.classList.remove('is-entering', 'is-complete-pulse');

    // Force layout + SVG style flush so WebKit/Blink commits the starting state before transitioning
    void ringSvg.getBoundingClientRect();
    if (arcs[0]) void window.getComputedStyle(arcs[0]).strokeDashoffset;

    // 2. Release inline transition lock and kick off smooth staggered fill on next frame
    requestAnimationFrame(() => {
      ringSvg.classList.add(isFresh ? 'is-entering' : 'is-updating');
      if (ringWrap && isFresh) ringWrap.classList.add('is-entering');
      if (ringWrap && !isFresh && targetKcal > (prevSnap?.kcal || 0) && targetPct >= 95 && (prevSnap?.pct || 0) < 95) {
        ringWrap.classList.add('is-complete-pulse');
      }

      arcs.forEach(el => {
        const key = el.dataset.ringKey;
        el.style.transition = '';
        el.style.strokeDashoffset = nextSnap.offsets[key].toFixed(2);
        el.style.opacity = nextSnap.empties[key] ? '0' : '1';
      });
    });

    // 3. Synchronized smooth count-up / count-down for center kcal & percentage
    const kcalEl = ringWrap ? ringWrap.querySelector('.diary-ring-kcal') : null;
    const pctEl = ringWrap ? ringWrap.querySelector('.diary-ring-pct') : null;
    const fromKcal = isFresh ? 0 : (prevSnap?.kcal ?? 0);
    const fromPct = isFresh ? 0 : (prevSnap?.pct ?? 0);
    if ((kcalEl || pctEl) && (fromKcal !== targetKcal || fromPct !== targetPct)) {
      const duration = isFresh ? 780 : 560;
      const startTime = performance.now() + (isFresh ? 40 : 0);
      if (kcalEl) kcalEl.textContent = String(fromKcal);
      if (pctEl) pctEl.textContent = `${fromPct}%`;

      const tick = (now) => {
        if (!ringSvg.isConnected) {
          _diaryRingNumRaf = 0;
          return;
        }
        const elapsed = now - startTime;
        if (elapsed <= 0) {
          _diaryRingNumRaf = requestAnimationFrame(tick);
          return;
        }
        const t = Math.min(1, elapsed / duration);
        // Cubic ease-out matching the SVG arc curve
        const eased = 1 - Math.pow(1 - t, 3);
        const curKcal = Math.round(fromKcal + (targetKcal - fromKcal) * eased);
        const curPct = Math.round(fromPct + (targetPct - fromPct) * eased);
        if (kcalEl) kcalEl.textContent = String(curKcal);
        if (pctEl) pctEl.textContent = `${curPct}%`;
        if (t < 1) {
          _diaryRingNumRaf = requestAnimationFrame(tick);
        } else {
          _diaryRingNumRaf = 0;
        }
      };
      _diaryRingNumRaf = requestAnimationFrame(tick);
    }
  }

  function render() {
    saveState();
    syncTgBackButton();
    const root = document.getElementById('app');
    if (state.view === 'dashboard' && state.plan) {
      const sameTabRender = !state._animateCards;
      const prevWinY = sameTabRender ? window.scrollY : null;
      const prevDayPillsScroll = root.querySelector('.day-pills')?.scrollLeft;
      const prevBarWidths = Array.from(root.querySelectorAll('.diary-bar-fill, .macro-bar-fill, .store-progress-fill')).map(el => el.style.width || '0%');
      root.innerHTML = renderDashboard();
      if (typeof prevDayPillsScroll === 'number') {
        const nextDayPills = root.querySelector('.day-pills');
        if (nextDayPills) nextDayPills.scrollLeft = prevDayPillsScroll;
      }
      if (prevWinY !== null && Math.abs(window.scrollY - prevWinY) > 2) {
        window.scrollTo(0, prevWinY);
      }
      state._animateCards = false;
      bindDashboardEvents();
      animateDiaryRing(root, !sameTabRender);
      const newBars = root.querySelectorAll('.diary-bar-fill, .macro-bar-fill, .store-progress-fill, .quality-bar-fill');
      if (newBars.length) {
        const targetWidths = Array.from(newBars).map(el => el.style.width);
        let needsAnim = false;
        newBars.forEach((el, i) => {
          const prev = sameTabRender ? prevBarWidths[i] : '0%';
          if (prev !== undefined && prev !== targetWidths[i]) {
            el.style.width = prev;
            needsAnim = true;
          }
        });
        if (needsAnim) {
          void root.offsetWidth;
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              newBars.forEach((el, i) => { el.style.width = targetWidths[i]; });
            });
          });
        }
      }
    } else {
      _lastDiaryRingSnap = null;
      root.innerHTML = renderWizard();
      bindWizardEvents();
    }
  }

  // ==================== WIZARD (3 БЫСТРЫХ ШАГА - ВАРИАНТ 1) ====================
  function renderWizard() {
    const totalSteps = STEP_META.length;
    if (state.step > totalSteps) state.step = totalSteps;
    if (state.step < 1) state.step = 1;
    const meta = STEP_META[state.step - 1];
    const stepSlideDir = state._wizardSlideDir || null;
    state._wizardSlideDir = null;
    const stepSlideCls = stepSlideDir === 'forward'
      ? 'slide-forward'
      : (stepSlideDir === 'back' ? 'slide-back' : '');
    const segs = Array.from({ length: totalSteps }, (_, i) => {
      const idx = i + 1;
      const cls = idx < state.step ? 'done' : idx === state.step ? 'active' : '';
      const justAct = (idx === state.step && stepSlideDir === 'forward') ? ' is-just-active' : '';
      return `<div class="progress-seg ${cls}${justAct}"></div>`;
    }).join('');

    const isLast = state.step === totalSteps;
    const ctaText = isLast ? 'Просчитать рацион' : 'Далее';

    return `
      <div class="wizard-container">
        <div class="top-bar">
          <button id="btn-back" class="icon-btn ${state.step === 1 ? 'invisible' : ''}" aria-label="Назад">‹</button>
          <div class="brand-mark">
            <img class="brand-wordmark brand-wordmark-light" src="brand_wordmark_light.png" alt="Сытый Бэг" decoding="async" fetchpriority="high" />
            <img class="brand-wordmark brand-wordmark-dark" src="brand_wordmark_dark.png" alt="Сытый Бэг" decoding="async" fetchpriority="high" />
            <span class="brand-badge">FREE</span>
          </div>
          <button id="btn-jump-plan" class="icon-btn ${state.plan ? '' : 'invisible'}" title="К готовому плану" aria-label="К плану">📋</button>
        </div>

        <div class="progress-segments">${segs}</div>
        <div class="step-meta">
          <span>${meta.name}</span>
          <span class="tabular">Шаг ${state.step} из ${totalSteps}</span>
        </div>

        <div class="wizard-step-viewport">
          <div class="wizard-step-stage ${stepSlideCls}">
            <h1 class="step-title">${meta.title}</h1>
            <p class="step-subtitle">${meta.sub}</p>

            <div class="step-content">
              ${renderStepBody(state.step)}
            </div>
          </div>
        </div>

        <div class="footer-actions">
          <button id="btn-next" class="btn-primary">${ctaText} ${window.Visuals.icon('arrowRight', 17)}</button>
        </div>
      </div>
    `;
  }

  function renderStepBody(step) {
    const p = state.profile;
    if (step === 1) {
      return `
        <div class="wizard-brand-banner">
          <img class="wizard-brand-banner-bg" src="brand_banner.jpg" alt="" decoding="async" fetchpriority="high" />
          <div class="wizard-brand-banner-body">
            <h2 class="wizard-brand-banner-title">Собери сытный бэг за минуту</h2>
            <p class="wizard-brand-banner-sub">Цены твоего магазина, точное КБЖУ и простое меню.</p>
          </div>
        </div>
        ${renderLegacyBlock(1)}
      `;
    }
    if (step === 2) {
      return `
        ${renderLegacyBlock(5)}
        <div class="step-section-divider">${uiIcon('meal_dinner', 'ui-icon-md')} Приёмы пищи в день</div>
        ${renderLegacyBlock(3)}
      `;
    }
    if (step === 3) {
      const matchInfo = window.RationEngine.countMatchingRecipes(p);
      const stopsCount = (p.allergies?.length || 0) + (p.dislikes?.length || 0) + (p.customStops?.length || 0);
      return `
        <div class="mascot-tip-card">
          <img class="mascot-tip-img" src="brand_mascot.jpg" alt="Маскот Сытый Бэг" loading="lazy" decoding="async" />
          <div class="mascot-tip-text">
            <strong>Бэг подстроит меню под твои вкусы:</strong> отметь любимые блюда ${uiIcon('thumb_up')} и убери нелюбимые ${uiIcon('thumb_down')} - мы пересчитаем чек и остатки автоматически.
            <div style="margin-top:6px; font-size:12.5px; color:var(--ink-muted); display:flex; align-items:center; gap:5px; flex-wrap:wrap;">${uiIcon('allergy_shield')} Выбор аллергий и исключение продуктов из рациона - <a href="#adv-filters-details" onclick="event.preventDefault(); const d=document.getElementById('adv-filters-details'); if(d){d.open=true; d.scrollIntoView({behavior:'smooth', block:'start'});}" style="color:var(--green-600); font-weight:700; text-decoration:underline;">внизу страницы</a>.</div>
          </div>
        </div>
        <div class="section-caption" style="margin-top:0;">ТИП ПИТАНИЯ</div>
        ${renderLegacyBlock(6)}
        <div class="step-section-divider">${uiIcon('heart', 'ui-icon-md')} Вкусовая карта</div>
        ${renderLegacyBlock(7)}
        <div class="step-section-divider">${uiIcon('app_stove', 'ui-icon-md')} Техника дома и время готовки</div>
        ${renderLegacyBlock(9)}
        <details id="adv-filters-details" class="adv-filters-box" ${state.advFiltersOpen ? 'open' : ''}>
          <summary>
            <span style="display:inline-flex; align-items:center; gap:6px;">${uiIcon('allergy_shield')} Аллергии и стоп-лист ${stopsCount > 0 ? `<span class="carry-pill">${stopsCount}</span>` : ''}</span>
            <span class="adv-filters-meta tabular">${matchInfo.matched}/${matchInfo.total} блюд</span>
          </summary>
          <div class="adv-filters-body">
            ${renderLegacyBlock(8)}
          </div>
        </details>
      `;
    }
    if (step === 4) {
      const selected = new Set(p.fridgeIds || []);
      const fridgeActiveCat = state.fridgeCat || 'popular';
      const listIds = getFilteredHomeIds(state.fridgeSearch, fridgeActiveCat, selected);
      return `
        <div class="mascot-tip-card">
          <img class="mascot-tip-img" src="tab_fridge.png" alt="Холодильник" loading="lazy" decoding="async" style="object-fit:contain;" />
          <div class="mascot-tip-text">
            <strong>Экономия с первого дня:</strong> выбери продукты, которые уже лежат дома - мы подберём блюда вокруг них и уберём лишнее из списка покупок. Если ничего нет или лень отмечать - просто жми <strong>«Далее»</strong>.
          </div>
        </div>

        <input id="wiz-fridge-search" class="text-input" style="width:100%;" type="text" placeholder="Поиск: курица, гречка, яйца, творог, картофель..." value="${escapeHtml(state.fridgeSearch)}" />
        ${!(state.fridgeSearch || '').trim() ? `
          <div class="extras-suggest-chips" style="margin-top:8px; margin-bottom:4px;">
            ${FRIDGE_CAT_TABS.map(t => `
              <button type="button" class="suggest-chip ${fridgeActiveCat === t.id ? 'active-cat' : ''}" data-wiz-fridge-cat="${t.id}" style="${fridgeActiveCat === t.id ? 'background:var(--brand); color:#fff; border-color:var(--brand);' : ''}">${t.label}</button>
            `).join('')}
          </div>
        ` : ''}

        <div class="fridge-chips-grid">
          ${listIds.length > 0 ? listIds.map(id => {
            const db = window.INGREDIENTS_DB[id];
            if (!db) return '';
            const isSel = selected.has(id);
            return `<button type="button" class="fridge-chip ${isSel ? 'active' : ''}" data-wiz-fridge-id="${id}">${isSel ? '✓ ' : ''}${db.name}</button>`;
          }).join('') : '<div style="font-size:13px; color:var(--ink-muted); padding:6px 0;">Ничего не найдено - выбери категорию выше.</div>'}
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between; margin-top:14px; padding-top:12px; border-top:1px solid var(--border);">
          <div style="font-size:14px; font-weight:700;" class="tabular">
            Отмечено дома: <strong>${selected.size}</strong>
          </div>
          ${selected.size > 0 ? `<button type="button" id="btn-wiz-fridge-clear" class="btn-secondary">Очистить</button>` : ''}
        </div>
      `;
    }
    if (step === 5) {
      return `
        ${renderLegacyBlock(2)}
        ${renderLegacyBlock(4)}
      `;
    }
    return '';
  }

  function renderLegacyBlock(step) {
    const p = state.profile;

    if (step === 1) {
      const country = p.country || 'ru';
      const countryStores = window.STORES_DATA.filter(s => (s.country || 'ru') === country);
      const store = countryStores.find(s => s.id === p.storeId) || countryStores[0];
      if (store && store.id !== p.storeId) p.storeId = store.id;

      const promoCount = Object.keys(window.RationEngine.getStorePromos(p.storeId)).length;
      const loc = state.location || {};
      const avail = loc.availability;

      let storesToShow = [...countryStores];
      if (avail) {
        storesToShow.sort((a, b) => {
          const aa = avail[a.id];
          const ba = avail[b.id];
          const aOk = aa?.available ? 1 : 0;
          const bOk = ba?.available ? 1 : 0;
          if (aOk !== bOk) return bOk - aOk;
          const aDist = aa?.distance != null ? aa.distance : 999999;
          const bDist = ba?.distance != null ? ba.distance : 999999;
          return aDist - bDist;
        });
        if (!state.showAllStores) {
          const filtered = storesToShow.filter(s => avail[s.id]?.available);
          if (filtered.length > 0) storesToShow = filtered;
        }
      }
      const availCount = avail ? countryStores.filter(s => avail[s.id]?.available).length : countryStores.length;
      const citySuggestions = country === 'us'
        ? window.GeoStores.US_CITIES
        : (country === 'me'
          ? window.GeoStores.MONTENEGRO_CITIES
          : (country === 'rs' ? window.GeoStores.SERBIAN_CITIES : window.GeoStores.POPULAR_CITIES));

      return `
        <div class="country-select-row">
          <label for="country-select" class="country-select-label">Страна</label>
          <div class="country-select-wrap country-flag-only">
            <span class="country-flag-display" aria-hidden="true">${window.Visuals.getCountryFlagSvg(country)}</span>
            <span class="country-select-chevron" aria-hidden="true">▾</span>
            <select id="country-select" class="country-select-overlay" aria-label="Выбор страны">
              ${Object.values(window.COUNTRIES).map(c => `
                <option value="${c.id}" ${country === c.id ? 'selected' : ''}>${c.flag} ${c.name} (${c.currency})</option>
              `).join('')}
            </select>
          </div>
        </div>

        <div class="geo-bar">
          <div class="geo-bar-row">
            <button id="btn-detect-geo" class="btn-secondary" style="width:100%; justify-content:center; border-color:var(--brand); color:var(--brand);" ${state.geoLoading ? 'disabled' : ''}>
              ${state.geoLoading ? '⏳ Ищу магазины рядом...' : `${uiIcon('store_pin')} Определить по GPS (магазины рядом)`}
            </button>
          </div>
          <div class="geo-bar-row">
            <input id="city-input" class="text-input" list="ru-cities-list" type="text" aria-label="Город для поиска магазинов" placeholder="${country === 'us' ? 'Введи город США (New York, Miami...)' : (country === 'me' ? 'Введи город Черногории (Будва, Подгорица...)' : (country === 'rs' ? 'Введи город Сербии (Белград, Нови-Сад...)' : 'Или введи любой город РФ...'))}" value="${escapeHtml(loc.city || '')}" style="padding:9px 12px; font-size:13.5px;" ${state.geoLoading ? 'disabled' : ''} />
            <datalist id="ru-cities-list">
              ${citySuggestions.map(c => `<option value="${c}"></option>`).join('')}
            </datalist>
            <button id="btn-city-apply" class="btn-secondary" style="padding:8px 14px; font-size:13px;" ${state.geoLoading ? 'disabled' : ''}>${state.geoLoading ? 'Поиск...' : 'Найти'}</button>
          </div>
          ${state.geoLoading ? `
            <div class="geo-progress-wrap" role="status" aria-live="polite">
              <div class="geo-progress-text">⏳ ${escapeHtml(state.geoStatusText || 'Ищем город и магазины на карте...')}</div>
              <div class="geo-progress-track"><div class="geo-progress-bar"></div></div>
            </div>
          ` : ''}
          ${(state.cityCandidates && state.cityCandidates.length > 0) ? `
            <div style="border-top:1px solid var(--border); padding-top:8px;">
              <div style="font-size:12px; font-weight:800; color:var(--ink-muted); margin-bottom:6px;">УТОЧНИ ГОРОД И РЕГИОН:</div>
              <div style="display:flex; flex-direction:column; gap:6px;">
                ${state.cityCandidates.map((c, idx) => `
                  <button class="btn-secondary" data-pick-city="${idx}" style="width:100%; justify-content:space-between; font-size:13px; padding:8px 10px;">
                    <span>📍 ${escapeHtml(c.label)}</span>
                    <span style="color:var(--brand); font-size:12px;">Выбрать ›</span>
                  </button>
                `).join('')}
              </div>
            </div>
          ` : ''}
          ${loc.city ? `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:12.5px; color:var(--ink-muted);">
              <span>📍 <strong>${escapeHtml(loc.city)}</strong> · доступно <strong>${availCount}</strong> из ${countryStores.length}</span>
              ${availCount < countryStores.length ? `
                <button id="btn-toggle-all-stores" class="link-btn" style="font-size:12px; padding:0;">
                  ${state.showAllStores ? 'Только доступные' : `Показать все ${countryStores.length}`}
                </button>
              ` : ''}
            </div>
          ` : ''}
        </div>

        <div class="store-grid">
          ${storesToShow.map(s => {
            const info = avail ? avail[s.id] : null;
            const isUnavail = avail && !info?.available;
            const isFav = Array.isArray(p.favoriteStoreIds) && p.favoriteStoreIds.includes(s.id);
            return `
            <div class="select-card ${p.storeId === s.id ? 'selected' : ''} ${isFav ? 'is-fav-store' : ''} ${isUnavail ? 'unavailable' : ''}" data-store="${s.id}" style="position:relative;">
              <button type="button" data-toggle-fav-store="${s.id}" aria-pressed="${isFav ? 'true' : 'false'}" title="Выбрать магазин для сравнения" style="position:absolute; top:6px; left:6px; width:24px; height:24px; border-radius:7px; border:1.5px solid ${isFav ? 'var(--brand)' : 'var(--border-strong)'}; background:${isFav ? 'var(--brand)' : 'var(--surface)'}; color:${isFav ? '#fff' : 'transparent'}; font-size:13px; font-weight:800; line-height:1; display:flex; align-items:center; justify-content:center; cursor:pointer; z-index:2; padding:0;">✓</button>
              <span class="store-primary-badge">Осн.</span>
              <div class="store-logo-svg">${window.Visuals.getStoreLogoSvg(s.id)}</div>
              <div class="card-label">${s.name}</div>
              ${info?.reason ? `<div class="store-dist-badge tabular">${info.reason}</div>` : (isUnavail ? `<div style="font-size:10.5px; color:var(--ink-muted);">нет рядом</div>` : '')}
            </div>
          `;
          }).join('')}
        </div>
        <div class="callout good" style="margin-top:14px;">
          <span>${uiIcon('store_pin', 'ui-icon-md')}</span>
          <div>
            <strong>${store.name}</strong> - ${store.tier}.<br/>
            <span style="color:var(--ink-muted); font-size:13px;">Отметь галочкой <strong>✓</strong> слева 2-3 магазина, если закупаешься в нескольких сетях сразу - сравним чек по каждой.</span>
          </div>
        </div>
      `;
    }

    if (step === 2) {
      const kidsVal = p.hasKids ? (p.kidsCount || 1) : 0;
      const totalPeople = p.adults + kidsVal;
      const mealChips = [
        { key: 'breakfast', label: 'Завтрак' },
        { key: 'second_breakfast', label: '2-й завтрак' },
        { key: 'lunch', label: 'Обед' },
        { key: 'lunch_2', label: '2-й обед' },
        { key: 'snack', label: 'Перекус' },
        { key: 'afternoon_snack', label: 'Полдник' },
        { key: 'dinner', label: 'Ужин' },
      ].filter(m => p.myMeals?.[m.key]);

      return `
        <div class="panel wiz-compact-panel">
          <div class="wiz-stepper-row">
            <div>
              <div class="wiz-row-title">Взрослые</div>
              <div class="wiz-row-sub">от 14 лет · обычная порция</div>
            </div>
            <div class="wiz-stepper">
              <button type="button" class="wiz-step-btn" id="adults-minus" aria-label="Уменьшить взрослых" ${p.adults <= 1 ? 'disabled' : ''}>−</button>
              <span class="wiz-step-val tabular">${p.adults}</span>
              <button type="button" class="wiz-step-btn plus" id="adults-plus" aria-label="Увеличить взрослых">+</button>
            </div>
          </div>

          <div class="wiz-row-divider"></div>

          <div class="wiz-stepper-row">
            <div>
              <div class="wiz-row-title">Дети</div>
              <div class="wiz-row-sub">порция ×0.6 · мягкое меню</div>
            </div>
            <div class="wiz-stepper">
              <button type="button" class="wiz-step-btn" id="kids-minus" aria-label="Уменьшить детей" ${kidsVal <= 0 ? 'disabled' : ''}>−</button>
              <span class="wiz-step-val tabular ${kidsVal === 0 ? 'muted' : ''}">${kidsVal}</span>
              <button type="button" class="wiz-step-btn plus" id="kids-plus" aria-label="Увеличить детей">+</button>
            </div>
          </div>

          ${totalPeople > 1 && mealChips.length > 0 ? `
            <div class="wiz-row-divider"></div>
            <div class="wiz-family-meals-box">
              <div class="wiz-family-meals-head">
                <span>Общие приёмы на ${totalPeople} чел.</span>
                <span class="wiz-family-hint">одной кастрюлей</span>
              </div>
              <div class="wiz-family-chips">
                ${mealChips.map(m => `
                  <button type="button" class="wiz-fam-chip ${p.familyMeals?.[m.key] ? 'active' : ''}" data-fam-meal="${m.key}">
                    ${p.familyMeals?.[m.key] ? '✓ ' : ''}${m.label}
                  </button>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }

    if (step === 3) {
      const targets = window.RationEngine.calcDailyTargets(p);
      const activeRegime = getActiveMealRegimeId(p.myMeals);
      const activeMealCount = Object.values(p.myMeals || {}).filter(Boolean).length;
      const mealItems = [
        { key: 'breakfast', label: 'Завтрак', famLabel: 'Общие завтраки', icon: uiIcon('meal_breakfast', 'ui-icon-md') },
        { key: 'second_breakfast', label: '2-й завтрак', famLabel: 'Общий 2-й завтрак', icon: uiIcon('meal_snack', 'ui-icon-md') },
        { key: 'lunch', label: 'Обед', famLabel: 'Общие обеды', icon: uiIcon('meal_lunch', 'ui-icon-md') },
        { key: 'lunch_2', label: 'Второй обед', famLabel: 'Общий 2-й обед', icon: uiIcon('meal_lunch', 'ui-icon-md') },
        { key: 'snack', label: 'Перекус', famLabel: 'Общие перекусы', icon: uiIcon('meal_snack', 'ui-icon-md') },
        { key: 'afternoon_snack', label: 'Полдник', famLabel: 'Общий полдник', icon: uiIcon('meal_snack', 'ui-icon-md') },
        { key: 'dinner', label: 'Ужин', famLabel: 'Общие ужины', icon: uiIcon('meal_dinner', 'ui-icon-md') },
      ];
      const hasFamily = p.adults > 1 || p.hasKids;

      return `
        <div class="section-caption">СКОЛЬКО ПРИЁМОВ ПИЩИ В ДЕНЬ</div>
        <div class="grid-2" style="gap:8px; margin-bottom:12px;">
          ${MEAL_REGIME_PRESETS.map(pr => `
            <div class="select-card ${activeRegime === pr.id ? 'selected' : ''}" data-meal-preset="${pr.id}" style="padding:11px 10px;">
              <span class="check-dot">✓</span>
              <div style="font-weight:800; font-size:13.5px;">${pr.title}</div>
              <div style="font-size:11.5px; color:var(--ink-muted); margin-top:2px;">${pr.sub}</div>
            </div>
          `).join('')}
        </div>

        ${targets.kcal >= 2400 && activeMealCount <= 3 ? `
          <div class="callout warn" style="margin-bottom:12px;">
            <span>💪</span>
            <div>У тебя высокая норма (<strong>${targets.kcal} ккал/день</strong>) - советуем выбрать <strong>4 или 5 приёмов</strong>, чтобы порции не были огромными.</div>
          </div>
        ` : ''}

        <div class="section-caption">ТОНКАЯ НАСТРОЙКА ПРИЁМОВ</div>
        <div class="check-list">
          ${mealItems.map(m => `
            <div class="check-row ${p.myMeals[m.key] ? 'checked' : ''}" data-my-meal="${m.key}">
              <div class="check-row-left"><span>${m.icon}</span><span>${m.label}</span></div>
              <div class="check-box">${p.myMeals[m.key] ? '✓' : ''}</div>
            </div>
          `).join('')}
        </div>

        ${hasFamily ? `
          <div class="section-caption">СЕМЬЯ (ГОТОВИМ НА ВСЕХ)</div>
          <div class="check-list">
            ${mealItems.filter(m => p.myMeals[m.key]).map(m => `
              <div class="check-row ${p.familyMeals[m.key] ? 'checked' : ''}" data-fam-meal="${m.key}">
                <div class="check-row-left"><span>${m.icon}</span><span>${m.famLabel}</span></div>
                <div class="check-box">${p.familyMeals[m.key] ? '✓' : ''}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div class="callout">
          <span>⏰</span>
          <div>${hasFamily
            ? 'Общие приёмы считаем сразу на всех, остальные - одной порцией для тебя.'
            : 'Все выбранные приёмы пищи рассчитаем точно под твои калории.'}</div>
        </div>
      `;
    }

    if (step === 4) {
      const cMeta = window.RationEngine.getCountryMeta(p.country || 'ru');
      const fmtM = v => window.RationEngine.formatMoney(v, p.country || 'ru');
      const periodDays = Number(p.periodDays) || 7;
      const periodMeta = window.RationEngine.getPeriodMeta(periodDays);
      const periodFactor = periodDays / 7;
      const eqPeople = p.adults + (p.hasKids ? p.kidsCount * 0.6 : 0);
      const bStep = cMeta.budgetStep || 100;
      const minBudget = Math.max(bStep * 4, Math.round((3500 * cMeta.priceScale * eqPeople * periodFactor) / bStep) * bStep);
      const maxBudget = Math.max(minBudget + bStep * 10, Math.round((28000 * cMeta.priceScale * Math.max(1, eqPeople * 0.7) * periodFactor) / (bStep * 5)) * (bStep * 5));
      const perPersonWeek = Math.round((p.weeklyBudget / periodFactor) / eqPeople);
      const perDay = Math.round(p.weeklyBudget / periodDays);

      const daysUntilSunday = Math.max(1, Math.min(7, 7 - getTodayWeekIndex()));
      const periodPresets = [
        { days: daysUntilSunday, label: `До вс (${daysUntilSunday})` },
        { days: 7, label: '7 дн.' },
        { days: 14, label: '14 дн.' },
        { days: 30, label: '30 дн.' },
      ];

      const recB = window.RationEngine.calcRecommendedBudget(p);
      let tierTitle = 'Оптимально', calloutCls = 'good', calloutText = `Баланс цены и разнообразия для «${recB.storeName}».`;
      if (p.weeklyBudget < recB.min) {
        tierTitle = 'Ниже минимума';
        calloutCls = 'warn';
        calloutText = `Минимум целых упаковок в «${recB.storeName}» — от ${fmtM(recB.min)}. Максимально сожмём чек.`;
      } else if (p.weeklyBudget < recB.recommended * 0.92) {
        tierTitle = 'Экономный режим';
        calloutCls = 'warm';
        calloutText = `Упор на крупы, курицу, яйца и общие упаковки (ориентир ${fmtM(recB.recommended)}).`;
      } else if (p.weeklyBudget >= recB.comfort) {
        tierTitle = 'Свободно';
        calloutCls = 'good';
        calloutText = 'Хватит с запасом — добавим красную рыбу, креветки, ягоды и заготовки.';
      }

      const isEconActive = Math.abs(p.weeklyBudget - recB.min) <= bStep;
      const isComfortActive = Math.abs(p.weeklyBudget - recB.comfort) <= bStep;
      const isRecActive = !isEconActive && !isComfortActive && Math.abs(p.weeklyBudget - recB.recommended) <= bStep * 2;

      return `
        <div class="panel wiz-compact-panel">
          <div class="wiz-sub-label">ПЕРИОД ЗАКУПКИ</div>
          <div class="wiz-period-row">
            ${periodPresets.map(pr => `
              <button type="button" class="wiz-period-chip ${periodDays === pr.days ? 'active' : ''}" data-wiz-period="${pr.days}">${pr.label}</button>
            `).join('')}
            <label class="wiz-period-custom-wrap" title="Указать своё число дней (1–60)">
              <input id="wiz-period-days-input" class="wiz-period-custom-input tabular" type="number" min="1" max="60" value="${periodDays}" aria-label="Количество дней" />
              <span>дн.</span>
            </label>
          </div>

          <div class="wiz-row-divider"></div>

          <div class="wiz-budget-top">
            <div>
              <div class="wiz-row-title">Бюджет на ${periodMeta.genitive}</div>
              <div id="budget-per-info" class="wiz-row-sub tabular">≈ ${fmtM(perPersonWeek)}/нед. на чел. · ${fmtM(perDay)}/день</div>
            </div>
            <div class="wiz-budget-input-pill">
              <input id="budget-input" class="wiz-budget-num tabular" type="number" min="${bStep * 2}" max="${maxBudget * 4}" step="${bStep}" value="${p.weeklyBudget}" aria-label="Бюджет" />
              <span class="wiz-budget-curr">${cMeta.currency}</span>
            </div>
          </div>

          <div class="wiz-budget-presets">
            <button type="button" class="wiz-preset-chip ${isEconActive ? 'active' : ''}" data-set-budget="${recB.min}"><span>Эконом</span><strong>${fmtM(recB.min)}</strong></button>
            <button type="button" class="wiz-preset-chip ${isRecActive ? 'active' : ''}" data-set-budget="${recB.recommended}"><span>💡 Оптимум</span><strong>${fmtM(recB.recommended)}</strong></button>
            <button type="button" class="wiz-preset-chip ${isComfortActive ? 'active' : ''}" data-set-budget="${recB.comfort}"><span>Комфорт</span><strong>${fmtM(recB.comfort)}</strong></button>
          </div>

          <input id="budget-slider" class="wiz-range-slider" type="range" min="${minBudget}" max="${maxBudget}" step="${bStep}" value="${Math.min(maxBudget, Math.max(minBudget, p.weeklyBudget))}" />
          <div class="wiz-range-bounds tabular">
            <span>от ${fmtM(minBudget)}</span>
            <span>${fmtM(maxBudget)}+</span>
          </div>

          <div id="budget-callout" class="wiz-budget-status ${calloutCls}">
            <strong id="budget-tier-title">${tierTitle}</strong>
            <span id="budget-callout-text">${calloutText}</span>
          </div>
        </div>
      `;
    }

    if (step === 5) {
      ensureMembers();
      const targets = window.RationEngine.calcDailyTargets(p);
      const isMulti = p.adults > 1;
      const mIdx = isMulti ? Math.min(state.activeMemberIdx || 0, p.adults - 1) : 0;
      const cur = isMulti ? p.members[mIdx] : p;
      const isCustom = (cur.macroMode || 'auto') === 'custom';
      return `
        ${isMulti ? `
          <div class="member-tabs">
            ${p.members.slice(0, p.adults).map((m, idx) => {
              const mt = window.RationEngine.calcPersonTargets(m);
              const icon = m.gender === 'female' ? '👩' : '👨';
              return `
                <button type="button" class="member-tab ${idx === mIdx ? 'active' : ''}" data-member-tab="${idx}">
                  <span class="member-tab-name">${icon} ${escapeHtml(m.name || `Человек ${idx + 1}`)}</span>
                  <span class="member-tab-kcal tabular">${mt.isCustom ? '🎯 ' : ''}${mt.kcal} ккал</span>
                </button>
              `;
            }).join('')}
          </div>

          <div class="stat-field" style="margin-bottom:12px;">
            <label for="inp-member-name">Имя участника ${mIdx + 1}</label>
            <input id="inp-member-name" type="text" maxlength="24" value="${escapeHtml(cur.name || `Человек ${mIdx + 1}`)}" placeholder="Например: Аня или Дима" />
          </div>
        ` : ''}

        <div class="pill-group" style="margin-bottom:14px;">
          <button class="pill-btn ${!isCustom ? 'active' : ''}" data-macro-mode="auto" style="flex:1; text-align:center;">⚖️ Авторасчёт</button>
          <button class="pill-btn ${isCustom ? 'active' : ''}" data-macro-mode="custom" style="flex:1; text-align:center;">🎯 Свои Б/Ж/У вручную</button>
        </div>

        ${isCustom ? `
          <div class="panel">
            <div style="font-size:13.5px; color:var(--ink-muted); margin-bottom:12px;">
              Укажи желаемую суточную норму в граммах${isMulti ? ` для <strong>${escapeHtml(cur.name || `Человек ${mIdx + 1}`)}</strong>` : ''} - алгоритм подберёт связку блюд на каждый день максимально близко к этим цифрам (погрешность ≈ ±10%).
            </div>
            <div class="stats-grid" style="margin-top:0;">
              <div class="stat-field">
                <label for="inp-custom-p">Белки (г)</label>
                <input id="inp-custom-p" class="tabular" type="number" min="40" max="350" value="${cur.customP || 140}" />
              </div>
              <div class="stat-field">
                <label for="inp-custom-f">Жиры (г)</label>
                <input id="inp-custom-f" class="tabular" type="number" min="25" max="200" value="${cur.customF || 65}" />
              </div>
              <div class="stat-field">
                <label for="inp-custom-c">Углеводы (г)</label>
                <input id="inp-custom-c" class="tabular" type="number" min="30" max="550" value="${cur.customC || 190}" />
              </div>
            </div>
          </div>
        ` : `
          <div class="grid-2">
            <div class="select-card ${cur.gender === 'female' ? 'selected' : ''}" data-gender="female" style="padding:18px 12px;">
              <span class="check-dot">✓</span>
              ${uiIcon('gender_female', 'ui-icon-lg')}
              <div class="card-label" style="font-size:15px;">Женский</div>
            </div>
            <div class="select-card ${cur.gender === 'male' ? 'selected' : ''}" data-gender="male" style="padding:18px 12px;">
              <span class="check-dot">✓</span>
              ${uiIcon('gender_male', 'ui-icon-lg')}
              <div class="card-label" style="font-size:15px;">Мужской</div>
            </div>
          </div>

          <div class="section-caption">${isMulti ? `ЦЕЛЬ (${escapeHtml(cur.name || `Человек ${mIdx + 1}`).toUpperCase()})` : 'ТВОЯ ЦЕЛЬ'}</div>
          <div class="pill-group">
            <button class="pill-btn ${cur.goal === 'lose' ? 'active' : ''}" data-goal="lose">${uiIcon('goal_lose')} Похудение</button>
            <button class="pill-btn ${cur.goal === 'maintain' ? 'active' : ''}" data-goal="maintain">${uiIcon('goal_maintain')} Поддержание</button>
            <button class="pill-btn ${cur.goal === 'gain' ? 'active' : ''}" data-goal="gain">${uiIcon('goal_gain')} Набор массы</button>
          </div>

          <div class="stats-grid">
            <div class="stat-field">
              <label for="inp-age">Возраст</label>
              <input id="inp-age" class="tabular" type="number" min="14" max="90" value="${cur.age}" />
            </div>
            <div class="stat-field">
              <label for="inp-weight">Вес (кг)</label>
              <input id="inp-weight" class="tabular" type="number" min="35" max="200" value="${cur.weight}" />
            </div>
            <div class="stat-field">
              <label for="inp-height">Рост (см)</label>
              <input id="inp-height" class="tabular" type="number" min="130" max="220" value="${cur.height}" />
            </div>
          </div>

          <div class="section-caption">АКТИВНОСТЬ</div>
          <div class="pill-group">
            <button class="pill-btn ${cur.activity === 1.2 ? 'active' : ''}" data-activity="1.2">Сидячая</button>
            <button class="pill-btn ${cur.activity === 1.375 ? 'active' : ''}" data-activity="1.375">Лёгкая</button>
            <button class="pill-btn ${cur.activity === 1.55 ? 'active' : ''}" data-activity="1.55">Средняя</button>
            <button class="pill-btn ${cur.activity === 1.725 ? 'active' : ''}" data-activity="1.725">Высокая</button>
          </div>
        `}

        ${isMulti && targets.members ? `
          <div class="callout good" style="margin-top:16px; flex-direction:column; gap:6px;">
            <div class="tabular" style="display:flex; align-items:center; justify-content:space-between; width:100%; flex-wrap:wrap; gap:6px;">
              <strong>${uiIcon('goal_lose')} Всего на ${p.adults} чел.: ${targets.familyTotal.kcal} ккал / день</strong>
              ${macroPills(0, targets.familyTotal.p, targets.familyTotal.f, targets.familyTotal.c, { showKcal: false, unit: 'г' })}
            </div>
            <div class="member-summary-list tabular">
              ${targets.members.map(m => `
                <div class="member-summary-row">
                  <span>${uiIcon(m.gender === 'female' ? 'gender_female' : 'gender_male')} <strong>${escapeHtml(m.name)}</strong> (${m.sharePct}% порции)</span>
                  ${macroPills(m.kcal, m.p, m.f, m.c)}
                </div>
              `).join('')}
            </div>
          </div>
        ` : `
          <div class="callout good" style="margin-top:16px;">
            <span>${uiIcon('goal_lose', 'ui-icon-md')}</span>
            <div class="tabular">
              <strong>Цель на день: ${targets.kcal} ккал</strong>
              <div style="margin-top:5px;">${macroPills(0, targets.p, targets.f, targets.c, { showKcal: false, unit: 'г' })} <span style="font-size:12px; color:var(--ink-muted); margin-left:4px;">(±10%)</span></div>
            </div>
          </div>
        `}
      `;
    }

    if (step === 6) {
      const diets = [
        { id: 'omnivore', label: 'Всеядный', sub: 'Ем всё', icon: uiIcon('diet_omnivore', 'ui-icon-lg') },
        { id: 'pescatarian', label: 'Пескетарианец', sub: 'Рыба и морепродукты', icon: uiIcon('diet_pescatarian', 'ui-icon-lg') },
        { id: 'vegetarian', label: 'Вегетарианец', sub: 'Без мяса и рыбы', icon: uiIcon('diet_vegetarian', 'ui-icon-lg') },
        { id: 'vegan', label: 'Веган', sub: 'Только растительное', icon: uiIcon('diet_vegan', 'ui-icon-lg') },
      ];
      return `
        <div class="grid-2">
          ${diets.map(d => `
            <div class="select-card ${p.diet === d.id ? 'selected' : ''}" data-diet="${d.id}" style="padding:20px 12px;">
              <span class="check-dot">✓</span>
              ${d.icon}
              <div class="card-label" style="font-size:15px;">${d.label}</div>
              <div class="card-sub">${d.sub}</div>
            </div>
          `).join('')}
        </div>
      `;
    }

    if (step === 7) {
      const cats = window.RationEngine.TASTE_CATEGORIES || [];
      const prefs = p.tastePrefs || {};
      const liked = cats.filter(c => prefs[c.id] === 'like');
      const disliked = cats.filter(c => prefs[c.id] === 'dislike');
      const excluded = cats.filter(c => prefs[c.id] === 'exclude');

      return `
        <div class="taste-legend">
          <span>Нажимай на плитки:</span>
          <span class="taste-leg-pill like">${uiIcon('heart')} 1 тап - чаще</span>
          <span class="taste-leg-pill nope">${uiIcon('thumb_down')} 2 тапа - реже</span>
          <span class="taste-leg-pill exclude">🚫 3 тапа - исключить</span>
        </div>

        <div class="taste-grid">
          ${cats.map(cat => {
            const st = prefs[cat.id] || '';
            const tileCls = st === 'like' ? 'is-like' : (st === 'dislike' ? 'is-nope' : (st === 'exclude' ? 'is-exclude' : ''));
            return `
              <button type="button" class="taste-tile ${tileCls}" data-taste-cat="${cat.id}">
                <img class="taste-tile-img" src="${cat.photo}" alt="${cat.label}" loading="lazy" decoding="async" />
                <div class="taste-tile-scrim">
                  <div class="taste-tile-top">
                    ${st === 'like' ? `<span class="taste-state-badge like">${uiIcon('heart')} Чаще</span>` : ''}
                    ${st === 'dislike' ? `<span class="taste-state-badge nope">${uiIcon('thumb_down')} Реже</span>` : ''}
                    ${st === 'exclude' ? `<span class="taste-state-badge exclude">🚫 Исключено</span>` : ''}
                  </div>
                  <div class="taste-tile-label">${cat.emoji} ${cat.label}</div>
                </div>
              </button>
            `;
          }).join('')}
        </div>

        <div class="callout good" style="margin-top:14px; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div style="font-size:13px;">
            ${(liked.length === 0 && disliked.length === 0 && excluded.length === 0)
              ? '<strong>Все направления включены равномерно</strong> - отметь любимое или сразу жми «Далее».'
              : `<strong>Твоя вкусовая карта:</strong> ${[
                  liked.length > 0 ? `❤️ ${liked.map(c => c.label).join(', ')}` : '',
                  disliked.length > 0 ? `👎 ${disliked.map(c => c.label).join(', ')}` : '',
                  excluded.length > 0 ? `🚫 ${excluded.map(c => c.label).join(', ')}` : '',
                ].filter(Boolean).join(' · ')}`}
          </div>
          ${(liked.length > 0 || disliked.length > 0 || excluded.length > 0) ? '<button type="button" id="btn-reset-taste" class="link-btn" style="font-size:12.5px;">Сбросить</button>' : ''}
        </div>
      `;
    }

    if (step === 8) {
      const matchInfo = window.RationEngine.countMatchingRecipes(p);
      const hasAnyStop = p.allergies.length > 0 || p.dislikes.length > 0 || p.customStops.length > 0;
      const isLowPool = matchInfo.matched < 25;
      const ingNames = Object.values(window.INGREDIENTS_DB).map(i => i.name.split(' (')[0]);

      return `
        <div class="section-caption">🚫 АЛЛЕРГИИ (СТРОГО ИСКЛЮЧАЕМ)</div>
        <div class="grid-4">
          ${window.ALLERGIES_LIST.map(a => `
            <div class="select-card ${p.allergies.includes(a.id) ? 'selected-danger' : ''}" data-allergy="${a.id}" style="padding:11px 6px;">
              <span class="check-dot danger">🚫</span>
              <span class="emoji-md">${a.icon}</span>
              <div class="card-label" style="font-size:12px;">${a.label}</div>
            </div>
          `).join('')}
        </div>

        <div class="section-caption">${window.Visuals.icon('x', 13)} НЕ ЛЮБЛЮ (УБИРАЕМ ИЗ МЕНЮ)</div>
        <div class="grid-4">
          ${window.DISLIKES_LIST.map(d => `
            <div class="select-card ${p.dislikes.includes(d.id) ? 'selected-warn' : ''}" data-dislike="${d.id}" role="button" tabindex="0" style="padding:11px 6px;">
              <span class="check-dot warn">${window.Visuals.icon('x', 11)}</span>
              <span class="emoji-md">${d.icon}</span>
              <div class="card-label" style="font-size:12px;">${d.label}</div>
            </div>
          `).join('')}
        </div>

        <div class="section-caption">СВОЙ СТОП-ПРОДУКТ</div>
        <div class="input-row">
          <input id="custom-stop-input" class="text-input" type="text" list="stop-ing-list" placeholder="Начни вводить: брокколи, кабачок, творог..." />
          <datalist id="stop-ing-list">
            ${ingNames.map(n => `<option value="${escapeHtml(n)}"></option>`).join('')}
          </datalist>
          <button id="custom-stop-add" class="add-btn" aria-label="Добавить">+</button>
        </div>
        ${p.customStops.length > 0 ? `
          <div class="tags-wrap">
            ${p.customStops.map((s, idx) => `
              <span class="chip-tag">${escapeHtml(s)} <button data-remove-stop="${idx}">×</button></span>
            `).join('')}
          </div>
        ` : ''}

        <div class="callout ${isLowPool ? 'warn' : 'good'}" style="margin-top:14px; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div class="tabular" style="font-size:13px;">
            ${isLowPool
              ? `<strong>⚠️ Осталось ${matchInfo.matched} из ${matchInfo.total} блюд</strong> - если снять пару ограничений, меню будет разнообразнее.`
              : `<strong>✅ Под твои фильтры подходит ${matchInfo.matched} из ${matchInfo.total} блюд</strong>`}
          </div>
          ${hasAnyStop ? '<button type="button" id="btn-reset-stops" class="link-btn" style="font-size:12.5px;">Сбросить всё</button>' : ''}
        </div>
      `;
    }

    if (step === 9) {
      return `
        <div class="grid-2">
          ${window.APPLIANCES_LIST.map(a => `
            <div class="select-card ${p.appliances.includes(a.id) ? 'selected' : ''}" data-appliance="${a.id}" style="padding:14px 10px;">
              <span class="check-dot">✓</span>
              ${uiIcon('app_' + a.id, 'ui-icon-lg')}
              <div class="card-label">${a.label}</div>
            </div>
          `).join('')}
        </div>

        <div class="section-caption">ВРЕМЯ НА ГОТОВКУ БЛЮДА</div>
        <div class="pill-group">
          <button class="pill-btn ${p.maxCookTime === 20 ? 'active' : ''}" data-cooktime="20">${uiIcon('cook_fast')} До 20 мин</button>
          <button class="pill-btn ${p.maxCookTime === 35 ? 'active' : ''}" data-cooktime="35">${uiIcon('cook_medium')} До 35 мин</button>
          <button class="pill-btn ${p.maxCookTime === 99 ? 'active' : ''}" data-cooktime="99">${uiIcon('cook_any')} Не важно</button>
        </div>

        <div class="panel" style="margin-top:14px;">
          <label class="toggle-row" for="batch-toggle" style="cursor:pointer;">
            <div style="display:flex; align-items:center; gap:10px;">
              ${uiIcon('batch_cooking', 'ui-icon-md')}
              <div>
                <div style="font-weight:800; font-size:14.5px;">Готовка на 2 дня</div>
                <div style="font-size:12.5px; color:var(--ink-muted);">Обед и ужин сразу на 2 дня - экономит до 3 часов в неделю</div>
              </div>
            </div>
            <span class="switch">
              <input type="checkbox" id="batch-toggle" ${p.batchCooking ? 'checked' : ''} />
              <span class="slider-pill"></span>
            </span>
          </label>
        </div>
      `;
    }
    return '';
  }

  let _wizardGhostTimer = 0;
  function switchWizardStep(nextStep) {
    if (nextStep === state.step) return;
    const dir = nextStep > state.step ? 'forward' : 'back';
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    let ghostEl = null;

    if (!reduceMotion) {
      const currentStage = document.querySelector('.wizard-step-stage');
      if (currentStage) {
        ghostEl = currentStage.cloneNode(true);
        ghostEl.removeAttribute('id');
        ghostEl.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
        ghostEl.classList.remove('slide-forward', 'slide-back', 'wizard-step-stage');
        ghostEl.classList.add('wizard-step-ghost', dir === 'forward' ? 'is-out-left' : 'is-out-right');
        ghostEl.setAttribute('aria-hidden', 'true');
        ghostEl.setAttribute('inert', '');
      }
    }

    state._wizardSlideDir = dir;
    state.step = nextStep;
    render();
    window.scrollTo(0, 0);

    if (ghostEl) {
      const viewport = document.querySelector('.wizard-step-viewport');
      if (viewport) {
        viewport.querySelectorAll('.wizard-step-ghost').forEach(g => g.remove());
        if (_wizardGhostTimer) {
          clearTimeout(_wizardGhostTimer);
          _wizardGhostTimer = 0;
        }
        viewport.insertBefore(ghostEl, viewport.firstChild);
        const removeGhost = () => {
          if (_wizardGhostTimer) {
            clearTimeout(_wizardGhostTimer);
            _wizardGhostTimer = 0;
          }
          if (ghostEl && ghostEl.parentNode) ghostEl.remove();
        };
        ghostEl.addEventListener('animationend', removeGhost, { once: true });
        _wizardGhostTimer = setTimeout(removeGhost, 400);
      }
    }
  }

  function bindWizardEvents() {
    document.getElementById('btn-back')?.addEventListener('click', () => {
      if (state.step > 1) {
        haptic('light');
        switchWizardStep(state.step - 1);
      }
    });
    document.getElementById('btn-jump-plan')?.addEventListener('click', () => {
      if (state.plan) { state.view = 'dashboard'; render(); window.scrollTo(0, 0); }
    });
    document.getElementById('btn-next')?.addEventListener('click', () => {
      haptic('light');
      if (state.step < STEP_META.length) {
        switchWizardStep(state.step + 1);
      } else {
        state.weekNumber = 1;
        state.profile.carryoverStock = {};
        state.fridgeSearch = '';
        state.plan = window.RationEngine.generateWeekPlan(state.profile, { usePromos: state.usePromos });
        resetOwnedFromFridge();
        state.view = 'dashboard';
        state.activeTab = 'menu';
        state.activeDay = 0;
        state.activeDiaryDate = getTodayYmd();
        state.isSharedView = false;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        showToast('Рацион, чек по упаковкам и остатки на следующую неделю готовы.');
      }
    });

    document.getElementById('adv-filters-details')?.addEventListener('toggle', e => {
      state.advFiltersOpen = Boolean(e.target.open);
      saveState();
    });

    const switchCountry = (nextCountry) => {
      if (!nextCountry || state.profile.country === nextCountry) return;
      const prevMeta = window.RationEngine.getCountryMeta(state.profile.country || 'ru');
      const nextMeta = window.RationEngine.getCountryMeta(nextCountry);
      const nextStep = nextMeta.budgetStep || 100;
      state.profile.country = nextCountry;
      state.profile.weeklyBudget = Math.max(nextStep * 4, Math.round((state.profile.weeklyBudget * (nextMeta.priceScale / prevMeta.priceScale)) / nextStep) * nextStep);
      const firstStore = window.STORES_DATA.find(s => (s.country || 'ru') === nextCountry);
      if (firstStore) state.profile.storeId = firstStore.id;
      state.location = { city: '', source: '', availability: null };
      state.cityCandidates = [];
      render();
      if (window.RationEngine?.syncLivePrices) {
        window.RationEngine.syncLivePrices({ country: nextCountry, storeId: state.profile.storeId }).then(() => render()).catch(() => {});
      }
    };

    document.getElementById('country-select')?.addEventListener('change', e => {
      switchCountry(e.target.value);
    });

    document.querySelectorAll('[data-country]').forEach(btn => {
      btn.addEventListener('click', () => switchCountry(btn.dataset.country));
    });

    document.getElementById('btn-detect-geo')?.addEventListener('click', async () => {
      state.geoLoading = true;
      state.geoStatusText = 'Определяем координаты и ищем ближайшие магазины...';
      render();
      try {
        const res = await window.GeoStores.detectByGPS();
        state.location = { city: res.city, source: res.source, availability: res.availability };
        state.showAllStores = false;
        // Если текущий магазин недоступен рядом - автоматически выбираем ближайший доступный
        if (!res.availability[state.profile.storeId]?.available) {
          const best = window.STORES_DATA
            .filter(s => res.availability[s.id]?.available)
            .sort((a, b) => (res.availability[a.id]?.distance ?? 999999) - (res.availability[b.id]?.distance ?? 999999))[0];
          if (best) state.profile.storeId = best.id;
        }
        state.geoLoading = false;
        render();
        showToast(res.foundOsmCount > 0
          ? `Нашли магазины рядом (${res.city})!`
          : `Подобрали доступные сети для г. ${res.city}`);
      } catch (err) {
        state.geoLoading = false;
        render();
        showToast(err.message || 'Не удалось определить местоположение');
      }
    });

    const applyCityResult = (res) => {
      state.cityCandidates = [];
      if (res.country && res.country !== state.profile.country) {
        const prevMeta = window.RationEngine.getCountryMeta(state.profile.country || 'ru');
        const nextMeta = window.RationEngine.getCountryMeta(res.country);
        state.profile.country = res.country;
        state.profile.weeklyBudget = Math.round((state.profile.weeklyBudget * (nextMeta.priceScale / prevMeta.priceScale)) / 100) * 100;
      }
      state.location = { city: res.city, source: res.source, availability: res.availability };
      state.showAllStores = false;
      const countryStores = window.STORES_DATA.filter(s => (s.country || 'ru') === (state.profile.country || 'ru'));
      if (!res.availability[state.profile.storeId]?.available) {
        const firstOk = countryStores.find(s => res.availability[s.id]?.available) || countryStores[0];
        if (firstOk) state.profile.storeId = firstOk.id;
      }
      state.geoLoading = false;
      render();
      showToast(res.foundOsmCount > 0
        ? `Нашли реальные магазины: ${res.city}!`
        : `Показаны доступные сети: ${res.city}`);
    };

    const applyCitySearch = async () => {
      const inp = document.getElementById('city-input');
      const city = (inp?.value || '').trim();
      if (!city) {
        state.cityCandidates = [];
        state.location = { city: '', source: '', availability: null };
        render();
        return;
      }
      state.geoLoading = true;
      state.geoStatusText = `Ищем «${city}» и проверяем магазины...`;
      state.cityCandidates = [];
      render();
      try {
        const res = await window.GeoStores.detectByCityName(city, state.profile.country || 'ru');
        if (res.needsChoice && res.candidates?.length) {
          state.cityCandidates = res.candidates;
          state.geoLoading = false;
          render();
          showToast('Найдено несколько городов с таким названием - выбери свой регион.');
          return;
        }
        applyCityResult(res);
      } catch (err) {
        state.geoLoading = false;
        render();
        showToast(err.message || 'Не удалось найти город');
      }
    };

    document.querySelectorAll('[data-pick-city]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const cand = state.cityCandidates[Number(btn.dataset.pickCity)];
        if (!cand) return;

        if (cand.country && cand.country !== state.profile.country) {
          const prevMeta = window.RationEngine.getCountryMeta(state.profile.country || 'ru');
          const nextMeta = window.RationEngine.getCountryMeta(cand.country);
          state.profile.country = cand.country;
          state.profile.weeklyBudget = Math.round((state.profile.weeklyBudget * (nextMeta.priceScale / prevMeta.priceScale)) / 100) * 100;
        }
        // 1. Мгновенно (0 мс) показываем магазины из региональной базы, не заставляя ждать
        const instantAvail = window.GeoStores.getAvailabilityByCity(cand.name, cand.region, cand.country || state.profile.country);
        state.cityCandidates = [];
        state.location = { city: cand.label, source: 'city', availability: instantAvail };
        state.showAllStores = false;
        const countryStores = window.STORES_DATA.filter(s => (s.country || 'ru') === (state.profile.country || 'ru'));
        if (!instantAvail[state.profile.storeId]?.available) {
          const firstOk = countryStores.find(s => instantAvail[s.id]?.available) || countryStores[0];
          if (firstOk) state.profile.storeId = firstOk.id;
        }
        state.geoLoading = false;
        render();
        showToast(`Выбран г. ${cand.label}`);

        // 2. В фоне (макс. 3.5 сек) тихо дообогащаем реальными точками с карты OSM
        try {
          const res = await window.GeoStores.detectForCandidate(cand);
          if (state.location.city === cand.label && res.foundOsmCount > 0) {
            state.location = { city: res.city, source: res.source, availability: res.availability };
            render();
          }
        } catch (_) {}
      });
    });

    document.getElementById('btn-city-apply')?.addEventListener('click', applyCitySearch);
    document.getElementById('city-input')?.addEventListener('keydown', e => {
      if (e.key === 'Enter') applyCitySearch();
    });

    document.getElementById('btn-toggle-all-stores')?.addEventListener('click', () => {
      state.showAllStores = !state.showAllStores;
      render();
    });

    document.querySelectorAll('[data-toggle-fav-store]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const sid = btn.dataset.toggleFavStore;
        if (!Array.isArray(state.profile.favoriteStoreIds)) state.profile.favoriteStoreIds = [state.profile.storeId];
        if (state.profile.favoriteStoreIds.includes(sid)) {
          state.profile.favoriteStoreIds = state.profile.favoriteStoreIds.filter(x => x !== sid);
        } else {
          if (state.profile.favoriteStoreIds.length >= 4) {
            showToast('Можно выбрать до 4 любимых магазинов.');
            return;
          }
          state.profile.favoriteStoreIds.push(sid);
        }
        render();
      });
    });

    document.querySelectorAll('[data-store]').forEach(el => {
      el.addEventListener('click', () => {
        state.profile.storeId = el.dataset.store;
        if (!Array.isArray(state.profile.favoriteStoreIds)) state.profile.favoriteStoreIds = [];
        if (!state.profile.favoriteStoreIds.includes(el.dataset.store) && state.profile.favoriteStoreIds.length < 4) {
          state.profile.favoriteStoreIds.push(el.dataset.store);
        }
        render();
      });
    });

    document.getElementById('adults-minus')?.addEventListener('click', () => { state.profile.adults = Math.max(1, state.profile.adults - 1); render(); });
    document.getElementById('adults-plus')?.addEventListener('click', () => { state.profile.adults = Math.min(8, state.profile.adults + 1); render(); });
    document.getElementById('kids-minus')?.addEventListener('click', () => {
      if (!state.profile.hasKids) return;
      const cur = state.profile.kidsCount || 1;
      if (cur <= 1) {
        state.profile.hasKids = false;
        state.profile.kidsCount = 1;
      } else {
        state.profile.kidsCount = cur - 1;
      }
      render();
    });
    document.getElementById('kids-plus')?.addEventListener('click', () => {
      if (!state.profile.hasKids) {
        state.profile.hasKids = true;
        state.profile.kidsCount = 1;
      } else {
        state.profile.kidsCount = Math.min(6, (state.profile.kidsCount || 1) + 1);
      }
      render();
    });

    document.querySelectorAll('[data-meal-preset]').forEach(el => {
      el.addEventListener('click', () => {
        applyMealRegimePreset(state.profile, el.dataset.mealPreset);
        render();
      });
    });

    document.querySelectorAll('[data-my-meal]').forEach(el => {
      el.addEventListener('click', () => {
        const key = el.dataset.myMeal;
        const activeCount = Object.values(state.profile.myMeals).filter(Boolean).length;
        if (state.profile.myMeals[key] && activeCount <= 1) { showToast('Нужен хотя бы один приём пищи'); return; }
        state.profile.myMeals[key] = !state.profile.myMeals[key];
        render();
      });
    });
    document.querySelectorAll('[data-fam-meal]').forEach(el => {
      el.addEventListener('click', () => {
        const key = el.dataset.famMeal;
        state.profile.familyMeals[key] = !state.profile.familyMeals[key];
        render();
      });
    });

    const applyWizardPeriodDays = (rawDays) => {
      const prevDays = Number(state.profile.periodDays) || 7;
      const nextDays = Math.max(1, Math.min(60, Math.round(Number(rawDays) || 7)));
      const bStep = window.RationEngine.getCountryMeta(state.profile.country || 'ru').budgetStep || 100;
      if (prevDays !== nextDays) {
        state.profile.weeklyBudget = Math.max(bStep * 4, Math.round((state.profile.weeklyBudget * (nextDays / prevDays)) / bStep) * bStep);
        state.profile.periodDays = nextDays;
        render();
      }
    };

    document.querySelectorAll('[data-wiz-period]').forEach(btn => {
      btn.addEventListener('click', () => applyWizardPeriodDays(btn.dataset.wizPeriod));
    });
    document.getElementById('wiz-period-days-input')?.addEventListener('change', e => {
      applyWizardPeriodDays(e.target.value);
    });

    document.querySelectorAll('[data-set-budget]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.profile.weeklyBudget = Number(btn.dataset.setBudget) || state.profile.weeklyBudget;
        render();
      });
    });

    const updateBudgetLiveUI = (val, fromInput = false) => {
      state.profile.weeklyBudget = val;
      const p = state.profile;
      const cMeta = window.RationEngine.getCountryMeta(p.country || 'ru');
      const fmtM = v => window.RationEngine.formatMoney(v, p.country || 'ru');
      const bStep = cMeta.budgetStep || 100;
      const periodDays = Number(p.periodDays) || 7;
      const periodFactor = periodDays / 7;
      const eqPeople = p.adults + (p.hasKids ? p.kidsCount * 0.6 : 0);
      const perPersonWeek = Math.round((val / periodFactor) / eqPeople);
      const perDay = Math.round(val / periodDays);

      const recB = window.RationEngine.calcRecommendedBudget(p);
      let tierTitle = 'Оптимально', calloutCls = 'good', calloutText = `Баланс цены и разнообразия для «${recB.storeName}».`;
      if (val < recB.min) {
        tierTitle = 'Ниже минимума';
        calloutCls = 'warn';
        calloutText = `Минимум целых упаковок в «${recB.storeName}» — от ${fmtM(recB.min)}. Максимально сожмём чек.`;
      } else if (val < recB.recommended * 0.92) {
        tierTitle = 'Экономный режим';
        calloutCls = 'warm';
        calloutText = `Упор на крупы, курицу, яйца и общие упаковки (ориентир ${fmtM(recB.recommended)}).`;
      } else if (val >= recB.comfort) {
        tierTitle = 'Свободно';
        calloutCls = 'good';
        calloutText = 'Хватит с запасом — добавим красную рыбу, креветки, ягоды и заготовки.';
      }

      const inp = document.getElementById('budget-input');
      const sld = document.getElementById('budget-slider');
      if (inp && !fromInput) inp.value = String(val);
      if (sld && fromInput) sld.value = String(Math.min(Number(sld.max), Math.max(Number(sld.min), val)));

      const perInfo = document.getElementById('budget-per-info');
      if (perInfo) perInfo.textContent = `≈ ${fmtM(perPersonWeek)}/нед. на чел. · ${fmtM(perDay)}/день`;
      const tTitle = document.getElementById('budget-tier-title');
      if (tTitle) tTitle.textContent = tierTitle;
      const callout = document.getElementById('budget-callout');
      if (callout) callout.className = `wiz-budget-status ${calloutCls}`;
      const cText = document.getElementById('budget-callout-text');
      if (cText) cText.textContent = calloutText;

      document.querySelectorAll('[data-set-budget]').forEach(btn => {
        const target = Number(btn.dataset.setBudget);
        btn.classList.toggle('active', Math.abs(val - target) <= bStep);
      });
    };

    document.getElementById('budget-slider')?.addEventListener('input', e => {
      updateBudgetLiveUI(Number(e.target.value), false);
    });
    document.getElementById('budget-slider')?.addEventListener('change', () => {
      saveState();
    });
    document.getElementById('budget-input')?.addEventListener('input', e => {
      const val = Number(e.target.value);
      const bStep = window.RationEngine.getCountryMeta(state.profile.country || 'ru').budgetStep || 100;
      if (val >= bStep * 2 && val <= 1000000) updateBudgetLiveUI(val, true);
    });
    document.getElementById('budget-input')?.addEventListener('change', e => {
      const cMeta = window.RationEngine.getCountryMeta(state.profile.country || 'ru');
      const bStep = cMeta.budgetStep || 100;
      const fallback = Math.round(6000 * (cMeta.priceScale || 1));
      const val = Math.max(bStep * 2, Math.min(1000000, Number(e.target.value) || fallback));
      updateBudgetLiveUI(val, false);
      saveState();
    });

    const updateActiveMember = (field, value) => {
      ensureMembers();
      const idx = state.profile.adults > 1 ? Math.min(state.activeMemberIdx || 0, state.profile.adults - 1) : 0;
      state.profile.members[idx][field] = value;
      if (idx === 0 && field !== 'name') {
        state.profile[field] = value;
      }
      render();
    };

    document.querySelectorAll('[data-macro-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.macroMode;
        ensureMembers();
        const idx = state.profile.adults > 1 ? Math.min(state.activeMemberIdx || 0, state.profile.adults - 1) : 0;
        const m = state.profile.members[idx];
        if (mode === 'custom' && (m.customP == null || m.customF == null || m.customC == null)) {
          const auto = window.RationEngine.calcPersonTargets({ ...m, macroMode: 'auto' });
          m.customP = m.customP ?? auto.p;
          m.customF = m.customF ?? auto.f;
          m.customC = m.customC ?? auto.c;
          if (idx === 0) {
            state.profile.customP = m.customP;
            state.profile.customF = m.customF;
            state.profile.customC = m.customC;
          }
        }
        updateActiveMember('macroMode', mode);
      });
    });
    document.getElementById('inp-custom-p')?.addEventListener('change', e => {
      updateActiveMember('customP', Math.max(40, Math.min(350, Number(e.target.value) || 140)));
    });
    document.getElementById('inp-custom-f')?.addEventListener('change', e => {
      updateActiveMember('customF', Math.max(25, Math.min(200, Number(e.target.value) || 65)));
    });
    document.getElementById('inp-custom-c')?.addEventListener('change', e => {
      updateActiveMember('customC', Math.max(30, Math.min(550, Number(e.target.value) || 190)));
    });

    document.querySelectorAll('[data-member-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeMemberIdx = Number(btn.dataset.memberTab);
        render();
      });
    });
    document.getElementById('inp-member-name')?.addEventListener('change', e => {
      updateActiveMember('name', e.target.value.trim() || `Человек ${(state.activeMemberIdx || 0) + 1}`);
    });
    document.querySelectorAll('[data-gender]').forEach(el => el.addEventListener('click', () => updateActiveMember('gender', el.dataset.gender)));
    document.querySelectorAll('[data-goal]').forEach(el => el.addEventListener('click', () => updateActiveMember('goal', el.dataset.goal)));
    document.querySelectorAll('[data-activity]').forEach(el => el.addEventListener('click', () => updateActiveMember('activity', Number(el.dataset.activity))));
    document.getElementById('inp-age')?.addEventListener('change', e => updateActiveMember('age', Math.max(14, Math.min(90, Number(e.target.value) || 28))));
    document.getElementById('inp-weight')?.addEventListener('change', e => updateActiveMember('weight', Math.max(35, Math.min(200, Number(e.target.value) || 70))));
    document.getElementById('inp-height')?.addEventListener('change', e => updateActiveMember('height', Math.max(130, Math.min(220, Number(e.target.value) || 175))));

    document.querySelectorAll('[data-diet]').forEach(el => el.addEventListener('click', () => { state.profile.diet = el.dataset.diet; render(); }));

    document.querySelectorAll('[data-taste-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        haptic('light');
        if (!state.profile.tastePrefs) state.profile.tastePrefs = {};
        const id = btn.dataset.tasteCat;
        const cur = state.profile.tastePrefs[id];
        if (!cur) state.profile.tastePrefs[id] = 'like';
        else if (cur === 'like') state.profile.tastePrefs[id] = 'dislike';
        else if (cur === 'dislike') state.profile.tastePrefs[id] = 'exclude';
        else delete state.profile.tastePrefs[id];
        render();
      });
    });
    document.getElementById('btn-reset-taste')?.addEventListener('click', () => {
      state.profile.tastePrefs = {};
      render();
    });

    document.querySelectorAll('[data-allergy]').forEach(el => el.addEventListener('click', () => { toggleArr(state.profile.allergies, el.dataset.allergy); render(); }));
    document.querySelectorAll('[data-dislike]').forEach(el => el.addEventListener('click', () => { toggleArr(state.profile.dislikes, el.dataset.dislike); render(); }));
    const addCustomStop = () => {
      const inp = document.getElementById('custom-stop-input');
      const val = (inp?.value || '').trim();
      if (!val) return;
      if (!state.profile.customStops.includes(val)) state.profile.customStops.push(val);
      render();
    };
    document.getElementById('custom-stop-add')?.addEventListener('click', addCustomStop);
    document.getElementById('custom-stop-input')?.addEventListener('keydown', e => { if (e.key === 'Enter') addCustomStop(); });
    document.querySelectorAll('[data-remove-stop]').forEach(btn => btn.addEventListener('click', () => {
      state.profile.customStops.splice(Number(btn.dataset.removeStop), 1); render();
    }));
    document.getElementById('btn-reset-stops')?.addEventListener('click', () => {
      state.profile.allergies = [];
      state.profile.dislikes = [];
      state.profile.customStops = [];
      render();
    });

    document.querySelectorAll('[data-appliance]').forEach(el => el.addEventListener('click', () => {
      toggleArr(state.profile.appliances, el.dataset.appliance);
      if (state.profile.appliances.length === 0) state.profile.appliances.push('stove');
      render();
    }));
    document.querySelectorAll('[data-cooktime]').forEach(el => el.addEventListener('click', () => { state.profile.maxCookTime = Number(el.dataset.cooktime); render(); }));
    document.getElementById('batch-toggle')?.addEventListener('change', e => { state.profile.batchCooking = e.target.checked; render(); });

    const wizFridgeInp = document.getElementById('wiz-fridge-search');
    if (wizFridgeInp) {
      wizFridgeInp.addEventListener('input', e => {
        state.fridgeSearch = e.target.value;
        render();
        const next = document.getElementById('wiz-fridge-search');
        if (next) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
      });
    }
    document.querySelectorAll('[data-wiz-fridge-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.fridgeCat = btn.dataset.wizFridgeCat || 'popular';
        render();
      });
    });
    document.querySelectorAll('[data-wiz-fridge-id]').forEach(el => {
      el.addEventListener('click', () => {
        toggleArr(state.profile.fridgeIds, el.dataset.wizFridgeId);
        render();
      });
    });
    document.getElementById('btn-wiz-fridge-clear')?.addEventListener('click', () => {
      state.profile.fridgeIds = [];
      render();
    });
  }

  function triggerSwipe(verdict) {
    const card = document.getElementById('active-swipe-card');
    if (!card || card.dataset.swiping === '1') return;
    card.dataset.swiping = '1';
    const recipeId = card.dataset.recipeId;
    const dir = verdict === 'like' ? 1 : -1;
    card.style.transition = 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease-out';
    card.style.transform = `translate3d(${dir * 360}px, 14px, 0) rotate(${dir * 14}deg)`;
    card.style.opacity = '0';
    const bgCard = card.parentElement?.querySelector('.swipe-card.bg-card');
    if (bgCard) {
      bgCard.style.transform = 'scale(1) translate3d(0, 0, 0)';
      bgCard.style.opacity = '1';
    }
    setTimeout(() => {
      state.profile.swipes[recipeId] = verdict;
      state.profile.swipeHistory.push(recipeId);
      render();
    }, 210);
  }

  function bindSwipeCard() {
    const card = document.getElementById('active-swipe-card');
    if (!card) return;
    const likeBadge = document.getElementById('badge-like');
    const nopeBadge = document.getElementById('badge-nope');
    let startX = 0, currentX = 0, dragging = false;

    const onStart = x => {
      if (card.dataset.swiping === '1') return;
      dragging = true;
      startX = x;
      currentX = 0;
      card.classList.add('dragging');
    };
    const onMove = x => {
      if (!dragging) return;
      currentX = x - startX;
      card.style.transform = `translate3d(${currentX}px, 0, 0) rotate(${currentX * 0.045}deg)`;
      const ratio = Math.min(1, Math.abs(currentX) / 90);
      if (likeBadge) likeBadge.style.opacity = currentX > 10 ? String(ratio) : '0';
      if (nopeBadge) nopeBadge.style.opacity = currentX < -10 ? String(ratio) : '0';
    };
    const onEnd = () => {
      if (!dragging) return;
      dragging = false;
      card.classList.remove('dragging');
      if (currentX > 85) triggerSwipe('like');
      else if (currentX < -85) triggerSwipe('dislike');
      else {
        card.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
        if (likeBadge) likeBadge.style.opacity = '0';
        if (nopeBadge) nopeBadge.style.opacity = '0';
      }
    };

    card.addEventListener('pointerdown', e => { card.setPointerCapture(e.pointerId); onStart(e.clientX); });
    card.addEventListener('pointermove', e => onMove(e.clientX));
    card.addEventListener('pointerup', onEnd);
    card.addEventListener('pointercancel', onEnd);
  }

  function getActiveMemberContext(plan) {
    const baseTargets = (plan && plan.targets) || window.RationEngine.calcDailyTargets(state.profile);
    const members = Array.isArray(baseTargets.members) && baseTargets.members.length > 1 ? baseTargets.members : null;
    if (!members) {
      return { hasMembers: false, mIdx: 0, member: null, relMult: 1, targetKcal: baseTargets.kcal, members: null, baseTargets };
    }
    const mIdx = Math.max(0, Math.min(Number(state.activeDiaryMember) || 0, members.length - 1));
    const member = members[mIdx];
    const relMult = Number(member.relToPrimary) || (member.kcal / Math.max(1, members[0].kcal)) || 1;
    return { hasMembers: true, mIdx, member, relMult, targetKcal: member.kcal, members, baseTargets };
  }

  function renderCheckoutReceiptCard(summary, { ownedSavings, isOver, diff, toBuyCount }) {
    const isSplit = Boolean(state.cartSplitMode && summary.multiStoreSplit);
    const store = summary.store;
    const allItems = summary.shoppingList || [];
    const totalCount = allItems.length;
    const boughtCount = allItems.filter(i => i.owned).length;
    const progressPct = totalCount > 0 ? Math.round((boughtCount / totalCount) * 100) : 0;
    const checkoutTotal = isSplit ? summary.multiStoreSplit.remainingTotal : summary.remainingToBuyTotal;
    const purchasedSum = Math.max(0, Math.round((summary.totalCost || 0) - checkoutTotal));
    const storeAccent = store.color || 'var(--brand)';
    const storeAccentSoft = store.bg || 'var(--brand-soft)';

    const storeBadgesHtml = isSplit
      ? `<div class="receipt-store-stack">${summary.multiStoreSplit.groups.slice(0, 3).map(g =>
          `<span class="receipt-store-logo" style="background:${g.store.bg || 'var(--brand-soft)'}; color:${g.store.color || 'var(--brand)'};">${escapeHtml(g.store.short || g.store.name[0])}</span>`
        ).join('')}</div>`
      : `<div class="sc-store-badge-lg" style="background:${storeAccentSoft};">${window.Visuals.getStoreLogoSvg(store.id)}</div>`;

    const storeTitle = isSplit
      ? `Выгодно по ${summary.multiStoreSplit.groups.length} маг.`
      : store.name;

    // Сравнение с базовой/дорогой сетью или скидки/экономия дома
    const savingsAmount = isSplit && summary.multiStoreSplit.savingsVsCurrent > 0
      ? summary.multiStoreSplit.savingsVsCurrent
      : (ownedSavings > 0 ? ownedSavings : (summary.promoSavings > 0 ? summary.promoSavings : 0));
    const savingsLabel = isSplit && summary.multiStoreSplit.savingsVsCurrent > 0
      ? `Сплит −${window.RationEngine.formatRub(savingsAmount)}`
      : (ownedSavings > 0
        ? `Дома −${window.RationEngine.formatRub(ownedSavings)}`
        : (summary.promoSavings > 0
          ? `Скидки −${window.RationEngine.formatRub(summary.promoSavings)}`
          : summary.periodMeta.short));

    // Разбивка по категориям для раскрывающегося блока «Детали чека»
    const catMap = {};
    allItems.forEach(it => {
      const c = it.cat || 'Другое';
      if (!catMap[c]) catMap[c] = { name: c, total: 0, count: 0, done: 0 };
      catMap[c].total += Number(it.price) || 0;
      catMap[c].count += 1;
      if (it.owned) catMap[c].done += 1;
    });
    const catRowsHtml = Object.values(catMap).map(c => `
      <div class="sc-cat-breakdown-row">
        <span>${escapeHtml(c.name)}<span class="sc-cat-count tabular">(${c.done}/${c.count})</span></span>
        <span class="sc-leader-line"></span>
        <span class="sc-receipt-val tabular">${window.RationEngine.formatRub(c.total)}</span>
      </div>
    `).join('');

    // Детерминированный SVG-штрихкод + серийник
    const serialCode = String(store.id || 'BAG').toUpperCase().slice(0, 3);
    const serial = `SB-W${state.weekNumber}-${serialCode}-${String(totalCount).padStart(3, '0')}`;
    let seed = 0;
    const seedStr = `${serial}-${Math.round(checkoutTotal)}`;
    for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
    let bx = 2;
    const barRects = [];
    while (bx < 244) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const bw = (seed % 3) + 1;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const bgap = (seed % 2) + 1.5;
      barRects.push(`<rect x="${bx.toFixed(1)}" y="0" width="${bw}" height="28" rx="0.4" fill="currentColor"/>`);
      bx += bw + bgap;
    }

    // Зигзаг-перфорация снизу
    const teeth = 22, zw = 360, zh = 11, zstep = zw / teeth;
    let zigzagD = `M 0 0 L ${zw} 0 `;
    for (let i = teeth; i > 0; i--) {
      zigzagD += `L ${((i - 0.5) * zstep).toFixed(1)} ${zh} L ${((i - 1) * zstep).toFixed(1)} 0 `;
    }
    zigzagD += 'Z';

    const detailsOpen = Boolean(state.cartDetailsOpen);
    const packDiff = Math.round((summary.eatenCost + summary.leftoverValue) - summary.totalCost);

    return `
      <section class="sc-receipt-wrapper ${isOver ? 'is-over' : ''}" style="--sc-store-accent:${storeAccent};" aria-label="Чек корзины">
        <div class="sc-receipt-tape" aria-hidden="true"></div>
        <div class="sc-receipt-card">
          <div class="sc-receipt-accent-strip" aria-hidden="true"></div>
          <span class="sc-receipt-notch left" aria-hidden="true"></span>
          <span class="sc-receipt-notch right" aria-hidden="true"></span>

          <div class="sc-receipt-head">
            <div class="sc-receipt-store-info">
              ${storeBadgesHtml}
              <div style="min-width:0;">
                <div class="sc-receipt-store-name">${escapeHtml(storeTitle)}</div>
                <div class="sc-receipt-meta tabular">
                  <span>${summary.periodMeta.short}</span>
                  <span>·</span>
                  <span>${totalCount} поз.</span>
                </div>
              </div>
            </div>
            <div class="sc-savings-pill tabular ${isOver ? 'is-higher' : (savingsAmount > 0 ? '' : 'is-base')}">
              ${isOver
                ? `<span>+${window.RationEngine.formatRub(-diff)} сверх</span>`
                : `<span>${savingsLabel}</span>`}
            </div>
          </div>

          <div class="sc-receipt-tear-divider"></div>

          <div class="sc-receipt-row main">
            <span class="sc-receipt-label">${isOver ? 'ИТОГО' : 'Осталось на кассе'}</span>
            <span class="sc-leader-line"></span>
            <span class="sc-receipt-total-big tabular">${window.RationEngine.formatRub(checkoutTotal)}</span>
          </div>

          <div class="sc-receipt-row">
            <span class="sc-receipt-label">Уже дома / в корзине</span>
            <span class="sc-leader-line"></span>
            <span class="sc-receipt-val accent tabular">${window.RationEngine.formatRub(purchasedSum)}</span>
          </div>

          <div class="sc-receipt-row" style="margin-bottom:0;">
            <span class="sc-receipt-label">Весь набор (${summary.periodMeta.short})</span>
            <span class="sc-leader-line"></span>
            <span class="sc-receipt-val muted tabular">${window.RationEngine.formatRub(summary.totalCost)}</span>
          </div>

          <div class="sc-receipt-subnote tabular">
            съедим ${window.RationEngine.formatRub(summary.eatenCost)} · запас ${window.RationEngine.formatRub(summary.leftoverValue)}${Math.abs(packDiff) >= 15 ? ` · упаковки ${packDiff > 0 ? '−' : '+'}${window.RationEngine.formatRub(Math.abs(packDiff))}` : ''}
          </div>

          <div class="sc-receipt-progress-wrap">
            <div class="sc-receipt-progress-head">
              <span>Прогресс закупки</span>
              <strong class="tabular">${boughtCount} / ${totalCount} отмечено</strong>
            </div>
            <div class="sc-progress-track">
              <div class="sc-progress-fill" style="width:${progressPct}%;"></div>
            </div>
          </div>

          <button type="button" class="sc-receipt-details-toggle" id="sc-details-toggle" aria-expanded="${detailsOpen}" aria-controls="sc-details-panel">
            <span>Детали чека по категориям</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </button>

          <div class="sc-receipt-details-panel ${detailsOpen ? 'open' : ''}" id="sc-details-panel">
            <div class="sc-receipt-details-inner">
              <div class="sc-receipt-details-list">${catRowsHtml}</div>
            </div>
          </div>

          <div class="sc-receipt-barcode-wrap">
            <svg class="sc-barcode-svg" viewBox="0 0 248 28" preserveAspectRatio="none" aria-hidden="true">${barRects.join('')}</svg>
            <div class="sc-barcode-serial tabular">${serial} · ${summary.priceCalcMode === 'grams' ? 'весовые по граммам' : 'целые упаковки'}</div>
          </div>
        </div>

        <div class="sc-receipt-zigzag" aria-hidden="true">
          <svg viewBox="0 0 360 11" preserveAspectRatio="none"><path fill="var(--sc-receipt-bg)" d="${zigzagD}"></path></svg>
        </div>
      </section>
    `;
  }

  // ==================== RESULTS DASHBOARD ====================
  function renderDashboard() {
    const p = state.profile;
    const plan = state.plan;
    const summary = window.RationEngine.computePlanSummary(plan, p, state.ownedIngredients, {
      usePromos: state.usePromos,
      customRecipes: state.customRecipes,
      recipeEdits: state.recipeEdits,
    });
    const budget = Number(p.weeklyBudget) || 6000;
    const isSplitActive = Boolean(state.cartSplitMode && summary.multiStoreSplit);
    const effectiveToBuyTotal = isSplitActive ? summary.multiStoreSplit.remainingTotal : summary.remainingToBuyTotal;
    const ownedSavings = Math.max(0, summary.totalCost - summary.remainingToBuyTotal);
    const diff = budget - effectiveToBuyTotal;
    const isOver = diff < 0;
    const toBuyCount = summary.shoppingList.filter(i => !i.owned).length;
    const leftoversCount = summary.nextWeekLeftovers.length;
    const mCtx = getActiveMemberContext(plan);
    const kpiKcal = Math.round(summary.avgDayKcal * mCtx.relMult);
    const kpiP = Math.round(summary.avgDayP * mCtx.relMult);
    const kpiF = Math.round(summary.avgDayF * mCtx.relMult);
    const kpiC = Math.round(summary.avgDayC * mCtx.relMult);
    const memberTag = mCtx.hasMembers ? ` · ${mCtx.member.gender === 'female' ? '👩' : '👨'} ${escapeHtml(mCtx.member.name)}` : '';

    const isStoreFocus = state.activeTab === 'shopping' && Boolean(state.storeMode);

    return `
      <div class="dashboard-container ${state._animateCards ? 'anim-cards-enter' : ''}">
        <h1 class="sr-only">Сытый Бэг - ${{ menu: 'Меню', diary: 'Дневник', shopping: 'Корзина', fridge: 'Остатки', analytics: 'Итоги', settings: 'Настройки' }[state.activeTab] || 'Меню'}</h1>
        ${state.isSharedView && !isStoreFocus ? `
          <div class="share-banner">
            <div><strong>Открыта совместная корзина семьи</strong> - вычёркивай купленное и делись обновлённой ссылкой.</div>
            <button id="btn-dismiss-shared" class="btn-secondary" style="padding:6px 10px; font-size:12px;">Скрыть</button>
          </div>
        ` : ''}

        ${!isStoreFocus && !state.hideDashHero ? `
          <div class="dash-hero">
            <img class="dash-hero-bg" src="brand_banner.jpg" alt="" decoding="async" fetchpriority="high" />
            <div class="dash-hero-actions">
              <button id="btn-header-settings" class="dash-hero-action-btn dash-settings-trigger ${state.activeTab === 'settings' ? 'active' : ''}" type="button" data-tab="settings" aria-label="Настройки" title="Настройки"><img class="dash-settings-icon" src="tab_settings.png" alt="" decoding="async" /></button>
              <button id="btn-hide-hero" class="dash-hero-close" type="button" aria-label="Скрыть верхнюю плашку" title="Скрыть плашку">${window.Visuals.icon('x', 14)}</button>
            </div>
            <div class="dash-hero-content">
              <div class="dash-hero-main">
                <img class="dash-hero-logo" src="brand_logo.png" alt="Сытый Бэг" decoding="async" fetchpriority="high" />
                <div class="dash-hero-text">
                  <div class="dash-hero-top">
                    <span class="dash-hero-title">Сытый Бэг</span>
                    <span class="brand-badge dash-hero-cycle">ЦИКЛ ${state.weekNumber} · ${summary.periodMeta.short.toUpperCase()}</span>
                  </div>
                  <div class="dash-hero-sub">
                    ${summary.store.name}${state.location?.city ? ` (${escapeHtml(state.location.city.split(',')[0].trim())})` : ''} ·
                    ${p.adults} взр.${p.hasKids ? ` + ${p.kidsCount} реб.` : ''} ·
                    Бюджет: ${window.RationEngine.formatRub(budget)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ` : !isStoreFocus && !state.hideMiniHeader ? `
          <div class="dash-mini-header">
            <button id="btn-header-theme-toggle" class="theme-toggle" type="button" role="switch" aria-checked="${document.documentElement.classList.contains('theme-dark') ? 'true' : 'false'}" aria-label="Переключить тему" title="Переключить тему">
              <span class="theme-thumb" aria-hidden="true"></span>
              <span class="theme-icon moon" aria-hidden="true">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                  <path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.8 6.8 0 0 0 10.7 10.7Z" fill="currentColor"/>
                </svg>
              </span>
              <span class="theme-icon sun" aria-hidden="true">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="4.5" fill="currentColor"/>
                  <path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </span>
            </button>
            <div class="dash-mini-brand is-centered">
              <img class="brand-wordmark brand-wordmark-light" src="brand_wordmark_light.png" alt="Сытый Бэг" decoding="async" />
              <img class="brand-wordmark brand-wordmark-dark" src="brand_wordmark_dark.png" alt="Сытый Бэг" decoding="async" />
            </div>
            <div class="dash-mini-actions">
              <button id="btn-header-settings" class="dash-mini-settings-btn dash-settings-trigger ${state.activeTab === 'settings' ? 'active' : ''}" type="button" data-tab="settings" aria-label="Настройки" title="Настройки">
                <img class="dash-settings-icon" src="tab_settings.png" alt="" decoding="async" />
              </button>
              <button id="btn-hide-mini-header" class="dash-mini-close-btn" type="button" aria-label="Скрыть верхнюю шапку" title="Скрыть шапку">
                ${window.Visuals.icon('x', 14)}
              </button>
            </div>
          </div>
        ` : !isStoreFocus ? `
          <div class="dash-mini-restore-wrap">
            <button id="btn-show-mini-header" class="dash-mini-restore-btn" type="button" aria-label="Показать шапку и настройки" title="Показать шапку и настройки">
              <span class="dash-mini-restore-handle" aria-hidden="true"></span>
            </button>
          </div>
        ` : ''}

        ${!isStoreFocus ? `
          <div class="tab-bar tab-bar-5 has-sliding-pill">
            <span class="tab-active-pill" aria-hidden="true"></span>
            <button class="tab-btn ${state.activeTab === 'menu' ? 'active' : ''}" data-tab="menu"><img class="tab-icon-img" src="tab_menu.png" alt="" decoding="async" /><span>Меню</span></button>
            <button class="tab-btn ${state.activeTab === 'diary' ? 'active' : ''}" data-tab="diary"><img class="tab-icon-img" src="tab_diary.png" alt="" decoding="async" /><span>Дневник</span></button>
            <button class="tab-btn ${state.activeTab === 'shopping' ? 'active' : ''}" data-tab="shopping"><span class="tab-icon-wrap"><img class="tab-icon-img" src="tab_shopping.png" alt="" decoding="async" />${toBuyCount > 0 ? `<em class="tab-count-badge">${toBuyCount}</em>` : ''}</span><span>Корзина</span></button>
            <button class="tab-btn ${state.activeTab === 'fridge' ? 'active' : ''}" data-tab="fridge"><img class="tab-icon-img" src="tab_fridge.png" alt="" decoding="async" /><span>Остатки</span></button>
            <button class="tab-btn ${state.activeTab === 'analytics' ? 'active' : ''}" data-tab="analytics"><img class="tab-icon-img" src="tab_analytics.png" alt="" decoding="async" /><span>Итоги</span></button>
          </div>
        ` : ''}

        ${state.activeTab === 'shopping' && !isStoreFocus ? `
          ${renderCheckoutReceiptCard(summary, { ownedSavings, isOver, diff, toBuyCount })}

          ${isOver ? `
            <div class="callout warn" style="margin-top:0; margin-bottom:12px; align-items:center; justify-content:space-between; flex-wrap:wrap;">
              <div>
                <strong>Чек выше бюджета на ${window.RationEngine.formatRub(-diff)}</strong><br/>
                <span style="font-size:13.5px;">Заменим самые дорогие блюда на более выгодные или вычеркни то, что уже есть дома.</span>
              </div>
              <button id="btn-optimize-budget" class="btn-accent">Уложить в бюджет</button>
            </div>
          ` : ''}

          <div class="sc-floating-cta-wrap">
            <button type="button" id="btn-toggle-store-mode" class="sc-floating-cta">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="9" cy="20" r="1.4"/>
                <circle cx="18" cy="20" r="1.4"/>
                <path d="M2.5 3.5H5l2.4 11a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 1.9-1.5l1.5-7H6.2"/>
              </svg>
              <span>За покупками</span>
              <span class="sc-cta-badge tabular">${toBuyCount}</span>
            </button>
          </div>
        ` : state.activeTab === 'analytics' ? `
          <div class="dash-summary-strip dash-summary-2 tabular">
            <div class="kpi-card">
              <div class="kpi-label" style="display:flex; align-items:center; gap:5px;">${uiIcon('kcal_gauge')} Среднее КБЖУ / день${memberTag}</div>
              <div class="kpi-value">${kpiKcal} ккал</div>
              <div class="kpi-sub">Цель: ${mCtx.targetKcal} ккал</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label" style="display:flex; align-items:center; gap:5px;">${uiIcon('macro_pie')} Баланс Б / Ж / У</div>
              <div class="kpi-value" style="font-size:14px; margin-top:4px;">${macroPills(0, kpiP, kpiF, kpiC, { showKcal: false, large: true, unit: 'г' })}</div>
              <div class="kpi-sub">в среднем за день</div>
            </div>
          </div>
        ` : ''}

        <div class="tab-content-stage">
          ${state.activeTab === 'menu' ? renderMenuTab(plan, summary) : ''}
          ${state.activeTab === 'diary' ? renderDiaryTab(plan, summary) : ''}
          ${state.activeTab === 'shopping' ? renderShoppingTab(summary) : ''}
          ${state.activeTab === 'fridge' ? renderFridgeTab(summary) : ''}
          ${state.activeTab === 'analytics' ? renderAnalyticsTab(plan, summary) : ''}
          ${state.activeTab === 'settings' ? renderSettingsTab(summary, budget) : ''}
        </div>

      </div>
      </div>
    `;
  }

  function renderMenuTab(plan, summary) {
    const activeYmd = getActiveDiaryYmd(plan);
    const planDayIdx = findPlanDayIndexByYmd(plan, activeYmd);
    const hasActivePlanDay = planDayIdx >= 0 && Boolean(plan.days[planDayIdx]);
    const promos = state.usePromos ? summary.promos : null;
    const storeFactor = window.RationEngine.getStorePriceFactor(summary.store);
    const mCtx = getActiveMemberContext(plan);
    const relMult = mCtx.relMult;
    const boosters = hasActivePlanDay ? window.RationEngine.getMemberDailyBoosters(state.profile, planDayIdx) : [];

    const useWebAnim = Boolean(state._useWebAnimDayFlip);
    const swipeDirCls = useWebAnim
      ? ''
      : (state.daySlideDir === 'left'
          ? 'slide-from-left'
          : (state.daySlideDir === 'right' ? 'slide-from-right' : ''));

    const renderDaySlideHtml = (targetYmd, isPeek = false) => {
      const targetIdx = findPlanDayIndexByYmd(plan, targetYmd);
      const dateMeta = getDateMeta(targetYmd);
      if (targetIdx < 0 || !plan.days[targetIdx] || !summary.daySummaries[targetIdx]) {
        const emptyHtml = `
          <div class="menu-day-header-row">
            <h2 class="day-heading">${escapeHtml(dateMeta.dayName)} <span style="font-size:15px; font-weight:700; color:var(--ink-muted);">${dateMeta.dateStr}</span></h2>
            ${!dateMeta.isToday ? `<button type="button" class="diary-today-jump-btn" data-diary-ymd="${getTodayYmd()}">Сегодня</button>` : ''}
          </div>
          <div class="panel menu-empty-day-card">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px;">
              <span class="diary-unplanned-badge">Меню не рассчитывалось</span>
              <span style="font-size:12px; color:var(--ink-muted); font-weight:700;">${dateMeta.dayShort}, ${dateMeta.dateStr}</span>
            </div>
            <div style="font-weight:800; font-size:16px; color:var(--ink); margin-bottom:5px;">На этот день нет рассчитанного меню</div>
            <div style="font-size:13px; color:var(--ink-muted); line-height:1.45; margin-bottom:14px;">
              Можешь открыть этот день в Дневнике и свободно добавлять свои блюда и перекусы, или рассчитать новый рацион.
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <button type="button" class="btn-primary" data-goto-diary-ymd="${targetYmd}" style="justify-content:center; min-height:42px; font-size:13px; padding:8px 10px;">🔥 В Дневник</button>
              <button type="button" class="btn-secondary" data-regen-menu-today="1" style="justify-content:center; min-height:42px; font-size:13px; padding:8px 10px;">✨ Рассчитать меню</button>
            </div>
          </div>
        `;
        return isPeek ? emptyHtml.replace(/\sid="[^"]+"/g, '') : emptyHtml;
      }

      const day = plan.days[targetIdx];
      const daySum = summary.daySummaries[targetIdx];
      const dKey = getDiaryKey(targetYmd, mCtx.mIdx);
      const dayLogs = (state.dayLogs && state.dayLogs[dKey]) || {};
      const html = `
        <div class="menu-day-header-row">
          <h2 class="day-heading">${day.dayName}</h2>
          <div class="menu-day-header-actions">
            <button id="btn-open-fridge-finder" class="btn-secondary btn-fridge-finder">🧊 Из дома</button>
            <button id="btn-open-craving" class="btn-accent btn-craving">${uiIcon('magic_wand')} Хочу блюдо</button>
          </div>
        </div>
        <div style="font-size:13px; color:var(--ink-muted); font-weight:700; margin-bottom:10px; display:flex; align-items:center; flex-wrap:wrap; gap:6px;" class="tabular">
          <span>План${mCtx.hasMembers ? ` (${escapeHtml(mCtx.member.name)})` : ''}:</span>
          ${macroPills(daySum.dKcal * relMult, daySum.dP * relMult, daySum.dF * relMult, daySum.dC * relMult)}
          <span>· ≈ ${window.RationEngine.formatRub(daySum.dCost)}</span>
        </div>

        <div class="meals-grid">
        ${Object.keys(day.meals || {}).length === 0 ? `
          <div class="panel" style="text-align:center; padding:18px 14px; color:var(--ink-muted); font-size:13.5px;">
            В этом дне пока нет блюд. Нажми «Добавить приём пищи» ниже, чтобы собрать день с нуля.
          </div>
        ` : Object.entries(day.meals).map(([mealKey, entry]) => {
          if (entry.skipped) {
            return `
              <div class="meal-skipped-row">
                <div>
                  <strong>🥂 ${window.RationEngine.getMealLabel(mealKey)}: ем не дома</strong>
                  <div style="font-size:12px; color:var(--ink-muted);">Продукты вычтены из корзины</div>
                </div>
                <button type="button" class="btn-secondary" style="padding:6px 12px; font-size:12.5px;" data-unskip-meal="${mealKey}" data-day-idx="${day.dayIndex}">Вернуть</button>
              </div>
            `;
          }
          const rawR = window.RationEngine.findRecipe(entry.recipeId, state.customRecipes);
          if (!rawR) return '';
          const r = window.RationEngine.resolveRecipe(rawR, state.recipeEdits, state.profile.dislikes);
          const scale = (entry.calScale || 1) * relMult;
          const extraGuests = Number(entry.extraGuests) || 0;
          const effPortion = Math.max(1, (entry.portionFactor || 1) + extraGuests);
          const kcal = Math.round(r.kcal * scale);
          const p = Math.round(r.p * scale);
          const f = Math.round(r.f * scale);
          const c = Math.round(r.c * scale);
          const cInfo = window.RationEngine.calcRecipeCookedPer100(r, scale);
          const mealCost = Math.round(window.RationEngine.calcRecipeBaseCost(r, storeFactor, promos) * effPortion * (entry.calScale || 1));
          const portionLabel = extraGuests > 0
            ? `👥 +${extraGuests} гост.`
            : (mCtx.hasMembers
              ? (Math.abs(relMult - 1) < 0.08 ? `1 порция (${mCtx.member.sharePct}%)` : `порция ×${relMult.toFixed(1)} (${mCtx.member.sharePct}%)`)
              : (entry.portionFactor > 1 ? `семья ×${entry.portionFactor}` : '1 порция'));
          const sharedHint = summary.sharedBaseMap?.[`${day.dayIndex}_${mealKey}`] || null;
          const photo = window.Visuals.getRecipePhoto(r);
          const log = dayLogs[mealKey] || { eaten: false, mult: 1 };
          const isNowMeal = getDayDateInfo(day.dayIndex, plan).isToday && !log.eaten && mealKey === getCurrentMealSlotByTime();

          return `
            <div class="meal-card ${log.eaten ? 'is-eaten' : ''} ${isNowMeal ? 'is-now-meal' : ''}">
              <div class="meal-photo-wrap" data-open-recipe="${r.id}" data-day-idx="${day.dayIndex}" data-meal-key="${mealKey}" role="button" tabindex="0" aria-label="Открыть рецепт ${escapeHtml(r.name)}">
                <img src="${photo}" alt="${r.name}" loading="eager" decoding="${isPeek ? 'async' : 'sync'}" />
                <div class="meal-photo-badges">
                  <span class="meal-type-glass">${escapeHtml(entry.extraMealLabel || window.RationEngine.getMealLabel(mealKey))}</span>
                  <span class="meal-time-glass tabular">${entry.isSoupPotRepeat ? '5 мин · разогреть' : `${r.time} мин`}</span>
                </div>
                ${(entry.isSoupPotCookDay || entry.isSoupPotRepeat || entry.isBatchCookDay || entry.isBatchRepeat || r.trend2026 || r.isEdited) ? `
                  <div class="meal-photo-bottom-tags">
                    ${entry.isSoupPotCookDay ? `<span class="soup-pot-badge">🍲 Кастрюля (${entry.soupPotDays || 2} дн.)</span>` : ''}
                    ${entry.isSoupPotRepeat ? '<span class="soup-repeat-badge">♻️ Из кастрюли</span>' : ''}
                    ${r.isEdited ? '<span class="meal-type-glass" style="background:rgba(217,119,6,0.94);">✏️ Изменён состав</span>' : ''}
                    ${r.trend2026 ? '<span class="meal-type-glass" style="background:rgba(5,150,105,0.92);">Новинка</span>' : ''}
                    ${entry.isBatchCookDay ? '<span class="batch-badge">На 2 дня</span>' : ''}
                    ${entry.isBatchRepeat ? '<span class="batch-badge">Из заготовки</span>' : ''}
                  </div>
                ` : ''}
              </div>
              <div class="meal-body">
                <div>
                  <div class="meal-title-row">
                    <h3 class="meal-name" data-open-recipe="${r.id}" data-day-idx="${day.dayIndex}" data-meal-key="${mealKey}" role="button" tabindex="0">${r.name}</h3>
                    <div class="meal-vote-btns">
                      <button type="button" class="vote-btn ${state.profile.swipes?.[r.id] === 'like' ? 'active-like' : ''}" data-vote-recipe="${r.id}" data-vote-dir="like" title="Любимое блюдо (показывать чаще)">${uiIcon('heart')}</button>
                      <button type="button" class="vote-btn ${state.profile.swipes?.[r.id] === 'dislike' ? 'active-dislike' : ''}" data-vote-recipe="${r.id}" data-vote-dir="dislike" data-day-idx="${day.dayIndex}" data-meal-key="${mealKey}" title="Не предлагать и заменить">${uiIcon('thumb_down')}</button>
                    </div>
                  </div>
                  <div class="meal-meta-sub tabular">
                    <span class="meal-portion-label">Порция ~${cInfo.portionCookedG} г · ${portionLabel}</span>
                    ${macroPills(kcal, p, f, c)}
                  </div>
                  <div class="meal-per100-hint tabular">
                    на 100 г: ${cInfo.per100.kcal} ккал · Б ${cInfo.per100.p} / Ж ${cInfo.per100.f} / У ${cInfo.per100.c}
                  </div>
                  ${sharedHint ? `
                    <div class="shared-base-hint">
                      ${sharedHint.type === 'cook'
                        ? `🔄 Заготовь ${sharedHint.baseName} с запасом — пригодится в ${sharedHint.partnerDay}`
                        : `⚡ Быстрее: ${sharedHint.baseName} уже с ${sharedHint.partnerDay}`}
                    </div>
                  ` : ''}
                </div>
                <div class="meal-footer">
                  <div class="meal-price tabular">≈ ${window.RationEngine.formatRub(mealCost)}</div>
                  <div class="meal-footer-actions">
                    <button class="btn-recipe-highlight" data-open-recipe="${r.id}" data-day-idx="${day.dayIndex}" data-meal-key="${mealKey}">${uiIcon('chef_hat')} Рецепт</button>
                    ${(entry.isExtraMeal || String(mealKey).startsWith('extra_'))
                      ? `<button class="btn-secondary" style="padding:7px 11px; font-size:12.5px; color:#DC2626; border-color:rgba(220,38,38,0.3); gap:5px;" data-remove-extra-meal="${mealKey}" data-day-idx="${day.dayIndex}">${window.Visuals.icon('x', 13)} Убрать</button>`
                      : `<button class="btn-secondary" style="padding:7px 11px; font-size:12.5px;" data-swap-meal="${mealKey}" data-day-idx="${day.dayIndex}">${window.Visuals.icon('refresh', 13)} Замена</button>`}
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('')}
        </div>
      `;
      return isPeek ? html.replace(/\sid="[^"]+"/g, '') : html;
    };

    return `
      ${renderDiaryDatePills(plan, summary, activeYmd, relMult, mCtx.mIdx)}

      ${mCtx.hasMembers ? `
        <div class="family-shares-bar family-shares-compact tabular">
          ${mCtx.members.map((m, idx) => `
            <button type="button" class="family-share-chip ${idx === mCtx.mIdx ? 'active' : ''}" data-select-member="${idx}">
              ${m.gender === 'female' ? '👩' : '👨'} ${escapeHtml(m.name)} · ${m.kcal} ккал (${m.sharePct}%)
            </button>
          `).join('')}
        </div>
      ` : ''}

      ${(() => {
        const prevYmd = addDaysYmd(activeYmd, -1);
        const nextYmd = addDaysYmd(activeYmd, 1);
        window._pendingMenuPeeksInjector = useWebAnim ? () => {
          const track = document.getElementById('menu-swipe-area');
          if (!track || state.activeTab !== 'menu' || getActiveDiaryYmd(state.plan) !== activeYmd) return;
          if (track.querySelector('.menu-carousel-peek')) return;
          const prevEl = document.createElement('div');
          prevEl.className = 'menu-carousel-peek is-prev';
          prevEl.setAttribute('aria-hidden', 'true');
          prevEl.setAttribute('inert', '');
          prevEl.innerHTML = renderDaySlideHtml(prevYmd, true);
          track.insertBefore(prevEl, track.firstChild);

          const nextEl = document.createElement('div');
          nextEl.className = 'menu-carousel-peek is-next';
          nextEl.setAttribute('aria-hidden', 'true');
          nextEl.setAttribute('inert', '');
          nextEl.innerHTML = renderDaySlideHtml(nextYmd, true);
          track.appendChild(nextEl);
        } : null;
        return `
          <div class="menu-carousel-viewport">
            <div id="menu-swipe-area" class="menu-swipe-area menu-carousel-track ${swipeDirCls}">
              ${!useWebAnim ? `<div class="menu-carousel-peek is-prev" aria-hidden="true" inert>${renderDaySlideHtml(prevYmd, true)}</div>` : ''}
              <div class="menu-carousel-active">${renderDaySlideHtml(activeYmd, false)}</div>
              ${!useWebAnim ? `<div class="menu-carousel-peek is-next" aria-hidden="true" inert>${renderDaySlideHtml(nextYmd, true)}</div>` : ''}
            </div>
          </div>
        `;
      })()}

      ${hasActivePlanDay ? `
        <div style="margin-top:10px;">
          <button type="button" id="btn-menu-add-meal" class="btn-secondary" style="width:100%; justify-content:center; min-height:42px; font-weight:800; border-style:dashed;">
            ➕ Добавить приём пищи в этот день
          </button>
        </div>
      ` : ''}

      ${boosters.length > 0 ? `
        <div class="boosters-card">
          <div style="font-weight:800; font-size:14.5px; margin-bottom:8px;">⚡ Личный добор-перекус (без отдельной готовки)</div>
          ${boosters.map(b => `
            <div class="booster-row tabular">
              <div>
                <div style="font-weight:800; font-size:13.5px;">${b.gender === 'female' ? '👩' : '👨'} Для ${escapeHtml(b.memberName)} (${b.goal === 'gain' ? 'масснабор' : 'высокая норма'} · ${b.targetKcal} ккал)</div>
                <div style="font-size:13px; margin-top:2px;">${b.emoji} <strong>${b.title}</strong></div>
                <div style="font-size:12px; color:var(--ink-muted);">${b.items}</div>
              </div>
              <div class="booster-macros">
                <strong>+${b.kcal} ккал</strong>
                <span>Б ${b.p} / Ж ${b.f} / У ${b.c}</span>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${(() => {
        const myRecipesCount = Array.isArray(state.customRecipes) ? state.customRecipes.length : 0;
        const activeDayObj = hasActivePlanDay ? plan.days[planDayIdx] : null;
        const activeMealsCount = activeDayObj?.meals ? Object.keys(activeDayObj.meals).length : 0;
        return `
          <div class="menu-custom-recipes-actions">
            <button type="button" id="btn-menu-create-recipe" class="menu-cr-card-btn">
              <img class="menu-cr-card-icon" src="icon_create_recipe.png" alt="" decoding="async" />
              <span class="menu-cr-card-label">Создать рецепт</span>
            </button>
            <button type="button" id="btn-open-my-recipes" class="menu-cr-card-btn">
              <img class="menu-cr-card-icon" src="icon_my_recipes.png" alt="" decoding="async" />
              <span class="menu-cr-card-label">Мои рецепты${myRecipesCount > 0 ? ` <span class="menu-cr-count">${myRecipesCount}</span>` : ''}</span>
            </button>
          </div>
          ${hasActivePlanDay && activeMealsCount > 0 ? `
            <div class="menu-clear-day-wrap">
              <button type="button" id="btn-menu-clear-day" class="btn-secondary menu-clear-day-btn" data-day-idx="${planDayIdx}">
                🗑️ Очистить день
              </button>
            </div>
          ` : ''}
        `;
      })()}
    `;
  }

  function getDiaryKey(dayRef, memberIdxOverride) {
    const mIdx = memberIdxOverride !== undefined
      ? (Number(memberIdxOverride) || 0)
      : (Number(state.activeDiaryMember) || 0);
    const ymd = resolveDiaryYmd(dayRef, state.plan);
    return mIdx > 0 ? `${ymd}_m${mIdx}` : ymd;
  }

  function renderDiaryTab(plan, summary) {
    const activeYmd = getActiveDiaryYmd(plan);
    const dateMeta = getDateMeta(activeYmd);
    const planDayIdx = findPlanDayIndexByYmd(plan, activeYmd);
    const day = planDayIdx >= 0 ? plan.days[planDayIdx] : null;
    const baseTargets = plan.targets || window.RationEngine.calcDailyTargets(state.profile);
    const hasMembers = Array.isArray(baseTargets.members) && baseTargets.members.length > 1;
    const mIdx = hasMembers ? Math.min(Number(state.activeDiaryMember) || 0, baseTargets.members.length - 1) : 0;
    const activeMember = hasMembers ? baseTargets.members[mIdx] : null;
    const targets = activeMember ? { kcal: activeMember.kcal, p: activeMember.p, f: activeMember.f, c: activeMember.c } : baseTargets;
    const relMult = activeMember ? (activeMember.relToPrimary || 1) : 1;
    const dKey = mIdx > 0 ? `${activeYmd}_m${mIdx}` : activeYmd;

    const dayLogs = (state.dayLogs && state.dayLogs[dKey]) || {};
    const dayExtras = (state.dayExtras && state.dayExtras[dKey]) || [];

    // Масштабируем план дня под выбранного участника (для пары), если на дату рассчитано меню
    const scaledDay = !day ? null : (relMult === 1 ? day : {
      ...day,
      meals: Object.fromEntries(
        Object.entries(day.meals).map(([k, v]) => [k, { ...v, calScale: (v.calScale || 1) * relMult }])
      ),
    });
    const fact = window.RationEngine.calcDayFact(scaledDay, dKey, targets, {
      customRecipes: state.customRecipes,
      recipeEdits: state.recipeEdits,
      dayLogs: state.dayLogs,
      dayExtras: state.dayExtras,
    });

    const pct = (val, max) => Math.min(100, Math.round((val / Math.max(1, max)) * 100));
    const remLabel = (rem, unit = 'г') => rem > 0 ? `ещё ${rem} ${unit}` : (rem === 0 ? 'в точку' : `+${Math.abs(rem)} ${unit}`);
    const deficitName = fact.topDeficit === 'p' ? 'белка' : (fact.topDeficit === 'f' ? 'жиров' : 'углеводов');

    const diarySlideCls = state._useWebAnimDayFlip
      ? ''
      : (state.daySlideDir === 'right' ? 'slide-from-right' : (state.daySlideDir === 'left' ? 'slide-from-left' : ''));

    const renderMealExtrasBlock = (mealExtras, mealKey) => {
      if (!mealExtras.length) return '';
      const exSum = mealExtras.reduce((a, ex) => ({
        kcal: a.kcal + (Number(ex.kcal) || 0),
        p: a.p + (Number(ex.p) || 0),
        f: a.f + (Number(ex.f) || 0),
        c: a.c + (Number(ex.c) || 0),
      }), { kcal: 0, p: 0, f: 0, c: 0 });
      const exKey = `${activeYmd}:${mealKey}`;
      const exOpen = Boolean(state.openDiaryExtras?.[exKey]);
      return `
        <details data-diary-extras-key="${exKey}" ${exOpen ? 'open' : ''} style="margin-top:8px; padding-top:8px; border-top:1px dashed var(--border);">
          <summary class="tabular" style="cursor:pointer; display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:12.5px; font-weight:700; color:var(--brand); list-style:none;">
            <span>🍽️ Добавлено (${mealExtras.length}) · ${Math.round(exSum.kcal)} ккал</span>
            <span style="font-size:11.5px; color:var(--ink-muted); font-weight:600;">Б ${Math.round(exSum.p)} / Ж ${Math.round(exSum.f)} / У ${Math.round(exSum.c)} ▾</span>
          </summary>
          <div class="extras-list tabular" style="margin-top:8px;">
            ${mealExtras.map(ex => `
              <div class="extra-row" style="padding:6px 8px;">
                <div class="extra-row-main" data-edit-extra="${ex.uid}" data-diary-ymd="${activeYmd}" role="button" tabindex="0" title="Нажмите, чтобы изменить граммы или КБЖУ">
                  <span style="margin-right:5px;">${ex.emoji || '🍽️'}</span>
                  <strong>${escapeHtml(ex.name)}</strong>
                  <span class="extra-qty">· ${ex.qty} ${ex.unit}</span>
                  <div class="extra-macros" style="margin-top:3px;">${macroPills(ex.kcal, ex.p, ex.f, ex.c)}</div>
                </div>
                <div class="extra-row-actions">
                  <button type="button" class="extra-edit-btn" data-edit-extra="${ex.uid}" data-diary-ymd="${activeYmd}" aria-label="Редактировать" title="Изменить">${window.Visuals.icon('edit', 13)}</button>
                  <button type="button" class="extra-del-btn" data-del-extra="${ex.uid}" data-diary-ymd="${activeYmd}" aria-label="Удалить" title="Удалить">${window.Visuals.icon('x', 13)}</button>
                </div>
              </div>
            `).join('')}
          </div>
        </details>
      `;
    };

    return `
      ${renderDiaryDatePills(plan, summary, activeYmd, relMult, mIdx, 'diary')}
      <div class="diary-carousel-viewport">
      <div id="diary-swipe-area" class="menu-swipe-area ${diarySlideCls}">

      ${hasMembers ? `
        <div class="member-tabs" style="margin-top:12px; margin-bottom:0;">
          ${baseTargets.members.map((m, idx) => `
            <button type="button" class="member-tab ${idx === mIdx ? 'active' : ''}" data-diary-member="${idx}">
              <span class="member-tab-name">${m.gender === 'female' ? '👩' : '👨'} ${escapeHtml(m.name)}</span>
              <span class="member-tab-kcal tabular">${m.kcal} ккал</span>
            </button>
          `).join('')}
        </div>
      ` : ''}

      <div class="diary-panel tabular">
        <div class="diary-head diary-head-compact">
          <div class="diary-title" style="display:flex; align-items:center; gap:6px;">${uiIcon('flame', 'ui-icon-md')} <span class="day-heading is-sm">КБЖУ</span>${activeMember ? ` · ${escapeHtml(activeMember.name)}` : ''}</div>
          <div class="diary-head-pills">
            <button type="button" id="btn-open-food-calendar" class="diary-head-chip" style="cursor:pointer; font-weight:800; border-color:rgba(22,138,86,0.35); color:var(--brand); background:var(--brand-soft); display:inline-flex; align-items:center; gap:4px;">${uiIcon('calendar')} Календарь</button>
            <span class="diary-head-chip ${fact.remaining.kcal < 0 ? 'is-over' : 'is-brand'}">${fact.remaining.kcal >= 0 ? `ост. ${fact.remaining.kcal} ккал` : `+${Math.abs(fact.remaining.kcal)} ккал`}</span>
          </div>
        </div>

        ${(() => {
          const size = 128;
          const cx = size / 2;
          const cy = size / 2;
          const r = 51;
          const circ = 2 * Math.PI * r;
          const gap = 13;
          const segLen = (circ - 3 * gap) / 3;
          const gapDeg = (gap / circ) * 360;

          const rIn = 37;
          const circIn = 2 * Math.PI * rIn;
          const kcalRatio = Math.min(1, Math.max(0, fact.eaten.kcal / Math.max(1, targets.kcal)));
          const kcalPctRaw = Math.round((fact.eaten.kcal / Math.max(1, targets.kcal)) * 100);
          const kcalOffset = circIn * (1 - kcalRatio);
          const kcalEmpty = kcalRatio <= 0.002;
          const isOverKcal = fact.eaten.kcal > targets.kcal * 1.08;

          const macros = [
            { key: 'p', label: 'Белки', color: '#059669', grad: 'url(#diary-grad-p)', eaten: fact.eaten.p, target: targets.p, rem: fact.remaining.p, angle: -90 + gapDeg / 2 },
            { key: 'f', label: 'Жиры', color: '#D97706', grad: 'url(#diary-grad-f)', eaten: fact.eaten.f, target: targets.f, rem: fact.remaining.f, angle: 30 + gapDeg / 2 },
            { key: 'c', label: 'Углеводы', color: '#0284C7', grad: 'url(#diary-grad-c)', eaten: fact.eaten.c, target: targets.c, rem: fact.remaining.c, angle: 150 + gapDeg / 2 },
          ];

          return `
            <div class="diary-kbju-grid">
              <div class="diary-ring-wrap">
                <svg class="diary-ring-svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-label="Круговая диаграмма КБЖУ" data-ring-ctx="${activeYmd}_${mIdx}" data-ring-kcal="${fact.eaten.kcal}" data-ring-pct="${kcalPctRaw}">
                  <defs>
                    <linearGradient id="diary-grad-kcal" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#22C55E" />
                      <stop offset="100%" stop-color="#168A56" />
                    </linearGradient>
                    <linearGradient id="diary-grad-kcal-over" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#FB923C" />
                      <stop offset="100%" stop-color="#EA580C" />
                    </linearGradient>
                    <linearGradient id="diary-grad-p" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#10B981" />
                      <stop offset="100%" stop-color="#059669" />
                    </linearGradient>
                    <linearGradient id="diary-grad-f" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#F59E0B" />
                      <stop offset="100%" stop-color="#D97706" />
                    </linearGradient>
                    <linearGradient id="diary-grad-c" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#38BDF8" />
                      <stop offset="100%" stop-color="#0284C7" />
                    </linearGradient>
                  </defs>
                  <circle class="diary-ring-track" cx="${cx}" cy="${cy}" r="${rIn}" fill="none" stroke="var(--surface-soft)" stroke-width="4" />
                  <circle cx="${cx}" cy="${cy}" r="${rIn}" fill="none" stroke="${isOverKcal ? 'url(#diary-grad-kcal-over)' : 'url(#diary-grad-kcal)'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${circIn.toFixed(2)} ${(circIn + 12).toFixed(2)}" stroke-dashoffset="${kcalOffset.toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" class="diary-ring-arc" data-ring-key="kcal" data-ring-full="${circIn.toFixed(2)}" data-ring-target="${kcalOffset.toFixed(2)}" data-ring-empty="${kcalEmpty ? '1' : '0'}" style="opacity:${kcalEmpty ? 0 : 1}" />
                  ${macros.map(m => {
                    const ratio = Math.min(1, Math.max(0, m.eaten / Math.max(1, m.target)));
                    const segOffset = segLen * (1 - ratio);
                    const isEmpty = ratio <= 0.002;
                    return `
                      <circle class="diary-ring-track" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${m.color}" stroke-opacity="0.16" stroke-width="10.5" stroke-linecap="round" stroke-dasharray="${segLen.toFixed(2)} ${(circ + 12).toFixed(2)}" transform="rotate(${m.angle.toFixed(2)} ${cx} ${cy})" />
                      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${m.grad}" stroke-width="10.5" stroke-linecap="round" stroke-dasharray="${segLen.toFixed(2)} ${(circ + 12).toFixed(2)}" stroke-dashoffset="${segOffset.toFixed(2)}" transform="rotate(${m.angle.toFixed(2)} ${cx} ${cy})" class="diary-ring-arc" data-ring-key="${m.key}" data-ring-full="${segLen.toFixed(2)}" data-ring-target="${segOffset.toFixed(2)}" data-ring-empty="${isEmpty ? '1' : '0'}" style="opacity:${isEmpty ? 0 : 1}" />
                    `;
                  }).join('')}
                </svg>
                <div class="diary-ring-center">
                  <div class="diary-ring-kcal">${fact.eaten.kcal}</div>
                  <div class="diary-ring-target">из ${targets.kcal}</div>
                  <div class="diary-ring-pct ${isOverKcal ? 'is-over' : ''}">${kcalPctRaw}%</div>
                </div>
              </div>

              <div class="diary-bars">
                ${macros.map(m => {
                  const pVal = pct(m.eaten, m.target);
                  return `
                    <div class="diary-bar-item">
                      <div class="diary-bar-top">
                        <span><span class="macro-dot ${m.key}"></span>${m.label}</span>
                        <strong>${m.eaten} / ${m.target} г</strong>
                      </div>
                      <div class="diary-bar-track"><div class="diary-bar-fill ${m.key}" style="width:${pVal}%"></div></div>
                      <div class="diary-bar-rem-row">
                        <span>${remLabel(m.rem)}</span>
                        <span>${pVal}%</span>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
            ${(() => {
              const allMealsEaten = fact.mealsTotal > 0 && fact.mealsEaten >= fact.mealsTotal;
              if (!allMealsEaten) return '';
              const boostDefs = [
                { key: 'p', rem: Math.round(fact.remaining.p), min: 10, label: 'белка' },
                { key: 'f', rem: Math.round(fact.remaining.f), min: 8, label: 'жиров' },
                { key: 'c', rem: Math.round(fact.remaining.c), min: 15, label: 'углеводов' },
              ].filter(b => b.rem >= b.min);
              if (!boostDefs.length) return '';
              return `
                <div class="diary-boost-row">
                  ${boostDefs.map(b => `
                    <button type="button" class="diary-boost-chip is-${b.key}" data-open-extra-boost="${activeYmd}" data-boost-macro="${b.key}" data-boost-target="${b.rem}">
                      ${uiIcon('bolt')} Чем добрать ${b.rem} г ${b.label}?
                    </button>
                  `).join('')}
                </div>
              `;
            })()}
          `;
        })()}
      </div>

      ${(() => {
        const wCups = Math.max(0, Math.min(12, Number(state.waterLogs?.[activeYmd]) || 0));
        const wGoal = 8;
        const wUnit = state.waterUnit === 'liters' ? 'liters' : 'glasses';
        const wGoalMet = wCups >= wGoal;
        const wPct = Math.round((wCups / wGoal) * 100);
        const wFillPct = Math.min(100, (wCups / wGoal) * 100);
        const wTranslateY = wCups === 0 ? 97 : Math.max(8, 92 - (wFillPct / 100) * 80);
        const wMainText = wUnit === 'liters' ? (wCups * 0.25).toFixed(wCups % 2 === 0 ? 1 : 2) : String(wCups);
        const wGoalText = wUnit === 'liters' ? '/ 2.0 л' : `/ ${wGoal}`;
        const wMod10 = wCups % 10;
        const wMod100 = wCups % 100;
        const wPlural = (wMod10 === 1 && wMod100 !== 11) ? 'стакан' : (wMod10 >= 2 && wMod10 <= 4 && (wMod100 < 12 || wMod100 > 14) ? 'стакана' : 'стаканов');
        const wSubHtml = wUnit === 'liters'
          ? (wGoalMet
            ? `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg><span>норма выполнена</span>`
            : `<span>${wCups} из ${wGoal} ст.</span>`)
          : (wGoalMet
            ? `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg><span>${wCups > wGoal ? 'сверх нормы' : 'цель 8/8'}</span>`
            : `<span>${wPlural} · +1 тап</span>`);

        // 8-segment micro-progress ring SVG paths
        let ringPaths = '';
        const rCx = 18, rCy = 18, rRad = 14.5, rGap = 12;
        const rSeg = (360 - wGoal * rGap) / wGoal;
        for (let i = 0; i < wGoal; i++) {
          const sDeg = i * (rSeg + rGap);
          const eDeg = sDeg + rSeg;
          const x1 = rCx + rRad * Math.cos((sDeg * Math.PI) / 180);
          const y1 = rCy + rRad * Math.sin((sDeg * Math.PI) / 180);
          const x2 = rCx + rRad * Math.cos((eDeg * Math.PI) / 180);
          const y2 = rCy + rRad * Math.sin((eDeg * Math.PI) / 180);
          ringPaths += `<path class="dw-ring-seg ${i < Math.min(wCups, wGoal) ? 'filled' : ''}" data-seg="${i}" d="M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rRad} ${rRad} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}" />`;
        }

        const wHist = Array.isArray(state.weightHistory) ? state.weightHistory : [];
        const latestW = wHist.length > 0 ? Number(wHist[wHist.length - 1].kg) : (Number(state.profile.weight) || 70);
        const prevW = wHist.length > 1 ? Number(wHist[wHist.length - 2].kg) : latestW;
        const deltaW = Math.round((latestW - prevW) * 10) / 10;
        const deltaCls = deltaW < -0.04 ? 'down' : (deltaW > 0.04 ? 'up' : 'flat');
        const deltaSign = Math.abs(deltaW) < 0.05 ? '0.0 кг' : `${deltaW > 0 ? '+' : '−'}${Math.abs(deltaW).toFixed(1)} кг`;
        const deltaArrowSvg = deltaCls === 'down'
          ? '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>'
          : (deltaCls === 'up'
            ? '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>'
            : '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14"/></svg>');

        return `
          <div class="dw-widgets-grid">
            <article class="dw-card dw-water-card ${wGoalMet ? 'goal-reached' : ''}" id="dw-water-card" data-diary-ymd="${activeYmd}" role="button" tabindex="0" aria-label="Вода: нажмите чтобы добавить стакан">
              <div class="dw-water-liquid-layer" aria-hidden="true">
                <div class="dw-water-level-track" id="dw-water-level-track" style="transform:translateY(${wTranslateY.toFixed(1)}%);">
                  <svg class="dw-water-wave-svg dw-wave-back" viewBox="0 0 400 22" preserveAspectRatio="none">
                    <path d="M0 11 Q 50 2 100 11 T 200 11 T 300 11 T 400 11 L 400 22 L 0 22 Z" fill="var(--dw-water-wave-back)" />
                  </svg>
                  <svg class="dw-water-wave-svg dw-wave-front" viewBox="0 0 400 22" preserveAspectRatio="none">
                    <path d="M0 11 Q 50 20 100 11 T 200 11 T 300 11 T 400 11 L 400 22 L 0 22 Z" fill="var(--dw-water-wave-front)" />
                  </svg>
                  <div class="dw-water-fill-body"></div>
                </div>
              </div>

              <div class="dw-inner">
                <div class="dw-card-header">
                  <div class="dw-card-title-group">
                    <div class="dw-water-ring-wrap" aria-hidden="true">
                      <svg class="dw-water-ring-svg" viewBox="0 0 36 36" id="dw-water-ring-svg">${ringPaths}</svg>
                      <div class="dw-water-icon-center" id="dw-water-icon-center">
                        ${wGoalMet
                          ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>'
                          : '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6C8.8 6.8 6 10.6 6 14a6 6 0 0 0 12 0c0-3.4-2.8-7.2-6-11.4z"/></svg>'}
                      </div>
                    </div>
                    <span class="dw-card-label">Вода</span>
                  </div>
                  <button class="dw-unit-chip" type="button" id="dw-water-unit-toggle" title="Переключить стаканы / литры">${wUnit === 'liters' ? 'л' : 'ст'}</button>
                </div>

                <div class="dw-water-center">
                  <div class="dw-water-value-line tabular">
                    <span class="dw-water-main-num" id="dw-water-main-num">${wMainText}</span>
                    <span class="dw-water-goal-num" id="dw-water-goal-num">${wGoalText}</span>
                  </div>
                  <div class="dw-water-sub-status" id="dw-water-sub-status">${wSubHtml}</div>
                </div>

                <div class="dw-water-controls">
                  <button class="dw-circle-btn" type="button" id="dw-water-minus-btn" aria-label="Убрать стакан воды" ${wCups <= 0 ? 'disabled' : ''}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M5 12h14"/></svg>
                  </button>
                  <span class="dw-water-pct-pill tabular" id="dw-water-pct-pill">${wPct}%</span>
                  <button class="dw-circle-btn dw-circle-btn-plus" type="button" id="dw-water-plus-btn" aria-label="Добавить стакан воды" ${wCups >= 12 ? 'disabled' : ''}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
                  </button>
                </div>
              </div>
            </article>

            <article class="dw-card dw-weight-card" id="dw-weight-card" aria-label="Вес сегодня">
              <div class="dw-weight-face dw-weight-view-face" id="dw-weight-view-face" role="button" tabindex="0" aria-label="Вес сегодня: нажмите для редактирования">
                <div class="dw-card-header">
                  <div class="dw-card-title-group">
                    <div class="dw-scale-icon-box" aria-hidden="true">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="4" y="4" width="16" height="16" rx="4" />
                        <path d="M8.5 10.5a4.5 4.5 0 0 1 7 0" />
                        <path d="M12 10.5l2-2" />
                      </svg>
                    </div>
                    <span class="dw-card-label">Вес</span>
                  </div>
                  <button class="dw-edit-icon-btn" type="button" id="dw-weight-edit-btn" aria-label="Изменить вес">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                    </svg>
                  </button>
                </div>

                <div class="dw-weight-readout-block">
                  <div class="dw-weight-value-line tabular">
                    <span class="dw-weight-main-num" id="dw-weight-main-num">${latestW.toFixed(1)}</span>
                    <span class="dw-weight-unit">кг</span>
                  </div>
                  <span class="dw-trend-badge ${deltaCls} tabular" id="dw-weight-trend-badge">${deltaArrowSvg}<span>${deltaSign}</span></span>
                </div>

                <div class="dw-sparkline-wrap" aria-hidden="true">
                  <svg class="dw-sparkline-svg" viewBox="0 0 180 62" preserveAspectRatio="none" id="dw-sparkline-svg"></svg>
                  <div class="dw-spark-days">
                    <span>${wHist.length > 1 ? escapeHtml(wHist[Math.max(0, wHist.length - 7)].date || '−6 д') : '−6 д'}</span>
                    <span>сегодня</span>
                  </div>
                </div>
              </div>

              <div class="dw-weight-face dw-weight-edit-face" id="dw-weight-edit-face" aria-label="Редактор веса">
                <div class="dw-editor-header">
                  <span class="dw-editor-title">Вес сегодня</span>
                  <button class="dw-editor-close-btn" type="button" id="dw-weight-cancel-btn" aria-label="Отменить">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
                  </button>
                </div>

                <div class="dw-editor-stepper-row">
                  <button class="dw-step-btn tabular" type="button" id="dw-weight-dec-btn" aria-label="Минус 0.1 кг">−0.1</button>
                  <div class="dw-weight-input-wrap">
                    <input class="dw-weight-input tabular" type="number" id="dw-weight-input" step="0.1" min="35" max="220" inputmode="decimal" aria-label="Значение веса в кг" />
                    <span class="dw-editor-input-unit">кг</span>
                  </div>
                  <button class="dw-step-btn tabular" type="button" id="dw-weight-inc-btn" aria-label="Плюс 0.1 кг">+0.1</button>
                </div>

                <div class="dw-editor-slider-block">
                  <input class="dw-weight-slider" type="range" id="dw-weight-slider" step="0.1" min="60" max="90" aria-label="Ползунок веса" />
                  <div class="dw-editor-delta-hint tabular" id="dw-editor-delta-hint">без изменений</div>
                </div>

                <button class="dw-save-weight-btn" type="button" id="dw-weight-save-btn">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
                  Сохранить
                </button>
              </div>
            </article>
          </div>
        `;
      })()}

      <div class="panel" style="margin-top:14px; margin-bottom:0;">
        ${day ? `
          <div class="diary-section-head">
            <div style="font-weight:700; font-size:15px; display:flex; align-items:center; gap:8px;">${uiIcon('plate_done', 'ui-icon-md')} Отметь съеденное</div>
            <span class="diary-eaten-counter tabular">${fact.mealsEaten} / ${fact.mealsTotal}</span>
          </div>
          <div class="diary-meals-list">
            ${Object.entries(day.meals).map(([mealKey, entry]) => {
              const rawR = window.RationEngine.findRecipe(entry.recipeId, state.customRecipes);
              if (!rawR) return '';
              const r = window.RationEngine.resolveRecipe(rawR, state.recipeEdits, state.profile.dislikes);
              const photo = window.Visuals.getRecipePhoto(r);
              const scale = (entry.calScale || 1) * relMult;
              const cInfo = window.RationEngine.calcRecipeCookedPer100(r, scale);
              const log = dayLogs[mealKey] || { eaten: false, mult: 1 };
              const mult = log.eaten ? (Number(log.mult) || 1) : 1;
              const eatenGrams = log.eaten
                ? (Number(log.grams) > 0 ? Math.round(Number(log.grams)) : Math.max(10, Math.round((cInfo.portionCookedG * mult) / 5) * 5))
                : cInfo.portionCookedG;
              const kcal = (log.eaten && Number(log.grams) > 0)
                ? Math.round(cInfo.per100.kcal * eatenGrams / 100)
                : Math.round(r.kcal * scale * mult);
              const p = (log.eaten && Number(log.grams) > 0)
                ? Math.round(cInfo.per100.p * eatenGrams / 100)
                : Math.round(r.p * scale * mult);
              const f = (log.eaten && Number(log.grams) > 0)
                ? Math.round(cInfo.per100.f * eatenGrams / 100)
                : Math.round(r.f * scale * mult);
              const c = (log.eaten && Number(log.grams) > 0)
                ? Math.round(cInfo.per100.c * eatenGrams / 100)
                : Math.round(r.c * scale * mult);

              const mealExtras = dayExtras.filter(ex => ex.mealKey === mealKey);
              const isNowMeal = dateMeta.isToday && !log.eaten && mealKey === getCurrentMealSlotByTime();

              return `
                <div class="diary-meal-card ${log.eaten ? 'is-eaten' : ''} ${isNowMeal ? 'is-now-meal' : ''}">
                  <div class="diary-meal-top">
                    <div class="diary-meal-thumb" data-open-recipe="${r.id}" data-day-idx="${day.dayIndex}" data-meal-key="${mealKey}" role="button" tabindex="0" aria-label="Открыть рецепт ${escapeHtml(r.name)}">
                      <img src="${photo}" alt="${escapeHtml(r.name)}" loading="eager" decoding="async" />
                      ${log.eaten ? '<span class="diary-meal-thumb-check" aria-hidden="true">✓</span>' : ''}
                    </div>
                    <div class="diary-meal-right">
                      <div class="diary-meal-info" data-open-recipe="${r.id}" data-day-idx="${day.dayIndex}" data-meal-key="${mealKey}" style="cursor:pointer;">
                        <div class="diary-meal-meta">
                          <span class="diary-meal-type">${escapeHtml(entry.extraMealLabel || window.RationEngine.getMealLabel(mealKey))}</span>
                          <span class="diary-meal-portion tabular">${log.eaten ? `Съедено ${eatenGrams} г` : `~${cInfo.portionCookedG} г`}</span>
                        </div>
                        <div class="diary-meal-name">${escapeHtml(r.name)}</div>
                        <div class="diary-meal-macros tabular">${macroPills(kcal, p, f, c)}</div>
                      </div>
                      <div class="diary-meal-actions-col">
                        <button type="button" class="suggest-chip diary-add-food-btn" data-add-extra-to-meal="${mealKey}" data-diary-ymd="${activeYmd}">+ Добавить еду</button>
                        <button type="button" class="eaten-toggle-btn diary-eaten-btn ${log.eaten ? 'active' : ''}" data-toggle-eaten="${mealKey}" data-day-idx="${day.dayIndex}" data-diary-ymd="${activeYmd}" data-default-grams="${cInfo.portionCookedG}">
                          ${log.eaten ? '✓ Съел' : '○ Съел'}
                        </button>
                      </div>
                    </div>
                  </div>
                  ${renderMealExtrasBlock(mealExtras, mealKey)}
                  ${log.eaten ? `
                    <div class="diary-meal-controls-bar tabular">
                      <div class="diary-per100-line">на 100 г: ${cInfo.per100.kcal} ккал · Б ${cInfo.per100.p} · Ж ${cInfo.per100.f} · У ${cInfo.per100.c}</div>
                      <div class="diary-meal-adjust">
                        <div class="diary-grams-input-wrap">
                          <input type="number" class="diary-grams-inp" min="10" max="2000" step="10" value="${eatenGrams}" data-eaten-grams="${mealKey}" data-diary-ymd="${activeYmd}" aria-label="Граммы готового блюда" />
                          <span>г</span>
                        </div>
                        <div class="portion-mult-pills">
                          ${[0.5, 1, 1.5].map(m => {
                            const targetG = Math.max(10, Math.round((cInfo.portionCookedG * m) / 5) * 5);
                            const isAct = Math.abs(eatenGrams - targetG) <= 5;
                            return `<button type="button" class="mult-pill ${isAct ? 'active' : ''}" data-eaten-mult="${m}" data-target-grams="${targetG}" data-meal-key="${mealKey}" data-diary-ymd="${activeYmd}">${m === 0.5 ? '½' : `${m}×`}</button>`;
                          }).join('')}
                        </div>
                      </div>
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="diary-section-head">
            <div style="font-weight:800; font-size:15px; display:flex; align-items:center; gap:8px;">${uiIcon('plate_done', 'ui-icon-md')} ${escapeHtml(dateMeta.dayShort)}, ${dateMeta.dateStr}</div>
            <div style="display:flex; align-items:center; gap:6px;">
              ${!dateMeta.isToday ? `<button type="button" class="diary-today-jump-btn" data-diary-ymd="${getTodayYmd()}">Сегодня</button>` : ''}
              <span class="diary-unplanned-badge">Меню не рассчитывалось</span>
            </div>
          </div>
          <div class="diary-empty-hint">На этот день рацион не рассчитывался — можешь свободно добавлять свои блюда и перекусы.</div>
          <div class="diary-meals-list">
            ${['breakfast', 'lunch', 'dinner'].map(mealKey => {
              const mealExtras = dayExtras.filter(ex => ex.mealKey === mealKey);
              const slotSum = mealExtras.reduce((a, ex) => ({
                kcal: a.kcal + (Number(ex.kcal) || 0),
                p: a.p + (Number(ex.p) || 0),
                f: a.f + (Number(ex.f) || 0),
                c: a.c + (Number(ex.c) || 0),
              }), { kcal: 0, p: 0, f: 0, c: 0 });
              const isNowMeal = dateMeta.isToday && mealExtras.length === 0 && mealKey === getCurrentMealSlotByTime();
              return `
                <div class="diary-meal-card diary-meal-card-empty ${isNowMeal ? 'is-now-meal' : ''}">
                  <div class="diary-meal-top" style="align-items:center;">
                    <div class="diary-meal-info" style="min-width:0;">
                      <div class="diary-meal-meta">
                        <span class="diary-meal-type">${escapeHtml(window.RationEngine.getMealLabel(mealKey))}</span>
                      </div>
                      ${mealExtras.length > 0
                        ? `<div class="diary-meal-macros tabular" style="margin-top:4px;">${macroPills(slotSum.kcal, slotSum.p, slotSum.f, slotSum.c)}</div>`
                        : `<div class="diary-empty-slot-sub">Пусто — добавь своё блюдо</div>`
                      }
                    </div>
                    <button type="button" class="suggest-chip" style="margin:0; padding:6px 11px; font-size:12px; font-weight:700; flex-shrink:0;" data-add-extra-to-meal="${mealKey}" data-diary-ymd="${activeYmd}">+ Добавить еду</button>
                  </div>
                  ${renderMealExtrasBlock(mealExtras, mealKey)}
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>

      ${(() => {
        const myCnt = Array.isArray(state.customRecipes) ? state.customRecipes.length : 0;
        return `
          <div style="margin:12px 0;">
            <button type="button" id="btn-diary-my-recipes" class="menu-cr-card-btn" style="width:100%; justify-content:center;">
              <img class="menu-cr-card-icon" src="icon_my_recipes.png" alt="" decoding="async" />
              <span class="menu-cr-card-label">Добавить из «Моих рецептов»${myCnt > 0 ? ` <span class="menu-cr-count">${myCnt}</span>` : ''}</span>
            </button>
          </div>
        `;
      })()}

      <div class="extras-card">
        <div class="extras-header" style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:nowrap;">
          <div style="min-width:0;">
            <div style="font-weight:700; font-size:15px;">Перекусы и доборы</div>
            <div style="font-size:12.5px; color:var(--ink-muted); margin-top:2px;">Кофе, фрукты или сладкое между приёмами</div>
          </div>
          <button type="button" id="btn-open-extra-modal" class="btn-primary" style="width:auto; min-height:36px; padding:7px 13px; font-size:13px; flex-shrink:0;">+ Добавить</button>
        </div>

        ${(() => {
          const validSlotKeys = day ? Object.keys(day.meals || {}) : ['breakfast', 'lunch', 'dinner'];
          const unassignedExtras = dayExtras.filter(ex => !ex.mealKey || ex.mealKey === 'extra' || !validSlotKeys.includes(ex.mealKey));
          if (unassignedExtras.length === 0) return '';
          const exSum = unassignedExtras.reduce((a, ex) => ({
            kcal: a.kcal + (Number(ex.kcal) || 0),
            p: a.p + (Number(ex.p) || 0),
            f: a.f + (Number(ex.f) || 0),
            c: a.c + (Number(ex.c) || 0),
          }), { kcal: 0, p: 0, f: 0, c: 0 });
          const exKey = `${activeYmd}:extra`;
          const exOpen = Boolean(state.openDiaryExtras?.[exKey]);
          return `
          <details data-diary-extras-key="${exKey}" ${exOpen ? 'open' : ''} style="margin-top:10px; padding-top:10px; border-top:1px dashed var(--border);">
            <summary class="tabular" style="cursor:pointer; display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:13px; font-weight:700; color:var(--brand); list-style:none;">
              <span>🍎 Перекусы (${unassignedExtras.length}) · ${Math.round(exSum.kcal)} ккал</span>
              <span style="font-size:12px; color:var(--ink-muted); font-weight:600;">Б ${Math.round(exSum.p)} / Ж ${Math.round(exSum.f)} / У ${Math.round(exSum.c)} ▾</span>
            </summary>
            <div class="extras-list tabular" style="margin-top:10px;">
              ${unassignedExtras.map(ex => `
                <div class="extra-row">
                  <div class="extra-row-main" data-edit-extra="${ex.uid}" data-diary-ymd="${activeYmd}" role="button" tabindex="0" title="Нажмите, чтобы изменить граммы или КБЖУ">
                    <span style="margin-right:6px;">${ex.emoji || '🍽️'}</span>
                    <strong>${escapeHtml(ex.name)}</strong>
                    <span class="extra-qty">· ${ex.qty} ${ex.unit}</span>
                    <div class="extra-macros" style="margin-top:4px;">${macroPills(ex.kcal, ex.p, ex.f, ex.c)}</div>
                  </div>
                  <div class="extra-row-actions">
                    <button type="button" class="extra-edit-btn" data-edit-extra="${ex.uid}" data-diary-ymd="${activeYmd}" aria-label="Редактировать" title="Изменить граммы или КБЖУ">${window.Visuals.icon('edit', 13)}</button>
                    <button type="button" class="extra-del-btn" data-del-extra="${ex.uid}" data-diary-ymd="${activeYmd}" aria-label="Удалить" title="Удалить">${window.Visuals.icon('x', 13)}</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </details>
        `;
        })()}

        ${fact.suggestions.length > 0 ? `
          <div class="extras-suggest">
            <div class="extras-suggest-label">Быстрый добор ${deficitName} (в 1 клик):</div>
            <div class="extras-suggest-chips extras-suggest-quick-grid">
              ${fact.suggestions.map(s => {
                const mult = s.unit === 'шт' ? s.defaultQty : (s.defaultQty / 100);
                const k = Math.round(s.kcal * mult);
                return `<button type="button" class="suggest-chip suggest-chip-quick tabular" data-quick-extra="${s.id}" data-diary-ymd="${activeYmd}"><span class="suggest-chip-name">${s.emoji} ${escapeHtml(s.name.split(' (')[0])}</span><span class="suggest-chip-meta">${s.defaultQty} ${s.unit} · +${k} ккал</span></button>`;
              }).join('')}
            </div>
          </div>
        ` : ''}
      </div>
      </div>
      </div>
    `;
  }

  function renderShoppingTab(summary) {
    const allItems = summary.shoppingList || [];
    const totalCount = allItems.length;
    const boughtCount = allItems.filter(i => i.owned).length;
    const toBuyTotalCount = totalCount - boughtCount;

    const getCatSvg = (catName) => {
      const c = String(catName || '').toLowerCase();
      if (c.includes('овощ') || c.includes('фрукт') || c.includes('зелен')) {
        return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20c4.4 0 8-3.1 8-7.2C20 8 16 5 12 5S4 8 4 12.8C4 16.9 7.6 20 12 20Z"/><path d="M12 5c0-1.8 1.2-3 3-3"/></svg>';
      }
      if (c.includes('молоч') || c.includes('яйц') || c.includes('сыр')) {
        return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2h8v3l2 4v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9l2-4V2Z"/><line x1="6" y1="13" x2="18" y2="13"/></svg>';
      }
      if (c.includes('мяс') || c.includes('птиц') || c.includes('рыб') || c.includes('море')) {
        return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6a5 5 0 0 0-8.5-3.5C6.5 5.5 4 9.5 4 13a6 6 0 0 0 9.5 4.8L18 13.5a5 5 0 0 0 0-7.5Z"/><circle cx="15" cy="9" r="1.5"/></svg>';
      }
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 10a6 6 0 0 1 12 0v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-8Z"/><path d="M9 10h6"/></svg>';
    };

    // 🛍️ ПОЛНОЭКРАННЫЙ РЕЖИМ «ЗА ПОКУПКАМИ» — удобные крупные строки для одной руки + все функции (мульти-магазины, замены «Нет?», правка цен)
    if (state.storeMode) {
      const splitGroups = (summary.multiStoreSplit && summary.multiStoreSplit.groups.length >= 2)
        ? summary.multiStoreSplit.groups
        : null;
      const activeStoreFilter = (splitGroups && state.storeModeFilterId && splitGroups.some(g => g.store.id === state.storeModeFilterId))
        ? state.storeModeFilterId
        : 'all';
      const activeItems = (splitGroups && activeStoreFilter !== 'all')
        ? (splitGroups.find(g => g.store.id === activeStoreFilter)?.items || [])
        : allItems;
      const smTotalCost = (splitGroups && activeStoreFilter !== 'all')
        ? (splitGroups.find(g => g.store.id === activeStoreFilter)?.items || []).filter(i => !i.owned).reduce((s, i) => s + (i.price || 0), 0)
        : summary.remainingToBuyTotal;
      const smStoreObj = (splitGroups && activeStoreFilter !== 'all')
        ? (splitGroups.find(g => g.store.id === activeStoreFilter)?.store || summary.store)
        : summary.store;
      const smTitle = smStoreObj.name;

      const toBuyGrouped = {};
      const boughtInStore = [];
      const atHomeItems = [];
      activeItems.forEach(item => {
        if (item.owned) {
          if (item.fromFridge || item.coveredByCarryover) atHomeItems.push(item);
          else boughtInStore.push(item);
        } else {
          if (!toBuyGrouped[item.cat]) toBuyGrouped[item.cat] = [];
          toBuyGrouped[item.cat].push(item);
        }
      });
      const toBuyCount = activeItems.length - boughtInStore.length - atHomeItems.length;
      const smShopTotal = toBuyCount + boughtInStore.length;
      const smShopBought = boughtInStore.length;
      const smShopPct = smShopTotal > 0 ? Math.round((smShopBought / smShopTotal) * 100) : 100;

      return `
        <div class="sc-shop-mode">
          <div class="sc-shop-top">
            <div class="sc-shop-top-row">
              <div class="sc-shop-title-group">
                <div class="sc-store-badge-lg" style="width:36px; height:36px; background:${smStoreObj.bg || 'var(--brand-soft)'};">${window.Visuals.getStoreLogoSvg(smStoreObj.id)}</div>
                <div>
                  <div class="sc-shop-title">Режим покупок</div>
                  <div class="sc-shop-sub">${escapeHtml(smTitle)} · удобно одной рукой</div>
                </div>
              </div>
              <button type="button" class="sc-shop-close-top" data-exit-store-mode="1" aria-label="Закрыть режим покупок">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            ${splitGroups ? `
              <div style="display:flex; gap:6px; overflow-x:auto; margin-bottom:10px; padding-bottom:2px; -webkit-overflow-scrolling:touch;">
                <button type="button" class="custom-period-chip ${activeStoreFilter === 'all' ? 'active' : ''}" data-store-mode-filter="all" style="white-space:nowrap; flex-shrink:0;">Все (${allItems.length})</button>
                ${splitGroups.map(g => `
                  <button type="button" class="custom-period-chip ${activeStoreFilter === g.store.id ? 'active' : ''}" data-store-mode-filter="${g.store.id}" style="white-space:nowrap; flex-shrink:0;">🏪 ${g.store.name} (${g.items.length})</button>
                `).join('')}
              </div>
            ` : ''}
            <div class="sc-shop-progress-meta">
              <span class="tabular">${smShopBought} из ${smShopTotal} в тележке</span>
              <strong class="tabular">${smShopPct}%</strong>
            </div>
            <div class="sc-progress-track">
              <div class="sc-progress-fill" style="width:${smShopPct}%;"></div>
            </div>
          </div>

          <div class="sc-shop-body">
            ${Object.keys(toBuyGrouped).length === 0 ? `
              <div class="sc-shop-all-done">
                <div class="sc-done-circle">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <h3>Всё в тележке!</h3>
                <p>Все ${smShopTotal} позиций к покупке отмечены — можно на кассу.</p>
              </div>
            ` : Object.entries(toBuyGrouped).map(([cat, items]) => `
              <div class="sc-aisle-group">
                <div class="sc-aisle-header">
                  <div class="sc-aisle-title">${getCatSvg(cat)}<span>${escapeHtml(cat)}</span></div>
                  <span class="sc-aisle-subtotal tabular">${items.length} поз.</span>
                </div>
                ${items.map(item => {
                  const buyLabel = item.packsCount ? `${item.packsCount} × ${item.packLabel}` : window.RationEngine.formatQty(item.boughtQty, item.unit);
                  const subOpen = state.storeSubOpenId === item.id;
                  const subs = subOpen ? window.RationEngine.getStoreSubOptions(item.id, state.profile.allergies) : [];
                  const customSubName = state.storeSubNotes?.[item.id];
                  return `
                    <div class="store-item-wrap sc-shop-item-wrap">
                      <div class="sc-shop-row" data-toggle-owned="${item.id}">
                        <span class="sc-shop-check-lg">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                        </span>
                        <div style="min-width:0; flex:1;">
                          <div class="sc-shop-item-title">
                            ${customSubName ? `${escapeHtml(customSubName)} <span style="font-size:11.5px; color:var(--ink-muted); font-weight:600;">(вместо ${escapeHtml(item.name)})</span>` : escapeHtml(item.name)}
                          </div>
                          <div class="sc-shop-item-meta tabular">${escapeHtml(buyLabel)}</div>
                        </div>
                        <div class="sc-shop-row-actions">
                          <button type="button" class="store-sub-btn ${subOpen ? 'active' : ''}" data-store-sub-toggle="${item.id}" title="Нет в магазине - чем заменить">⇄ Нет?</button>
                          <button type="button" class="shop-price sc-price-btn tabular" data-edit-price="${item.id}" data-bought-qty="${item.boughtQty}" data-cur-price="${item.price}" data-buy-label="${escapeHtml(buyLabel)}" title="Нажми, чтобы вбить свою цену">
                            ${(item.price === 0 && item.boughtQty > 0)
                              ? `<span style="color:var(--brand); font-size:12.5px;">+ цена</span><span style="display:inline-flex; opacity:0.75;">${window.Visuals.icon('edit', 12)}</span>`
                              : `<span style="${item.hasCustomPrice ? 'color:var(--brand-hover);' : ''}">${window.RationEngine.formatRub(item.price)}</span><span style="display:inline-flex; opacity:0.55;">${item.hasCustomPrice ? window.Visuals.icon('check', 11) : window.Visuals.icon('edit', 11)}</span>`}
                          </button>
                        </div>
                      </div>
                      ${subOpen ? `
                        <div class="store-sub-drawer">
                          <span style="font-size:12px; font-weight:700; color:var(--ink-muted);">Нет на полке? Возьми:</span>
                          ${subs.length > 0 ? subs.map(s => `
                            <button type="button" class="store-sub-chip" data-store-sub-pick="${item.id}" data-sub-name="${escapeHtml(s.name)}">${escapeHtml(s.name)}</button>
                          `).join('') : '<span style="font-size:12px; color:var(--ink-muted);">Любой аналог из этого отдела</span>'}
                        </div>
                      ` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            `).join('')}

            ${boughtInStore.length > 0 ? `
              <details class="store-bought-box" style="margin-top:8px;">
                <summary>✓ В тележке (${boughtInStore.length})</summary>
                <div style="margin-top:8px;">
                  ${boughtInStore.map(item => {
                    const buyLabel = item.packsCount ? `${item.packsCount} × ${item.packLabel}` : window.RationEngine.formatQty(item.boughtQty, item.unit);
                    return `
                    <div class="sc-shop-row checked" data-toggle-owned="${item.id}">
                      <span class="sc-shop-check-lg">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                      </span>
                      <span class="sc-shop-item-title" style="flex:1; min-width:0;">${escapeHtml(item.name)}</span>
                      <button type="button" class="shop-price sc-price-btn tabular" data-edit-price="${item.id}" data-bought-qty="${item.boughtQty}" data-cur-price="${item.price}" data-buy-label="${escapeHtml(buyLabel)}" title="Нажми, чтобы вбить свою цену" style="font-size:13.5px; color:var(--ink-muted);">
                        <span style="${item.hasCustomPrice ? 'color:var(--brand-hover); font-weight:700;' : ''}">${window.RationEngine.formatRub(item.price)}</span>
                        <span style="display:inline-flex; opacity:0.55;">${item.hasCustomPrice ? window.Visuals.icon('check', 11) : window.Visuals.icon('edit', 11)}</span>
                      </button>
                    </div>
                  `;
                  }).join('')}
                </div>
              </details>
            ` : ''}

            ${atHomeItems.length > 0 ? `
              <details class="store-bought-box" style="margin-top:8px;">
                <summary>🏠 Уже дома (${atHomeItems.length})</summary>
                <div style="margin-top:8px;">
                  ${atHomeItems.map(item => `
                    <div class="sc-shop-row checked" data-toggle-owned="${item.id}">
                      <span class="sc-shop-check-lg">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                      </span>
                      <span class="sc-shop-item-title" style="flex:1; min-width:0;">${escapeHtml(item.name)} <span class="fridge-pill">дома</span></span>
                      <span class="tabular" style="font-size:13px; color:var(--ink-muted);">${window.RationEngine.formatRub(item.price)}</span>
                    </div>
                  `).join('')}
                </div>
              </details>
            ` : ''}
          </div>

          <div class="sc-shop-bottom">
            <div>
              <div class="sc-shop-total-label">Осталось на кассе</div>
              <div class="sc-shop-total-value tabular">${window.RationEngine.formatRub(smTotalCost)}</div>
            </div>
            <button type="button" class="sc-finish-btn" id="btn-toggle-store-mode" data-exit-store-mode="1">Завершить</button>
          </div>
        </div>
      `;
    }

    // === ОСНОВНОЙ ВИД ВКЛАДКИ «КОРЗИНА» ===
    const subTab = ['list', 'share', 'spices'].includes(state.cartSubTab) ? state.cartSubTab : 'list';
    const subTabIdx = ['list', 'share', 'spices'].indexOf(subTab);
    const hidePurchased = Boolean(state.cartHidePurchased);

    // Сравнение по сетям (горизонтальная лента)
    const compStores = Array.isArray(summary.storeComparison) ? summary.storeComparison : [];
    const baseStore = compStores.find(s => s.id === 'pyaterochka') || compStores.find(s => s.isCurrent) || compStores[0];
    const basePrice = baseStore ? Number(baseStore.price) || 0 : 0;

    // Список специй/масел для вкладки «Специи»
    const pantryBaseIds = ['olive_oil', 'sunflower_oil', 'spices', 'soy_sauce', 'mustard', 'sesame', 'tomato_paste_conc'];
    const planSpiceIds = allItems
      .filter(i => pantryBaseIds.includes(i.id) || String(i.cat || '').toLowerCase().includes('спец') || String(i.cat || '').toLowerCase().includes('соус'))
      .map(i => i.id);
    const spiceIdSet = new Set([...planSpiceIds, ...pantryBaseIds]);
    const spicesList = [...spiceIdSet]
      .filter(id => window.INGREDIENTS_DB[id])
      .map(id => {
        const db = window.INGREDIENTS_DB[id];
        const inPlan = allItems.find(i => i.id === id);
        const isOwned = Boolean(state.ownedIngredients?.[id]) || Boolean(inPlan?.owned);
        return { id, name: db.name, inPlan, isOwned };
      });
    const spicesToBuyCount = spicesList.filter(s => s.inPlan && !s.isOwned).length;

    const grouped = {};
    const collapsedOwned = [];
    allItems.forEach(item => {
      if (item.owned) {
        collapsedOwned.push(item);
        if (hidePurchased) return;
      }
      if (!grouped[item.cat]) grouped[item.cat] = [];
      grouped[item.cat].push(item);
    });

    const homeSelected = new Set(state.profile.fridgeIds || []);
    const remainingItems = allItems.filter(i => !i.owned);
    const sharePreviewTags = remainingItems.slice(0, 6);
    const shareExtraCnt = Math.max(0, remainingItems.length - sharePreviewTags.length);
    const shareUrlPreview = `${location.origin}${location.pathname}#s=…`;

    const buildCartItemRow = (item) => {
      const buyLabel = item.coveredByCarryover
        ? 'Покупать не нужно'
        : (item.packsCount
          ? `${item.packsCount} × ${item.packLabel}`
          : (summary.priceCalcMode === 'grams'
            ? window.RationEngine.formatQty(item.boughtQty, item.unit)
            : `на развес · ${window.RationEngine.formatQty(item.boughtQty, item.unit)}`));

      let usageLine = '';
      if (item.coveredByCarryover) {
        usageLine = `нужно ${window.RationEngine.formatQty(item.qty, item.unit)} · закрыто остатком` +
          (item.leftoverQty > 0 ? ` (останется ${window.RationEngine.formatQty(item.leftoverQty, item.unit)})` : '');
      } else if (item.usedFromCarry > 0) {
        usageLine = item.shortfallQty > 0
          ? `нужно ${window.RationEngine.formatQty(item.qty, item.unit)} (${window.RationEngine.formatQty(item.usedFromCarry, item.unit)} из остатка)`
          : `нужно ${window.RationEngine.formatQty(item.qty, item.unit)} (${window.RationEngine.formatQty(item.usedFromCarry, item.unit)} из остатка) · запас ${window.RationEngine.formatQty(item.leftoverQty, item.unit)}`;
      } else if (item.shortfallQty > 0) {
        usageLine = `берём ${window.RationEngine.formatQty(item.boughtQty, item.unit)} (−${window.RationEngine.formatQty(item.shortfallQty, item.unit)}, без лишней пачки)`;
      } else if (item.leftoverQty > 0) {
        usageLine = `нужно ${window.RationEngine.formatQty(item.qty, item.unit)} · в запас ${window.RationEngine.formatQty(item.leftoverQty, item.unit)}`;
      } else {
        usageLine = `уйдёт полностью (${window.RationEngine.formatQty(item.qty, item.unit)})`;
      }

      return `
        <div class="sc-item-row ${item.owned ? 'checked' : ''}" data-toggle-owned="${item.id}">
          <span class="sc-item-check ${item.owned ? 'checked' : ''}" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </span>
          <div class="sc-item-main">
            <div>
              <span class="sc-item-name">${escapeHtml(item.name)}</span>
              ${item.discountPct > 0 ? `<span class="promo-pill">−${item.discountPct}%</span>` : ''}
              ${item.coveredByCarryover ? `<span class="carry-pill">Остаток нед. ${state.weekNumber - 1}</span>` : ''}
              ${item.fromFridge && !item.coveredByCarryover ? `<span class="fridge-pill-soft">дома</span>` : ''}
            </div>
            <div class="sc-item-sub tabular">${escapeHtml(usageLine)}</div>
          </div>
          <div class="sc-item-right tabular">
            <button type="button" class="shop-price sc-price-btn" data-edit-price="${item.id}" data-bought-qty="${item.boughtQty}" data-cur-price="${item.price}" data-buy-label="${escapeHtml(buyLabel)}" title="Нажми, чтобы вбить свою цену из чека">
              ${item.discountPct > 0 ? `<span class="old-price">${window.RationEngine.formatRub(item.oldPrice)}</span>` : ''}
              ${(item.price === 0 && !item.owned && item.boughtQty > 0)
                ? `<span style="color:var(--brand); font-weight:800; font-size:12.5px;">+ цена</span><span style="display:inline-flex; opacity:0.75;">${window.Visuals.icon('edit', 11)}</span>`
                : `<span style="${item.hasCustomPrice ? 'color:var(--brand-hover);' : ''}">${window.RationEngine.formatRub(item.price)}</span><span style="display:inline-flex; opacity:0.55;">${item.hasCustomPrice ? window.Visuals.icon('check', 11) : window.Visuals.icon('edit', 11)}</span>`}
            </button>
            <div class="sc-item-qty">${escapeHtml(buyLabel)}</div>
          </div>
        </div>
      `;
    };

    return `
      <div class="sc-root">
        ${summary.multiStoreSplit ? `
          <div style="margin-bottom:12px;">
            <button type="button" id="btn-toggle-cart-split" class="custom-period-chip ${state.cartSplitMode ? 'active' : ''}" style="width:100%; padding:9px 12px; justify-content:center; text-align:center; ${state.cartSplitMode ? 'background:var(--accent); border-color:var(--accent); color:#fff;' : 'border-color:var(--accent); color:#B45309;'}">
              ${uiIcon('promo_tag')} Выгодно по ${summary.multiStoreSplit.groups.length} маг. · <strong>${window.RationEngine.formatRub(summary.multiStoreSplit.total)}</strong>
            </button>
            ${state.cartSplitMode ? `
              <div style="font-size:12px; color:var(--brand-hover); font-weight:700; margin-top:6px; padding:0 2px;" class="tabular">
                ✨ Корзина разложена по лучшим ценам среди твоих магазинов${summary.multiStoreSplit.savingsVsCurrent > 0 ? ` · экономия ${window.RationEngine.formatRub(summary.multiStoreSplit.savingsVsCurrent)}` : ''}
              </div>
            ` : ''}
          </div>
        ` : ''}

        <div class="sc-segmented-wrap" role="tablist" aria-label="Режимы корзины">
          <div class="sc-segmented-pill" style="transform:translateX(${subTabIdx * 100}%);" aria-hidden="true"></div>
          <button type="button" class="sc-seg-btn ${subTab === 'list' ? 'active' : ''}" data-cart-subtab="list" role="tab" aria-selected="${subTab === 'list'}">
            <span>Список</span>
            <span class="sc-seg-count tabular">${toBuyTotalCount}</span>
          </button>
          <button type="button" class="sc-seg-btn ${subTab === 'share' ? 'active' : ''}" data-cart-subtab="share" role="tab" aria-selected="${subTab === 'share'}">
            <span>Ссылка</span>
          </button>
          <button type="button" class="sc-seg-btn ${subTab === 'spices' ? 'active' : ''}" data-cart-subtab="spices" role="tab" aria-selected="${subTab === 'spices'}">
            <span>Специи</span>
            <span class="sc-seg-count tabular">${spicesToBuyCount}</span>
          </button>
        </div>

        ${subTab === 'list' ? `
          <div class="sc-tab-panel active">
            <div class="sc-list-toolbar">
              <span class="sc-list-toolbar-text tabular">
                ${toBuyTotalCount === 0 ? 'Все позиции отмечены' : `Осталось ${toBuyTotalCount} из ${totalCount} поз.`}
              </span>
              <button type="button" id="btn-cart-toggle-purchased" class="sc-toolbar-pill is-brand">
                ${hidePurchased ? 'Показать купл.' : 'Скрыть купл.'}
              </button>
            </div>

            <button type="button" id="btn-cart-go-fridge" class="cart-home-box cart-home-summary" style="width:100%; text-align:left; margin-bottom:12px;">
              <img class="cart-home-fridge-img" src="tab_fridge.png" alt="" decoding="async" />
              <div style="min-width:0; flex:1; display:flex; flex-direction:column; justify-content:center;">
                <div style="font-weight:800; font-size:14.5px; color:var(--ink); display:flex; align-items:center; gap:6px; flex-wrap:wrap; line-height:1.25;">
                  <span>Уже есть дома</span>
                  ${homeSelected.size > 0 ? `<span class="carry-pill">${homeSelected.size}</span>` : ''}
                  ${summary.fridgeSavings > 0 ? `<span class="carry-pill" style="background:var(--brand-soft); color:var(--brand);">−${window.RationEngine.formatRub(summary.fridgeSavings)}</span>` : ''}
                </div>
                <div style="font-size:12.5px; color:var(--ink-muted); margin-top:3px; line-height:1.35;">
                  ${homeSelected.size > 0
                    ? 'Нажми, чтобы изменить список или перенести остатки во вкладке «Остатки»'
                    : 'Отметь продукты, которые есть дома, чтобы пересобрать меню и вычеркнуть их из чека'}
                </div>
              </div>
              <span style="display:inline-flex; align-items:center; align-self:center; gap:4px; font-size:13px; font-weight:700; color:var(--brand); white-space:nowrap; flex-shrink:0;">
                ${homeSelected.size > 0 ? 'Изменить' : 'Выбрать'} ${window.Visuals.icon('arrowRight', 15)}
              </span>
            </button>

            ${summary.periodDays > 7 ? `
              <div class="callout good" style="margin-top:0; margin-bottom:12px;">
                <span><img class="ui-icon-md" src="tab_menu.png" alt="" decoding="async" /></span>
                <div class="tabular">
                  <strong>Умный график закупки на ${summary.periodMeta.genitive} (${summary.periodDays} дн.)</strong><br/>
                  <span style="font-size:13px; color:var(--ink-muted);">
                    Впрок 1 раз (крупы, бакалея, масла, заморозка): <strong>${window.RationEngine.formatRub(summary.pantryTotal)}</strong> ·
                    Свежее (докупать раз в неделю - овощи, молочка, мясо): <strong>${window.RationEngine.formatRub(summary.freshTotal)}</strong>
                    (≈ ${window.RationEngine.formatRub(summary.freshTotal / (summary.periodDays / 7))} / нед.)
                  </span>
                </div>
              </div>
            ` : ''}

            ${(state.cartSplitMode && summary.multiStoreSplit)
              ? summary.multiStoreSplit.groups.map(grp => `
                <div class="sc-aisle-group">
                  <div class="sc-aisle-header">
                    <div class="sc-aisle-title">${uiIcon('store_pin')}<span>${escapeHtml(grp.store.name)} (${grp.items.length})</span></div>
                    <span class="sc-aisle-subtotal tabular" style="color:var(--brand-hover); font-weight:700;">${window.RationEngine.formatRub(grp.remainingSubtotal)}</span>
                  </div>
                  <div class="sc-aisle-card">
                    ${grp.items.map(item => `
                      <div class="sc-item-row ${item.owned ? 'checked' : ''}" data-toggle-owned="${item.id}">
                        <span class="sc-item-check ${item.owned ? 'checked' : ''}" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                        </span>
                        <div class="sc-item-main">
                          <div>
                            <span class="sc-item-name">${escapeHtml(item.name)}</span>
                            ${item.splitDiscountPct > 0 ? `<span class="promo-pill">−${item.splitDiscountPct}%</span>` : ''}
                            ${item.fromFridge && !item.coveredByCarryover ? `<span class="fridge-pill-soft">дома</span>` : ''}
                          </div>
                          <div class="sc-item-sub tabular">${item.packsCount ? `${item.packsCount} × ${item.packLabel}` : window.RationEngine.formatQty(item.boughtQty, item.unit)}</div>
                        </div>
                        <div class="sc-item-right tabular">
                          <div class="sc-item-price-total">${window.RationEngine.formatRub(item.splitPrice)}</div>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              `).join('')
              : Object.entries(grouped).map(([cat, items]) => {
                const catSum = items.reduce((acc, i) => acc + (Number(i.price) || 0), 0);
                return `
                  <div class="sc-aisle-group">
                    <div class="sc-aisle-header">
                      <div class="sc-aisle-title">${getCatSvg(cat)}<span>${escapeHtml(cat)}</span></div>
                      <span class="sc-aisle-subtotal tabular">${window.RationEngine.formatRub(catSum)}</span>
                    </div>
                    <div class="sc-aisle-card">
                      ${items.map(buildCartItemRow).join('')}
                    </div>
                  </div>
                `;
              }).join('')}

            ${hidePurchased && collapsedOwned.length > 0 && !(state.cartSplitMode && summary.multiStoreSplit) ? `
              <details class="store-bought-box" style="margin-top:8px;">
                <summary>✓ Уже дома / отмечено (${collapsedOwned.length})</summary>
                <div style="margin-top:8px;">
                  ${collapsedOwned.map(buildCartItemRow).join('')}
                </div>
              </details>
            ` : ''}
          </div>
        ` : subTab === 'share' ? `
          <div class="sc-tab-panel active">
            <div class="sc-share-card">
              <div class="sc-share-preview">
                <div class="sc-share-preview-head">
                  <div class="sc-store-badge-lg" style="width:34px; height:34px; border-radius:10px; background:${summary.store.bg || 'var(--brand-soft)'};">${window.Visuals.getStoreLogoSvg(summary.store.id)}</div>
                  <div style="min-width:0;">
                    <div class="sc-share-preview-title">Список на ${summary.periodMeta.genitive} · ${escapeHtml(summary.store.name)}</div>
                    <div class="sc-share-preview-sub tabular">${remainingItems.length} осталось · ${window.RationEngine.formatRub(summary.remainingToBuyTotal)} на кассе</div>
                  </div>
                </div>
                <div class="sc-share-preview-items">
                  ${sharePreviewTags.map(i => `<span class="sc-preview-tag">${escapeHtml(i.name)}</span>`).join('')}
                  ${shareExtraCnt > 0 ? `<span class="sc-preview-tag">+ ещё ${shareExtraCnt}</span>` : ''}
                </div>
              </div>

              <div class="sc-link-box">
                <span class="sc-link-text">${escapeHtml(shareUrlPreview)}</span>
                <button type="button" id="btn-share-family" class="sc-copy-btn">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  <span>Копировать</span>
                </button>
              </div>

              <div class="sc-share-actions-grid">
                <button type="button" id="btn-copy-tg" class="sc-messenger-btn tg">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
                  <span>Текст списка</span>
                </button>
                <button type="button" id="btn-download-txt" class="sc-messenger-btn">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  <span>Скачать .txt</span>
                </button>
              </div>

              <button type="button" id="btn-open-live-cart" class="btn-secondary" style="width:100%; min-height:42px; font-size:13px; font-weight:800; justify-content:center; gap:6px; border-color:${state.liveCart?.roomId ? 'var(--green-600)' : 'var(--border)'}; color:${state.liveCart?.roomId ? 'var(--green-600)' : 'var(--ink)'};">
                👨‍👩‍👧‍👦 ${state.liveCart?.roomId ? `Общая корзина (${escapeHtml(state.liveCart.roomId)}) · открыть` : 'Создать общую корзину (онлайн-синхронизация)'}
              </button>

              <div class="sc-share-note">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0; margin-top:1px;"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
                <span>Ссылка откроется в браузере без регистрации — удобно отправить партнёру или семье перед походом в магазин.</span>
              </div>
            </div>
          </div>
        ` : `
          <div class="sc-tab-panel active">
            <div class="sc-spices-header">
              <span>Базовые масла, соусы и специи</span>
              <strong class="tabular" style="color:${spicesToBuyCount === 0 ? 'var(--brand)' : 'var(--accent)'};">
                ${spicesToBuyCount === 0 ? 'Всё есть дома' : `${spicesToBuyCount} докупить`}
              </strong>
            </div>

            <button type="button" id="btn-mark-pantry" class="btn-secondary" style="width:100%; min-height:40px; margin-bottom:10px; justify-content:center; gap:6px; font-size:13px;">
              ${uiIcon('spices')} Вычеркнуть все масла, соусы и специи из чека
            </button>

            <div class="sc-spices-card">
              ${spicesList.map(sp => `
                <div class="sc-spice-row">
                  <div class="sc-spice-info">
                    <div class="sc-spice-icon ${sp.isOwned ? 'has-it' : ''}">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                        ${sp.isOwned ? '<polyline points="20 6 9 17 4 12"/>' : '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0Z"/>'}
                      </svg>
                    </div>
                    <div style="min-width:0;">
                      <div class="sc-spice-name">${escapeHtml(sp.name)}</div>
                      <div class="sc-spice-note tabular">${sp.inPlan ? `${window.RationEngine.formatQty(sp.inPlan.qty, sp.inPlan.unit)} · ${window.RationEngine.formatRub(sp.inPlan.price)}` : 'Не требуется в этом меню'}</div>
                    </div>
                  </div>
                  <div class="sc-spice-toggle" role="group" aria-label="${escapeHtml(sp.name)}">
                    <button type="button" class="sc-spice-opt ${sp.isOwned ? 'active-home' : ''}" data-spice-set="${sp.id}" data-spice-owned="1">Есть</button>
                    <button type="button" class="sc-spice-opt ${!sp.isOwned ? 'active-buy' : ''}" data-spice-set="${sp.id}" data-spice-owned="0">Докупить</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `}
      </div>
    `;
  }

  function renderFridgeTab(summary) {
    const selected = new Set(state.profile.fridgeIds || []);
    const freshnessMap = state.profile.fridgeFreshness || {};
    const q = (state.fridgeSearch || '').trim().toLowerCase();
    const leftovers = summary.nextWeekLeftovers || [];
    const hasCarryover = Object.keys(state.profile.carryoverStock || {}).length > 0;
    const perishableLeftoversCount = leftovers.filter(
      item => item.freshness && (item.freshness.level === 'urgent' || item.freshness.level === 'soon')
    ).length;

    const fridgeActiveCat = state.fridgeCat || 'popular';
    const listIds = getFilteredHomeIds(state.fridgeSearch, fridgeActiveCat, selected);

    const selectedPerishables = [...selected]
      .filter(id => window.INGREDIENTS_DB[id])
      .map(id => ({
        id,
        db: window.INGREDIENTS_DB[id],
        freshness: window.RationEngine.getFridgeItemFreshness(id, freshnessMap),
      }))
      .filter(item => item.freshness.isPerishable || item.freshness.freezable || item.freshness.isManual)
      .sort((a, b) => (a.freshness.rank - b.freshness.rank) || a.db.name.localeCompare(b.db.name, 'ru'));

    const urgentPerishablesCount = selectedPerishables.filter(x => x.freshness.level === 'urgent').length;
    const soonPerishablesCount = selectedPerishables.filter(x => x.freshness.level === 'soon').length;
    const freshnessBadgeText = urgentPerishablesCount > 0
      ? `Срочно: ${urgentPerishablesCount}`
      : (soonPerishablesCount > 0 ? `Скоро: ${soonPerishablesCount}` : `${selectedPerishables.length} поз.`);
    const isManualOpen = Boolean(state.fridgeManualOpen || q);

    return `
      ${selectedPerishables.length > 0 ? `
        <details id="fridge-freshness-details" class="fridge-collapse-card fridge-freshness-collapse ${urgentPerishablesCount > 0 ? 'has-urgent' : ''}" ${state.fridgeFreshnessOpen ? 'open' : ''}>
          <summary class="fridge-collapse-summary tabular">
            <span class="fridge-collapse-left">
              ${urgentPerishablesCount > 0 ? `<span class="freshness-dot is-urgent" aria-hidden="true"></span>` : `<span aria-hidden="true">❄️</span>`}
              <span class="fridge-collapse-titles">
                <strong class="fridge-collapse-title">Свежесть и морозилка</strong>
                <span class="fridge-collapse-sub">${urgentPerishablesCount > 0 ? `Срочно использовать: ${urgentPerishablesCount}` : 'Сроки хранения и заморозка продуктов'}</span>
              </span>
            </span>
            <span class="fridge-collapse-right">
              <span class="fridge-collapse-pill ${urgentPerishablesCount > 0 ? 'is-urgent' : ''}">${freshnessBadgeText}</span>
              <span class="fridge-collapse-chev" aria-hidden="true">▾</span>
            </span>
          </summary>
          <div class="fridge-collapse-body">
            <div class="fridge-freshness-sub" style="margin-bottom:8px;">Нажми на срок — срочные встанут на 1–3 дня, а мясо можно убрать в ❄️ морозилку</div>
            <div class="fridge-freshness-list">
              ${selectedPerishables.map(({ id, db, freshness: fr }) => `
                <div class="fridge-freshness-row">
                  <span class="fridge-freshness-name">${db.name}</span>
                  <button type="button" class="freshness-pill is-${fr.level}" data-freshness-id="${id}" aria-label="${db.name}: ${fr.shortLabel}, ${fr.daysLabel}">
                    ${fr.level === 'frozen' ? '❄️ Морозилка' : `<span class="freshness-dot is-${fr.level}"></span>${fr.shortLabel} · ${fr.daysLabel}`}
                  </button>
                </div>
              `).join('')}
            </div>
          </div>
        </details>
      ` : ''}

      <details id="fridge-manual-details" class="fridge-collapse-card fridge-v2-manual-collapse" style="margin-bottom:10px;" ${isManualOpen ? 'open' : ''}>
        <summary class="fridge-collapse-summary tabular">
          <span class="fridge-collapse-left">
            <span class="fridge-collapse-titles">
              <strong class="fridge-collapse-title">Что уже лежит дома</strong>
              <span class="fridge-collapse-sub">Отметь продукты — пересоберём неделю вокруг них и вычеркнем из чека</span>
            </span>
          </span>
          <span class="fridge-collapse-right">
            ${selected.size > 0 ? `<span class="carry-pill tabular" style="flex-shrink:0;">${selected.size}</span>` : ''}
            <span class="fridge-collapse-chev" aria-hidden="true">▾</span>
          </span>
        </summary>
        <div id="fridge-manual-panel" class="fridge-collapse-body">
          <div class="fridge-v2-search-wrap">
            <span class="fridge-v2-search-ico">${uiIcon('search')}</span>
            <input id="fridge-search" class="text-input" style="width:100%;" type="text" placeholder="Поиск: курица, говядина, творог, овощи..." value="${escapeHtml(state.fridgeSearch)}" />
          </div>
          ${!(state.fridgeSearch || '').trim() ? `
            <div class="fridge-v2-cat-tabs" role="tablist">
              ${FRIDGE_CAT_TABS.map(t => `
                <button type="button" class="fridge-v2-cat-tab ${fridgeActiveCat === t.id ? 'active' : ''}" data-fridge-cat="${t.id}" role="tab" aria-selected="${fridgeActiveCat === t.id}">${t.label}</button>
              `).join('')}
            </div>
          ` : ''}

          <div class="fridge-chips-grid">
            ${listIds.length > 0 ? listIds.map(id => {
              const db = window.INGREDIENTS_DB[id];
              if (!db) return '';
              const isSel = selected.has(id);
              const fr = isSel ? window.RationEngine.getFridgeItemFreshness(id, freshnessMap) : null;
              const showDot = isSel && fr && (fr.isPerishable || fr.freezable || fr.isManual);
              return `<button class="fridge-chip ${isSel ? 'active' : ''}" data-fridge-id="${id}">${isSel ? '✓ ' : ''}${db.name}${showDot ? ` <span class="freshness-dot is-${fr.level}" aria-hidden="true"></span>` : ''}</button>`;
            }).join('') : '<div style="font-size:13px; color:var(--ink-muted); padding:8px 0;">Ничего не найдено — выбери категорию выше.</div>'}
          </div>
        </div>
      </details>

      <div class="fridge-v2-footer-bar fridge-apply-bar">
        <div class="fridge-v2-summary-stat tabular">
          Выбрано дома: <strong>${selected.size}</strong>
          ${summary.fridgeSavings > 0 ? ` · <span class="savings">−${window.RationEngine.formatRub(summary.fridgeSavings)}</span>` : ''}
        </div>
        <div style="display:flex; gap:8px;">
          ${selected.size > 0 ? `<button id="btn-fridge-clear" class="btn-secondary" style="min-height:38px; padding:7px 12px; font-size:13px;">Очистить</button>` : ''}
          <button id="btn-fridge-apply" class="btn-primary" style="width:auto; min-height:38px; padding:7px 14px; font-size:13px;">Встроить в меню</button>
        </div>
      </div>

      <div class="fridge-v2-hero">
        <div class="fridge-v2-hero-top">
          <div class="fridge-v2-hero-media">
            <img class="fridge-hero-img" src="brand_fridge.jpg" alt="Полка холодильника Сытый Бэг" loading="eager" decoding="async" />
          </div>
          <div style="flex:1; min-width:0;">
            <div class="fridge-v2-eyebrow">${uiIcon('freeze')} Холодильник · Неделя ${state.weekNumber}</div>
            <h3 class="fridge-v2-title"><span class="day-heading is-sm">Остатки после закупки</span></h3>
            <div class="fridge-v2-value-pill tabular">
              <span>Запас дома</span>
              <strong>≈ ${window.RationEngine.formatRub(summary.leftoverValue)}</strong>
            </div>
          </div>
        </div>
        <p class="fridge-v2-desc">
          Продукты покупаются целыми упаковками — перенеси остатки в Неделю ${state.weekNumber + 1}, чтобы не платить за них дважды.
        </p>

        <div class="fridge-v2-actions">
          <button id="btn-carryover-next-week" class="btn-primary" style="width:100%; justify-content:center; min-height:44px; padding:10px 18px; font-size:14px;">
            Перенести остатки в Неделю ${state.weekNumber + 1} ${window.Visuals.icon('arrowRight', 16)}
          </button>
          ${(state.weekNumber > 1 || hasCarryover) ? `
            <button id="btn-reset-carryover" class="btn-secondary" style="width:100%; justify-content:center;">Сбросить перенос (Неделя 1)</button>
          ` : ''}
        </div>

        ${leftovers.length > 0 ? `
          <details id="fridge-leftovers-details" class="receipt-collapse-box" ${state.fridgeLeftoversOpen ? 'open' : ''} style="margin-top:8px; margin-bottom:0; background:var(--surface);">
            <summary class="receipt-collapse-summary tabular">
              <span class="receipt-collapse-left">
                <strong style="display:inline-flex; align-items:center; gap:5px;">${uiIcon('box')} Список остатков</strong>
                <span class="receipt-collapse-count">· ${leftovers.length} поз.</span>
              </span>
              <span class="receipt-collapse-right">
                <span class="receipt-collapse-chev">≈ ${window.RationEngine.formatRub(summary.leftoverValue)} ▾</span>
              </span>
            </summary>
            ${perishableLeftoversCount > 0 ? `
              <div class="fridge-freshness-hint">
                <span class="freshness-dot is-urgent"></span>
                <span>Скоропортящихся: <strong>${perishableLeftoversCount}</strong> — поставим в начало недели. Нажми на срок, чтобы изменить.</span>
              </div>
            ` : ''}
            <div class="leftover-table tabular" style="margin-top:8px;">
              ${leftovers.slice(0, 14).map(item => {
                const fr = item.freshness || window.RationEngine.getFridgeItemFreshness(item.id, freshnessMap);
                const showFr = fr && (fr.isPerishable || fr.freezable || fr.isManual);
                const pillText = fr && fr.level === 'frozen' ? '❄️ Морозилка' : (fr ? fr.daysLabel : '');
                return `
                  <div class="leftover-row">
                    <div style="min-width:0;">
                      <strong>${item.name}</strong>
                      <div class="leftover-row-meta">
                        <span>${item.cat}</span>
                        ${showFr ? `
                          <button type="button" class="freshness-pill is-${fr.level}" data-freshness-id="${item.id}" aria-label="Срок свежести: ${fr.shortLabel}, ${fr.daysLabel}">
                            ${fr.level === 'frozen' ? '' : `<span class="freshness-dot is-${fr.level}"></span>`}${pillText}
                          </button>
                        ` : ''}
                      </div>
                    </div>
                    <div style="text-align:right; white-space:nowrap;">
                      <strong>${window.RationEngine.formatQty(item.qty, item.unit)}</strong>
                      <span style="font-size:12px; color:var(--ink-muted); margin-left:6px;">≈ ${window.RationEngine.formatRub(item.value)}</span>
                    </div>
                  </div>
                `;
              }).join('')}
              ${leftovers.length > 14 ? `
                <div class="leftover-row" style="color:var(--ink-muted); font-size:13px;">
                  И ещё ${leftovers.length - 14} позиций в запасе
                </div>
              ` : ''}
            </div>
          </details>
        ` : `<div style="font-size:13.5px; color:var(--ink-muted); margin-top:8px; padding:10px 12px; border-radius:12px; background:var(--surface); border:1px dashed var(--border);">Все купленные продукты расходуются полностью.</div>`}
      </div>
    `;
  }

  function renderAnalyticsTab(plan, summary) {
    const pct = (val, target) => Math.min(100, Math.round((val / Math.max(1, target)) * 100));
    const diffBadge = (val, target) => {
      const delta = Math.round(((val - target) / Math.max(1, target)) * 100);
      const sign = delta > 0 ? `+${delta}%` : `${delta}%`;
      const ok = Math.abs(delta) <= 10;
      return `<span class="macro-diff-pill ${ok ? 'ok' : 'warn'}">${sign}</span>`;
    };
    const fmtM = v => window.RationEngine.formatMoney(v, state.profile.country || 'ru');
    const nq = window.RationEngine.calcPlanNutritionQuality(plan, state.profile, {
      customRecipes: state.customRecipes,
      recipeEdits: state.recipeEdits,
    });
    const qualPill = (ok, text) => `<span class="macro-diff-pill ${ok ? 'ok' : 'warn'}">${text}</span>`;

    // Динамика веса (SVG sparkline + мягкое определение плато)
    const wHistSorted = [...(Array.isArray(state.weightHistory) ? state.weightHistory : [])]
      .filter(x => x && Number(x.kg) > 0 && x.date)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
      .slice(-14);
    const wDelta = wHistSorted.length >= 2
      ? Number((Number(wHistSorted[wHistSorted.length - 1].kg) - Number(wHistSorted[0].kg)).toFixed(1))
      : 0;
    const wSpanDays = wHistSorted.length >= 2
      ? Math.max(0, Math.round((new Date(wHistSorted[wHistSorted.length - 1].date) - new Date(wHistSorted[0].date)) / 86400000))
      : 0;
    const isPlateau = state.profile.goal === 'lose' && wSpanDays >= 13 && Math.abs(wDelta) <= 0.3 && (plan.targets.kcal || 0) >= 1350;

    let weightSvg = '';
    if (wHistSorted.length >= 2) {
      const vals = wHistSorted.map(x => Number(x.kg));
      const minV = Math.min(...vals);
      const maxV = Math.max(...vals);
      const pad = Math.max(0.4, (maxV - minV) * 0.18);
      const lo = minV - pad;
      const hi = maxV + pad;
      const W = 280;
      const H = 64;
      const pts = vals.map((v, i) => {
        const x = vals.length === 1 ? W / 2 : (i / (vals.length - 1)) * (W - 16) + 8;
        const y = H - 8 - ((v - lo) / Math.max(0.1, hi - lo)) * (H - 16);
        return [Number(x.toFixed(1)), Number(y.toFixed(1))];
      });
      const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ');
      const areaPath = `${linePath} L${pts[pts.length - 1][0]},${H - 4} L${pts[0][0]},${H - 4} Z`;
      weightSvg = `
        <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:68px; display:block; margin:8px 0 4px;" aria-label="График веса">
          <path d="${areaPath}" fill="rgba(22,138,86,0.12)"></path>
          <path d="${linePath}" fill="none" stroke="#168A56" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path>
          ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === pts.length - 1 ? 3.8 : 2.5}" fill="${i === pts.length - 1 ? '#168A56' : '#fff'}" stroke="#168A56" stroke-width="1.8"></circle>`).join('')}
        </svg>
        <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--ink-muted);" class="tabular">
          <span>${escapeHtml(String(wHistSorted[0].date).slice(5))} · ${Number(wHistSorted[0].kg).toFixed(1)} кг</span>
          <span>${escapeHtml(String(wHistSorted[wHistSorted.length - 1].date).slice(5))} · ${Number(wHistSorted[wHistSorted.length - 1].kg).toFixed(1)} кг</span>
        </div>
      `;
    }

    // Факт КБЖУ за дни текущего плана (из дневника)
    const dailyFacts = plan.days.map((d, idx) => {
      const f = window.RationEngine.calcDayFact(d, getDiaryKey(idx, 0), plan.targets, {
        customRecipes: state.customRecipes,
        recipeEdits: state.recipeEdits,
        dayLogs: state.dayLogs,
        dayExtras: state.dayExtras,
      });
      return { short: d.dayShort || `Д${idx + 1}`, kcal: f.eatenKcal, target: plan.targets.kcal || 2000 };
    });
    const trackedDays = dailyFacts.filter(x => x.kcal > 0).length;

    const weightTrendCardHtml = `
      <div class="panel" style="margin-bottom:0;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px; flex-wrap:nowrap;">
          <h3 style="margin:0; font-size:16.5px; font-weight:800; display:flex; align-items:center; gap:7px; min-width:0;">${uiIcon('trend_up', 'ui-icon-md')} <span>Динамика веса</span></h3>
          <button type="button" id="btn-analytics-log-weight" class="btn-secondary" style="min-height:32px; padding:5px 10px; font-size:12px; font-weight:800; flex-shrink:0; gap:5px;">${uiIcon('scale_weight')} Записать</button>
        </div>
        ${wHistSorted.length >= 2 ? `
          <div style="display:flex; align-items:baseline; gap:8px; flex-wrap:wrap;" class="tabular">
            <strong style="font-size:20px; color:var(--ink);">${Number(wHistSorted[wHistSorted.length - 1].kg).toFixed(1)} кг</strong>
            <span class="macro-diff-pill ${wDelta <= 0 && state.profile.goal === 'lose' ? 'ok' : (wDelta >= 0 && state.profile.goal === 'gain' ? 'ok' : 'warn')}">
              ${wDelta > 0 ? `+${wDelta}` : wDelta} кг за ${wSpanDays} дн.
            </span>
          </div>
          ${weightSvg}
        ` : `
          <div style="font-size:12.5px; color:var(--ink-muted); margin:6px 0 8px;">
            ${wHistSorted.length === 1
              ? `Последний замер: <strong>${Number(wHistSorted[0].kg).toFixed(1)} кг</strong>. Добавь ещё один замер позже, чтобы увидеть график тренда.`
              : 'Записывай вес раз в 3–7 дней — здесь появится график тренда и подсказки по коррекции калорий.'}
          </div>
        `}
        ${isPlateau ? `
          <div style="margin-top:8px; background:#FFFBEB; border:1px solid #FDE68A; color:#92400E; border-radius:10px; padding:8px 10px; font-size:12px; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <span>💡 Вес держится ~2 нед. При соблюдении нормы можно мягко снизить цель на −100 ккал.</span>
            <button type="button" id="btn-plateau-minus100" class="btn-secondary" style="min-height:28px; padding:3px 9px; font-size:11.5px; font-weight:800; background:#fff; border-color:#F59E0B; color:#92400E;">−100 ккал</button>
          </div>
        ` : ''}
        ${trackedDays > 0 ? `
          <div style="margin-top:10px; padding-top:10px; border-top:1px solid var(--border);">
            <div style="font-size:12px; font-weight:700; color:var(--ink-muted); margin-bottom:6px;">Факт калорий из дневника (${trackedDays} из ${dailyFacts.length} дн.):</div>
            <div style="display:grid; grid-template-columns:repeat(${Math.min(7, dailyFacts.length)}, 1fr); gap:4px; align-items:end; height:52px;">
              ${dailyFacts.slice(0, 7).map(df => {
                const h = df.kcal > 0 ? Math.max(8, Math.min(40, Math.round((df.kcal / Math.max(1, df.target)) * 32))) : 4;
                const ok = df.kcal > 0 && Math.abs(df.kcal - df.target) / Math.max(1, df.target) <= 0.12;
                const col = df.kcal === 0 ? 'var(--border)' : (ok ? '#168A56' : '#E67E22');
                return `<div style="display:flex; flex-direction:column; align-items:center; gap:2px;" title="${df.short}: ${df.kcal} / ${df.target} ккал">
                  <div style="width:100%; max-width:22px; height:${h}px; border-radius:4px; background:${col};"></div>
                  <span style="font-size:10px; color:var(--ink-muted); font-weight:700;">${escapeHtml(df.short)}</span>
                </div>`;
              }).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;

    return `
      <div class="stories-cta-card">
        <div class="stories-cta-left">
          <div class="stories-cta-title">Карточка для Stories и чатов</div>
          <div class="stories-cta-sub">Красивый PNG с твоим бюджетом, экономией, КБЖУ и топ-блюдом</div>
        </div>
        <button type="button" id="btn-open-story-card" class="btn-primary stories-cta-btn">Открытка</button>
      </div>

      <div class="meals-grid">
        ${weightTrendCardHtml}
        <div class="panel" style="margin-bottom:0;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:14px; flex-wrap:wrap;">
            <h3 style="margin:0; font-size:17px; font-weight:700; display:flex; align-items:center; gap:6px;">${uiIcon('target')} <span class="day-heading is-sm">Попадание в норму КБЖУ</span></h3>
            <span class="carry-pill">${plan.targets.isCustom ? 'Ручная цель ±10%' : 'Автонорма ±10%'}</span>
          </div>
          <div class="bar-row tabular">
            <div class="bar-head"><span>Калории</span><span>${summary.avgDayKcal} / ${plan.targets.kcal} ккал ${diffBadge(summary.avgDayKcal, plan.targets.kcal)}</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct(summary.avgDayKcal, plan.targets.kcal)}%;"></div></div>
          </div>
          <div class="bar-row tabular">
            <div class="bar-head"><span>Белки</span><span>${summary.avgDayP} / ${plan.targets.p} г ${diffBadge(summary.avgDayP, plan.targets.p)}</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct(summary.avgDayP, plan.targets.p)}%; background:#047857;"></div></div>
          </div>
          <div class="bar-row tabular">
            <div class="bar-head"><span>Жиры</span><span>${summary.avgDayF} / ${plan.targets.f} г ${diffBadge(summary.avgDayF, plan.targets.f)}</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct(summary.avgDayF, plan.targets.f)}%; background:#D97706;"></div></div>
          </div>
          <div class="bar-row tabular" style="margin-bottom:0;">
            <div class="bar-head"><span>Углеводы</span><span>${summary.avgDayC} / ${plan.targets.c} г ${diffBadge(summary.avgDayC, plan.targets.c)}</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct(summary.avgDayC, plan.targets.c)}%; background:#0284C7;"></div></div>
          </div>
        </div>

        <div class="panel" style="margin-bottom:0;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
            <h3 style="margin:0; font-size:17px; font-weight:700; display:flex; align-items:center; gap:6px;">${uiIcon('salad')} Качество рациона</h3>
          </div>
          <div style="font-size:12.5px; color:var(--ink-muted); margin-bottom:12px;">
            Ориентиры без жёстких диет: ≥400 г овощей и фруктов (без картофеля), рыба 2× в нед. и разнообразие растений.
          </div>
          <div class="bar-row tabular">
            <div class="bar-head"><span style="display:inline-flex; align-items:center; gap:5px;">${uiIcon('salad')} Овощи и фрукты</span><span>${nq.avgVegFruitG} / ${nq.vegTargetG} г/день ${qualPill(nq.avgVegFruitG >= 350, nq.avgVegFruitG >= nq.vegTargetG ? 'норма ✓' : `${pct(nq.avgVegFruitG, nq.vegTargetG)}%`)}</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct(nq.avgVegFruitG, nq.vegTargetG)}%; background:#168A56;"></div></div>
          </div>
          ${nq.fishTarget > 0 ? `
            <div class="bar-row tabular">
              <div class="bar-head"><span style="display:inline-flex; align-items:center; gap:5px;">${uiIcon('fish')} Рыба и морепродукты</span><span>${nq.fishCount} / ${nq.fishTarget} раз за период ${qualPill(nq.fishCount >= nq.fishTarget, nq.fishCount >= nq.fishTarget ? 'норма ✓' : `ещё ${nq.fishTarget - nq.fishCount}`)}</span></div>
              <div class="bar-track"><div class="bar-fill" style="width:${pct(nq.fishCount, nq.fishTarget)}%; background:#0284C7;"></div></div>
            </div>
          ` : ''}
          <div class="bar-row tabular" style="margin-bottom:0;">
            <div class="bar-head"><span style="display:inline-flex; align-items:center; gap:5px;">${uiIcon('diversity')} Разнообразие растений</span><span>${nq.plantDiversityCount} / ${nq.plantDiversityTarget} видов ${qualPill(nq.plantDiversityCount >= 20, nq.plantDiversityCount >= nq.plantDiversityTarget ? 'отлично ✓' : `${pct(nq.plantDiversityCount, nq.plantDiversityTarget)}%`)}</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct(nq.plantDiversityCount, nq.plantDiversityTarget)}%; background:#D97706;"></div></div>
          </div>
        </div>

        <div class="panel" style="margin-bottom:0;">
          <h3 style="margin:0 0 10px; font-size:17px; font-weight:700;">🏪 Эта же корзина в других сетях</h3>
          <div style="font-size:13px; color:var(--ink-muted); margin-bottom:12px;">
            Сравнение реального чека (${summary.priceCalcMode === 'grams' ? 'весовые по граммам, фасованное упаковками' : 'по целым упаковкам'}). Нажми на сеть, чтобы пересчитать.
          </div>
          ${summary.storeComparison.map(st => `
            <div class="compare-row ${st.isCurrent ? 'current' : ''}" data-switch-store="${st.id}" style="cursor:pointer;">
              <div style="display:flex; align-items:center; gap:10px;">
                <div class="store-logo-sm">${window.Visuals.getStoreLogoSvg(st.id)}</div>
                <div>
                  <div style="font-weight:800; font-size:14px;">${st.name} ${st.isCurrent ? '· выбран' : ''}</div>
                  <div style="font-size:12px; color:var(--ink-muted);">${st.tier}</div>
                </div>
              </div>
              <div class="tabular" style="text-align:right;">
                <div style="font-weight:800; font-size:14.5px;">${window.RationEngine.formatRub(st.price)}</div>
                ${!st.isCurrent ? `
                  <div style="font-size:12px; font-weight:700; color:${st.diff < 0 ? 'var(--brand)' : 'var(--danger)'};">
                    ${st.diff < 0 ? `−${window.RationEngine.formatRub(-st.diff)}` : `+${window.RationEngine.formatRub(st.diff)}`}
                  </div>
                ` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="meals-grid" style="margin-top:12px;">
        ${(() => {
          const remCfg = getRemindersConfig();
          const hasTgBot = Boolean(isTelegramEnv && tg?.initData);
          const nextIdx = (getTodayPlanIndex(plan) + 1) % plan.days.length;
          const previewInfo = window.RationEngine.buildDayReminderSummary(
            plan.days[nextIdx],
            state.profile,
            state.ownedIngredients,
            state.customRecipes,
            state.recipeEdits,
            remCfg.includeFrozenVeg
          );
          return `
            <div class="panel reminders-panel" id="reminders-card" style="margin-bottom:0;">
              <div class="reminders-head">
                <div>
                  <h3 style="margin:0; font-size:17px; font-weight:700; display:flex; align-items:center; gap:6px;">${uiIcon('clock')} Напоминания и разморозка</h3>
                  <p style="margin:3px 0 0; font-size:12.5px; color:var(--ink-muted);">
                    Утреннее меню с КБЖУ и вечерняя подсказка, что достать из морозилки.
                  </p>
                </div>
                ${hasTgBot ? `
                  <label class="rem-switch" title="Присылать в @sytyibag_bot">
                    <input type="checkbox" id="rem-tg-toggle" ${remCfg.tgEnabled ? 'checked' : ''} />
                    <span class="rem-switch-slider"></span>
                  </label>
                ` : `
                  <label class="rem-switch" title="Push-уведомления в PWA / браузере">
                    <input type="checkbox" id="rem-push-toggle" ${remCfg.pushEnabled ? 'checked' : ''} />
                    <span class="rem-switch-slider"></span>
                  </label>
                `}
              </div>

              ${hasTgBot ? `
                <div class="rem-tg-status ${remCfg.tgEnabled ? 'is-on' : ''}">
                  <span>${remCfg.tgEnabled ? '✅ Бот @sytyibag_bot присылает уведомления в личку' : '📲 Включи тумблер справа - бот @sytyibag_bot будет писать в личку'}</span>
                </div>
              ` : `
                <div class="rem-tg-status ${remCfg.pushEnabled ? 'is-on' : ''}">
                  <span>${
                    isIosSafariNotStandalone()
                      ? '📱 На iPhone: нажми «Поделиться» → «На экран Домой», чтобы получать пуши в PWA'
                      : (typeof Notification !== 'undefined' && Notification.permission === 'denied')
                        ? '⚠️ Уведомления запрещены в настройках браузера'
                        : remCfg.pushEnabled
                          ? '✅ PWA-пуши включены — придут в шторку по расписанию'
                          : '📲 Включи тумблер справа, чтобы получать меню и разморозку в шторку телефона/ПК'
                  }</span>
                </div>
              `}

              <div class="rem-rows">
                <div class="rem-row">
                  <label class="rem-row-left">
                    <input type="checkbox" id="rem-morning-toggle" ${remCfg.morningEnabled ? 'checked' : ''} />
                    <span>☀️ Утреннее меню</span>
                  </label>
                  <input type="time" id="rem-morning-time" class="rem-time-input tabular" value="${escapeHtml(remCfg.morningTime)}" ${remCfg.morningEnabled ? '' : 'disabled'} />
                </div>

                <div class="rem-row">
                  <label class="rem-row-left">
                    <input type="checkbox" id="rem-defrost-toggle" ${remCfg.defrostEnabled ? 'checked' : ''} />
                    <span>❄️ Разморозка накануне</span>
                  </label>
                  <input type="time" id="rem-defrost-time" class="rem-time-input tabular" value="${escapeHtml(remCfg.defrostTime)}" ${remCfg.defrostEnabled ? '' : 'disabled'} />
                </div>

                <div class="rem-row">
                  <label class="rem-row-left">
                    <input type="checkbox" id="rem-sunday-toggle" ${remCfg.sundayPrepEnabled ? 'checked' : ''} />
                    <span>📦 Заготовки в воскресенье</span>
                  </label>
                  <input type="time" id="rem-sunday-time" class="rem-time-input tabular" value="${escapeHtml(remCfg.sundayPrepTime)}" ${remCfg.sundayPrepEnabled ? '' : 'disabled'} />
                </div>
              </div>

              <label class="rem-subcheck">
                <input type="checkbox" id="rem-frozen-veg" ${remCfg.includeFrozenVeg ? 'checked' : ''} />
                <span>Учитывать замороженные ягоды и овощи (брокколи, стручковая фасоль)</span>
              </label>

              <details class="ics-help" style="margin-top:10px;">
                <summary>👀 Предпросмотр на завтра (${escapeHtml(previewInfo.dayName)})</summary>
                <div class="ics-help-body rem-preview-body">
                  ${remCfg.morningEnabled && previewInfo.morningText ? `
                    <div class="rem-preview-block">
                      <strong>☀️ В ${escapeHtml(remCfg.morningTime)} - Меню (${previewInfo.kcal} ккал):</strong>
                      <pre class="rem-preview-pre">${escapeHtml(previewInfo.morningText)}</pre>
                    </div>
                  ` : ''}
                  ${remCfg.defrostEnabled ? `
                    <div class="rem-preview-block">
                      <strong>❄️ Накануне в ${escapeHtml(remCfg.defrostTime)} - Разморозка:</strong>
                      <pre class="rem-preview-pre">${escapeHtml(previewInfo.defrostText || 'На завтра ничего размораживать не нужно.')}</pre>
                    </div>
                  ` : ''}
                  ${remCfg.sundayPrepEnabled && summary.prepTips?.length ? `
                    <div class="rem-preview-block">
                      <strong>📦 В воскресенье в ${escapeHtml(remCfg.sundayPrepTime)} - План заготовок:</strong>
                      <pre class="rem-preview-pre">${escapeHtml(summary.prepTips.map(t => '• ' + t).join('\n'))}</pre>
                    </div>
                  ` : ''}
                </div>
              </details>

              <div class="rem-actions-grid">
                ${hasTgBot ? `
                  <button id="btn-sync-tg-rem" class="btn-primary rem-actions-primary" style="min-height:40px; padding:8px 14px; font-size:13.5px; gap:6px; justify-content:center;">${uiIcon('push_phone')} ${remCfg.tgEnabled ? 'Обновить в боте' : 'Подключить в Telegram'}</button>
                  <button id="btn-test-tg-rem" class="btn-secondary" style="gap:6px; justify-content:center;">${uiIcon('bell')} Тест в Telegram</button>
                ` : `
                  <button id="btn-sync-push-rem" class="btn-primary rem-actions-primary" style="min-height:40px; padding:8px 14px; font-size:13.5px; gap:6px; justify-content:center;">${uiIcon('push_phone')} ${remCfg.pushEnabled ? 'Обновить расписание' : 'Включить Push'}</button>
                  <button id="btn-test-notify" class="btn-secondary" style="gap:6px; justify-content:center;">${uiIcon('bell')} Тест пуша</button>
                `}
                <button id="btn-download-ics" class="btn-secondary" style="gap:6px; justify-content:center;">${uiIcon('calendar')} В Календарь (.ics)</button>
              </div>

              <details class="ics-help" style="margin-top:8px;">
                <summary>ℹ️ Как добавить .ics в Календарь телефона</summary>
                <div class="ics-help-body">
                  <p>Файл <strong>.ics</strong> содержит события на 7 дней с push-напоминаниями (VALARM) - работает без интернета.</p>
                  <ul>
                    <li><strong>iPhone / Mac:</strong> нажми на файл → «Добавить все» в Календарь.</li>
                    <li><strong>Android:</strong> открой файл в «Загрузках» → Google Календарь.</li>
                  </ul>
                </div>
              </details>
            </div>
          `;
        })()}

        <div class="panel" style="margin-bottom:0;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
            <h3 style="margin:0; font-size:17px; font-weight:700;">План заготовок на воскресенье</h3>
            ${(() => {
              const rc = getRemindersConfig();
              if (isTelegramEnv && tg?.initData && rc.tgEnabled && rc.sundayPrepEnabled) {
                return `<span style="font-size:11.5px; font-weight:700; color:var(--brand); background:rgba(22,138,86,0.1); padding:3px 8px; border-radius:999px;">📲 Вс в ${escapeHtml(rc.sundayPrepTime)}</span>`;
              }
              return '';
            })()}
          </div>
          <ul style="margin:0; padding-left:18px; display:flex; flex-direction:column; gap:8px; font-size:14px;">
            ${summary.prepTips.map(t => `<li>${t}</li>`).join('')}
          </ul>
        </div>
      </div>
    `;
  }

  function formatDaysRu(d) {
    const mod10 = d % 10;
    const mod100 = d % 100;
    if (mod10 === 1 && mod100 !== 11) return `${d} день`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${d} дня`;
    return `${d} дней`;
  }

  function renderPeriodRoulette(prefix, currentDays) {
    const cur = Math.max(1, Math.min(60, Math.round(Number(currentDays) || 7)));
    const daysUntilSunday = Math.max(1, Math.min(7, 7 - getTodayWeekIndex()));
    const presets = [
      { days: daysUntilSunday, label: `До конца нед. (${daysUntilSunday} д.)` },
      { days: 7, label: 'Неделя (7 д.)' },
      { days: 30, label: 'Месяц (30 д.)' },
    ];
    const tags = { 7: 'неделя', 14: '2 нед.', 21: '3 нед.', 30: 'месяц', 45: '1,5 мес.', 60: '2 мес.' };
    let itemsHtml = '';
    for (let d = 1; d <= 60; d++) {
      itemsHtml += `<div class="period-wheel-item tabular ${d === cur ? 'is-selected' : ''}" data-wheel-day="${d}">
        <span>${formatDaysRu(d)}</span>${tags[d] ? `<span class="period-wheel-tag">${tags[d]}</span>` : ''}
      </div>`;
    }
    return `
      <div class="period-roulette-wrap" id="${prefix}-period-roulette">
        <div class="period-presets-row">
          ${presets.map(pr => `
            <button type="button" class="period-preset-btn ${cur === pr.days ? 'active' : ''}" data-${prefix}-preset="${pr.days}">
              ${pr.label}
            </button>
          `).join('')}
        </div>
        <div class="period-wheel-shell">
          <div class="period-wheel-lens"></div>
          <div class="period-wheel-fade-top"></div>
          <div class="period-wheel-track" id="${prefix}-period-track" role="listbox" aria-label="Период расчёта в днях">
            ${itemsHtml}
          </div>
          <div class="period-wheel-fade-bottom"></div>
        </div>
        <div class="period-wheel-hint">Крути барабан от 1 до 60 дней или выбери пресет выше</div>
      </div>
    `;
  }

  function bindPeriodRoulette(prefix, currentDays, onCommit) {
    const track = document.getElementById(`${prefix}-period-track`);
    if (!track) return;
    const ITEM_H = 44;
    const cur = Math.max(1, Math.min(60, Math.round(Number(currentDays) || 7)));
    let lastShown = cur;
    let commitTimer = null;
    let ready = false;

    track.scrollTop = (cur - 1) * ITEM_H;
    requestAnimationFrame(() => {
      track.scrollTop = (cur - 1) * ITEM_H;
      setTimeout(() => { ready = true; }, 60);
    });

    const items = Array.from(track.querySelectorAll('[data-wheel-day]'));
    const presets = Array.from(document.querySelectorAll(`[data-${prefix}-preset]`));

    const updateHighlight = (day) => {
      items.forEach(el => {
        const d = Number(el.dataset.wheelDay);
        el.classList.toggle('is-selected', d === day);
      });
      presets.forEach(btn => {
        const d = Number(btn.getAttribute(`data-${prefix}-preset`));
        btn.classList.toggle('active', d === day);
      });
    };

    track.addEventListener('scroll', () => {
      if (!ready) return;
      const idx = Math.max(0, Math.min(59, Math.round(track.scrollTop / ITEM_H)));
      const day = idx + 1;
      if (day !== lastShown) {
        lastShown = day;
        updateHighlight(day);
        try { tg?.HapticFeedback?.selectionChanged(); } catch (_) {}
      }
      clearTimeout(commitTimer);
      commitTimer = setTimeout(() => {
        if (lastShown !== cur) onCommit(lastShown);
      }, 260);
    }, { passive: true });

    items.forEach(el => {
      el.addEventListener('click', () => {
        const day = Number(el.dataset.wheelDay) || 7;
        clearTimeout(commitTimer);
        updateHighlight(day);
        try { tg?.HapticFeedback?.selectionChanged(); } catch (_) {}
        track.scrollTo({ top: (day - 1) * ITEM_H, behavior: 'smooth' });
        if (day !== cur) {
          commitTimer = setTimeout(() => onCommit(day), 180);
        }
      });
    });

    presets.forEach(btn => {
      btn.addEventListener('click', () => {
        const day = Number(btn.getAttribute(`data-${prefix}-preset`)) || 7;
        clearTimeout(commitTimer);
        updateHighlight(day);
        try { tg?.HapticFeedback?.selectionChanged(); } catch (_) {}
        track.scrollTo({ top: (day - 1) * ITEM_H, behavior: 'smooth' });
        if (day !== cur) {
          commitTimer = setTimeout(() => onCommit(day), 180);
        }
      });
    });
  }

  function renderSettingsTab(summary, budget) {
    const p = state.profile;
    const days = Number(summary.periodDays) || 7;
    const stopCount = (p.allergies?.length || 0) + (p.dislikes?.length || 0) + (p.customStops?.length || 0);
    const activeRegime = getActiveMealRegimeId(p.myMeals);
    const lm = window.RationEngine.getLivePriceMeta();
    const isRu = (summary.store.country || 'ru') === 'ru';
    const storeDateTxt = (lm && lm.storeDateLabel) ? ` · ${lm.storeDateLabel}` : ' · от 15 декабря 2026';
    const fxTxt = (!isRu && lm && lm.fxUpdatedAt) ? ' · курс' : '';
    const crowdTxt = (lm && lm.crowdCount > 0) ? ` · 👥 ${lm.crowdCount}` : '';

    return `
      <div class="settings-v2-profile-card">
        <div class="settings-v2-profile-head">
          <div>
            <div class="fridge-v2-eyebrow">${uiIcon('settings_gear')} Профиль питания</div>
            <div style="font-family:var(--font-display); font-size:18px; font-weight:700; color:var(--ink);">
              ${summary.store.name}${state.location?.city ? `, ${escapeHtml(state.location.city.split(',')[0].trim())}` : ''}
            </div>
          </div>
          <button id="btn-edit-quiz" type="button" class="btn-secondary" style="min-height:36px; padding:6px 12px; font-size:12.5px; font-weight:800; flex-shrink:0; gap:5px;">
            ${uiIcon('edit')} Изменить
          </button>
        </div>
        <div class="settings-v2-profile-chips tabular">
          <span class="settings-v2-chip">${uiIcon('family')} ${p.adults} взр.${p.hasKids ? ` + ${p.kidsCount} реб.` : ''}</span>
          <span class="settings-v2-chip">🔥 ${summary.avgDayKcal} ккал/день</span>
          <span class="settings-v2-chip">💰 ${window.RationEngine.formatRub(budget)}</span>
          <span class="settings-v2-chip">🗓️ ${summary.periodMeta.short}</span>
        </div>
      </div>

      <div class="panel" style="margin-bottom:12px;">
        <h3 style="margin:0 0 4px; font-size:16.5px; font-weight:700; display:flex; align-items:center; gap:6px;">${uiIcon('calendar')} Период расчёта и закупки</h3>
        <p style="margin:0 0 12px; font-size:13px; color:var(--ink-muted);">
          Покрути рулетку — бюджет (${window.RationEngine.formatRub(budget)}) и корзина пересчитаются автоматически.
        </p>
        ${renderPeriodRoulette('dash', days)}
      </div>

      <div class="panel" style="margin-bottom:4px;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
          <h3 style="margin:0; font-size:16.5px; font-weight:700; display:flex; align-items:center; gap:6px;">${uiIcon('store_pin')} Мои магазины</h3>
          <button type="button" id="btn-edit-fav-stores" class="link-btn" style="font-size:13px; padding:0;">+ Выбрать несколько</button>
        </div>
        <p style="margin:0 0 10px; font-size:12.5px; color:var(--ink-muted);">
          Переключай основной магазин — в Корзине появится выгодная разбивка чека.
        </p>
        <div class="settings-v2-stores-grid">
          ${(summary.favoriteStoresSummary || []).map(fs => `
            <button type="button" class="custom-period-chip ${fs.isCurrent ? 'active' : ''}" data-switch-store="${fs.id}">
              <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${fs.name}</span>
              <strong class="tabular">${window.RationEngine.formatRub(fs.price)}</strong>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="settings-v2-section-label">Быстрые действия</div>
      <div class="settings-v2-group">
        <button id="btn-open-stoplist" class="settings-v2-row" type="button">
          <span class="settings-v2-icon is-rose">${uiIcon('stoplist')}</span>
          <div class="settings-v2-body">
            <div class="settings-v2-title">Стоп-лист и аллергии${stopCount > 0 ? ` <span class="carry-pill">${stopCount}</span>` : ''}</div>
            <div class="settings-v2-sub">${(p.customStops?.length || 0) > 0
              ? `Исключено: ${escapeHtml(p.customStops.slice(0, 3).join(', '))}${p.customStops.length > 3 ? ` и ещё ${p.customStops.length - 3}` : ''}`
              : 'Убрать нелюбимые продукты и аллергены в 1 клик'}</div>
          </div>
          <span class="settings-v2-chev">›</span>
        </button>

        <button id="btn-regen-week" class="settings-v2-row" type="button">
          <span class="settings-v2-icon is-green">${uiIcon('dice')}</span>
          <div class="settings-v2-body">
            <div class="settings-v2-title">Обновить блюда в меню</div>
            <div class="settings-v2-sub">Новая подборка на ${summary.periodMeta.short} под твои параметры</div>
          </div>
          <span class="settings-v2-chev">›</span>
        </button>

        <button id="btn-lazy-day" class="settings-v2-row" type="button">
          <span class="settings-v2-icon is-amber">${uiIcon('bolt')}</span>
          <div class="settings-v2-body">
            <div class="settings-v2-title">Устал — быстрый ужин до 12 мин</div>
            <div class="settings-v2-sub">Заменить ужин выбранного дня без поломки КБЖУ</div>
          </div>
          <span class="settings-v2-chev">›</span>
        </button>

        <button id="btn-replay-tour" class="settings-v2-row" type="button">
          <span class="settings-v2-icon is-blue">💡</span>
          <div class="settings-v2-body">
            <div class="settings-v2-title">Показать подсказки по приложению</div>
            <div class="settings-v2-sub">Короткий гид из ${TOUR_STEPS.length} шагов по главным фишкам</div>
          </div>
          <span class="settings-v2-chev">›</span>
        </button>

        <div class="settings-v2-row is-static">
          <span class="settings-v2-icon is-violet">${uiIcon('swap')}</span>
          <div class="settings-v2-body">
            <div class="settings-v2-title">Актуальные цены</div>
            <div class="settings-v2-sub tabular">Файлы сетей${storeDateTxt}${fxTxt}${crowdTxt}</div>
          </div>
          <button type="button" id="btn-sync-live-prices" class="btn-secondary" style="min-height:34px; padding:6px 12px; font-size:12.5px; flex-shrink:0;">Обновить</button>
        </div>
      </div>

      <div class="settings-v2-section-label">Режим готовки и приёмы пищи</div>
      <div class="panel" style="margin-bottom:10px; padding:14px;">
        <div class="grid-2" style="gap:6px;">
          ${MEAL_REGIME_PRESETS.map(pr => `
            <button type="button" class="pill-btn ${activeRegime === pr.id ? 'active' : ''}" data-dash-meal-preset="${pr.id}" style="justify-content:center; flex-direction:column; gap:1px; padding:9px 8px; text-align:center;">
              <span style="font-weight:800; font-size:12.5px;">${pr.title}</span>
              <span style="font-size:10.5px; opacity:0.85;">${pr.sub}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="settings-v2-group">
        <div class="settings-v2-row is-static">
          <span class="settings-v2-icon is-amber">${uiIcon('soup_pot')}</span>
          <div class="settings-v2-body">
            <div class="settings-v2-title">Варить супы кастрюлей на 2 дня</div>
            <div class="settings-v2-sub">1 кастрюля на 2 дня подряд, во 2-й день — разогрев 5 мин</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="soup-pot-toggle" ${p.soupPotMode !== false ? 'checked' : ''} />
            <span class="slider-pill"></span>
          </label>
        </div>

        <div class="settings-v2-row is-static">
          <span class="settings-v2-icon is-green">🥘</span>
          <div class="settings-v2-body">
            <div class="settings-v2-title">Обеды и ужины сразу на 2 дня</div>
            <div class="settings-v2-sub">Готовишь один раз, ешь сегодня и завтра</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="dash-batch-toggle" ${p.batchCooking ? 'checked' : ''} />
            <span class="slider-pill"></span>
          </label>
        </div>

        <div class="settings-v2-row is-static">
          <span class="settings-v2-icon is-blue">${uiIcon('repeat')}</span>
          <div class="settings-v2-body">
            <div class="settings-v2-title">Разрешить повторы блюд на неделе</div>
            <div class="settings-v2-sub">Вкл — повторять удачные блюда для экономии</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="allow-repeats-toggle" ${p.allowRepeats ? 'checked' : ''} />
            <span class="slider-pill"></span>
          </label>
        </div>

        <div class="settings-v2-row is-static">
          <span class="settings-v2-icon is-violet">🏷️</span>
          <div class="settings-v2-body">
            <div class="settings-v2-title">Верхняя плашка с циклом</div>
            <div class="settings-v2-sub">Зелёный баннер «Сытый Бэг» над вкладками</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="show-dash-hero-toggle" ${!state.hideDashHero ? 'checked' : ''} />
            <span class="slider-pill"></span>
          </label>
        </div>
      </div>

      <div class="settings-v2-section-label">Расчёт цен в корзине</div>
      <div class="panel" style="margin-bottom:4px; padding:12px 14px;">
        <div class="settings-price-slider ${p.priceCalcMode === 'grams' ? 'is-grams' : 'is-packs'}" role="radiogroup" aria-label="Режим расчёта цен">
          <span class="settings-price-slider-thumb" aria-hidden="true"></span>
          <button type="button" class="settings-price-slider-btn ${p.priceCalcMode === 'grams' ? 'active' : ''}" data-price-calc-mode="grams" role="radio" aria-checked="${p.priceCalcMode === 'grams' ? 'true' : 'false'}">
            ⚖️ Граммы / шт
          </button>
          <button type="button" class="settings-price-slider-btn ${p.priceCalcMode !== 'grams' ? 'active' : ''}" data-price-calc-mode="packs" role="radio" aria-checked="${p.priceCalcMode !== 'grams' ? 'true' : 'false'}">
            📦 Упаковки
          </button>
        </div>
        <div style="font-size:12px; color:var(--ink-muted); margin-top:8px; line-height:1.38;">
          ${p.priceCalcMode === 'grams'
            ? 'Весовые (мясо, рыба, овощи, сыр, орехи) — точно по граммам, а фасованное (крупы, молочка, консервы) — упаковками.'
            : 'Все продукты округляются до целых упаковок и лотков, а остатки переносятся в запас.'}
        </div>
      </div>

      <div class="settings-v2-section-label">Тема оформления</div>
      <div class="settings-v2-seg">
        ${[
          { id: 'auto', label: 'Авто' },
          { id: 'light', label: `<svg class="theme-seg-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg> Светлая` },
          { id: 'dark', label: `<svg class="theme-seg-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg> Тёмная` },
        ].map(t => `<button type="button" class="pill-btn ${(state.themeMode || 'auto') === t.id ? 'active' : ''}" data-theme-mode="${t.id}">${t.label}</button>`).join('')}
      </div>

      <div class="panel feedback-settings-panel" style="margin-top:14px;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px;">
          <div style="font-weight:800; font-size:15.5px; color:var(--ink); display:flex; align-items:center; gap:7px;">${uiIcon('idea', 'ui-icon-md')} Идеи и отзывы</div>
          <span class="feedback-pill-tag">Читаем лично</span>
        </div>
        <div style="font-size:13px; color:var(--ink-muted); line-height:1.42; margin-bottom:12px;">
          Мы стараемся сделать реально крутое и удобное приложение для еды и покупок. Если у тебя есть идея, не хватает любимого магазина или что-то сработало не так - напиши прямо сюда!
        </div>
        <button type="button" class="btn-primary" data-open-feedback style="width:100%; justify-content:center; min-height:44px; font-weight:800; gap:7px;">
          ${uiIcon('feedback')} Написать идею или отзыв
        </button>
      </div>

      <div class="panel donate-stars-panel" style="margin-top:12px; background:linear-gradient(135deg, #FFFBF3 0%, #FFF6E6 100%); border-color:#F2DFC0;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px;">
          <div style="font-weight:800; font-size:15.5px; color:var(--ink); display:flex; align-items:center; gap:7px;">${uiIcon('gift_star', 'ui-icon-md')} Поддержать проект</div>
          <span class="donate-stars-badge">Telegram Stars</span>
        </div>
        <div style="font-size:13px; color:var(--ink-muted); line-height:1.4; margin-bottom:12px;">
          «Сытый Бэг» полностью бесплатный и без рекламы. Если приложение помогает экономить время и бюджет - можно угостить автора кофе!
        </div>
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px;">
          <button type="button" class="btn-secondary" data-donate-stars="100" style="justify-content:center; font-weight:800; background:#fff; border-color:#E8D3B0; color:#9A5010; min-height:42px; gap:5px;">100 ${uiIcon('star')}</button>
          <button type="button" class="btn-secondary" data-donate-stars="250" style="justify-content:center; font-weight:800; background:#fff; border-color:#E67E22; color:#B45309; min-height:42px; gap:5px;">250 ${uiIcon('star')}</button>
          <button type="button" class="btn-secondary" data-donate-stars="500" style="justify-content:center; font-weight:800; background:#fff; border-color:#E8D3B0; color:#9A5010; min-height:42px; gap:5px;">500 ${uiIcon('star')}</button>
        </div>
      </div>

      ${(isTelegramEnv && typeof tg?.addToHomeScreen === 'function') ? `
      <div class="panel" style="margin-top:12px;">
        <div style="font-weight:800; font-size:15px; color:var(--ink); margin-bottom:4px;">📲 Ярлык на экран телефона</div>
        <div style="font-size:12.5px; color:var(--ink-muted); line-height:1.4; margin-bottom:10px;">
          Добавь «Сытый Бэг» на главный экран, чтобы открывать меню и список покупок в 1 тап.
        </div>
        <button type="button" id="btn-tg-add-homescreen" class="btn-secondary" style="width:100%; justify-content:center; min-height:42px; font-weight:800;">
          Добавить на экран «Домой»
        </button>
      </div>` : ''}

      <div class="settings-v2-section-label">Резервная копия</div>
      <div class="panel backup-settings-panel" style="margin-bottom:12px;">
        <div style="font-weight:800; font-size:15px; color:var(--ink); margin-bottom:4px; display:flex; align-items:center; gap:6px;">
          ${uiIcon('box')} Офлайн-бэкап профиля (JSON)
        </div>
        <div style="font-size:12.5px; color:var(--ink-muted); line-height:1.42; margin-bottom:12px;">
          Сохрани профиль, меню, дневник, остатки и свои рецепты в файл, чтобы перенести на другой телефон или браузер без потери данных.
        </div>
        <div class="backup-actions-row">
          <button type="button" id="btn-export-backup" class="btn-secondary backup-action-btn">
            ${window.Visuals.icon('download', 15)} Скачать JSON
          </button>
          <button type="button" id="btn-import-backup" class="btn-secondary backup-action-btn">
            ${window.Visuals.icon('refresh', 15)} Загрузить JSON
          </button>
          <input type="file" id="input-import-backup" accept="application/json,.json" hidden />
        </div>
      </div>

      <div class="settings-v2-danger-card">
        <div style="font-weight:800; font-size:14.5px; color:var(--ink); margin-bottom:3px;">Начать с чистого листа</div>
        <div style="font-size:12.5px; color:var(--ink-muted); line-height:1.4; margin-bottom:10px;">
          Сбросит профиль, магазин, меню, корзину, стоп-лист и дневник — откроется первый шаг настройки.
        </div>
        <button type="button" id="btn-reset-all-data" class="btn-secondary" style="width:100%; justify-content:center; min-height:42px; font-weight:800; color:#DC2626; border-color:rgba(220,38,38,0.32);">
          🔄 Сбросить всё и начать заново
        </button>
      </div>
    `;
  }

  function bindDashboardEvents() {
    document.getElementById('btn-dismiss-shared')?.addEventListener('click', () => {
      state.isSharedView = false;
      history.replaceState(null, '', location.pathname);
      render();
    });

    function applyPeriodDays(rawDays) {
      const prevDays = Number(state.profile.periodDays) || 7;
      const nextDays = Math.max(1, Math.min(60, Math.round(Number(rawDays) || 7)));
      if (prevDays !== nextDays) {
        const bStep = window.RationEngine.getCountryMeta(state.profile.country || 'ru').budgetStep || 100;
        state.profile.weeklyBudget = Math.max(bStep * 4, Math.round((state.profile.weeklyBudget * (nextDays / prevDays)) / bStep) * bStep);
        state.profile.periodDays = nextDays;
        render();
        const meta = window.RationEngine.getPeriodMeta(nextDays);
        showToast(`Закупка пересчитана на ${meta.genitive} (${meta.short}).`);
      }
    }

    bindPeriodRoulette('dash', state.profile.periodDays, applyPeriodDays);

    document.getElementById('btn-edit-quiz')?.addEventListener('click', () => {
      state.view = 'wizard'; state.step = 1; render();
    });

    document.getElementById('btn-open-stoplist')?.addEventListener('click', () => {
      openStopListModal();
    });

    document.getElementById('btn-reset-all-data')?.addEventListener('click', () => {
      openResetAllConfirmModal();
    });

    document.getElementById('btn-export-backup')?.addEventListener('click', () => {
      exportStateBackup();
    });

    document.getElementById('btn-import-backup')?.addEventListener('click', () => {
      document.getElementById('input-import-backup')?.click();
    });

    document.getElementById('input-import-backup')?.addEventListener('change', (e) => {
      const input = e.currentTarget;
      const file = input?.files?.[0];
      if (file) handleImportBackupFile(file);
      if (input) input.value = '';
    });

    document.querySelectorAll('[data-dash-meal-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const presetId = btn.dataset.dashMealPreset;
        applyMealRegimePreset(state.profile, presetId);
        state.plan = window.RationEngine.generateWeekPlan(state.profile, { usePromos: state.usePromos });
        resetOwnedFromFridge();
        state.activeDay = 0;
        state.activeDiaryDate = getTodayYmd();
        state.activeTab = 'menu';
        render();
        requestAnimationFrame(() => scrollDayPillCenter(false));
        const found = MEAL_REGIME_PRESETS.find(x => x.id === presetId);
        showToast(`🍽️ Режим «${found?.title || presetId}» применён - меню обновлено!`);
      });
    });

    document.getElementById('btn-regen-week')?.addEventListener('click', () => {
      state.plan = window.RationEngine.generateWeekPlan(state.profile, { usePromos: state.usePromos });
      resetOwnedFromFridge();
      state.activeDay = 0;
      state.activeDiaryDate = getTodayYmd();
      state.activeTab = 'menu';
      render();
      requestAnimationFrame(() => scrollDayPillCenter(false));
      showToast(`Обновили блюда в меню на цикл ${state.weekNumber}`);
    });

    document.getElementById('soup-pot-toggle')?.addEventListener('change', e => {
      state.profile.soupPotMode = e.target.checked;
      state.plan = window.RationEngine.generateWeekPlan(state.profile, { usePromos: state.usePromos });
      resetOwnedFromFridge();
      state.activeDay = 0;
      render();
      showToast(e.target.checked
        ? '🍲 Супы теперь планируются кастрюлей на 2 дня.'
        : 'Режим кастрюли супа отключён - супы по 1 дню.');
    });

    document.getElementById('dash-batch-toggle')?.addEventListener('change', e => {
      state.profile.batchCooking = e.target.checked;
      state.plan = window.RationEngine.generateWeekPlan(state.profile, { usePromos: state.usePromos });
      resetOwnedFromFridge();
      state.activeDay = 0;
      render();
      showToast(e.target.checked
        ? '🥘 Готовка на 2 дня включена.'
        : '✨ Готовка на 2 дня отключена - каждый день новые блюда!');
    });

    document.getElementById('allow-repeats-toggle')?.addEventListener('change', e => {
      state.profile.allowRepeats = e.target.checked;
      state.plan = window.RationEngine.generateWeekPlan(state.profile, { usePromos: state.usePromos });
      resetOwnedFromFridge();
      state.activeDay = 0;
      render();
      showToast(e.target.checked
        ? '🔁 Повторы блюд разрешены - меню может повторять выгодные блюда.'
        : '✨ Все блюда на неделе теперь уникальные (без повторов).');
    });

    document.querySelectorAll('[data-price-calc-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.priceCalcMode === 'grams' ? 'grams' : 'packs';
        if ((state.profile.priceCalcMode || 'packs') === nextMode) return;
        state.profile.priceCalcMode = nextMode;
        haptic('selection');
        render();
        showToast(nextMode === 'grams'
          ? '⚖️ Весовые продукты считаются по граммам, фасованное — упаковками.'
          : '📦 Все продукты считаются по целым упаковкам.');
      });
    });

    document.getElementById('btn-open-craving')?.addEventListener('click', openCravingModal);
    document.getElementById('btn-open-fridge-finder')?.addEventListener('click', openFridgeRecipesModal);
    document.getElementById('btn-analytics-log-weight')?.addEventListener('click', openWeightModal);
    document.getElementById('btn-open-story-card')?.addEventListener('click', () => {
      if (!state.plan) return;
      const summary = window.RationEngine.computePlanSummary(state.plan, state.profile, state.ownedIngredients, {
        usePromos: state.usePromos,
        customRecipes: state.customRecipes,
        recipeEdits: state.recipeEdits,
      });
      haptic('light');
      openStoryCardModal(state.plan, summary);
    });
    document.getElementById('btn-plateau-minus100')?.addEventListener('click', () => {
      const t = state.plan?.targets || window.RationEngine.calcDailyTargets(state.profile);
      const nextKcal = Math.max(1200, Math.round((t.kcal || 2000) - 100));
      const ratio = nextKcal / Math.max(1, t.kcal || 2000);
      state.profile.macroMode = 'custom';
      state.profile.customP = Math.max(40, Math.round((t.p || 120) * ratio));
      state.profile.customF = Math.max(25, Math.round((t.f || 60) * ratio));
      state.profile.customC = Math.max(30, Math.round((t.c || 180) * ratio));
      if (state.plan) {
        state.plan.targets = window.RationEngine.calcDailyTargets(state.profile);
      }
      haptic('medium');
      render();
      showToast(`🎯 Обновили цель: ~${nextKcal} ккал/день`);
    });
    document.getElementById('btn-tg-add-homescreen')?.addEventListener('click', () => {
      try {
        tg?.addToHomeScreen?.();
        haptic('light');
      } catch (_) {
        showToast('Не удалось добавить ярлык на этом устройстве');
      }
    });
    document.getElementById('btn-menu-add-meal')?.addEventListener('click', () => {
      openAddMealSlotModal(state.activeDay || 0);
    });
    document.getElementById('btn-menu-create-recipe')?.addEventListener('click', () => {
      openExtraModal(state.activeDay || 0, { initialMode: 'recipe', recipeSubView: 'builder' });
    });
    document.getElementById('btn-open-my-recipes')?.addEventListener('click', openMyRecipesBookModal);
    document.getElementById('btn-menu-clear-day')?.addEventListener('click', (ev) => {
      const idx = Number(ev.currentTarget?.dataset?.dayIdx);
      openClearDayConfirmModal(Number.isFinite(idx) ? idx : (state.activeDay || 0));
    });

    // 🆘 Кнопка «Устал - быстрый ужин до 12 мин» (в Настройках)
    document.getElementById('btn-lazy-day')?.addEventListener('click', () => {
      const res = window.RationEngine.makeLazyDay(state.plan, state.activeDay, state.profile);
      if (res.recipe) {
        try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light'); } catch (_) {}
        state.activeTab = 'menu';
        render();
        showToast(`⚡ Ужин заменён на «${res.recipe.name}» (${res.recipe.time} мин) - КБЖУ сохранено.`);
      }
    });

    // 🥂 Вернуть пропущенный приём пищи
    document.querySelectorAll('[data-unskip-meal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dIdx = Number(btn.dataset.dayIdx);
        const mk = btn.dataset.unskipMeal;
        if (state.plan?.days?.[dIdx]?.meals?.[mk]) {
          state.plan.days[dIdx].meals[mk].skipped = false;
          render();
          showToast('Блюдо возвращено в меню и корзину.');
        }
      });
    });

    // 🛍️ Режим «Я в магазине» + замены отсутствующего товара + фильтр по магазинам
    document.getElementById('btn-toggle-store-mode')?.addEventListener('click', () => {
      state.storeMode = !state.storeMode;
      state.storeSubOpenId = null;
      if (!state.storeMode) state.storeModeFilterId = 'all';
      render();
    });
    document.querySelectorAll('[data-exit-store-mode]').forEach(btn => {
      if (btn.id === 'btn-toggle-store-mode') return;
      btn.addEventListener('click', () => {
        state.storeMode = false;
        state.storeSubOpenId = null;
        state.storeModeFilterId = 'all';
        render();
      });
    });
    document.getElementById('sc-details-toggle')?.addEventListener('click', () => {
      state.cartDetailsOpen = !state.cartDetailsOpen;
      const btn = document.getElementById('sc-details-toggle');
      const panel = document.getElementById('sc-details-panel');
      if (btn) btn.setAttribute('aria-expanded', String(state.cartDetailsOpen));
      if (panel) panel.classList.toggle('open', state.cartDetailsOpen);
    });
    document.querySelectorAll('[data-cart-subtab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.cartSubtab || 'list';
        if (state.cartSubTab === nextTab) return;
        haptic('light');
        state.cartSubTab = nextTab;
        render();
      });
    });
    document.getElementById('btn-cart-toggle-purchased')?.addEventListener('click', () => {
      haptic('light');
      state.cartHidePurchased = !state.cartHidePurchased;
      render();
    });
    document.querySelectorAll('[data-spice-set]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.spiceSet;
        const ownedVal = btn.dataset.spiceOwned === '1';
        if (Boolean(state.ownedIngredients[id]) === ownedVal) return;
        haptic('light');
        state.ownedIngredients[id] = ownedVal;
        render();
      });
    });

    document.querySelectorAll('[data-store-mode-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.storeModeFilterId = btn.dataset.storeModeFilter || 'all';
        render();
      });
    });

    // ✎ Ввод своей цены из чека по клику на ценник в корзине
    document.querySelectorAll('[data-edit-price]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const itemId = btn.dataset.editPrice;
        const boughtQty = Number(btn.dataset.boughtQty) || 0;
        const curPrice = Number(btn.dataset.curPrice) || 0;
        const buyLabel = btn.dataset.buyLabel || '';
        openEditPriceModal(itemId, boughtQty, curPrice, buyLabel);
      });
    });

    // 💧 & ⚖️ Интерактивные квадратные виджеты «Вода» и «Вес» в Дневнике
    (() => {
      const waterCard = document.getElementById('dw-water-card');
      const weightCard = document.getElementById('dw-weight-card');
      if (!waterCard && !weightCard) return;

      const WATER_GOAL = 8;
      const WATER_MAX = 12;
      const GLASS_LITERS = 0.25;
      const clampNum = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
      const round1 = v => Math.round(v * 10) / 10;
      const fmtDelta = d => {
        const r = round1(d);
        if (Math.abs(r) < 0.05) return '0.0 кг';
        return `${r > 0 ? '+' : '−'}${Math.abs(r).toFixed(1)} кг`;
      };
      const pluralGlasses = n => {
        const m10 = n % 10, m100 = n % 100;
        if (m10 === 1 && m100 !== 11) return 'стакан';
        if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'стакана';
        return 'стаканов';
      };

      // --- 1. Виджет «Вода» ---
      if (waterCard) {
        const wKey = waterCard.dataset.diaryYmd || getActiveDiaryYmd(state.plan);
        const levelTrack = document.getElementById('dw-water-level-track');
        const ringSvg = document.getElementById('dw-water-ring-svg');
        const iconCenter = document.getElementById('dw-water-icon-center');
        const unitToggle = document.getElementById('dw-water-unit-toggle');
        const mainNum = document.getElementById('dw-water-main-num');
        const goalNum = document.getElementById('dw-water-goal-num');
        const subStatus = document.getElementById('dw-water-sub-status');
        const minusBtn = document.getElementById('dw-water-minus-btn');
        const plusBtn = document.getElementById('dw-water-plus-btn');
        const pctPill = document.getElementById('dw-water-pct-pill');

        const spawnRipple = (clientX, clientY) => {
          const rect = waterCard.getBoundingClientRect();
          const x = clientX != null ? clientX - rect.left : rect.width / 2;
          const y = clientY != null ? clientY - rect.top : rect.height * 0.45;
          const ripple = document.createElement('span');
          ripple.className = 'dw-tap-ripple';
          ripple.style.left = `${x}px`;
          ripple.style.top = `${y}px`;
          waterCard.appendChild(ripple);
          ripple.addEventListener('animationend', () => ripple.remove());
        };

        const pulseWater = () => {
          waterCard.classList.remove('splash-pop');
          mainNum?.classList.remove('bump');
          void waterCard.offsetWidth;
          waterCard.classList.add('splash-pop');
          mainNum?.classList.add('bump');
          setTimeout(() => {
            waterCard.classList.remove('splash-pop');
            mainNum?.classList.remove('bump');
          }, 190);
        };

        const syncWaterDom = () => {
          const g = clampNum(Number(state.waterLogs?.[wKey]) || 0, 0, WATER_MAX);
          const unit = state.waterUnit === 'liters' ? 'liters' : 'glasses';
          const goalMet = g >= WATER_GOAL;
          const fillPct = Math.min(100, (g / WATER_GOAL) * 100);
          const translateY = g === 0 ? 97 : Math.max(8, 92 - (fillPct / 100) * 80);

          if (levelTrack) levelTrack.style.transform = `translateY(${translateY.toFixed(1)}%)`;
          waterCard.classList.toggle('goal-reached', goalMet);

          ringSvg?.querySelectorAll('.dw-ring-seg').forEach((seg, idx) => {
            seg.classList.toggle('filled', idx < Math.min(g, WATER_GOAL));
          });

          if (iconCenter) {
            iconCenter.innerHTML = goalMet
              ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>'
              : '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6C8.8 6.8 6 10.6 6 14a6 6 0 0 0 12 0c0-3.4-2.8-7.2-6-11.4z"/></svg>';
          }

          if (unit === 'glasses') {
            if (unitToggle) unitToggle.textContent = 'ст';
            if (mainNum) mainNum.textContent = String(g);
            if (goalNum) goalNum.textContent = `/ ${WATER_GOAL}`;
            if (subStatus) {
              subStatus.innerHTML = goalMet
                ? `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg><span>${g > WATER_GOAL ? 'сверх нормы' : 'цель 8/8'}</span>`
                : `<span>${pluralGlasses(g)} · +1 тап</span>`;
            }
          } else {
            if (unitToggle) unitToggle.textContent = 'л';
            if (mainNum) mainNum.textContent = (g * GLASS_LITERS).toFixed(g % 2 === 0 ? 1 : 2);
            if (goalNum) goalNum.textContent = '/ 2.0 л';
            if (subStatus) {
              subStatus.innerHTML = goalMet
                ? '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg><span>норма выполнена</span>'
                : `<span>${g} из ${WATER_GOAL} ст.</span>`;
            }
          }

          if (pctPill) pctPill.textContent = `${Math.round((g / WATER_GOAL) * 100)}%`;
          if (minusBtn) minusBtn.disabled = g <= 0;
          if (plusBtn) plusBtn.disabled = g >= WATER_MAX;
        };

        const changeWater = (delta, clientX, clientY) => {
          if (!state.waterLogs) state.waterLogs = {};
          const prev = clampNum(Number(state.waterLogs[wKey]) || 0, 0, WATER_MAX);
          const next = clampNum(prev + delta, 0, WATER_MAX);
          if (next === prev) {
            if (delta > 0) showToast('💧 Достигнут максимум 12 стаканов.');
            return;
          }
          state.waterLogs[wKey] = next;
          saveState();
          syncWaterDom();
          haptic('light');
          if (delta > 0) {
            spawnRipple(clientX, clientY);
            pulseWater();
            if (next === WATER_GOAL && prev < WATER_GOAL) {
              showToast('💧 Цель по воде выполнена — 8/8!');
            }
          }
        };

        waterCard.addEventListener('click', e => {
          if (e.target.closest('button')) return;
          changeWater(1, e.clientX, e.clientY);
        });
        waterCard.addEventListener('keydown', e => {
          if (e.target.closest('button')) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            changeWater(1);
          }
        });
        unitToggle?.addEventListener('click', e => {
          e.stopPropagation();
          state.waterUnit = state.waterUnit === 'liters' ? 'glasses' : 'liters';
          saveState();
          syncWaterDom();
        });
        minusBtn?.addEventListener('click', e => {
          e.stopPropagation();
          changeWater(-1);
        });
        plusBtn?.addEventListener('click', e => {
          e.stopPropagation();
          const rect = plusBtn.getBoundingClientRect();
          changeWater(1, rect.left + rect.width / 2, rect.top + rect.height / 2);
        });
      }

      // --- 2. Виджет «Вес» со встроенным редактором и спарклайном ---
      if (weightCard) {
        const viewFace = document.getElementById('dw-weight-view-face');
        const editBtn = document.getElementById('dw-weight-edit-btn');
        const mainNum = document.getElementById('dw-weight-main-num');
        const trendBadge = document.getElementById('dw-weight-trend-badge');
        const sparkSvg = document.getElementById('dw-sparkline-svg');
        const cancelBtn = document.getElementById('dw-weight-cancel-btn');
        const decBtn = document.getElementById('dw-weight-dec-btn');
        const incBtn = document.getElementById('dw-weight-inc-btn');
        const weightInput = document.getElementById('dw-weight-input');
        const weightSlider = document.getElementById('dw-weight-slider');
        const deltaHint = document.getElementById('dw-editor-delta-hint');
        const saveBtn = document.getElementById('dw-weight-save-btn');

        const getWeightSeries7 = () => {
          const hist = Array.isArray(state.weightHistory) ? state.weightHistory : [];
          const vals = hist.map(h => Number(h.kg)).filter(v => Number.isFinite(v) && v > 0);
          const base = vals.length > 0 ? vals[0] : (Number(state.profile.weight) || 70);
          const recent = vals.slice(-7);
          while (recent.length < 7) recent.unshift(base);
          return recent;
        };

        const renderSparkline = (series) => {
          if (!sparkSvg) return;
          const w = 180, h = 62, padTop = 10, padBottom = 18, padRight = 14;
          const minVal = Math.min(...series) - 0.15;
          const maxVal = Math.max(...series) + 0.15;
          const range = Math.max(0.4, maxVal - minVal);
          const pts = series.map((val, idx) => ({
            x: (idx / (series.length - 1)) * (w - padRight),
            y: padTop + (1 - (val - minVal) / range) * (h - padTop - padBottom),
            val,
          }));
          let lineD = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
          for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[Math.max(0, i - 1)];
            const p1 = pts[i];
            const p2 = pts[i + 1];
            const p3 = pts[Math.min(pts.length - 1, i + 2)];
            const cp1x = p1.x + (p2.x - p0.x) / 6;
            const cp1y = p1.y + (p2.y - p0.y) / 6;
            const cp2x = p2.x - (p3.x - p1.x) / 6;
            const cp2y = p2.y - (p3.y - p1.y) / 6;
            lineD += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
          }
          const areaD = `${lineD} L ${(w - padRight).toFixed(1)} ${h} L 0 ${h} Z`;
          const todayPt = pts[pts.length - 1];
          const prevPt = pts[pts.length - 2];
          const delta = round1(todayPt.val - prevPt.val);
          const strokeColor = delta > 0.04 ? '#E67E22' : (delta < -0.04 ? '#168A56' : '#6C7872');
          const glowColor = delta > 0.04 ? 'rgba(230, 126, 34, 0.36)' : (delta < -0.04 ? 'rgba(22, 138, 86, 0.42)' : 'rgba(148, 163, 184, 0.3)');
          sparkSvg.innerHTML = `
            <defs>
              <linearGradient id="dwWeightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.32" />
                <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0.01" />
              </linearGradient>
            </defs>
            <path d="${areaD}" fill="url(#dwWeightAreaGrad)" />
            <path d="${lineD}" fill="none" stroke="${strokeColor}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
            <circle cx="${todayPt.x.toFixed(1)}" cy="${todayPt.y.toFixed(1)}" r="7.5" fill="${glowColor}" />
            <circle cx="${todayPt.x.toFixed(1)}" cy="${todayPt.y.toFixed(1)}" r="3.4" fill="${strokeColor}" stroke="var(--dw-card-bg)" stroke-width="1.6" />
          `;
        };

        let isEditing = false;
        let draftWeight = getWeightSeries7()[6];
        let displayedW = draftWeight;
        let animFrame = null;

        const animateWeightNum = (target) => {
          if (!mainNum) return;
          if (animFrame) cancelAnimationFrame(animFrame);
          const start = displayedW;
          const diff = target - start;
          if (Math.abs(diff) < 0.01) {
            displayedW = target;
            mainNum.textContent = target.toFixed(1);
            return;
          }
          const startTime = performance.now();
          mainNum.classList.remove('bump');
          void mainNum.offsetWidth;
          mainNum.classList.add('bump');
          setTimeout(() => mainNum.classList.remove('bump'), 230);
          const tick = now => {
            const t = Math.min(1, (now - startTime) / 360);
            const eased = 1 - Math.pow(1 - t, 3);
            mainNum.textContent = (start + diff * eased).toFixed(1);
            if (t < 1) animFrame = requestAnimationFrame(tick);
            else {
              displayedW = target;
              mainNum.textContent = target.toFixed(1);
            }
          };
          animFrame = requestAnimationFrame(tick);
        };

        const syncWeightFront = (animate = false) => {
          const series = getWeightSeries7();
          const todayW = series[6];
          const prevW = series[5];
          const delta = round1(todayW - prevW);
          if (animate) animateWeightNum(todayW);
          else {
            displayedW = todayW;
            if (mainNum) mainNum.textContent = todayW.toFixed(1);
          }
          if (trendBadge) {
            trendBadge.classList.remove('down', 'up', 'flat');
            if (delta < -0.04) {
              trendBadge.classList.add('down');
              trendBadge.innerHTML = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg><span>${fmtDelta(delta)}</span>`;
            } else if (delta > 0.04) {
              trendBadge.classList.add('up');
              trendBadge.innerHTML = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg><span>${fmtDelta(delta)}</span>`;
            } else {
              trendBadge.classList.add('flat');
              trendBadge.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14"/></svg><span>0.0 кг</span>';
            }
          }
          renderSparkline(series);
        };

        const updateEditorHint = () => {
          if (!deltaHint) return;
          const prevW = getWeightSeries7()[5];
          const delta = round1(draftWeight - prevW);
          if (Math.abs(delta) < 0.05) {
            deltaHint.textContent = 'без изменений';
            deltaHint.style.color = 'var(--dw-text-muted)';
          } else if (delta < 0) {
            deltaHint.textContent = `${fmtDelta(delta)} к прошлому`;
            deltaHint.style.color = 'var(--dw-emerald-pill-text)';
          } else {
            deltaHint.textContent = `${fmtDelta(delta)} к прошлому`;
            deltaHint.style.color = 'var(--dw-orange-pill-text)';
          }
        };

        const openEditor = () => {
          if (isEditing) return;
          isEditing = true;
          draftWeight = getWeightSeries7()[6];
          const minR = Math.max(35, Math.floor(draftWeight - 6));
          const maxR = Math.min(220, Math.ceil(draftWeight + 6));
          if (weightSlider) {
            weightSlider.min = String(minR);
            weightSlider.max = String(maxR);
            weightSlider.value = draftWeight.toFixed(1);
          }
          if (weightInput) weightInput.value = draftWeight.toFixed(1);
          updateEditorHint();
          weightCard.classList.add('is-editing');
        };

        const closeEditor = () => {
          isEditing = false;
          weightCard.classList.remove('is-editing');
        };

        const setDraft = val => {
          const num = Number(val);
          if (!Number.isFinite(num)) return;
          draftWeight = round1(clampNum(num, 35, 220));
          if (weightInput) weightInput.value = draftWeight.toFixed(1);
          if (weightSlider && draftWeight >= Number(weightSlider.min) && draftWeight <= Number(weightSlider.max)) {
            weightSlider.value = draftWeight.toFixed(1);
          }
          updateEditorHint();
        };

        const saveWeight = () => {
          const parsed = Number(String(weightInput?.value || '').replace(',', '.'));
          if (Number.isFinite(parsed) && parsed >= 30 && parsed <= 250) {
            draftWeight = round1(parsed);
          }
          if (!Array.isArray(state.weightHistory)) state.weightHistory = [];
          const today = new Date().toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
          const last = state.weightHistory[state.weightHistory.length - 1];
          const prevToday = last ? Number(last.kg) : Number(state.profile.weight || 0);
          if (last && last.date === today) last.kg = draftWeight;
          else state.weightHistory.push({ date: today, kg: draftWeight });
          state.profile.weight = draftWeight;
          saveState();
          closeEditor();
          syncWeightFront(true);
          haptic('light');
          if (Math.abs(draftWeight - prevToday) >= 0.05 || !last) {
            showToast(`⚖️ Вес обновлён: ${draftWeight.toFixed(1)} кг`);
          }
        };

        viewFace?.addEventListener('click', () => openEditor());
        viewFace?.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openEditor();
          }
        });
        editBtn?.addEventListener('click', e => {
          e.stopPropagation();
          openEditor();
        });
        cancelBtn?.addEventListener('click', e => {
          e.stopPropagation();
          closeEditor();
        });
        decBtn?.addEventListener('click', () => setDraft(draftWeight - 0.1));
        incBtn?.addEventListener('click', () => setDraft(draftWeight + 0.1));
        weightSlider?.addEventListener('input', e => setDraft(e.target.value));
        weightInput?.addEventListener('input', e => {
          const v = Number(String(e.target.value).replace(',', '.'));
          if (Number.isFinite(v) && v >= 35 && v <= 220) {
            draftWeight = round1(v);
            if (weightSlider && draftWeight >= Number(weightSlider.min) && draftWeight <= Number(weightSlider.max)) {
              weightSlider.value = draftWeight.toFixed(1);
            }
            updateEditorHint();
          }
        });
        weightInput?.addEventListener('keydown', e => {
          if (e.key === 'Enter') saveWeight();
          if (e.key === 'Escape') closeEditor();
        });
        saveBtn?.addEventListener('click', () => saveWeight());

        syncWeightFront(false);
      }
    })();

    // 🌓 Переключатель темы в верхней шапке (без перерисовки DOM ради плавного поворота иконки)
    document.getElementById('btn-header-theme-toggle')?.addEventListener('click', () => {
      const currentlyDark = document.documentElement.classList.contains('theme-dark');
      state.themeMode = currentlyDark ? 'light' : 'dark';
      applyTheme();
      saveState();
      haptic('light');
      if (state.activeTab === 'settings') render();
    });

    // 🌓 Переключатель темы оформления в Настройках
    document.querySelectorAll('[data-theme-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.themeMode || 'auto';
        state.themeMode = mode;
        applyTheme();
        saveState();
        render();
      });
    });

    document.querySelectorAll('[data-store-sub-toggle]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.dataset.storeSubToggle;
        if (state.storeSubOpenId === id) {
          const drawer = btn.closest('.store-item-wrap')?.querySelector('.store-sub-drawer');
          if (drawer && typeof drawer.animate === 'function' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            const h = drawer.offsetHeight;
            const anim = drawer.animate(
              { height: [`${h}px`, '0px'], opacity: [1, 0], paddingTop: ['8px', '0px'], paddingBottom: ['12px', '0px'] },
              { duration: 180, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
            );
            anim.onfinish = () => {
              state.storeSubOpenId = null;
              render();
            };
            return;
          }
          state.storeSubOpenId = null;
        } else {
          state.storeSubOpenId = id;
        }
        render();
      });
    });

    document.querySelectorAll('[data-store-sub-pick]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.dataset.storeSubPick;
        const subName = btn.dataset.subName;
        if (!state.storeSubNotes) state.storeSubNotes = {};
        state.storeSubNotes[id] = subName;
        state.storeSubOpenId = null;
        render();
        showToast(`В списке заменено на «${subName}».`);
      });
    });

    document.getElementById('btn-optimize-budget')?.addEventListener('click', () => {
      const budget = Number(state.profile.weeklyBudget) || 6000;
      const beforeSum = window.RationEngine.computePlanSummary(state.plan, state.profile, state.ownedIds, {
        usePromos: state.usePromos,
        customRecipes: state.customRecipes,
        recipeEdits: state.recipeEdits,
      });
      state.plan = window.RationEngine.optimizePlanForBudget(state.plan, state.profile, {
        usePromos: state.usePromos,
        customRecipes: state.customRecipes,
        ownedIds: state.ownedIds,
      });
      let afterSum = window.RationEngine.computePlanSummary(state.plan, state.profile, state.ownedIds, {
        usePromos: state.usePromos,
        customRecipes: state.customRecipes,
        recipeEdits: state.recipeEdits,
      });
      // Если точечные замены не смогли дожать чек до бюджета — пробуем полную пересборку под бюджет
      if (afterSum.remainingToBuyTotal > budget && (beforeSum.remainingToBuyTotal - afterSum.remainingToBuyTotal) < 50) {
        const freshPlan = window.RationEngine.generateWeekPlan(state.profile, { usePromos: state.usePromos });
        const freshSum = window.RationEngine.computePlanSummary(freshPlan, state.profile, state.ownedIds, {
          usePromos: state.usePromos,
          customRecipes: state.customRecipes,
          recipeEdits: state.recipeEdits,
        });
        if (freshSum.remainingToBuyTotal < afterSum.remainingToBuyTotal) {
          state.plan = freshPlan;
          afterSum = freshSum;
        }
      }
      saveState();
      render();
      const saved = Math.max(0, Math.round(beforeSum.remainingToBuyTotal - afterSum.remainingToBuyTotal));
      if (afterSum.remainingToBuyTotal <= budget) {
        showToast(saved > 0
          ? `Уложили в бюджет! Чек снижен на ${window.RationEngine.formatRub(saved)}.`
          : 'Чек уже уложен в твой бюджет.');
      } else if (saved > 0) {
        showToast(`Чек снижен на ${window.RationEngine.formatRub(saved)}. Для большей экономии сократи кол-во приёмов или отметь продукты дома.`);
      } else {
        showToast('Это минимальный чек для текущих калорий и приёмов пищи. Попробуй убрать перекусы или отметить продукты дома.');
      }
    });

    document.getElementById('btn-hide-hero')?.addEventListener('click', () => {
      state.hideDashHero = true;
      saveState();
      haptic('light');
      render();
      showToast('Плашка скрыта. Вернуть можно в «Настроить».');
    });

    document.getElementById('btn-hide-mini-header')?.addEventListener('click', () => {
      state.hideMiniHeader = true;
      saveState();
      haptic('light');
      render();
      showToast('Шапка скрыта — нажми полоску сверху, чтобы вернуть.');
    });

    document.getElementById('btn-show-mini-header')?.addEventListener('click', () => {
      state.hideMiniHeader = false;
      saveState();
      haptic('light');
      render();
    });

    document.getElementById('show-dash-hero-toggle')?.addEventListener('change', e => {
      state.hideDashHero = !e.target.checked;
      if (!state.hideDashHero) state.hideMiniHeader = false;
      saveState();
      haptic('light');
      render();
    });

    document.getElementById('btn-replay-tour')?.addEventListener('click', () => {
      state.tourDone = false;
      state.activeTab = 'menu';
      render();
      setTimeout(() => startOnboardingTour(0), 260);
    });

    document.querySelectorAll('[data-open-feedback]').forEach(btn => {
      btn.addEventListener('click', () => {
        haptic('light');
        openFeedbackModal();
      });
    });

    document.querySelectorAll('[data-donate-stars]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const amount = Number(btn.dataset.donateStars) || 100;
        haptic('light');
        const origTxt = btn.textContent;
        btn.disabled = true;
        btn.textContent = '...';
        try {
          const uid = getAnalyticsUid();
          const resp = await fetch(`${WORKER_BASE_URL}/v1/stars/invoice`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount, uid }),
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok || !data.ok || !data.invoiceUrl) {
            if (data.error === 'bot_not_configured') {
              showToast('Оплата Stars скоро активируется - спасибо за намерение! 💛');
            } else {
              showToast('Не удалось открыть оплату Stars. Попробуй чуть позже.');
            }
            return;
          }
          if (tg && typeof tg.openInvoice === 'function') {
            tg.openInvoice(data.invoiceUrl, status => {
              if (status === 'paid') {
                try { tg.HapticFeedback?.notificationOccurred('success'); } catch (_) {}
                showToast(`💛 Спасибо огромное за поддержку (${amount} ⭐)!`);
              } else if (status === 'cancelled') {
                showToast('Оплата отменена.');
              }
            });
          } else {
            window.open(data.invoiceUrl, '_blank', 'noopener,noreferrer');
            showToast('Открыли счёт Telegram Stars - оплата доступна в приложении Telegram.');
          }
        } catch (_) {
          showToast('Нет связи с сервером оплаты. Проверь интернет.');
        } finally {
          btn.disabled = false;
          btn.textContent = origTxt;
        }
      });
    });

    // Автозапуск короткого гида при первом входе на дашборд
    if (!state.tourDone && state.activeTab === 'menu' && !state.storeMode) {
      setTimeout(() => {
        if (state.view === 'dashboard' && !state.tourDone && !document.getElementById('tour-layer')) {
          startOnboardingTour(0);
        }
      }, 450);
    }

    const syncTabActivePill = () => {
      const tabBar = document.querySelector('.tab-bar-5.has-sliding-pill, .tab-bar-6.has-sliding-pill');
      const pill = tabBar?.querySelector('.tab-active-pill');
      const activeBtn = tabBar?.querySelector('.tab-btn.active');
      const prevTabId = state._prevTabId || null;
      state._prevTabId = null;
      if (!tabBar || !pill) return;
      if (!activeBtn) {
        pill.style.opacity = '0';
        return;
      }

      const placePill = (btn) => {
        pill.style.width = `${btn.offsetWidth}px`;
        pill.style.height = `${btn.offsetHeight}px`;
        pill.style.transform = `translate3d(${btn.offsetLeft}px, ${btn.offsetTop}px, 0)`;
        pill.style.opacity = '1';
      };

      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      const prevBtn = (prevTabId && prevTabId !== state.activeTab)
        ? tabBar.querySelector(`[data-tab="${prevTabId}"]`)
        : null;

      if (prevBtn && !reduceMotion) {
        pill.style.transition = 'none';
        placePill(prevBtn);
        void pill.offsetWidth;
        pill.style.transition = 'transform 0.36s cubic-bezier(0.32, 1.24, 0.44, 1), width 0.34s cubic-bezier(0.22, 1, 0.36, 1), height 0.28s ease, opacity 0.18s ease';
        placePill(activeBtn);
      } else {
        pill.style.transition = 'none';
        placePill(activeBtn);
      }
    };

    syncTabActivePill();

    document.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetTab = btn.dataset.tab;
        state.daySlideDir = null;
        if (targetTab === 'settings') {
          if (state.activeTab === 'settings') {
            state._prevTabId = 'settings';
            state.activeTab = state._prevNonSettingsTab || 'menu';
          } else {
            state._prevNonSettingsTab = state.activeTab || 'menu';
            state._prevTabId = state.activeTab;
            state.activeTab = 'settings';
          }
        } else {
          if (targetTab === 'fridge' && state.activeTab !== 'fridge') {
            state.fridgeSearch = '';
          }
          if (targetTab !== state.activeTab) {
            state._prevTabId = state.activeTab;
          }
          state._prevNonSettingsTab = targetTab;
          state.activeTab = targetTab;
        }
        state._animateCards = true;
        try { window.Telegram?.WebApp?.HapticFeedback?.selectionChanged(); } catch (_) {}
        render();
        window.scrollTo(0, 0);
        if (state.activeTab === 'diary' || state.activeTab === 'menu') {
          requestAnimationFrame(() => scrollDayPillCenter(false));
        }
      });
    });

    document.getElementById('receipt-collapse-details')?.addEventListener('toggle', (e) => {
      state.receiptExpanded = Boolean(e.currentTarget.open);
      saveState();
    });

    document.querySelectorAll('[data-diary-extras-key]').forEach(det => {
      det.addEventListener('toggle', () => {
        if (!state.openDiaryExtras) state.openDiaryExtras = {};
        if (det.open) state.openDiaryExtras[det.dataset.diaryExtrasKey] = true;
        else delete state.openDiaryExtras[det.dataset.diaryExtrasKey];
      });
    });

    document.querySelectorAll('[data-select-member]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeDiaryMember = Number(btn.dataset.selectMember) || 0;
        state.daySlideDir = null;
        try { window.Telegram?.WebApp?.HapticFeedback?.selectionChanged(); } catch (_) {}
        render();
      });
    });

    let _dayFlipGhostTimer = 0;
    const switchDayWithFlip = (nextDay) => {
      if (nextDay === state.activeDay) return;
      const dir = nextDay > state.activeDay ? 'right' : 'left';
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      let ghostEl = null;

      if (!reduceMotion) {
        const currentActive = document.querySelector('#menu-swipe-area .menu-carousel-active')
          || document.getElementById('diary-swipe-area');
        if (currentActive) {
          ghostEl = currentActive.cloneNode(true);
          ghostEl.removeAttribute('id');
          ghostEl.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
          ghostEl.classList.remove('slide-from-right', 'slide-from-left', 'menu-carousel-active');
          ghostEl.classList.add('day-flip-ghost');
          ghostEl.setAttribute('aria-hidden', 'true');
          ghostEl.setAttribute('inert', '');
        }
      }

      state.daySlideDir = dir;
      state._useWebAnimDayFlip = !reduceMotion;
      state.activeDay = nextDay;
      try { window.Telegram?.WebApp?.HapticFeedback?.selectionChanged(); } catch (_) {}
      render();
      state._useWebAnimDayFlip = false;

      const viewport = document.querySelector('.menu-carousel-viewport')
        || document.querySelector('.diary-carousel-viewport');
      const incomingEl = document.querySelector('#menu-swipe-area .menu-carousel-active')
        || document.getElementById('diary-swipe-area');

      if (!reduceMotion && viewport && incomingEl && typeof incomingEl.animate === 'function') {
        viewport.querySelectorAll('.day-flip-ghost').forEach(g => g.remove());
        if (_dayFlipGhostTimer) {
          clearTimeout(_dayFlipGhostTimer);
          _dayFlipGhostTimer = 0;
        }
        const slideDist = (viewport.offsetWidth || window.innerWidth || 360) + 14;
        const enterX = dir === 'right' ? `${slideDist}px` : `${-slideDist}px`;
        const exitX = dir === 'right' ? `${-slideDist}px` : `${slideDist}px`;

        incomingEl.style.position = 'relative';
        incomingEl.style.zIndex = '2';
        incomingEl.style.willChange = 'transform';
        incomingEl.style.transform = `translate3d(${enterX}, 0, 0)`;

        if (ghostEl) {
          viewport.insertBefore(ghostEl, viewport.firstChild);
        }

        let cleaned = false;
        let inAnim = null;
        let outAnim = null;
        const cleanup = () => {
          if (cleaned) return;
          cleaned = true;
          if (_dayFlipGhostTimer) {
            clearTimeout(_dayFlipGhostTimer);
            _dayFlipGhostTimer = 0;
          }
          try { inAnim?.cancel(); } catch (_) {}
          try { outAnim?.cancel(); } catch (_) {}
          incomingEl.style.removeProperty('transform');
          incomingEl.style.removeProperty('will-change');
          incomingEl.style.removeProperty('z-index');
          if (ghostEl && ghostEl.parentNode) ghostEl.remove();
          state.daySlideDir = null;
          if (typeof window._pendingMenuPeeksInjector === 'function') {
            const fn = window._pendingMenuPeeksInjector;
            window._pendingMenuPeeksInjector = null;
            fn();
          }
        };

        // Start on next frame after DOM layout & sync image decode settle — pure GPU transform (120Hz)
        requestAnimationFrame(() => {
          const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
          if (ghostEl) {
            outAnim = ghostEl.animate([
              { transform: 'translate3d(0, 0, 0)' },
              { transform: `translate3d(${exitX}, 0, 0)` },
            ], { duration: 320, easing: ease, fill: 'forwards' });
          }
          inAnim = incomingEl.animate([
            { transform: `translate3d(${enterX}, 0, 0)` },
            { transform: 'translate3d(0, 0, 0)' },
          ], { duration: 320, easing: ease, fill: 'forwards' });
          inAnim.onfinish = cleanup;
          _dayFlipGhostTimer = setTimeout(cleanup, 380);
        });
      } else {
        if (typeof window._pendingMenuPeeksInjector === 'function') {
          const fn = window._pendingMenuPeeksInjector;
          window._pendingMenuPeeksInjector = null;
          fn();
        }
      }

      const activePill = document.querySelector('.day-pill.active');
      if (activePill && !reduceMotion) {
        activePill.classList.add('is-just-selected');
        activePill.addEventListener('animationend', () => activePill.classList.remove('is-just-selected'), { once: true });
      }

      requestAnimationFrame(() => {
        scrollDayPillCenter(true, 320);
      });
    };

    document.querySelectorAll('[data-day]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextDay = Number(btn.dataset.day);
        switchDayWithFlip(nextDay);
      });
    });

    const switchDiaryDateWithFlip = (nextYmd) => {
      if (!isYmdString(nextYmd)) return;
      const curYmd = getActiveDiaryYmd(state.plan);
      if (nextYmd === curYmd) return;
      const dir = nextYmd > curYmd ? 'right' : 'left';
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      let ghostEl = null;

      if (!reduceMotion) {
        const currentActive = document.querySelector('#menu-swipe-area .menu-carousel-active')
          || document.getElementById('diary-swipe-area');
        if (currentActive) {
          ghostEl = currentActive.cloneNode(true);
          ghostEl.removeAttribute('id');
          ghostEl.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
          ghostEl.classList.remove('slide-from-right', 'slide-from-left', 'menu-carousel-active');
          ghostEl.classList.add('day-flip-ghost');
          ghostEl.setAttribute('aria-hidden', 'true');
          ghostEl.setAttribute('inert', '');
        }
      }

      state.daySlideDir = dir;
      state._useWebAnimDayFlip = !reduceMotion;
      state.activeDiaryDate = nextYmd;
      const matchedPlanIdx = findPlanDayIndexByYmd(state.plan, nextYmd);
      if (matchedPlanIdx >= 0) state.activeDay = matchedPlanIdx;
      try { window.Telegram?.WebApp?.HapticFeedback?.selectionChanged(); } catch (_) {}
      render();
      state._useWebAnimDayFlip = false;

      const viewport = document.querySelector('.menu-carousel-viewport')
        || document.querySelector('.diary-carousel-viewport');
      const incomingEl = document.querySelector('#menu-swipe-area .menu-carousel-active')
        || document.getElementById('diary-swipe-area');
      if (!reduceMotion && viewport && incomingEl && typeof incomingEl.animate === 'function') {
        viewport.querySelectorAll('.day-flip-ghost').forEach(g => g.remove());
        if (_dayFlipGhostTimer) {
          clearTimeout(_dayFlipGhostTimer);
          _dayFlipGhostTimer = 0;
        }
        const slideDist = (viewport.offsetWidth || window.innerWidth || 360) + 14;
        const enterX = dir === 'right' ? `${slideDist}px` : `${-slideDist}px`;
        const exitX = dir === 'right' ? `${-slideDist}px` : `${slideDist}px`;
        incomingEl.style.position = 'relative';
        incomingEl.style.zIndex = '2';
        incomingEl.style.willChange = 'transform';
        incomingEl.style.transform = `translate3d(${enterX}, 0, 0)`;
        if (ghostEl) viewport.insertBefore(ghostEl, viewport.firstChild);

        let cleaned = false;
        let inAnim = null;
        let outAnim = null;
        const cleanup = () => {
          if (cleaned) return;
          cleaned = true;
          if (_dayFlipGhostTimer) { clearTimeout(_dayFlipGhostTimer); _dayFlipGhostTimer = 0; }
          try { inAnim?.cancel(); } catch (_) {}
          try { outAnim?.cancel(); } catch (_) {}
          incomingEl.style.removeProperty('transform');
          incomingEl.style.removeProperty('will-change');
          incomingEl.style.removeProperty('z-index');
          if (ghostEl && ghostEl.parentNode) ghostEl.remove();
          state.daySlideDir = null;
          if (typeof window._pendingMenuPeeksInjector === 'function') {
            const fn = window._pendingMenuPeeksInjector;
            window._pendingMenuPeeksInjector = null;
            fn();
          }
        };
        requestAnimationFrame(() => {
          const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
          if (ghostEl) {
            outAnim = ghostEl.animate([
              { transform: 'translate3d(0, 0, 0)' },
              { transform: `translate3d(${exitX}, 0, 0)` },
            ], { duration: 300, easing: ease, fill: 'forwards' });
          }
          inAnim = incomingEl.animate([
            { transform: `translate3d(${enterX}, 0, 0)` },
            { transform: 'translate3d(0, 0, 0)' },
          ], { duration: 300, easing: ease, fill: 'forwards' });
          inAnim.onfinish = cleanup;
          _dayFlipGhostTimer = setTimeout(cleanup, 360);
        });
      } else if (typeof window._pendingMenuPeeksInjector === 'function') {
        const fn = window._pendingMenuPeeksInjector;
        window._pendingMenuPeeksInjector = null;
        fn();
      }

      const activePill = document.querySelector('.day-pill.active');
      if (activePill && !reduceMotion) {
        activePill.classList.add('is-just-selected');
        activePill.addEventListener('animationend', () => activePill.classList.remove('is-just-selected'), { once: true });
      }
      requestAnimationFrame(() => {
        scrollDayPillCenter(true, 320);
      });
    };

    document.querySelectorAll('[data-diary-ymd]').forEach(btn => {
      if (btn.classList.contains('day-pill') || btn.classList.contains('diary-today-jump-btn')) {
        btn.addEventListener('click', () => {
          switchDiaryDateWithFlip(btn.dataset.diaryYmd);
        });
      }
    });

    document.querySelectorAll('[data-goto-diary-ymd]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ymd = btn.dataset.gotoDiaryYmd;
        if (isYmdString(ymd)) state.activeDiaryDate = ymd;
        state.activeTab = 'diary';
        render();
        window.scrollTo(0, 0);
        requestAnimationFrame(() => scrollDayPillCenter(false));
      });
    });

    document.querySelectorAll('[data-regen-menu-today]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.plan = window.RationEngine.generateWeekPlan(state.profile, { usePromos: state.usePromos });
        resetOwnedFromFridge();
        state.activeDay = 0;
        state.activeDiaryDate = getTodayYmd();
        state.activeTab = 'menu';
        render();
        requestAnimationFrame(() => scrollDayPillCenter(false));
        showToast('✨ Рассчитали новое меню начиная с сегодняшнего дня!');
      });
    });

    // Бесконечная прокрутка рулетки дней в Дневнике влево и вправо без ограничений
    const diaryStripEl = document.querySelector('.day-pills.is-diary-strip');
    if (diaryStripEl) {
      let extendingStrip = false;
      const attachPillClick = (node) => {
        if (!node || !node.dataset?.diaryYmd) return;
        node.addEventListener('click', () => switchDiaryDateWithFlip(node.dataset.diaryYmd));
      };
      const extendDiaryStrip = (direction) => {
        if (extendingStrip || !state._diaryStripRange) return;
        extendingStrip = true;
        try {
          const batch = 14;
          const activeYmd = getActiveDiaryYmd(state.plan);
          const baseTargets = state.plan?.targets || window.RationEngine.calcDailyTargets(state.profile);
          const hasMembers = Array.isArray(baseTargets.members) && baseTargets.members.length > 1;
          const mIdx = hasMembers ? Math.min(Number(state.activeDiaryMember) || 0, baseTargets.members.length - 1) : 0;
          const relMult = hasMembers ? (baseTargets.members[mIdx]?.relToPrimary || 1) : 1;
          const summary = window.RationEngine.summarizePlan(state.plan, state.profile, {
            usePromos: state.usePromos,
            ownedIngredients: state.ownedIngredients,
            customRecipes: state.customRecipes,
            recipeEdits: state.recipeEdits,
          });
          const tmp = document.createElement('div');
          if (direction === 'left') {
            const oldStart = state._diaryStripRange.startYmd;
            const newStart = addDaysYmd(oldStart, -batch);
            const htmlParts = [];
            for (let i = 0; i < batch; i++) {
              htmlParts.push(renderSingleDiaryDatePill(addDaysYmd(newStart, i), state.plan, summary, activeYmd, relMult, mIdx, state.activeTab === 'diary' ? 'diary' : 'menu'));
            }
            tmp.innerHTML = htmlParts.join('');
            const prevScrollWidth = diaryStripEl.scrollWidth;
            const prevScrollLeft = diaryStripEl.scrollLeft;
            const frag = document.createDocumentFragment();
            while (tmp.firstElementChild) {
              const el = tmp.firstElementChild;
              attachPillClick(el);
              frag.appendChild(el);
            }
            diaryStripEl.insertBefore(frag, diaryStripEl.firstChild);
            const addedWidth = diaryStripEl.scrollWidth - prevScrollWidth;
            diaryStripEl.scrollLeft = prevScrollLeft + addedWidth;
            state._diaryStripRange.startYmd = newStart;
          } else {
            const oldEnd = state._diaryStripRange.endYmd;
            const htmlParts = [];
            for (let i = 1; i <= batch; i++) {
              htmlParts.push(renderSingleDiaryDatePill(addDaysYmd(oldEnd, i), state.plan, summary, activeYmd, relMult, mIdx, state.activeTab === 'diary' ? 'diary' : 'menu'));
            }
            tmp.innerHTML = htmlParts.join('');
            const frag = document.createDocumentFragment();
            while (tmp.firstElementChild) {
              const el = tmp.firstElementChild;
              attachPillClick(el);
              frag.appendChild(el);
            }
            diaryStripEl.appendChild(frag);
            state._diaryStripRange.endYmd = addDaysYmd(oldEnd, batch);
          }
        } finally {
          extendingStrip = false;
        }
      };

      diaryStripEl.addEventListener('scroll', () => {
        if (diaryStripEl.scrollLeft < 240) {
          extendDiaryStrip('left');
        } else if (diaryStripEl.scrollWidth - diaryStripEl.clientWidth - diaryStripEl.scrollLeft < 240) {
          extendDiaryStrip('right');
        }
      }, { passive: true });
    }

    // Предзагрузка фото соседних дней, чтобы при свайпе картинки появлялись мгновенно без мигания
    if (state.activeTab === 'menu' && state.plan?.days?.length > 1) {
      [state.activeDay - 1, state.activeDay + 1].forEach(idx => {
        const adj = state.plan.days[idx];
        if (!adj) return;
        Object.values(adj.meals || {}).forEach(e => {
          const rec = window.RationEngine.findRecipe(e.recipeId, state.customRecipes);
          if (rec) {
            const img = new Image();
            img.src = window.Visuals.getRecipePhoto(rec);
          }
        });
      });
    }

    // Интерактивный 60fps 1-в-1 свайп влево / вправо между днями (Меню и Дневник — без ограничений по датам)
    const swipeArea = document.getElementById('menu-swipe-area') || document.getElementById('diary-swipe-area');
    const isDiarySwipe = Boolean(swipeArea && (swipeArea.id === 'diary-swipe-area' || swipeArea.id === 'menu-swipe-area'));
    if (swipeArea) {
      let touchStartX = 0;
      let touchStartY = 0;
      let touchStartTime = 0;
      let lockedAxis = null; // 'x' | 'y' | null
      let lastDx = 0;
      let rafId = 0;
      let pendingShift = 0;
      let pendingFade = 1;
      let isSwipingOut = false;
      const dayPillsEl = document.querySelector('.day-pills');
      let startPillsScroll = 0;
      let prevPillScroll = 0;
      let nextPillScroll = 0;
      let pillsMaxScroll = 0;

      const calcPillCenterEl = (pill) => {
        if (!dayPillsEl || !pill) return dayPillsEl ? dayPillsEl.scrollLeft : 0;
        const raw = pill.offsetLeft - (dayPillsEl.clientWidth - pill.offsetWidth) / 2;
        return Math.max(0, Math.min(pillsMaxScroll, raw));
      };

      const calcPillCenterLeft = (idx) => {
        if (!dayPillsEl) return 0;
        const pills = dayPillsEl.querySelectorAll('.day-pill');
        return calcPillCenterEl(pills[idx]);
      };

      const clearSlideAnimClass = () => {
        swipeArea.classList.remove('slide-from-right', 'slide-from-left');
        swipeArea.style.animation = 'none';
      };

      // Remove entrance animation class as soon as it finishes so CSS fill-mode never locks inline transform/opacity
      swipeArea.addEventListener('animationend', () => {
        swipeArea.classList.remove('slide-from-right', 'slide-from-left');
        state.daySlideDir = null;
      }, { once: true });

      const applyTransform = () => {
        rafId = 0;
        swipeArea.style.transform = `translate3d(${pendingShift.toFixed(1)}px, 0, 0)`;
        if (pendingFade < 0.999) {
          swipeArea.style.opacity = pendingFade.toFixed(3);
        } else if (swipeArea.style.opacity) {
          swipeArea.style.removeProperty('opacity');
        }
        if (dayPillsEl && pillsMaxScroll > 0) {
          const width = swipeArea.offsetWidth || window.innerWidth || 360;
          const progress = Math.max(-1, Math.min(1, pendingShift / width));
          const target = progress < 0 ? nextPillScroll : prevPillScroll;
          // Slower, gentler parallax factor (0.58) so the calendar glides behind the page
          const easedP = Math.abs(progress) * 0.58;
          dayPillsEl.scrollLeft = startPillsScroll + (target - startPillsScroll) * easedP;
        }
      };

      const scheduleTransform = (shift, fade) => {
        pendingShift = shift;
        pendingFade = fade;
        if (!rafId) rafId = requestAnimationFrame(applyTransform);
      };

      const resetSwipePos = () => {
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        swipeArea.style.transition = 'transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease';
        swipeArea.style.transform = 'translate3d(0, 0, 0)';
        swipeArea.style.opacity = '1';
        if (dayPillsEl && pillsMaxScroll > 0) {
          smoothScrollLeft(dayPillsEl, startPillsScroll, 300);
        }
      };

      swipeArea.addEventListener('touchstart', e => {
        if (isSwipingOut || e.touches.length !== 1) return;
        if (e.target.closest?.('input, select, textarea, .day-pills')) return;
        if (typeof window._pendingMenuPeeksInjector === 'function') {
          const fn = window._pendingMenuPeeksInjector;
          window._pendingMenuPeeksInjector = null;
          fn();
        }
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        if (dayPillsEl) {
          if (dayPillsEl._smoothScrollRaf) {
            cancelAnimationFrame(dayPillsEl._smoothScrollRaf);
            dayPillsEl._smoothScrollRaf = 0;
          }
          pillsMaxScroll = Math.max(0, dayPillsEl.scrollWidth - dayPillsEl.clientWidth);
          startPillsScroll = dayPillsEl.scrollLeft;
          if (isDiarySwipe) {
            const actPill = dayPillsEl.querySelector('.day-pill.active');
            prevPillScroll = calcPillCenterEl(actPill?.previousElementSibling || actPill);
            nextPillScroll = calcPillCenterEl(actPill?.nextElementSibling || actPill);
          } else {
            prevPillScroll = calcPillCenterLeft(Math.max(0, state.activeDay - 1));
            nextPillScroll = calcPillCenterLeft(Math.min(state.plan.days.length - 1, state.activeDay + 1));
          }
        }
        clearSlideAnimClass();
        state.daySlideDir = null;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        touchStartTime = performance.now();
        lockedAxis = null;
        lastDx = 0;
        swipeArea.style.transition = 'none';
      }, { passive: true });

      swipeArea.addEventListener('touchmove', e => {
        if (isSwipingOut || e.touches.length !== 1) return;
        const dx = e.touches[0].clientX - touchStartX;
        const dy = e.touches[0].clientY - touchStartY;
        if (!lockedAxis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
          lockedAxis = Math.abs(dx) > Math.abs(dy) * 1.12 ? 'x' : 'y';
        }
        if (lockedAxis !== 'x') return;
        if (e.cancelable) e.preventDefault();
        lastDx = dx;
        const width = swipeArea.offsetWidth || window.innerWidth || 360;
        const totalDays = state.plan?.days?.length || 1;
        const atEdge = isDiarySwipe
          ? false
          : ((dx > 0 && state.activeDay === 0) || (dx < 0 && state.activeDay === totalDays - 1));
        // 1:1 follow finger inside valid range; soft rubber-band resistance at edges
        const shift = atEdge
          ? Math.sign(dx) * Math.min(72, Math.abs(dx) * 0.24)
          : dx;
        const hasCarouselPeeks = swipeArea.classList.contains('menu-carousel-track');
        const fade = hasCarouselPeeks
          ? 1
          : (atEdge
              ? Math.max(0.86, 1 - Math.abs(shift) / 420)
              : Math.max(0.62, 1 - Math.abs(shift) / (width * 1.45)));
        scheduleTransform(shift, fade);
      }, { passive: false });

      swipeArea.addEventListener('touchcancel', () => {
        if (isSwipingOut) return;
        lockedAxis = null;
        resetSwipePos();
      }, { passive: true });

      swipeArea.addEventListener('touchend', e => {
        if (isSwipingOut || lockedAxis !== 'x') {
          lockedAxis = null;
          return;
        }
        lockedAxis = null;
        const dx = e.changedTouches.length ? (e.changedTouches[0].clientX - touchStartX) : lastDx;
        const elapsed = Math.max(16, performance.now() - touchStartTime);
        const velocity = Math.abs(dx) / elapsed; // px/ms
        const width = swipeArea.offsetWidth || window.innerWidth || 360;
        const threshold = Math.min(82, width * 0.22);
        const shouldSwitch = Math.abs(dx) >= threshold || (Math.abs(dx) >= 28 && velocity > 0.35);

        if (!shouldSwitch) {
          resetSwipePos();
          return;
        }

        const totalDays = state.plan?.days?.length || 1;
        const curDiaryYmd = isDiarySwipe ? getActiveDiaryYmd(state.plan) : '';
        const nextDiaryYmd = isDiarySwipe ? addDaysYmd(curDiaryYmd, dx < 0 ? 1 : -1) : '';
        const nextDay = isDiarySwipe
          ? state.activeDay
          : (dx < 0 ? Math.min(totalDays - 1, state.activeDay + 1) : Math.max(0, state.activeDay - 1));
        const willChange = isDiarySwipe ? (nextDiaryYmd !== curDiaryYmd) : (nextDay !== state.activeDay);
        if (willChange) {
          isSwipingOut = true;
          if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
          const hasCarouselPeeks = swipeArea.classList.contains('menu-carousel-track');
          const gap = 14;
          const exitX = hasCarouselPeeks
            ? (dx < 0 ? -(width + gap) : (width + gap))
            : (dx < 0 ? -Math.round(width * 0.38) : Math.round(width * 0.38));
          swipeArea.style.transition = hasCarouselPeeks
            ? 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 0.16s cubic-bezier(0.32, 0, 0.67, 0), opacity 0.14s ease-out';
          swipeArea.style.transform = `translate3d(${exitX}px, 0, 0)`;
          if (!hasCarouselPeeks) swipeArea.style.opacity = '0.28';
          try { window.Telegram?.WebApp?.HapticFeedback?.selectionChanged(); } catch (_) {}
          const isForward = dx < 0;
          const dir = isForward ? 'right' : 'left';
          const waitMs = hasCarouselPeeks ? 275 : 140;
          if (dayPillsEl && pillsMaxScroll > 0) {
            const targetPillScroll = isForward ? nextPillScroll : prevPillScroll;
            if (typeof dayPillsEl.scrollTo === 'function') {
              try { dayPillsEl.scrollTo({ left: targetPillScroll, behavior: 'smooth' }); } catch (_) { smoothScrollLeft(dayPillsEl, targetPillScroll, 320); }
            } else {
              smoothScrollLeft(dayPillsEl, targetPillScroll, 320);
            }
          }
          let finalized = false;
          const finishSwipe = () => {
            if (finalized) return;
            finalized = true;
            // Carousel already slid the next day to x=0, so skip duplicate enter animation
            state.daySlideDir = hasCarouselPeeks ? null : dir;
            if (isDiarySwipe) {
              state.activeDiaryDate = nextDiaryYmd;
              const matchedIdx = findPlanDayIndexByYmd(state.plan, nextDiaryYmd);
              if (matchedIdx >= 0) state.activeDay = matchedIdx;
            } else {
              state.activeDay = nextDay;
            }
            render();
            const activePill = document.querySelector('.day-pill.active');
            if (activePill && !window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
              activePill.classList.add('is-just-selected');
              activePill.addEventListener('animationend', () => activePill.classList.remove('is-just-selected'), { once: true });
            }
            requestAnimationFrame(() => {
              scrollDayPillCenter(true, 320);
            });
          };
          if (hasCarouselPeeks) {
            swipeArea.addEventListener('transitionend', (ev) => {
              if (ev.target === swipeArea && ev.propertyName === 'transform') finishSwipe();
            }, { once: true });
            setTimeout(finishSwipe, 320);
          } else {
            setTimeout(finishSwipe, waitMs);
          }
        } else {
          resetSwipePos();
        }
      }, { passive: true });
    }

    document.querySelectorAll('[data-swap-meal]').forEach(btn => {
      btn.addEventListener('click', () => {
        openSwapMealPickerModal(Number(btn.dataset.dayIdx), btn.dataset.swapMeal);
      });
    });

    document.querySelectorAll('[data-remove-extra-meal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dIdx = Number(btn.dataset.dayIdx);
        const mk = btn.dataset.removeExtraMeal;
        if (state.plan?.days?.[dIdx]?.meals?.[mk]) {
          delete state.plan.days[dIdx].meals[mk];
          render();
          showToast('Доп. приём убран - корзина и КБЖУ пересчитаны.');
        }
      });
    });

    document.querySelectorAll('[data-open-recipe]').forEach(el => {
      el.addEventListener('click', () => openRecipeModal(el.dataset.openRecipe, Number(el.dataset.dayIdx), el.dataset.mealKey));
    });

    // Быстрый добор Б/Ж/У из Дневника (сортировка по нужному макросу + авторасчёт граммов)
    document.querySelectorAll('[data-open-extra-boost]').forEach(btn => {
      btn.addEventListener('click', () => {
        try { window.Telegram?.WebApp?.HapticFeedback?.selectionChanged(); } catch (_) {}
        const macroKey = btn.dataset.boostMacro || 'p';
        const targetVal = Number(btn.dataset.boostTarget || btn.dataset.proteinBoost) || 0;
        const rawRef = btn.dataset.openExtraBoost;
        const dayRef = isYmdString(rawRef) ? rawRef : Number(rawRef);
        openExtraModal(dayRef, {
          diaryMealKey: 'extra',
          boostMacro: macroKey,
          boostTarget: targetVal,
        });
      });
    });

    // Дообучение вкусовой карты прямо из Меню (❤️ любимое / 👎 не предлагать + заменить)
    document.querySelectorAll('[data-vote-recipe]').forEach(btn => {
      btn.addEventListener('click', () => {
        const rId = btn.dataset.voteRecipe;
        const dir = btn.dataset.voteDir;
        if (!state.profile.swipes) state.profile.swipes = {};
        if (dir === 'like') {
          if (state.profile.swipes[rId] === 'like') {
            delete state.profile.swipes[rId];
            render();
            showToast('Убрали из любимых.');
          } else {
            state.profile.swipes[rId] = 'like';
            render();
            showToast('❤️ Добавлено в любимые - похожие блюда будут попадаться чаще.');
          }
        } else {
          const dIdx = Number(btn.dataset.dayIdx);
          const mKey = btn.dataset.mealKey;
          const prevId = state.plan?.days?.[dIdx]?.meals?.[mKey]?.recipeId;
          state.profile.swipes[rId] = 'dislike';
          state.plan = window.RationEngine.swapMeal(state.plan, dIdx, mKey, state.profile);
          const nextId = state.plan?.days?.[dIdx]?.meals?.[mKey]?.recipeId;
          haptic('light');
          render();
          showToast(nextId && nextId !== prevId
            ? '👎 Запомнили, больше не предлагаем. Подобрали замену!'
            : '👎 Запомнили — учтём при следующем подборе меню.');
        }
      });
    });

    // Дневник дня: переключение человека / отметить блюдо съеденным / сменить порцию / быстрые доборы
    document.querySelectorAll('[data-diary-member]').forEach(btn => {
      btn.addEventListener('click', () => {
        haptic('light');
        state.activeDiaryMember = Number(btn.dataset.diaryMember) || 0;
        render();
      });
    });

    document.querySelectorAll('[data-toggle-eaten]').forEach(btn => {
      btn.addEventListener('click', () => {
        haptic('medium');
        const dayRef = isYmdString(btn.dataset.diaryYmd) ? btn.dataset.diaryYmd : Number(btn.dataset.dayIdx);
        const dKey = getDiaryKey(dayRef);
        const mKey = btn.dataset.toggleEaten;
        const defG = Number(btn.dataset.defaultGrams) || 0;
        if (!state.dayLogs) state.dayLogs = {};
        if (!state.dayLogs[dKey]) state.dayLogs[dKey] = {};
        const prev = state.dayLogs[dKey][mKey] || { eaten: false, mult: 1 };
        const nextEaten = !prev.eaten;
        state.dayLogs[dKey][mKey] = {
          ...prev,
          eaten: nextEaten,
          grams: nextEaten ? (Number(prev.grams) > 0 ? Number(prev.grams) : (defG || undefined)) : prev.grams,
        };
        const pIdx = Number(btn.dataset.dayIdx);
        const dayMeals = Number.isInteger(pIdx) && pIdx >= 0
          ? Object.keys(state.plan?.days?.[pIdx]?.meals || {})
          : [];
        const allEatenNow = nextEaten && dayMeals.length > 0 && dayMeals.every(k => state.dayLogs[dKey]?.[k]?.eaten);
        if (allEatenNow) triggerHaptic('success');
        render();
        if (allEatenNow) launchMiniConfetti();
      });
    });

    document.querySelectorAll('[data-eaten-grams]').forEach(inp => {
      const commitGrams = () => {
        const dayRef = isYmdString(inp.dataset.diaryYmd) ? inp.dataset.diaryYmd : Number(inp.dataset.dayIdx);
        const dKey = getDiaryKey(dayRef);
        const mKey = inp.dataset.eatenGrams;
        const g = Math.max(10, Math.min(2000, Math.round(Number(inp.value) || 100)));
        if (!state.dayLogs) state.dayLogs = {};
        if (!state.dayLogs[dKey]) state.dayLogs[dKey] = {};
        state.dayLogs[dKey][mKey] = { eaten: true, grams: g, mult: 1 };
        render();
      };
      inp.addEventListener('change', commitGrams);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); commitGrams(); } });
    });

    document.querySelectorAll('[data-eaten-mult]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dayRef = isYmdString(btn.dataset.diaryYmd) ? btn.dataset.diaryYmd : Number(btn.dataset.dayIdx);
        const dKey = getDiaryKey(dayRef);
        const mKey = btn.dataset.mealKey;
        const mult = Number(btn.dataset.eatenMult) || 1;
        const targetG = Number(btn.dataset.targetGrams) || 0;
        if (!state.dayLogs) state.dayLogs = {};
        if (!state.dayLogs[dKey]) state.dayLogs[dKey] = {};
        state.dayLogs[dKey][mKey] = targetG > 0 ? { eaten: true, grams: targetG, mult } : { eaten: true, mult };
        render();
      });
    });

    document.querySelectorAll('[data-add-extra-to-meal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dayRef = isYmdString(btn.dataset.diaryYmd) ? btn.dataset.diaryYmd : Number(btn.dataset.dayIdx);
        openExtraModal(dayRef, { diaryMealKey: btn.dataset.addExtraToMeal });
      });
    });

    document.querySelectorAll('[data-quick-extra]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dayRef = isYmdString(btn.dataset.diaryYmd) ? btn.dataset.diaryYmd : Number(btn.dataset.dayIdx);
        const item = (window.EXTRAS_DB || []).find(x => x.id === btn.dataset.quickExtra);
        if (!item) return;
        addExtraToDay(dayRef, item, item.defaultQty);
      });
    });

    document.querySelectorAll('[data-edit-extra]').forEach(el => {
      const openHandler = () => {
        const dayRef = isYmdString(el.dataset.diaryYmd) ? el.dataset.diaryYmd : Number(el.dataset.dayIdx);
        openEditExtraModal(dayRef, el.dataset.editExtra);
      };
      el.addEventListener('click', openHandler);
      if (el.getAttribute('role') === 'button') {
        el.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openHandler();
          }
        });
      }
    });

    document.querySelectorAll('[data-del-extra]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dayRef = isYmdString(btn.dataset.diaryYmd) ? btn.dataset.diaryYmd : Number(btn.dataset.dayIdx);
        const dKey = getDiaryKey(dayRef);
        const uid = btn.dataset.delExtra;
        if (state.dayExtras && Array.isArray(state.dayExtras[dKey])) {
          const prevY = window.scrollY;
          state.dayExtras[dKey] = state.dayExtras[dKey].filter(x => x.uid !== uid);
          render();
          requestAnimationFrame(() => window.scrollTo(0, prevY));
          showToast('Продукт удалён из дневника.');
        }
      });
    });

    document.getElementById('btn-open-food-calendar')?.addEventListener('click', () => {
      openFoodCalendarModal();
    });

    document.getElementById('btn-diary-my-recipes')?.addEventListener('click', () => {
      openMyRecipesBookModal({ targetDiaryYmd: getActiveDiaryYmd(state.plan) });
    });

    document.getElementById('btn-open-extra-modal')?.addEventListener('click', () => {
      openExtraModal(getActiveDiaryYmd(state.plan));
    });

    document.getElementById('toggle-promos')?.addEventListener('change', e => {
      state.usePromos = e.target.checked;
      render();
      showToast(state.usePromos ? 'Акции недели включены.' : 'Показаны обычные цены.');
    });

    document.getElementById('btn-sync-live-prices')?.addEventListener('click', async () => {
      showToast('Обновляю актуальные цены...');
      const meta = await window.RationEngine.syncLivePrices({
        force: true,
        country: state.profile.country || 'ru',
        storeId: state.profile.storeId,
      });
      render();
      if (meta?.updatedAt || meta?.fxUpdatedAt) {
        const pTxt = meta?.storeDateLabel ? ` (${meta.storeDateLabel})` : '';
        showToast(`Цены обновлены${pTxt}.`);
      } else {
        showToast('Не удалось обновить цены - оставлены сохранённые.');
      }
    });

    document.querySelectorAll('[data-toggle-owned]').forEach(el => {
      el.addEventListener('click', () => {
        haptic('light');
        const id = el.dataset.toggleOwned;
        state.ownedIngredients[id] = !state.ownedIngredients[id];
        const sumAfter = state.storeMode ? window.RationEngine.computePlanSummary(state.plan, state.profile, state.ownedIngredients, {
          usePromos: state.usePromos,
          customRecipes: state.customRecipes,
          recipeEdits: state.recipeEdits,
        }) : null;
        const allBoughtNow = Boolean(sumAfter && sumAfter.shoppingList?.length > 0 && sumAfter.shoppingList.every(i => i.owned));
        if (allBoughtNow) triggerHaptic('success');
        render();
        if (allBoughtNow) launchMiniConfetti();
      });
    });

    document.getElementById('btn-mark-pantry')?.addEventListener('click', () => {
      const beforeSum = window.RationEngine.computePlanSummary(state.plan, state.profile, state.ownedIngredients, {
        usePromos: state.usePromos,
        customRecipes: state.customRecipes,
        recipeEdits: state.recipeEdits,
      });
      const pantrySpices = new Set(['olive_oil', 'sunflower_oil', 'spices', 'soy_sauce', 'mustard', 'sesame', 'tomato_paste_conc']);
      Object.keys(window.INGREDIENTS_DB).forEach(id => {
        if (pantrySpices.has(id)) {
          state.ownedIngredients[id] = true;
        }
      });
      const afterSum = window.RationEngine.computePlanSummary(state.plan, state.profile, state.ownedIngredients, {
        usePromos: state.usePromos,
        customRecipes: state.customRecipes,
        recipeEdits: state.recipeEdits,
      });
      const saved = Math.max(0, beforeSum.remainingToBuyTotal - afterSum.remainingToBuyTotal);
      render();
      showToast(saved > 0
        ? `Масло, соусы и специи вычеркнуты: −${window.RationEngine.formatRub(saved)} из чека!`
        : 'Все масла, соусы и специи уже вычеркнуты из чека.');
    });

    document.getElementById('btn-share-family')?.addEventListener('click', () => {
      const encoded = window.RationEngine.encodeShareState(state);
      const webUrl = `${location.origin}${location.pathname}#s=${encoded}`;
      haptic('medium');
      copyText(webUrl, 'Ссылка на корзину скопирована');
    });

    document.getElementById('btn-open-live-cart')?.addEventListener('click', () => {
      haptic('medium');
      if (state.liveCart?.roomId) {
        openLiveCartModal(state.liveCart.roomId);
      } else {
        createOrSyncLiveCart();
      }
    });

    document.getElementById('btn-copy-tg')?.addEventListener('click', () => {
      haptic('light');
      copyText(buildTelegramExportText(), 'Список скопирован');
    });

    document.getElementById('btn-download-txt')?.addEventListener('click', () => {
      downloadFile(`sytyi-bag-week${state.weekNumber}-${state.profile.storeId}.txt`, buildTelegramExportText(), 'text/plain;charset=utf-8');
      showToast('Файл .txt сохранён.');
    });

    // Переход из Корзины во вкладку «Остатки» к блоку «Уже есть дома»
    document.getElementById('btn-cart-go-fridge')?.addEventListener('click', () => {
      state.activeTab = 'fridge';
      render();
      requestAnimationFrame(() => {
        const el = document.getElementById('fridge-manual-panel');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    // Перенос остатков на следующую неделю!
    document.getElementById('btn-carryover-next-week')?.addEventListener('click', () => {
      const summary = window.RationEngine.computePlanSummary(state.plan, state.profile, state.ownedIngredients, {
        usePromos: state.usePromos,
        customRecipes: state.customRecipes,
        recipeEdits: state.recipeEdits,
      });
      const nextStock = {};
      if (!state.profile.fridgeFreshness || typeof state.profile.fridgeFreshness !== 'object') {
        state.profile.fridgeFreshness = {};
      }
      summary.nextWeekLeftovers.forEach(item => {
        if (item.qty > 0) {
          nextStock[item.id] = item.qty;
          const shelf = window.RationEngine.getIngredientShelfInfo(item.id);
          if (shelf.isMeatFish && !state.profile.fridgeFreshness[item.id]) {
            state.profile.fridgeFreshness[item.id] = 'frozen';
          }
        }
      });
      state.profile.carryoverStock = nextStock;
      state.weekNumber = (state.weekNumber || 1) + 1;
      state.plan = window.RationEngine.generateWeekPlan(state.profile, { usePromos: state.usePromos });
      resetOwnedFromFridge();
      state.activeTab = 'shopping';
      state.activeDay = 0;
      const carrySets = window.RationEngine.buildFridgeFreshnessSets(state.profile);
      const hasCarryUrgent = carrySets.urgentSet.size > 0 || carrySets.soonSet.size > 0;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(hasCarryUrgent
        ? `Неделя ${state.weekNumber} собрана: скоропортящиеся остатки (${Object.keys(nextStock).length}) в приоритете на ближайшие дни.`
        : `Собрали Неделю ${state.weekNumber} с учётом ${Object.keys(nextStock).length} остатков из холодильника.`);
    });

    document.getElementById('fridge-leftovers-details')?.addEventListener('toggle', (e) => {
      state.fridgeLeftoversOpen = Boolean(e.currentTarget.open);
    });
    document.getElementById('fridge-freshness-details')?.addEventListener('toggle', (e) => {
      state.fridgeFreshnessOpen = Boolean(e.currentTarget.open);
    });
    document.getElementById('fridge-manual-details')?.addEventListener('toggle', (e) => {
      state.fridgeManualOpen = Boolean(e.currentTarget.open);
    });

    document.querySelectorAll('[data-freshness-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const fid = btn.dataset.freshnessId;
        if (!fid) return;
        try { window.Telegram?.WebApp?.HapticFeedback?.selectionChanged(); } catch (_) {}
        if (!state.profile.fridgeFreshness || typeof state.profile.fridgeFreshness !== 'object') {
          state.profile.fridgeFreshness = {};
        }
        const cur = window.RationEngine.getFridgeItemFreshness(fid, state.profile.fridgeFreshness);
        const nextLevel = window.RationEngine.cycleFridgeFreshnessLevel(cur.level, fid);
        state.profile.fridgeFreshness[fid] = nextLevel;
        saveState();
        render();
      });
    });

    document.getElementById('btn-reset-carryover')?.addEventListener('click', () => {
      state.weekNumber = 1;
      state.profile.carryoverStock = {};
      state.plan = window.RationEngine.generateWeekPlan(state.profile, { usePromos: state.usePromos });
      state.ownedIngredients = {};
      render();
      showToast('Сбросили перенос - снова Неделя 1.');
    });

    const fridgeSearchEl = document.getElementById('fridge-search');
    if (fridgeSearchEl) {
      fridgeSearchEl.addEventListener('input', e => {
        state.fridgeSearch = e.target.value;
        render();
        const nextEl = document.getElementById('fridge-search');
        if (nextEl) { nextEl.focus(); nextEl.setSelectionRange(nextEl.value.length, nextEl.value.length); }
      });
    }
    document.querySelectorAll('[data-fridge-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.fridgeCat = btn.dataset.fridgeCat;
        render();
      });
    });
    document.querySelectorAll('[data-fridge-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!state.profile.fridgeIds) state.profile.fridgeIds = [];
        try { window.Telegram?.WebApp?.HapticFeedback?.selectionChanged(); } catch (_) {}
        const fid = btn.dataset.fridgeId;
        const wasSelected = state.profile.fridgeIds.includes(fid);
        toggleArr(state.profile.fridgeIds, fid);
        if (!state.ownedIngredients) state.ownedIngredients = {};
        const expSingle = window.RationEngine.expandFridgeIds
          ? window.RationEngine.expandFridgeIds([fid])
          : new Set([fid]);
        if (wasSelected) {
          const remainingExp = window.RationEngine.expandFridgeIds
            ? window.RationEngine.expandFridgeIds(state.profile.fridgeIds)
            : new Set(state.profile.fridgeIds);
          expSingle.forEach(id => { if (!remainingExp.has(id)) delete state.ownedIngredients[id]; });
        } else {
          expSingle.forEach(id => { state.ownedIngredients[id] = true; });
        }
        render();
      });
    });
    document.getElementById('btn-fridge-clear')?.addEventListener('click', () => {
      const prevExp = window.RationEngine.expandFridgeIds
        ? window.RationEngine.expandFridgeIds(state.profile.fridgeIds || [])
        : new Set(state.profile.fridgeIds || []);
      if (state.ownedIngredients) {
        prevExp.forEach(id => { delete state.ownedIngredients[id]; });
      }
      if (state.profile.fridgeFreshness) {
        const carry = state.profile.carryoverStock || {};
        (state.profile.fridgeIds || []).forEach(id => {
          if (!(carry[id] > 0)) delete state.profile.fridgeFreshness[id];
        });
      }
      state.profile.fridgeIds = [];
      render();
    });
    document.getElementById('btn-fridge-apply')?.addEventListener('click', () => {
      state.plan = window.RationEngine.generateWeekPlan(state.profile, { usePromos: state.usePromos });
      resetOwnedFromFridge();
      state.activeDay = 0;
      state.activeDiaryDate = getTodayYmd();
      state.activeTab = 'menu';
      const frSets = window.RationEngine.buildFridgeFreshnessSets(state.profile);
      const hasPriority = frSets.urgentSet.size > 0 || frSets.soonSet.size > 0;
      saveState();
      render();
      showToast(hasPriority
        ? 'Меню пересобрано: скоропортящиеся продукты в приоритете на ближайшие 1–3 дня.'
        : 'Меню пересобрано с учётом твоего холодильника.');
    });

    document.querySelectorAll('[data-switch-store]').forEach(el => {
      el.addEventListener('click', () => {
        state.cartSplitMode = false;
        state.profile.storeId = el.dataset.switchStore;
        state.plan.storeId = el.dataset.switchStore;
        render();
        showToast(`Чек пересчитан под ${window.RationEngine.getStore(state.profile.storeId).name}.`);
      });
    });
    document.getElementById('btn-toggle-cart-split')?.addEventListener('click', () => {
      state.cartSplitMode = !state.cartSplitMode;
      render();
      showToast(state.cartSplitMode ? 'Корзина разложена по лучшим ценам среди твоих магазинов.' : 'Показана вся корзина в одном магазине.');
    });
    document.getElementById('btn-edit-fav-stores')?.addEventListener('click', () => {
      openFavStoresModal();
    });
    document.querySelectorAll('[data-goto-reminders]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeTab = 'analytics';
        render();
        setTimeout(() => {
          document.getElementById('reminders-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 60);
      });
    });

    document.getElementById('rem-tg-toggle')?.addEventListener('change', (e) => {
      getRemindersConfig();
      state.reminders.tgEnabled = Boolean(e.target.checked);
      saveState();
      render();
      syncTelegramReminders({ silent: false });
    });
    document.getElementById('rem-push-toggle')?.addEventListener('change', async (e) => {
      getRemindersConfig();
      const nextVal = Boolean(e.target.checked);
      if (nextVal && isIosSafariNotStandalone()) {
        e.target.checked = false;
        showToast('На iPhone сначала нажмите «Поделиться» → «На экран Домой».');
        return;
      }
      state.reminders.pushEnabled = nextVal;
      saveState();
      await syncPwaPushReminders({ silent: false });
      render();
    });
    document.getElementById('rem-morning-toggle')?.addEventListener('change', (e) => {
      getRemindersConfig();
      state.reminders.morningEnabled = Boolean(e.target.checked);
      saveState();
      scheduleRemindersSync();
      render();
    });
    document.getElementById('rem-defrost-toggle')?.addEventListener('change', (e) => {
      getRemindersConfig();
      state.reminders.defrostEnabled = Boolean(e.target.checked);
      saveState();
      scheduleRemindersSync();
      render();
    });
    document.getElementById('rem-morning-time')?.addEventListener('change', (e) => {
      getRemindersConfig();
      state.reminders.morningTime = e.target.value || '08:00';
      saveState();
      scheduleRemindersSync();
      render();
    });
    document.getElementById('rem-defrost-time')?.addEventListener('change', (e) => {
      getRemindersConfig();
      state.reminders.defrostTime = e.target.value || '20:30';
      saveState();
      scheduleRemindersSync();
      render();
    });
    document.getElementById('rem-sunday-toggle')?.addEventListener('change', (e) => {
      getRemindersConfig();
      state.reminders.sundayPrepEnabled = Boolean(e.target.checked);
      saveState();
      scheduleRemindersSync();
      render();
    });
    document.getElementById('rem-sunday-time')?.addEventListener('change', (e) => {
      getRemindersConfig();
      state.reminders.sundayPrepTime = e.target.value || '11:00';
      saveState();
      scheduleRemindersSync();
      render();
    });
    document.getElementById('rem-frozen-veg')?.addEventListener('change', (e) => {
      getRemindersConfig();
      state.reminders.includeFrozenVeg = Boolean(e.target.checked);
      saveState();
      scheduleRemindersSync();
      render();
    });
    document.getElementById('btn-sync-tg-rem')?.addEventListener('click', () => {
      getRemindersConfig();
      if (!state.reminders.tgEnabled) {
        state.reminders.tgEnabled = true;
        saveState();
        render();
      }
      syncTelegramReminders({ silent: false });
    });
    document.getElementById('btn-sync-push-rem')?.addEventListener('click', async () => {
      getRemindersConfig();
      if (isIosSafariNotStandalone()) {
        showToast('На iPhone сначала нажмите «Поделиться» → «На экран Домой».');
        return;
      }
      if (!state.reminders.pushEnabled) {
        state.reminders.pushEnabled = true;
        saveState();
      }
      await syncPwaPushReminders({ silent: false });
      render();
    });
    document.getElementById('btn-test-tg-rem')?.addEventListener('click', () => {
      sendTestTelegramReminder();
    });

    document.getElementById('btn-download-ics')?.addEventListener('click', () => {
      const remCfg = getRemindersConfig();
      const ics = window.RationEngine.buildIcsCalendar(state.plan, state.profile, {
        morningEnabled: remCfg.morningEnabled,
        morningTime: remCfg.morningTime,
        defrostEnabled: remCfg.defrostEnabled,
        defrostTime: remCfg.defrostTime,
        includeFrozenVeg: remCfg.includeFrozenVeg,
        ownedIngredients: state.ownedIngredients,
        customRecipes: state.customRecipes,
        recipeEdits: state.recipeEdits,
      });
      downloadFile('sytyi-bag-reminders.ics', ics, 'text/calendar;charset=utf-8');
      showToast('Календарь напоминаний (.ics) скачан.');
    });
    document.getElementById('btn-test-notify')?.addEventListener('click', () => {
      sendTestPwaPushReminder();
    });
  }

  // ===== ИНТЕРАКТИВНЫЙ ГИД СО СНОСКАМИ (ПЕРВЫЙ ЗАПУСК) =====
  const TOUR_STEPS = [
    {
      selector: '.tab-bar-5',
      title: 'Главные разделы',
      text: 'Внизу 5 вкладок: Меню, Дневник, Корзина, Остатки и Итоги. В шапке сверху всегда под рукой переключатель темы и Настройки.',
    },
    {
      selector: '.day-pills',
      title: 'Дни недели и свайп',
      text: 'Переключай дни нажатием или свайпом влево и вправо — значок корзинки отмечает день закупки. Если в семье 2+ человека, ниже можно переключать КБЖУ между людьми.',
    },
    {
      selector: '.menu-day-header-actions',
      title: '«Из дома» и «Хочу блюдо»',
      text: '«Хочу блюдо» подберёт рецепт из 270+ блюд с фото — на один день или на весь цикл с автоподгоном КБЖУ. «Из дома» найдёт, что приготовить из того, что уже есть в холодильнике.',
    },
    {
      selector: '.btn-recipe-highlight',
      title: 'Умный рецепт и замены',
      text: 'Меняй граммовки («− / +»), заменяй продукты или жми «Не ем» прямо на ингредиенте — блюдо заменится, а КБЖУ и корзина пересчитаются сами. Внутри есть шаги готовки со встроенными таймерами.',
    },
    {
      selector: '.menu-custom-recipes-actions',
      title: 'Свои рецепты',
      text: 'Нажми «Создать рецепт», чтобы собрать своё блюдо из любых продуктов с учётом ужарки и разварки — оно сохранится в «Мои рецепты» и его можно добавить в меню или дневник.',
    },
    {
      selector: '[data-tab="diary"]',
      title: 'Дневник, вода и вес',
      text: 'Отмечай съеденное, веди учёт воды и веса в интерактивных виджетах, ищи еду в базе 77 800+ продуктов, сканируй штрихкод и распознавай тарелку по фото через ИИ.',
    },
    {
      selector: '[data-tab="shopping"]',
      title: 'Корзина, чек и «За покупками»',
      text: 'Сравнивай чек по сетям магазинов, переключай расчёт по упаковкам или граммам, открывай режим «За покупками» с правкой цен у полки и делись списком с семьёй.',
    },
    {
      selector: '[data-tab="fridge"]',
      title: 'Остатки дома',
      text: 'Отмечай продукты, которые уже есть дома — их стоимость сразу вычтется из чека. Здесь же сроки годности, морозилка и остатки на следующий цикл.',
    },
    {
      selector: '[data-tab="analytics"]',
      title: 'Итоги и динамика',
      text: 'График веса с подсказками по коррекции калорий, среднее КБЖУ за цикл и сравнение реального чека в разных торговых сетях.',
    },
    {
      selector: '[data-tab="settings"]',
      title: 'Настройки и стоп-лист',
      text: 'Быстрый «Стоп-лист и аллергии», режим цен (упаковки или граммы), период 1–60 дней, резервная копия и полный сброс, чтобы начать заново.',
    },
  ];

  function closeOnboardingTour() {
    document.getElementById('tour-layer')?.remove();
    state.tourDone = true;
    saveState();
  }

  function startOnboardingTour(stepIdx = 0) {
    document.getElementById('tour-layer')?.remove();
    const steps = TOUR_STEPS.filter(s => document.querySelector(s.selector));
    if (steps.length === 0 || stepIdx >= steps.length) {
      closeOnboardingTour();
      return;
    }

    const step = steps[stepIdx];
    const target = document.querySelector(step.selector);
    if (!target) {
      closeOnboardingTour();
      return;
    }

    document.getElementById('toast')?.classList.add('hidden');
    const isStickyNav = Boolean(target.closest('.tab-bar-5, .tab-bar-6'));
    if (stepIdx === 0) {
      window.scrollTo(0, 0);
    } else {
      const initRect = target.getBoundingClientRect();
      if (!isStickyNav && (initRect.top < 85 || initRect.bottom > window.innerHeight - 170)) {
        target.scrollIntoView({ behavior: 'auto', block: 'center' });
      }
    }

    const renderOverlay = () => {
      document.getElementById('tour-layer')?.remove();
      const rect = target.getBoundingClientRect();
      const pad = 4;
      const top = Math.max(4, Math.round(rect.top - pad));
      const left = Math.max(4, Math.round(rect.left - pad));
      const width = Math.min(window.innerWidth - 8, Math.round(rect.width + pad * 2));
      const height = Math.round(rect.height + pad * 2);

      const spaceBelow = window.innerHeight - (top + height);
      const placeAbove = spaceBelow < 220 && top > 210;

      const layer = document.createElement('div');
      layer.id = 'tour-layer';
      layer.className = 'tour-layer';
      layer.innerHTML = `
        <div class="tour-spotlight" style="top:${top}px; left:${left}px; width:${width}px; height:${height}px;"></div>
        <div class="tour-tooltip" style="${placeAbove ? `bottom:${Math.max(12, window.innerHeight - top + 12)}px;` : `top:${Math.min(window.innerHeight - 210, top + height + 12)}px;`}">
          <div class="tour-tooltip-head">
            <img class="tour-mascot-mini" src="brand_mascot.jpg" alt="" decoding="async" />
            <div style="flex:1; min-width:0;">
              <div class="tour-step-count">Подсказка ${stepIdx + 1} из ${steps.length}</div>
              <div class="tour-title">${step.title}</div>
            </div>
            <button type="button" id="tour-skip-x" class="icon-btn" style="width:30px; height:30px; font-size:13px;" aria-label="Закрыть">✕</button>
          </div>
          <div class="tour-text">${step.text}</div>
          <div class="tour-actions">
            ${stepIdx > 0
              ? '<button type="button" id="tour-prev-btn" class="link-btn" style="font-size:13px; color:var(--ink-muted);">← Назад</button>'
              : '<button type="button" id="tour-skip-btn" class="link-btn" style="font-size:13px; color:var(--ink-muted);">Пропустить</button>'}
            <button type="button" id="tour-next-btn" class="btn-primary" style="width:auto; min-height:38px; padding:8px 16px; font-size:13.5px;">
              ${stepIdx + 1 < steps.length ? 'Далее →' : 'Понятно, поехали!'}
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(layer);

      document.getElementById('tour-skip-x')?.addEventListener('click', closeOnboardingTour);
      document.getElementById('tour-skip-btn')?.addEventListener('click', closeOnboardingTour);
      document.getElementById('tour-prev-btn')?.addEventListener('click', () => {
        try { window.Telegram?.WebApp?.HapticFeedback?.selectionChanged(); } catch (_) {}
        startOnboardingTour(stepIdx - 1);
      });
      document.getElementById('tour-next-btn')?.addEventListener('click', () => {
        try { window.Telegram?.WebApp?.HapticFeedback?.selectionChanged(); } catch (_) {}
        if (stepIdx + 1 < steps.length) startOnboardingTour(stepIdx + 1);
        else closeOnboardingTour();
      });
    };

    setTimeout(() => requestAnimationFrame(renderOverlay), 110);
  }

  // ===== Модалка «Хочу конкретное блюдо» (выбор из выпадающего списка нашей базы 278 блюд) =====
  function openCravingModal() {
    document.getElementById('modal-hero').classList.add('hidden');
    document.getElementById('modal-header-std').classList.remove('hidden');
    document.getElementById('modal-emoji').innerHTML = window.Visuals.icon('spark', 22);
    document.getElementById('modal-title').textContent = 'Хочу конкретное блюдо';
    document.getElementById('modal-subtitle').textContent = `Выбери любое из ${(window.RECIPES_DB || []).length} блюд нашей базы - добавим в меню и пересчитаем корзину.`;

    const activeMeals = Object.keys(state.plan.days[state.activeDay]?.meals || { breakfast: true, lunch: true, dinner: true });
    const store = window.RationEngine.getStore(state.profile.storeId);
    const storeFactor = window.RationEngine.getStorePriceFactor(store);
    const promos = state.usePromos ? window.RationEngine.getStorePromos(store.id) : null;

    // Вся база 272 рецептов + сохранённые рецепты пользователя
    const userRecipes = (state.customRecipes || []).map(r => ({ ...r, isUserRecipe: true }));
    const allDishes = [
      ...userRecipes,
      ...[...window.RECIPES_DB].sort((a, b) => a.name.localeCompare(b.name, 'ru')),
    ];

    let selectedDay = state.activeDay;
    let selectedMeal = activeMeals.includes('lunch') ? 'lunch' : activeMeals[0];
    let filterByMeal = true;
    let searchQ = '';
    let selectedRecipeId = '';

    const getFilteredDishes = () => {
      const q = searchQ.trim().toLowerCase();
      return allDishes.filter(r => {
        if (filterByMeal && !r.isUserRecipe && r.meal !== selectedMeal) return false;
        if (q && !r.name.toLowerCase().includes(q) && !(r.tasteGroup || '').toLowerCase().includes(q)) return false;
        return true;
      });
    };

    const renderCravingBody = () => {
      const list = getFilteredDishes();
      if (!list.some(r => r.id === selectedRecipeId)) {
        selectedRecipeId = list[0]?.id || '';
      }
      const chosen = list.find(r => r.id === selectedRecipeId) || null;
      const chosenCost = chosen ? window.RationEngine.calcRecipeBaseCost(chosen, storeFactor, promos) : 0;

      document.getElementById('modal-body').innerHTML = `
        <div class="form-grid-2" style="margin-bottom:12px;">
          <div>
            <label style="display:block; font-size:12px; font-weight:700; color:var(--ink-muted); margin-bottom:4px;">День недели</label>
            <select id="craving-day" class="select-field">
              ${state.plan.days.map((d, i) => `<option value="${i}" ${i === selectedDay ? 'selected' : ''}>${d.dayName}</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="display:block; font-size:12px; font-weight:700; color:var(--ink-muted); margin-bottom:4px;">Приём пищи</label>
            <select id="craving-meal" class="select-field">
              ${activeMeals.map(m => `<option value="${m}" ${m === selectedMeal ? 'selected' : ''}>${window.RationEngine.MEAL_LABELS[m]}</option>`).join('')}
            </select>
          </div>
        </div>

        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
          <label for="craving-recipe-select" style="font-size:12px; font-weight:800; color:var(--ink-muted); letter-spacing:0.04em;">ВЫБЕРИ БЛЮДО (${list.length} ШТ.)</label>
          <label style="display:inline-flex; align-items:center; gap:6px; font-size:12px; font-weight:700; color:var(--ink-muted); cursor:pointer;">
            <input type="checkbox" id="craving-filter-meal" ${filterByMeal ? 'checked' : ''} />
            Только «${window.RationEngine.MEAL_LABELS[selectedMeal]}»
          </label>
        </div>

        <input id="craving-search" class="text-input" style="width:100%; margin-bottom:8px;" type="text" placeholder="Быстрый поиск по списку: сырники, паста, плескавица, борщ..." value="${escapeHtml(searchQ)}" />

        <select id="craving-recipe-select" class="select-field" style="margin-bottom:14px;">
          ${list.length > 0
            ? list.map(r => {
                const c = window.RationEngine.calcRecipeBaseCost(r, storeFactor, promos);
                return `<option value="${r.id}" ${r.id === selectedRecipeId ? 'selected' : ''}>${r.isUserRecipe ? '🍳 Мой: ' : ''}${escapeHtml(r.name)} - ${r.kcal} ккал · ≈ ${window.RationEngine.formatRub(c)}</option>`;
              }).join('')
            : '<option value="">Ничего не найдено - очисти поиск или сними галочку</option>'}
        </select>

        ${chosen ? `
          <div class="craving-preview-card">
            <img class="craving-preview-img" src="${window.Visuals.getRecipePhoto(chosen)}" alt="${escapeHtml(chosen.name)}" decoding="async" />
            <div class="craving-preview-info tabular">
              <div class="craving-preview-title">${escapeHtml(chosen.name)}</div>
              <div class="craving-preview-meta">${chosen.time} мин · ${chosen.kcal} ккал · Б ${chosen.p} / Ж ${chosen.f} / У ${chosen.c}</div>
              <div class="craving-preview-price">≈ ${window.RationEngine.formatRub(chosenCost)} / порц.</div>
            </div>
          </div>
        ` : ''}

        <button id="btn-create-craving" class="btn-primary" ${!chosen ? 'disabled' : ''}>Поставить в меню и обновить корзину</button>
        ${chosen && chosen.isUserRecipe ? `<button id="btn-delete-user-recipe" type="button" class="btn-secondary" style="width:100%; justify-content:center; margin-top:8px; color:#C0392B; border-color:#F5C6CB;">🗑️ Удалить этот мой рецепт</button>` : ''}
        <button id="btn-open-custom-recipe-plan" type="button" class="btn-secondary" style="width:100%; justify-content:center; margin-top:8px;">🍳 Создать свой рецепт и добавить в план</button>
      `;

      document.getElementById('craving-day')?.addEventListener('change', e => {
        selectedDay = Number(e.target.value);
      });
      document.getElementById('craving-meal')?.addEventListener('change', e => {
        selectedMeal = e.target.value;
        renderCravingBody();
      });
      document.getElementById('craving-filter-meal')?.addEventListener('change', e => {
        filterByMeal = e.target.checked;
        renderCravingBody();
      });
      const searchEl = document.getElementById('craving-search');
      if (searchEl) {
        searchEl.addEventListener('input', e => {
          searchQ = e.target.value;
          renderCravingBody();
          const next = document.getElementById('craving-search');
          if (next) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
        });
      }
      document.getElementById('craving-recipe-select')?.addEventListener('change', e => {
        selectedRecipeId = e.target.value;
        renderCravingBody();
      });

      document.getElementById('btn-delete-user-recipe')?.addEventListener('click', () => {
        if (!chosen || !chosen.isUserRecipe) return;
        state.customRecipes = (state.customRecipes || []).filter(r => r.id !== chosen.id);
        const idxInAll = allDishes.findIndex(r => r.id === chosen.id);
        if (idxInAll !== -1) allDishes.splice(idxInAll, 1);
        selectedRecipeId = '';
        renderCravingBody();
        showToast(`Рецепт «${chosen.name}» удалён.`);
      });

      document.getElementById('btn-open-custom-recipe-plan')?.addEventListener('click', () => {
        openExtraModal(selectedDay, { initialMode: 'recipe', targetMeal: selectedMeal, recipeSubView: 'builder' });
      });

      document.getElementById('btn-create-craving')?.addEventListener('click', () => {
        if (!chosen) return;
        const prevEntry = state.plan.days[selectedDay].meals[selectedMeal] || {
          portionFactor: window.RationEngine.getPortionFactor(selectedMeal, state.profile),
          calScale: state.plan.calScale || 1,
        };
        state.plan.days[selectedDay].meals[selectedMeal] = {
          ...prevEntry,
          recipeId: chosen.id,
          isBatchRepeat: false,
          isBatchCookDay: false,
        };
        state.activeDay = selectedDay;
        state.activeDiaryDate = getDayDateInfo(selectedDay, state.plan).ymd;
        state.activeTab = 'menu';
        closeRecipeModal();
        haptic('medium');
        render();
        showToast(`Добавили «${chosen.name}» в ${state.plan.days[selectedDay].dayShort} - корзина пересчитана.`);
      });
    };

    renderCravingBody();
    openRecipeModalShell();
  }

  // ===== Модалка «Что приготовить из холодильника» (обратный поиск по ownedIngredients + fridgeIds) =====
  function openFridgeRecipesModal() {
    let mealFilter = 'all';
    const dayIdx = Math.max(0, Math.min((state.plan?.days?.length || 1) - 1, Number(state.activeDay) || 0));
    const dayObj = state.plan?.days?.[dayIdx];

    const renderBody = () => {
      const res = window.RationEngine.findRecipesByFridge(state.ownedIngredients || {}, state.profile, {
        mealFilter,
        customRecipes: state.customRecipes || [],
        limit: 20,
      });

      const titleEl = document.getElementById('modal-title');
      const subEl = document.getElementById('modal-subtitle');
      const emojiEl = document.getElementById('modal-emoji');
      if (titleEl) titleEl.textContent = 'Что приготовить из дома';
      if (subEl) subEl.textContent = res.fridgeCount > 0
        ? `Учитываем ${res.fridgeCount} прод. дома · сортировка по % совпадения`
        : 'Отметь продукты дома в «Корзине», чтобы видеть % совпадения';
      if (emojiEl) emojiEl.textContent = '🧊';

      const filters = [
        ['all', 'Все'],
        ['breakfast', 'Завтрак'],
        ['lunch', 'Обед'],
        ['dinner', 'Ужин'],
        ['snack', 'Перекус'],
      ];

      const listHtml = res.items.length > 0
        ? res.items.map(it => {
          const r = it.recipe;
          const badgeColor = it.matchPct >= 75 ? '#065F46' : (it.matchPct >= 40 ? '#92400E' : '#4B5563');
          const badgeBg = it.matchPct >= 75 ? '#D1FAE5' : (it.matchPct >= 40 ? '#FEF3C7' : '#F3F4F6');
          const missingText = it.missingNames.length === 0
            ? '✅ Всё есть дома!'
            : `Не хватает (${it.missingNames.length}): ${escapeHtml(it.missingNames.slice(0, 3).join(', '))}${it.missingNames.length > 3 ? '…' : ''}${it.missingCost > 0 ? ` · ≈ ${window.RationEngine.formatRub(it.missingCost)}` : ''}`;
          return `
            <div style="display:flex; gap:10px; align-items:center; padding:10px; border:1px solid var(--border); border-radius:12px; background:var(--card-bg); margin-bottom:8px;">
              <img src="${window.Visuals.getRecipePhoto(r)}" alt="${escapeHtml(r.name)}" loading="lazy" style="width:58px; height:58px; object-fit:cover; border-radius:10px; flex-shrink:0;" />
              <div style="flex:1; min-width:0;">
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:2px;">
                  <span style="font-size:11px; font-weight:800; padding:2px 7px; border-radius:999px; background:${badgeBg}; color:${badgeColor};">${it.matchPct}%</span>
                  <span style="font-size:11.5px; color:var(--ink-muted); font-weight:700;">${r.time || 20} мин · ${r.kcal} ккал</span>
                </div>
                <div style="font-weight:800; font-size:13.5px; color:var(--ink); line-height:1.25;">${escapeHtml(r.name)}</div>
                <div style="font-size:11.5px; color:var(--ink-muted); margin-top:2px; line-height:1.3;">${missingText}</div>
                <div style="display:flex; gap:6px; margin-top:6px;">
                  <button type="button" class="btn-primary" data-ff-apply="${escapeHtml(r.id)}" data-ff-meal="${escapeHtml(r.meal || 'dinner')}" style="min-height:30px; padding:4px 10px; font-size:12px;">В ${dayObj?.dayShort || 'меню'}</button>
                  <button type="button" class="btn-secondary" data-ff-open="${escapeHtml(r.id)}" style="min-height:30px; padding:4px 10px; font-size:12px;">Рецепт</button>
                </div>
              </div>
            </div>
          `;
        }).join('')
        : '<div style="padding:18px; text-align:center; color:var(--ink-muted); font-size:13.5px;">Подходящих блюд не найдено — попробуй сменить фильтр приёма пищи.</div>';

      document.getElementById('modal-body').innerHTML = `
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;">
          ${filters.map(([k, lbl]) => `
            <button type="button" data-ff-filter="${k}" style="padding:6px 11px; border-radius:999px; border:1px solid ${mealFilter === k ? 'var(--green-600)' : 'var(--border)'}; background:${mealFilter === k ? 'var(--green-600)' : 'var(--card-bg)'}; color:${mealFilter === k ? '#fff' : 'var(--ink)'}; font-weight:700; font-size:12.5px; cursor:pointer;">${lbl}</button>
          `).join('')}
        </div>
        ${res.fridgeCount === 0 ? `<div style="background:#FFFBEB; border:1px solid #FDE68A; color:#92400E; border-radius:10px; padding:9px 12px; font-size:12.5px; margin-bottom:10px;">💡 Отмечай продукты в разделе <strong>«Корзина» → «Уже есть дома»</strong> — здесь сразу появятся блюда с максимальным совпадением.</div>` : ''}
        <div>${listHtml}</div>
      `;

      document.querySelectorAll('[data-ff-filter]').forEach(btn => {
        btn.addEventListener('click', () => {
          mealFilter = btn.dataset.ffFilter || 'all';
          renderBody();
        });
      });

      document.querySelectorAll('[data-ff-open]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rid = btn.dataset.ffOpen;
          openRecipeModal(rid, dayIdx, 'dinner', -1);
        });
      });

      document.querySelectorAll('[data-ff-apply]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rid = btn.dataset.ffApply;
          const mHint = btn.dataset.ffMeal || 'dinner';
          if (!state.plan?.days?.[dayIdx]) return;
          const targetMeal = state.plan.days[dayIdx].meals[mHint] ? mHint : (Object.keys(state.plan.days[dayIdx].meals)[0] || 'lunch');
          const prev = state.plan.days[dayIdx].meals[targetMeal] || {};
          state.plan.days[dayIdx].meals[targetMeal] = {
            ...prev,
            recipeId: rid,
            skipped: false,
            isBatchRepeat: false,
            isBatchCookDay: false,
            isSoupPotRepeat: false,
            isSoupPotCookDay: false,
            soupPotDays: 1,
          };
          const rec = window.RationEngine.findRecipe(rid, state.customRecipes || []);
          closeRecipeModal();
          haptic('medium');
          render();
          showToast(`🧊 Поставили «${rec?.name || 'блюдо'}» в ${state.plan.days[dayIdx].dayShort}!`);
        });
      });
    };

    renderBody();
    openRecipeModalShell();
  }

  // ===== ЖИВАЯ СЕМЕЙНАЯ КОРЗИНА (CLOUDFLARE D1, POLLING 5 СЕК) =====
  function extractIncomingCartRoomId() {
    try {
      const sp = new URLSearchParams(location.search || '');
      const qCart = sp.get('cart') || '';
      if (/^[a-zA-Z0-9_-]{6,24}$/.test(qCart)) return qCart;
      const hash = location.hash || '';
      const m = hash.match(/cart=([a-zA-Z0-9_-]{6,24})/);
      if (m) return m[1];
    } catch (_) {}
    return '';
  }

  async function createOrSyncLiveCart() {
    if (!state.plan) {
      showToast('Сначала собери план меню, чтобы создать корзину.');
      return;
    }
    const summary = window.RationEngine.computePlanSummary(state.plan, state.profile, state.ownedIngredients, {
      usePromos: state.usePromos,
      customRecipes: state.customRecipes,
      recipeEdits: state.recipeEdits,
    });
    const store = window.RationEngine.getStore(state.profile.storeId);
    const cMeta = window.RationEngine.getCountryMeta(store?.country || state.profile.country || 'ru');
    const items = (summary.shoppingList || []).map(it => ({
      id: it.id,
      name: it.name,
      cat: it.cat || 'Прочее',
      qtyLabel: it.packsCount && it.packLabel ? `${it.packsCount} × ${it.packLabel}` : window.RationEngine.formatQty(it.boughtQty || it.qty, it.unit),
      price: Number(it.price) || 0,
      checked: Boolean(it.owned),
      addedBy: '',
    }));

    showToast('⏳ Создаём живую корзину…');
    try {
      const r = await fetch(`${WORKER_BASE_URL}/v1/cart/room`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: state.liveCart?.roomId || '',
          storeName: store?.name || '',
          country: store?.country || 'ru',
          currency: cMeta.currency || '₽',
          items,
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.ok || !data.roomId) {
        showToast('⚠️ Не удалось создать живую корзину.');
        return;
      }
      state.liveCart = { roomId: data.roomId, updatedAt: data.updatedAt || Date.now() };
      saveState();
      openLiveCartModal(data.roomId, data);
      showToast('👨‍👩‍👧‍👦 Живая корзина создана!');
    } catch (_) {
      showToast('⚠️ Нет связи с сервером.');
    }
  }

  function openLiveCartModal(roomId, initialData = null) {
    stopLiveCartPolling();
    let roomData = initialData || { roomId, storeName: '', currency: '₽', updatedAt: 0, items: [] };
    let loading = !initialData;
    const shareUrl = `${location.origin}${location.pathname}?cart=${encodeURIComponent(roomId)}`;
    const userLabel = tg?.initDataUnsafe?.user?.first_name || '';

    const renderBody = () => {
      const titleEl = document.getElementById('modal-title');
      const subEl = document.getElementById('modal-subtitle');
      const emojiEl = document.getElementById('modal-emoji');
      if (titleEl) titleEl.textContent = 'Живая корзина семьи';
      if (subEl) subEl.textContent = `Комната ${roomId}${roomData.storeName ? ` · ${roomData.storeName}` : ''} · 🟢 синхр. 5 сек`;
      if (emojiEl) emojiEl.textContent = '🛒';

      const items = Array.isArray(roomData.items) ? roomData.items : [];
      const doneCount = items.filter(i => i.checked).length;
      const openItems = items.filter(i => !i.checked);
      const doneItems = items.filter(i => i.checked);

      const renderRow = (it) => `
        <div style="display:flex; align-items:center; gap:9px; padding:9px 10px; border:1px solid var(--border); border-radius:11px; background:${it.checked ? 'var(--bg-soft, #F4F5F3)' : 'var(--card-bg)'}; margin-bottom:6px; opacity:${it.checked ? '0.68' : '1'};">
          <button type="button" data-lc-toggle="${escapeHtml(it.id)}" style="width:24px; height:24px; border-radius:7px; border:2px solid ${it.checked ? '#168A56' : 'var(--border)'}; background:${it.checked ? '#168A56' : 'transparent'}; color:#fff; font-size:13px; font-weight:800; display:flex; align-items:center; justify-content:center; cursor:pointer; flex-shrink:0;">${it.checked ? '✓' : ''}</button>
          <div data-lc-toggle="${escapeHtml(it.id)}" style="flex:1; min-width:0; cursor:pointer;">
            <div style="font-weight:700; font-size:13.5px; color:var(--ink); ${it.checked ? 'text-decoration:line-through;' : ''}">${escapeHtml(it.name)}</div>
            <div style="font-size:11.5px; color:var(--ink-muted);">${escapeHtml(it.qtyLabel || it.cat || '')}${it.addedBy ? ` · + ${escapeHtml(it.addedBy)}` : ''}</div>
          </div>
          <button type="button" data-lc-del="${escapeHtml(it.id)}" aria-label="Удалить" style="background:none; border:none; color:var(--ink-muted); font-size:15px; padding:4px 6px; cursor:pointer;">✕</button>
        </div>
      `;

      document.getElementById('modal-body').innerHTML = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:10px;">
          <button type="button" id="btn-lc-copy" class="btn-secondary" style="min-height:36px; font-size:12.5px; font-weight:800; justify-content:center;">📋 Скопировать ссылку</button>
          <button type="button" id="btn-lc-tg" class="btn-primary" style="min-height:36px; font-size:12.5px; font-weight:800; justify-content:center;">📤 Отправить в TG</button>
        </div>
        <form id="lc-add-form" style="display:flex; gap:6px; margin-bottom:12px;">
          <input id="lc-add-input" type="text" class="text-input" placeholder="Забыл купить: молоко, бананы…" style="flex:1; min-height:38px;" />
          <button type="submit" class="btn-primary" style="min-height:38px; padding:0 12px; font-size:13px; white-space:nowrap;">+ Добавить</button>
        </form>
        <div style="font-size:12px; font-weight:800; color:var(--ink-muted); margin-bottom:6px; display:flex; justify-content:space-between;">
          <span>К ПОКУПКЕ: ${openItems.length}</span>
          <span>КУПЛЕНО: ${doneCount} / ${items.length}</span>
        </div>
        ${loading ? '<div style="text-align:center; padding:18px; color:var(--ink-muted);">Загружаем список…</div>' : ''}
        ${!loading && items.length === 0 ? '<div style="text-align:center; padding:18px; color:var(--ink-muted); font-size:13px;">Список пуст — добавь первый продукт выше.</div>' : ''}
        <div>${openItems.map(renderRow).join('')}</div>
        ${doneItems.length > 0 ? `<div style="font-size:11.5px; font-weight:800; color:var(--ink-muted); margin:10px 0 6px;">УЖЕ В ТЕЛЕЖКЕ (${doneItems.length})</div><div>${doneItems.map(renderRow).join('')}</div>` : ''}
        <div style="display:flex; justify-content:space-between; gap:8px; margin-top:12px; padding-top:10px; border-top:1px solid var(--border);">
          ${state.plan ? '<button type="button" id="btn-lc-resync" class="btn-secondary" style="font-size:12px; min-height:34px;">🔄 Обновить из меню</button>' : '<span></span>'}
          <button type="button" id="btn-lc-leave" class="link-btn" style="font-size:12px; color:#DC2626;">Выйти из комнаты</button>
        </div>
      `;

      document.getElementById('btn-lc-copy')?.addEventListener('click', () => {
        copyText(shareUrl, 'Ссылка на живую корзину скопирована!');
      });
      document.getElementById('btn-lc-tg')?.addEventListener('click', () => {
        const tgShare = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent('Совместный список покупок в «Сытом Бэге» — отмечай галочки вживую:')}`;
        if (isTelegramEnv && tg?.openTelegramLink) tg.openTelegramLink(tgShare);
        else window.open(tgShare, '_blank', 'noopener');
      });
      document.getElementById('btn-lc-resync')?.addEventListener('click', () => {
        createOrSyncLiveCart();
      });
      document.getElementById('btn-lc-leave')?.addEventListener('click', () => {
        stopLiveCartPolling();
        state.liveCart = null;
        saveState();
        closeRecipeModal();
        render();
        showToast('Ты вышел из комнаты живой корзины.');
      });

      document.getElementById('lc-add-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const inp = document.getElementById('lc-add-input');
        const name = String(inp?.value || '').trim();
        if (!name) return;
        inp.value = '';
        try {
          const r = await fetch(`${WORKER_BASE_URL}/v1/cart/${encodeURIComponent(roomId)}/add`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, addedBy: userLabel }),
          });
          const data = await r.json().catch(() => ({}));
          if (r.ok && data.ok) {
            roomData.items = [{ id: data.itemId, name, cat: 'Добавлено семьёй', qtyLabel: '', checked: false, addedBy: userLabel }, ...(roomData.items || [])];
            roomData.updatedAt = data.updatedAt || Date.now();
            haptic('light');
            renderBody();
          }
        } catch (_) {
          showToast('Не удалось добавить продукт');
        }
      });

      document.querySelectorAll('[data-lc-toggle]').forEach(el => {
        el.addEventListener('click', async () => {
          const itemId = el.dataset.lcToggle;
          const target = (roomData.items || []).find(i => i.id === itemId);
          if (!target) return;
          const nextChecked = !target.checked;
          target.checked = nextChecked;
          haptic('light');
          renderBody();
          try {
            const r = await fetch(`${WORKER_BASE_URL}/v1/cart/${encodeURIComponent(roomId)}/toggle`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ itemId, checked: nextChecked }),
            });
            const data = await r.json().catch(() => ({}));
            if (data?.updatedAt) roomData.updatedAt = data.updatedAt;
          } catch (_) {}
        });
      });

      document.querySelectorAll('[data-lc-del]').forEach(el => {
        el.addEventListener('click', async () => {
          const itemId = el.dataset.lcDel;
          roomData.items = (roomData.items || []).filter(i => i.id !== itemId);
          renderBody();
          try {
            const r = await fetch(`${WORKER_BASE_URL}/v1/cart/${encodeURIComponent(roomId)}/delete`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ itemId }),
            });
            const data = await r.json().catch(() => ({}));
            if (data?.updatedAt) roomData.updatedAt = data.updatedAt;
          } catch (_) {}
        });
      });
    };

    const fetchRoom = async (isPoll = false) => {
      try {
        const since = isPoll && roomData.updatedAt ? `?since=${roomData.updatedAt}` : '';
        const r = await fetch(`${WORKER_BASE_URL}/v1/cart/${encodeURIComponent(roomId)}${since}`);
        if (!r.ok) {
          if (!isPoll) {
            loading = false;
            renderBody();
            showToast('Комната не найдена или истёк срок хранения (7 дн.).');
          }
          return;
        }
        const data = await r.json().catch(() => ({}));
        if (data.ok && !data.unchanged) {
          roomData = data;
          loading = false;
          renderBody();
        } else if (loading) {
          loading = false;
          renderBody();
        }
      } catch (_) {
        if (loading) {
          loading = false;
          renderBody();
        }
      }
    };

    renderBody();
    openRecipeModalShell();
    if (!initialData) fetchRoom(false);
    liveCartPollTimer = setInterval(() => fetchRoom(true), 5000);
  }

  // ===== История частых и недавних продуктов (для 1-тап добора и рецептов) =====
  function recordRecentFood(item, qty) {
    if (!item || !item.name) return;
    if (!Array.isArray(state.recentFoods)) state.recentFoods = [];
    const norm = String(item.name).trim().toLowerCase();
    const q = Math.max(1, Number(qty) || item.defaultQty || (item.unit === 'шт' ? 1 : 100));
    const idx = state.recentFoods.findIndex(x => String(x.name || '').trim().toLowerCase() === norm);
    const now = Date.now();
    if (idx >= 0) {
      const existing = state.recentFoods[idx];
      existing.count = (Number(existing.count) || 1) + 1;
      existing.lastUsedAt = now;
      existing.defaultQty = q;
      if (item.photo && !existing.photo) existing.photo = item.photo;
    } else {
      state.recentFoods.unshift({
        id: item.id || `rec_${now.toString(36)}`,
        name: String(item.name).trim(),
        emoji: item.emoji || '🍽️',
        photo: item.photo || '',
        cat: item.cat || 'Частые',
        unit: item.unit || 'г',
        defaultQty: q,
        kcal: Number(item.kcal) || 0,
        p: Number(item.p) || 0,
        f: Number(item.f) || 0,
        c: Number(item.c) || 0,
        count: 1,
        lastUsedAt: now,
      });
    }
    if (state.recentFoods.length > 40) {
      state.recentFoods.sort((a, b) => (b.lastUsedAt || 0) - (a.lastUsedAt || 0));
      state.recentFoods = state.recentFoods.slice(0, 40);
    }
  }

  function getRecentFoodsSorted(sortBy = 'frequent') {
    const arr = Array.isArray(state.recentFoods) ? [...state.recentFoods] : [];
    if (sortBy === 'recent') {
      return arr.sort((a, b) => (b.lastUsedAt || 0) - (a.lastUsedAt || 0));
    }
    return arr.sort((a, b) => ((b.count || 1) - (a.count || 1)) || ((b.lastUsedAt || 0) - (a.lastUsedAt || 0)));
  }

  // ===== Помощник добавления продукта-добора в день =====
  function addExtraToDay(dayIdx, item, qty, mealKey = 'extra') {
    const q = Math.max(1, Number(qty) || item.defaultQty || 50);
    const mult = item.unit === 'шт' ? q : (q / 100);
    const dKey = getDiaryKey(dayIdx);
    const targetMealKey = mealKey || 'extra';
    if (!state.dayExtras) state.dayExtras = {};
    if (!Array.isArray(state.dayExtras[dKey])) state.dayExtras[dKey] = [];
    state.dayExtras[dKey].push({
      uid: `ex_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      mealKey: targetMealKey,
      name: item.name,
      emoji: item.emoji || '🍽️',
      qty: q,
      unit: item.unit || 'г',
      kcal: Math.round((item.kcal || 0) * mult),
      p: Math.round((item.p || 0) * mult),
      f: Math.round((item.f || 0) * mult),
      c: Math.round((item.c || 0) * mult),
      per100: {
        kcal: Number(item.kcal) || 0,
        p: Number(item.p) || 0,
        f: Number(item.f) || 0,
        c: Number(item.c) || 0,
      },
    });
    recordRecentFood(item, q);
    render();
    const mealSuffix = targetMealKey !== 'extra' ? ` в «${window.RationEngine.getMealLabel(targetMealKey)}»` : '';
    showToast(`Добавили${mealSuffix}: ${item.name} (${q} ${item.unit || 'г'})`);
  }

  function openEditExtraModal(dayIdx, uid) {
    const dKey = getDiaryKey(dayIdx);
    const list = state.dayExtras && Array.isArray(state.dayExtras[dKey]) ? state.dayExtras[dKey] : [];
    const ex = list.find(x => x.uid === uid);
    if (!ex) return;

    const unit = ex.unit || 'г';
    const isPiece = unit === 'шт';
    const curQty = Math.max(1, Number(ex.qty) || (isPiece ? 1 : 50));
    const div = isPiece ? curQty : (curQty / 100);
    const round1 = (v) => Math.round((Number(v) || 0) * 10) / 10;
    const per100 = ex.per100 ? {
      kcal: round1(ex.per100.kcal),
      p: round1(ex.per100.p),
      f: round1(ex.per100.f),
      c: round1(ex.per100.c),
    } : {
      kcal: div > 0 ? Math.round((Number(ex.kcal) || 0) / div) : 0,
      p: div > 0 ? round1((Number(ex.p) || 0) / div) : 0,
      f: div > 0 ? round1((Number(ex.f) || 0) / div) : 0,
      c: div > 0 ? round1((Number(ex.c) || 0) / div) : 0,
    };

    document.getElementById('modal-hero').classList.add('hidden');
    document.getElementById('modal-header-std').classList.remove('hidden');
    document.getElementById('modal-emoji').textContent = ex.emoji || '🍽️';
    document.getElementById('modal-title').textContent = 'Редактировать запись';
    document.getElementById('modal-subtitle').textContent = `В дневнике: ${ex.name} (${curQty} ${unit})`;

    const perLabel = isPiece ? '1 шт' : '100г';
    const stepBtns = isPiece
      ? [
          { d: -1, lbl: '-1 шт' },
          { d: 1, lbl: '+1 шт' },
          { d: 2, lbl: '+2 шт' },
        ]
      : [
          { d: -10, lbl: '-10 г' },
          { d: 10, lbl: '+10 г' },
          { d: 20, lbl: '+20 г' },
        ];

    const resolvedEditIdx = isYmdString(dayIdx)
      ? findPlanDayIndexByYmd(state.plan, dayIdx)
      : (Number.isInteger(dayIdx) ? dayIdx : -1);
    const planDayMeals = (resolvedEditIdx >= 0 ? state.plan?.days?.[resolvedEditIdx]?.meals : null)
      || state.plan?.days?.[0]?.meals
      || { breakfast: {}, lunch: {}, dinner: {} };
    const dayMealsForEdit = { ...planDayMeals };
    const curExMeal = ex.mealKey || 'extra';
    if (curExMeal !== 'extra' && !dayMealsForEdit[curExMeal]) {
      dayMealsForEdit[curExMeal] = {};
    }

    document.getElementById('modal-body').innerHTML = `
      <div class="stat-field" style="margin-bottom:10px;">
        <label for="ex-edit-meal">Приём пищи</label>
        <select id="ex-edit-meal" class="select-field" style="min-height:40px;">
          <option value="extra" ${curExMeal === 'extra' ? 'selected' : ''}>Внепланово (общий добор)</option>
          ${Object.entries(dayMealsForEdit).map(([mk, e]) => `
            <option value="${mk}" ${curExMeal === mk ? 'selected' : ''}>${escapeHtml(e?.extraMealLabel || window.RationEngine.getMealLabel(mk))}</option>
          `).join('')}
        </select>
      </div>
      <div class="stat-field" style="margin-bottom:10px;">
        <label for="ex-edit-name">Название</label>
        <input id="ex-edit-name" type="text" enterkeyhint="next" value="${escapeHtml(ex.name || '')}" />
      </div>
      <div class="stat-field" style="margin-bottom:8px;">
        <label for="ex-edit-qty">Количество (${escapeHtml(unit)})</label>
        <div style="display:flex; align-items:center; gap:6px;">
          <input id="ex-edit-qty" class="tabular" type="number" inputmode="decimal" enterkeyhint="next" min="1" max="3000" value="${curQty}" style="flex:1;" />
          ${stepBtns.map(b => `<button type="button" class="suggest-chip" data-ex-qty-delta="${b.d}" style="margin:0;">${b.lbl}</button>`).join('')}
        </div>
      </div>
      <div style="font-size:12px; font-weight:600; color:var(--ink-muted); margin:12px 0 6px;">КБЖУ на ${perLabel}</div>
      <div class="grid-2" style="margin-bottom:10px;">
        <div class="stat-field">
          <label for="ex-edit-kcal100">Ккал / ${perLabel}</label>
          <input id="ex-edit-kcal100" class="tabular" type="number" inputmode="decimal" enterkeyhint="next" min="0" max="950" value="${Math.round(per100.kcal)}" />
        </div>
        <div class="stat-field">
          <label for="ex-edit-p100">Белки / ${perLabel}</label>
          <input id="ex-edit-p100" class="tabular" type="number" inputmode="decimal" enterkeyhint="next" min="0" max="100" step="0.5" value="${per100.p}" />
        </div>
      </div>
      <div class="grid-2" style="margin-bottom:12px;">
        <div class="stat-field">
          <label for="ex-edit-f100">Жиры / ${perLabel}</label>
          <input id="ex-edit-f100" class="tabular" type="number" inputmode="decimal" enterkeyhint="next" min="0" max="100" step="0.5" value="${per100.f}" />
        </div>
        <div class="stat-field">
          <label for="ex-edit-c100">Углеводы / ${perLabel}</label>
          <input id="ex-edit-c100" class="tabular" type="number" inputmode="decimal" enterkeyhint="done" min="0" max="100" step="0.5" value="${per100.c}" />
        </div>
      </div>
      <div id="ex-edit-preview" class="cf-live-preview tabular"></div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        <button type="button" id="btn-save-ex-edit" class="btn-primary">Сохранить изменения</button>
        <button type="button" id="btn-del-ex-edit" class="btn-secondary" style="justify-content:center; color:#c0392b; gap:6px;">${window.Visuals.icon('trash', 14)} Удалить из дневника</button>
      </div>
    `;

    const fieldIds = ['ex-edit-name', 'ex-edit-qty', 'ex-edit-kcal100', 'ex-edit-p100', 'ex-edit-f100', 'ex-edit-c100'];
    const readValues = () => {
      const name = (document.getElementById('ex-edit-name')?.value || '').trim() || ex.name;
      const qty = Math.max(1, Number(document.getElementById('ex-edit-qty')?.value) || 1);
      const p100 = Math.max(0, Number(document.getElementById('ex-edit-p100')?.value) || 0);
      const f100 = Math.max(0, Number(document.getElementById('ex-edit-f100')?.value) || 0);
      const c100 = Math.max(0, Number(document.getElementById('ex-edit-c100')?.value) || 0);
      const rawK = Number(document.getElementById('ex-edit-kcal100')?.value);
      const k100 = rawK >= 0 && document.getElementById('ex-edit-kcal100')?.value !== '' ? rawK : Math.round(p100 * 4 + f100 * 9 + c100 * 4);
      const mult = isPiece ? qty : (qty / 100);
      return {
        name, qty,
        per100: { kcal: k100, p: p100, f: f100, c: c100 },
        kcal: Math.round(k100 * mult),
        p: Math.round(p100 * mult),
        f: Math.round(f100 * mult),
        c: Math.round(c100 * mult),
      };
    };

    const updatePreview = () => {
      const prevEl = document.getElementById('ex-edit-preview');
      if (!prevEl) return;
      const v = readValues();
      const hasWarn = !isPiece && (v.per100.p > 100 || v.per100.f > 100 || v.per100.c > 100 || (v.per100.p + v.per100.f + v.per100.c) > 105 || v.per100.kcal > 950);
      prevEl.classList.toggle('is-warn', hasWarn);
      prevEl.innerHTML = `
        <div>Итого в дневнике за <strong>${v.qty} ${escapeHtml(unit)}</strong>: <strong>${v.kcal} ккал</strong> · Б ${v.p} / Ж ${v.f} / У ${v.c}</div>
        ${hasWarn ? `<div style="color:var(--accent); font-weight:700; margin-top:3px;">⚠️ Проверь КБЖУ на 100 г - похоже на опечатку</div>` : ''}
      `;
    };

    updatePreview();

    fieldIds.forEach((fid, idx) => {
      const inp = document.getElementById(fid);
      if (!inp) return;
      inp.addEventListener('input', updatePreview);
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const nextInp = fieldIds[idx + 1] ? document.getElementById(fieldIds[idx + 1]) : null;
          if (nextInp) nextInp.focus();
          else inp.blur();
        }
      });
    });

    document.querySelectorAll('[data-ex-qty-delta]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qtyInp = document.getElementById('ex-edit-qty');
        if (!qtyInp) return;
        const delta = Number(btn.dataset.exQtyDelta) || 0;
        const nextVal = Math.max(1, (Number(qtyInp.value) || curQty) + delta);
        qtyInp.value = String(nextVal);
        updatePreview();
        haptic('light');
      });
    });

    document.getElementById('btn-save-ex-edit')?.addEventListener('click', () => {
      const v = readValues();
      ex.mealKey = document.getElementById('ex-edit-meal')?.value || 'extra';
      ex.name = v.name;
      ex.qty = v.qty;
      ex.kcal = v.kcal;
      ex.p = v.p;
      ex.f = v.f;
      ex.c = v.c;
      ex.per100 = v.per100;
      closeRecipeModal();
      render();
      showToast(`Обновили: ${ex.name} (${ex.qty} ${unit})`);
    });

    document.getElementById('btn-del-ex-edit')?.addEventListener('click', () => {
      if (state.dayExtras && Array.isArray(state.dayExtras[dKey])) {
        state.dayExtras[dKey] = state.dayExtras[dKey].filter(x => x.uid !== uid);
      }
      closeRecipeModal();
      render();
      showToast('Продукт удалён из дневника.');
    });

    openRecipeModalShell();
    syncModalKeyboardViewport();
  }

  function openEditPriceModal(itemId, boughtQty, curPrice, buyLabel) {
    const db = window.INGREDIENTS_DB[itemId] || { name: buyLabel ? 'Свой продукт' : itemId, unit: 'г', pricePerUnit: null };
    const cid = state.profile.country || 'ru';
    const cMeta = window.RationEngine.getCountryMeta(cid);
    const hasCustom = Boolean(state.profile.priceOverrides?.[cid]?.[itemId]);

    document.getElementById('modal-hero').classList.add('hidden');
    document.getElementById('modal-header-std').classList.remove('hidden');
    document.getElementById('modal-emoji').textContent = '🧾';
    document.getElementById('modal-title').textContent = db.name;
    document.getElementById('modal-subtitle').textContent = `Своя цена из чека (${buyLabel || window.RationEngine.formatQty(boughtQty, db.unit)})`;

    document.getElementById('modal-body').innerHTML = `
      <div style="font-size:13px; color:var(--ink-muted); margin-bottom:12px;">
        Укажи реальную цену за <strong>${escapeHtml(buyLabel || window.RationEngine.formatQty(boughtQty, db.unit))}</strong> в твоём магазине - запомним её и пересчитаем чек.
      </div>
      <div class="stat-field" style="margin-bottom:14px;">
        <label for="custom-price-inp">Цена (${cMeta.currency})</label>
        <input id="custom-price-inp" class="tabular" type="number" step="${cMeta.priceScale < 0.1 ? '0.1' : '1'}" min="0.1" value="${curPrice}" />
      </div>
      <button type="button" id="btn-save-custom-price" class="btn-primary">💾 Сохранить свою цену</button>
      ${hasCustom ? `<button type="button" id="btn-reset-custom-price" class="btn-secondary" style="width:100%; justify-content:center; margin-top:8px;">↺ Вернуть авто-цену</button>` : ''}
    `;

    document.getElementById('btn-save-custom-price')?.addEventListener('click', () => {
      const val = Number(document.getElementById('custom-price-inp')?.value);
      if (!val || val <= 0 || !boughtQty) {
        showToast('Введи корректную цену больше 0.');
        return;
      }
      const perUnitOr100 = db.pricePerUnit != null ? (val / boughtQty) : (val / (boughtQty / 100));
      const cleanUnitPrice = Number(perUnitOr100.toFixed(4));
      if (!state.profile.priceOverrides) state.profile.priceOverrides = {};
      if (!state.profile.priceOverrides[cid]) state.profile.priceOverrides[cid] = {};
      state.profile.priceOverrides[cid][itemId] = cleanUnitPrice;
      if (window.RationEngine?.reportCrowdPrice && window.INGREDIENTS_DB[itemId]) {
        window.RationEngine.reportCrowdPrice({
          uid: getAnalyticsUid(),
          country: cid,
          storeId: state.profile.storeId,
          ingredientId: itemId,
          price: cleanUnitPrice,
        });
      }
      closeRecipeModal();
      render();
      showToast(`Своя цена для «${db.name}» сохранена!`);
    });

    document.getElementById('btn-reset-custom-price')?.addEventListener('click', () => {
      if (state.profile.priceOverrides?.[cid]) {
        delete state.profile.priceOverrides[cid][itemId];
      }
      closeRecipeModal();
      render();
      showToast('Вернули автоматическую цену.');
    });

    openRecipeModalShell();
    syncTgBackButton();
    setTimeout(() => document.getElementById('custom-price-inp')?.focus(), 80);
  }

  function openWeightModal() {
    const wHist = Array.isArray(state.weightHistory) ? state.weightHistory : [];
    const curW = wHist.length > 0 ? Number(wHist[wHist.length - 1].kg) : (Number(state.profile.weight) || 70);
    const firstW = wHist.length > 0 ? Number(wHist[0].kg) : null;
    const diffW = (firstW != null && wHist.length > 1) ? Number((curW - firstW).toFixed(1)) : null;
    const minW = wHist.length > 0 ? Math.min(...wHist.map(e => Number(e.kg))) : curW;
    const maxW = wHist.length > 0 ? Math.max(...wHist.map(e => Number(e.kg))) : curW;

    document.getElementById('modal-hero').classList.add('hidden');
    document.getElementById('modal-header-std').classList.remove('hidden');
    document.getElementById('modal-emoji').textContent = '⚖️';
    document.getElementById('modal-title').textContent = 'Динамика веса';
    document.getElementById('modal-subtitle').textContent = 'Фиксируй замеры - график строится автоматически';

    const renderWeightChart = () => {
      const pts = wHist.slice(-24);
      if (pts.length === 0) {
        return `
          <div class="weight-chart-empty">
            <div style="font-size:26px; margin-bottom:4px;">📈</div>
            <div style="font-weight:700; font-size:13.5px; color:var(--ink);">Пока нет замеров</div>
            <div style="font-size:12px; color:var(--ink-muted); margin-top:2px;">Сохрани первый вес ниже - здесь появится график прогресса.</div>
          </div>
        `;
      }
      const W = 320;
      const H = 152;
      const padL = 36;
      const padR = 14;
      const padT = 18;
      const padB = 26;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      const vals = pts.map(p => Number(p.kg));
      const rawMin = Math.min(...vals);
      const rawMax = Math.max(...vals);
      const span = Math.max(1.2, rawMax - rawMin);
      const yMin = Number((rawMin - span * 0.22).toFixed(1));
      const yMax = Number((rawMax + span * 0.22).toFixed(1));
      const yMid = Number(((yMin + yMax) / 2).toFixed(1));

      const xFor = i => pts.length === 1 ? padL + plotW / 2 : padL + (i / (pts.length - 1)) * plotW;
      const yFor = v => padT + plotH - ((v - yMin) / Math.max(0.1, yMax - yMin)) * plotH;

      const coords = pts.map((p, i) => ({ x: xFor(i), y: yFor(Number(p.kg)), kg: Number(p.kg), date: p.date }));
      const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
      const areaPath = coords.length > 1
        ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`
        : '';

      const lastPt = coords[coords.length - 1];
      const firstDate = pts[0].date;
      const midDate = pts.length >= 3 ? pts[Math.floor((pts.length - 1) / 2)].date : '';
      const lastDate = pts[pts.length - 1].date;

      return `
        <div class="weight-chart-card">
          <div class="weight-kpi-row tabular">
            <div class="weight-kpi-item">
              <span class="weight-kpi-lbl">Сейчас</span>
              <strong class="weight-kpi-val">${curW} кг</strong>
            </div>
            <div class="weight-kpi-item">
              <span class="weight-kpi-lbl">Изменение</span>
              <strong class="weight-kpi-val" style="color:${diffW == null || diffW === 0 ? 'var(--ink)' : (diffW < 0 ? 'var(--brand)' : 'var(--accent)')};">
                ${diffW == null ? '-' : (diffW > 0 ? `+${diffW} кг` : `${diffW} кг`)}
              </strong>
            </div>
            <div class="weight-kpi-item">
              <span class="weight-kpi-lbl">Мин / Макс</span>
              <strong class="weight-kpi-val">${minW}-${maxW}</strong>
            </div>
          </div>

          <svg class="weight-chart-svg" viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="xMidYMid meet" aria-label="График изменения веса">
            <defs>
              <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="var(--brand)" stop-opacity="0.28" />
                <stop offset="100%" stop-color="var(--brand)" stop-opacity="0.01" />
              </linearGradient>
            </defs>
            ${[yMax, yMid, yMin].map(v => {
              const yy = yFor(v).toFixed(1);
              return `
                <line x1="${padL}" y1="${yy}" x2="${W - padR}" y2="${yy}" stroke="var(--border)" stroke-dasharray="3 3" stroke-width="1" />
                <text x="${padL - 6}" y="${Number(yy) + 3.5}" text-anchor="end" class="weight-axis-lbl">${v.toFixed(1)}</text>
              `;
            }).join('')}

            ${areaPath ? `<path d="${areaPath}" fill="url(#weightAreaGrad)" />` : ''}
            ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="var(--brand)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />` : ''}

            ${coords.map((c, i) => {
              const isLast = i === coords.length - 1;
              return isLast
                ? `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="6" fill="var(--brand)" fill-opacity="0.2" />
                   <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="3.6" fill="var(--brand)" stroke="var(--surface)" stroke-width="1.6" />`
                : `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="2.6" fill="var(--surface)" stroke="var(--brand)" stroke-width="1.8" />`;
            }).join('')}

            <text x="${Math.min(W - padR - 4, Math.max(padL + 16, lastPt.x)).toFixed(1)}" y="${Math.max(11, lastPt.y - 9).toFixed(1)}" text-anchor="middle" class="weight-point-lbl">${lastPt.kg}</text>

            <text x="${padL}" y="${H - 6}" text-anchor="start" class="weight-axis-lbl">${escapeHtml(firstDate)}</text>
            ${midDate ? `<text x="${(padL + plotW / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" class="weight-axis-lbl">${escapeHtml(midDate)}</text>` : ''}
            ${pts.length > 1 ? `<text x="${W - padR}" y="${H - 6}" text-anchor="end" class="weight-axis-lbl">${escapeHtml(lastDate)}</text>` : ''}
          </svg>
          ${pts.length === 1 ? `<div style="font-size:11.5px; color:var(--ink-muted); text-align:center; margin-top:2px;">Добавь ещё замер в другой день - появится линия тренда.</div>` : ''}
        </div>
      `;
    };

    const recentHtml = wHist.slice(-6).reverse().map((e, revIdx) => {
      const origIdx = wHist.length - 1 - revIdx;
      return `
        <div class="weight-hist-row tabular">
          <span style="color:var(--ink-muted);">${escapeHtml(e.date)}</span>
          <div style="display:flex; align-items:center; gap:8px;">
            <strong>${e.kg} кг</strong>
            <button type="button" class="weight-del-btn" data-del-weight="${origIdx}" aria-label="Удалить замер" title="Удалить">${window.Visuals.icon('x', 13)}</button>
          </div>
        </div>
      `;
    }).join('');

    document.getElementById('modal-body').innerHTML = `
      ${renderWeightChart()}
      <div class="stat-field" style="margin-top:12px; margin-bottom:10px;">
        <label for="weight-log-inp">Новый замер (кг)</label>
        <input id="weight-log-inp" class="tabular" type="text" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" value="${curW}" />
      </div>
      <button type="button" id="btn-save-weight-log" class="btn-primary">💾 Сохранить вес</button>
      ${recentHtml ? `<div style="margin-top:14px;"><div style="font-size:11.5px; font-weight:800; color:var(--ink-muted); margin-bottom:4px;">ПОСЛЕДНИЕ ЗАМЕРЫ</div>${recentHtml}</div>` : ''}
    `;

    document.getElementById('btn-save-weight-log')?.addEventListener('click', () => {
      const rawW = String(document.getElementById('weight-log-inp')?.value || '').replace(',', '.').trim();
      const kg = Number(Number(rawW).toFixed(1));
      if (!kg || kg < 30 || kg > 250) {
        showToast('Введи корректный вес (от 30 до 250 кг).');
        return;
      }
      if (!Array.isArray(state.weightHistory)) state.weightHistory = [];
      const today = new Date().toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
      const last = state.weightHistory[state.weightHistory.length - 1];
      if (last && last.date === today) last.kg = kg;
      else state.weightHistory.push({ date: today, kg });
      state.profile.weight = kg;
      closeRecipeModal();
      render();
      showToast(`Вес ${kg} кг записан!`);
    });

    document.querySelectorAll('[data-del-weight]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.delWeight);
        if (!Array.isArray(state.weightHistory) || idx < 0 || idx >= state.weightHistory.length) return;
        state.weightHistory.splice(idx, 1);
        if (state.weightHistory.length > 0) {
          state.profile.weight = Number(state.weightHistory[state.weightHistory.length - 1].kg);
        }
        openWeightModal();
        render();
      });
    });

    openRecipeModalShell();
    syncTgBackButton();
    setTimeout(() => document.getElementById('weight-log-inp')?.focus(), 80);
  }

  const MEAL_REGIME_PRESETS = [
    {
      id: '3_base',
      title: '3 приёма',
      sub: 'Завтрак · Обед · Ужин',
      meals: { breakfast: true, second_breakfast: false, lunch: true, lunch_2: false, snack: false, afternoon_snack: false, dinner: true },
    },
    {
      id: '4_snack',
      title: '4 · Перекус',
      sub: 'Завтрак · Обед · Перекус · Ужин',
      meals: { breakfast: true, second_breakfast: false, lunch: true, lunch_2: false, snack: true, afternoon_snack: false, dinner: true },
    },
    {
      id: '4_double_lunch',
      title: '4 · 2 обеда',
      sub: 'Завтрак · Обед · 2-й обед · Ужин',
      meals: { breakfast: true, second_breakfast: false, lunch: true, lunch_2: true, snack: false, afternoon_snack: false, dinner: true },
    },
    {
      id: '5_full',
      title: '5 приёмов',
      sub: 'Завтр. · 2-й · Обед · Полдник · Ужин',
      meals: { breakfast: true, second_breakfast: true, lunch: true, lunch_2: false, snack: false, afternoon_snack: true, dinner: true },
    },
  ];

  function getActiveMealRegimeId(myMeals) {
    const cur = myMeals || {};
    for (const pr of MEAL_REGIME_PRESETS) {
      const match = Object.keys(pr.meals).every(k => Boolean(cur[k]) === Boolean(pr.meals[k]));
      if (match) return pr.id;
    }
    return '';
  }

  function applyMealRegimePreset(profile, presetId) {
    const pr = MEAL_REGIME_PRESETS.find(x => x.id === presetId);
    if (!pr) return;
    profile.myMeals = { ...pr.meals };
  }

  function openSwapMealPickerModal(dayIdx, mealKey) {
    const day = state.plan?.days?.[dayIdx];
    const prevSlot = day?.meals?.[mealKey];
    if (!day || !prevSlot) return;

    const mealLabel = window.RationEngine.getMealLabel(mealKey);
    const poolKey = window.RationEngine.getSlotPoolKey(mealKey);
    const currentId = prevSlot.recipeId;
    const customList = Array.isArray(state.customRecipes) ? state.customRecipes : [];
    const currentRecipe = window.RationEngine.findRecipe(currentId, customList);
    const planDaysCount = (state.plan?.days || []).filter(d => Boolean(d?.meals?.[mealKey])).length;
    const swipes = state.profile?.swipes || {};
    const calScale = Number(prevSlot.calScale || state.plan?.calScale || 1) || 1;

    const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').trim();
    const dbRecipes = Array.isArray(window.RECIPES_DB) ? window.RECIPES_DB : [];
    const slotRecipes = dbRecipes.filter(r => r.meal === poolKey);
    const allRecipes = [...customList, ...dbRecipes];

    const sortList = (arr) => [...arr].sort((a, b) => {
      const aLike = swipes[a.id] === 'like' ? 1 : 0;
      const bLike = swipes[b.id] === 'like' ? 1 : 0;
      if (aLike !== bLike) return bLike - aLike;
      return String(a.name || '').localeCompare(String(b.name || ''), 'ru');
    });

    let activeScope = 'slot'; // 'slot' | 'all' | 'custom'
    let query = '';
    let applyAllDays = false;
    let adjustMacros = false;

    document.getElementById('modal-hero').classList.add('hidden');
    document.getElementById('modal-header-std').classList.remove('hidden');
    document.getElementById('modal-emoji').textContent = '🔄';
    document.getElementById('modal-title').textContent = `Заменить ${mealLabel.toLowerCase()}`;
    document.getElementById('modal-subtitle').textContent = day.dayName;

    const applyPickedRecipe = (recipe) => {
      if (!recipe) return;
      const res = window.RationEngine.replaceMealRecipe(
        state.plan,
        dayIdx,
        mealKey,
        recipe.id,
        state.profile,
        { adjustMacros, applyAllDays, customRecipes: customList }
      );
      haptic('light');
      closeRecipeModal();
      render();
      const scopeTxt = applyAllDays && res.changedDays > 1
        ? `на все дни плана (${res.changedDays} дн.)`
        : `в ${day.dayShort}`;
      const macroTxt = adjustMacros ? 'порции подогнаны под КБЖУ' : 'остальные приёмы не тронуты';
      showToast(`✅ «${recipe.name}» — ${scopeTxt} (${macroTxt}).`);
    };

    document.getElementById('modal-body').innerHTML = `
      <div class="swap-picker-opts">
        <label class="swap-picker-check">
          <input type="checkbox" id="swap-all-days" />
          <span><strong>На все дни плана</strong>${planDaysCount > 1 ? ` <span class="swap-picker-muted">(${planDaysCount} дн.)</span>` : ''}</span>
        </label>
        <label class="swap-picker-check">
          <input type="checkbox" id="swap-adjust-macros" />
          <span><strong>Подстроить КБЖУ дня</strong></span>
        </label>
      </div>

      <div class="swap-picker-search-row">
        <input type="search" id="swap-picker-search" class="text-input swap-picker-search" placeholder="Поиск блюда..." autocomplete="off" />
        <button type="button" id="swap-picker-random" class="btn-secondary swap-picker-random-btn" title="Подобрать случайную замену">🎲</button>
      </div>

      <div class="swap-picker-tabs" id="swap-picker-tabs">
        <button type="button" class="swap-picker-tab active" data-swap-scope="slot">${escapeHtml(mealLabel)} (${slotRecipes.length})</button>
        <button type="button" class="swap-picker-tab" data-swap-scope="all">Все (${allRecipes.length})</button>
        ${customList.length > 0 ? `<button type="button" class="swap-picker-tab" data-swap-scope="custom">Мои (${customList.length})</button>` : ''}
      </div>

      <div id="swap-picker-list" class="swap-picker-list"></div>
    `;

    const listEl = document.getElementById('swap-picker-list');
    const searchEl = document.getElementById('swap-picker-search');
    const allDaysEl = document.getElementById('swap-all-days');
    const adjustMacrosEl = document.getElementById('swap-adjust-macros');

    const renderList = () => {
      const q = norm(query);
      let source;
      if (q) {
        source = allRecipes.filter(r => norm(r.name).includes(q));
      } else if (activeScope === 'custom') {
        source = customList;
      } else if (activeScope === 'all') {
        source = allRecipes;
      } else {
        source = slotRecipes;
      }
      const sorted = sortList(source);

      if (sorted.length === 0) {
        listEl.innerHTML = `<div class="swap-picker-empty">Ничего не нашлось по запросу «${escapeHtml(query)}»</div>`;
        return;
      }

      listEl.innerHTML = sorted.map(r => {
        const isCurrent = r.id === currentId;
        const isLiked = swipes[r.id] === 'like';
        const isCustom = Boolean(r.isCustom) || customList.some(c => c.id === r.id);
        const kcal = Math.round((r.kcal || 0) * (isCustom ? 1 : calScale));
        const p = Math.round((r.p || 0) * (isCustom ? 1 : calScale));
        const f = Math.round((r.f || 0) * (isCustom ? 1 : calScale));
        const c = Math.round((r.c || 0) * (isCustom ? 1 : calScale));
        return `
          <button type="button" class="swap-picker-card ${isCurrent ? 'is-current' : ''}" data-pick-recipe="${escapeHtml(r.id)}">
            <div class="swap-picker-photo-wrap">
              <img class="swap-picker-photo" src="${escapeHtml(window.Visuals.getRecipePhoto(r))}" alt="" loading="lazy" />
              ${isCurrent ? '<span class="swap-picker-badge">Сейчас</span>' : ''}
              ${isLiked ? '<span class="swap-picker-like" title="Любимое">❤️</span>' : ''}
              <span class="swap-picker-kcal tabular">${kcal} ккал</span>
            </div>
            <div class="swap-picker-card-body">
              <div class="swap-picker-card-title">${escapeHtml(r.name)}</div>
              <div class="swap-picker-card-meta tabular">Б ${p} · Ж ${f} · У ${c}</div>
            </div>
          </button>
        `;
      }).join('');
    };

    allDaysEl?.addEventListener('change', () => { applyAllDays = Boolean(allDaysEl.checked); });
    adjustMacrosEl?.addEventListener('change', () => { adjustMacros = Boolean(adjustMacrosEl.checked); });
    searchEl?.addEventListener('input', () => {
      query = searchEl.value || '';
      renderList();
    });

    document.querySelectorAll('#swap-picker-tabs [data-swap-scope]').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        activeScope = tabBtn.dataset.swapScope || 'slot';
        document.querySelectorAll('#swap-picker-tabs [data-swap-scope]').forEach(b => b.classList.toggle('active', b === tabBtn));
        renderList();
      });
    });

    document.getElementById('swap-picker-random')?.addEventListener('click', () => {
      const cand = window.RationEngine.getCandidatePool(poolKey, state.profile).filter(r => r.id !== currentId);
      const pool = cand.length > 0 ? cand : slotRecipes.filter(r => r.id !== currentId);
      if (pool.length === 0) {
        showToast('Нет других подходящих блюд для случайной замены.');
        return;
      }
      const picked = pool[Math.floor(Math.random() * pool.length)];
      applyPickedRecipe(picked);
    });

    listEl?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-recipe]');
      if (!btn) return;
      const rId = btn.dataset.pickRecipe;
      const picked = window.RationEngine.findRecipe(rId, customList);
      applyPickedRecipe(picked);
    });

    renderList();
    openRecipeModalShell();
  }

  function openAddMealSlotModal(dayIdx) {
    const day = state.plan?.days?.[dayIdx];
    if (!day) return;
    document.getElementById('modal-hero').classList.add('hidden');
    document.getElementById('modal-header-std').classList.remove('hidden');
    document.getElementById('modal-emoji').textContent = '🍽️';
    document.getElementById('modal-title').textContent = 'Добавить приём пищи';
    document.getElementById('modal-subtitle').textContent = `${day.dayName} - добавится поверх текущего меню и в корзину`;

    document.getElementById('modal-body').innerHTML = `
      <div class="settings-action-list">
        <button type="button" class="settings-action-card" data-add-slot-type="snack">
          <div>
            <div class="settings-action-title">🍎 Перекус / Полдник</div>
            <div class="settings-action-sub">Подберём лёгкое блюдо (творог, йогурт, тост, салат) без повторов</div>
          </div>
          <span style="font-size:18px; color:var(--ink-muted);">›</span>
        </button>

        <button type="button" class="settings-action-card" data-add-slot-type="lunch">
          <div>
            <div class="settings-action-title">🍲 Ещё одно основное блюдо</div>
            <div class="settings-action-sub">Полноценная сытная тарелка (второй обед / доп. ужин) - удобно для масснабора</div>
          </div>
          <span style="font-size:18px; color:var(--ink-muted);">›</span>
        </button>

        <button type="button" class="settings-action-card" id="btn-add-slot-custom">
          <div>
            <div class="settings-action-title">🍳 Из «Моих рецептов»</div>
            <div class="settings-action-sub">Выбрать своё сохранённое блюдо и поставить как доп. приём</div>
          </div>
          <span style="font-size:18px; color:var(--ink-muted);">›</span>
        </button>
      </div>
    `;

    document.querySelectorAll('[data-add-slot-type]').forEach(btn => {
      btn.addEventListener('click', () => {
        const slotType = btn.dataset.addSlotType;
        const res = window.RationEngine.addMealSlotToDay(state.plan, dayIdx, slotType, state.profile, state.customRecipes);
        closeRecipeModal();
        render();
        if (res.addedRecipe) {
          showToast(`➕ Добавили «${res.addedRecipe.name}» в ${day.dayShort} - КБЖУ и корзина обновлены`);
        } else {
          showToast('Не удалось подобрать новое блюдо под текущие фильтры');
        }
      });
    });

    document.getElementById('btn-add-slot-custom')?.addEventListener('click', () => {
      openMyRecipesBookModal({ defaultDay: dayIdx, defaultMeal: '__extra__' });
    });

    openRecipeModalShell();
  }

  function putRecipeIntoPlanSlot(dayIdx, mealChoice, recipeId) {
    const day = state.plan?.days?.[dayIdx];
    if (!day) return false;
    if (!day.meals) day.meals = {};
    if (mealChoice === '__extra__') {
      let n = 1;
      let slotKey = 'extra_1';
      while (day.meals[slotKey]) { n++; slotKey = `extra_${n}`; }
      day.meals[slotKey] = {
        recipeId,
        portionFactor: window.RationEngine.getPortionFactor('dinner', state.profile),
        calScale: 1,
        isExtraMeal: true,
        isBatchRepeat: false,
        isBatchCookDay: false,
        isSoupPotCookDay: false,
        isSoupPotRepeat: false,
      };
      return true;
    }
    const prevEntry = day.meals[mealChoice] || {
      portionFactor: window.RationEngine.getPortionFactor(mealChoice, state.profile),
      calScale: state.plan.calScale || 1,
    };
    day.meals[mealChoice] = {
      ...prevEntry,
      recipeId,
      isBatchRepeat: false,
      isBatchCookDay: false,
      isSoupPotCookDay: false,
      isSoupPotRepeat: false,
    };
    return true;
  }

  function openFoodCalendarModal() {
    syncActivePlanToFoodHistory();
    const now = new Date();
    const pad2 = n => String(n).padStart(2, '0');
    const todayYmd = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;

    const mIdx = Number(state.activeDiaryMember) || 0;
    const getHist = (ymd) => {
      const k = mIdx > 0 ? `${ymd}_m${mIdx}` : ymd;
      return state.foodHistory?.[k] || null;
    };

    let selectedYmd = getActiveDiaryYmd(state.plan) || todayYmd;
    const initParts = selectedYmd.split('-').map(Number);
    let viewYear = initParts[0] || now.getFullYear();
    let viewMonth = (initParts[1] || (now.getMonth() + 1)) - 1; // 0..11

    const MONTH_NAMES = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
    const MONTH_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

    const renderCalendar = () => {
      document.getElementById('modal-hero').classList.add('hidden');
      document.getElementById('modal-header-std').classList.remove('hidden');
      document.getElementById('modal-emoji').textContent = '📅';
      document.getElementById('modal-title').textContent = 'Календарь питания';
      document.getElementById('modal-subtitle').textContent = 'История съеденных блюд и КБЖУ по дням';

      const firstDay = new Date(viewYear, viewMonth, 1);
      const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0..Sun=6
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

      let loggedDaysInMonth = 0;
      let sumKcalInMonth = 0;
      const cellsHtml = [];

      for (let i = 0; i < startOffset; i++) {
        cellsHtml.push('<div class="food-cal-cell is-empty"></div>');
      }
      for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
        const ymd = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(dayNum)}`;
        const h = getHist(ymd);
        const hasData = Boolean(h && ((h.items && h.items.length > 0) || h.kcal > 0));
        if (hasData) {
          loggedDaysInMonth++;
          sumKcalInMonth += Number(h.kcal) || 0;
        }
        const isOver = hasData && h.targetKcal > 0 && h.kcal > h.targetKcal * 1.1;
        const isToday = ymd === todayYmd;
        const isSelected = ymd === selectedYmd;
        cellsHtml.push(`
          <button type="button" class="food-cal-cell ${hasData ? 'has-data' : ''} ${isOver ? 'is-over' : ''} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}" data-cal-ymd="${ymd}">
            <span class="food-cal-day-num tabular">${dayNum}</span>
            ${hasData ? `<span class="food-cal-kcal tabular">${Math.round(h.kcal)}</span>` : '<span class="food-cal-kcal" style="opacity:0.25;">-</span>'}
          </button>
        `);
      }

      const avgKcal = loggedDaysInMonth > 0 ? Math.round(sumKcalInMonth / loggedDaysInMonth) : 0;
      const selHist = getHist(selectedYmd);
      const [sy, sm, sd] = selectedYmd.split('-').map(Number);
      const selDateHuman = `${sd} ${MONTH_GEN[(sm || 1) - 1] || ''} ${sy}`;

      let activePlanDayIdx = -1;
      if (state.plan && Array.isArray(state.plan.days)) {
        for (let i = 0; i < state.plan.days.length; i++) {
          if (getDayDateInfo(i, state.plan)?.ymd === selectedYmd) {
            activePlanDayIdx = i;
            break;
          }
        }
      }

      document.getElementById('modal-body').innerHTML = `
        <div class="food-cal-nav">
          <button type="button" id="btn-cal-prev" class="icon-btn" aria-label="Предыдущий месяц">‹</button>
          <div class="food-cal-month-title">${MONTH_NAMES[viewMonth]} ${viewYear}</div>
          <button type="button" id="btn-cal-next" class="icon-btn" aria-label="Следующий месяц">›</button>
        </div>

        <div class="callout good tabular" style="margin-bottom:10px; padding:8px 11px; font-size:12.5px; justify-content:space-between;">
          <span>Записей за месяц: <strong>${loggedDaysInMonth} дн.</strong></span>
          <span>${avgKcal > 0 ? `Среднее: <strong>${avgKcal} ккал/день</strong>` : 'Отмечай «Съел» в Дневнике'}</span>
        </div>

        <div class="food-cal-weekdays">
          <span>Пн</span><span>Вт</span><span>Ср</span><span>Чт</span><span>Пт</span><span>Сб</span><span>Вс</span>
        </div>
        <div class="food-cal-grid">${cellsHtml.join('')}</div>

        <div class="panel" style="margin:0; padding:12px;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
            <div style="font-weight:800; font-size:14.5px;">${selDateHuman}</div>
            <button type="button" id="btn-cal-open-day" class="link-btn" style="font-size:12.5px;">Открыть в дневнике ›</button>
          </div>
          ${selHist && ((selHist.items && selHist.items.length > 0) || selHist.water > 0) ? `
            <div class="tabular" style="font-size:13px; margin-bottom:10px;">
              <strong>${selHist.kcal}</strong>${selHist.targetKcal ? ` / ${selHist.targetKcal}` : ''} ккал · Б ${selHist.p} / Ж ${selHist.f} / У ${selHist.c}
              ${selHist.water > 0 ? ` · 💧 ${selHist.water} ст.` : ''}
            </div>
            <div style="display:flex; flex-direction:column; gap:6px;">
              ${(selHist.items || []).map(it => `
                <div style="padding:7px 9px; border-radius:9px; background:var(--surface-soft); border:1px solid var(--border);">
                  <div style="display:flex; justify-content:space-between; gap:8px; font-size:12px; color:var(--ink-muted); font-weight:700;">
                    <span>${escapeHtml(it.label)}</span>
                    <span class="tabular">${escapeHtml(it.qtyStr)}</span>
                  </div>
                  <div style="font-weight:700; font-size:13.5px; color:var(--ink); margin-top:2px;">${escapeHtml(it.name)}</div>
                  <div class="tabular" style="font-size:11.5px; color:var(--ink-muted); margin-top:2px;">${it.kcal} ккал · Б ${it.p} / Ж ${it.f} / У ${it.c}</div>
                </div>
              `).join('')}
            </div>
          ` : `
            <div style="font-size:13px; color:var(--ink-muted); line-height:1.45;">
              За этот день пока нет отмеченных блюд. Отметь «✓ Съел» или добавь продукт в Дневнике - и день сохранится в календаре.
            </div>
          `}
        </div>
      `;

      document.getElementById('btn-cal-prev')?.addEventListener('click', () => {
        viewMonth--;
        if (viewMonth < 0) { viewMonth = 11; viewYear--; }
        renderCalendar();
      });
      document.getElementById('btn-cal-next')?.addEventListener('click', () => {
        viewMonth++;
        if (viewMonth > 11) { viewMonth = 0; viewYear++; }
        renderCalendar();
      });
      document.querySelectorAll('[data-cal-ymd]').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedYmd = btn.dataset.calYmd;
          renderCalendar();
        });
      });
      document.getElementById('btn-cal-open-day')?.addEventListener('click', () => {
        state.activeDiaryDate = selectedYmd;
        if (activePlanDayIdx >= 0) {
          state.activeDay = activePlanDayIdx;
        }
        state.activeTab = 'diary';
        closeRecipeModal();
        render();
        requestAnimationFrame(() => scrollDayPillCenter(false));
      });
    };

    renderCalendar();
    openRecipeModalShell();
  }

  function openMyRecipesBookModal(opts = {}) {
    document.getElementById('modal-hero').classList.add('hidden');
    document.getElementById('modal-header-std').classList.remove('hidden');
    document.getElementById('modal-emoji').textContent = '📖';
    document.getElementById('modal-title').textContent = 'Книга моих рецептов';
    document.getElementById('modal-subtitle').textContent = 'Твои домашние блюда - ставь в план + корзину или в дневник';

    let targetDay = typeof opts.defaultDay === 'number' ? opts.defaultDay : (state.activeDay || 0);
    const targetDiaryRef = isYmdString(opts.targetDiaryYmd)
      ? opts.targetDiaryYmd
      : (state.activeTab === 'diary' ? getActiveDiaryYmd(state.plan) : targetDay);
    const planDays = state.plan?.days || [];
    const availMeals = Object.keys(planDays[targetDay]?.meals || { breakfast: true, lunch: true, dinner: true });
    let targetMeal = opts.defaultMeal || (availMeals.includes('lunch') ? 'lunch' : availMeals[0]);
    const targetDiaryMeal = opts.defaultDiaryMeal || 'extra';
    const diaryBtnLabel = targetDiaryMeal !== 'extra'
      ? `В ${window.RationEngine.getMealLabel(targetDiaryMeal)}`
      : 'В дневник';

    const renderBook = () => {
      const list = Array.isArray(state.customRecipes) ? state.customRecipes : [];
      document.getElementById('modal-body').innerHTML = `
        ${opts.returnToExtra ? `
          <button type="button" id="btn-book-back-to-extra" class="btn-secondary" style="width:100%; justify-content:center; min-height:38px; font-weight:600; margin-bottom:8px;">
            ← Назад к добавлению продукта
          </button>
        ` : ''}
        <button type="button" id="btn-book-new-recipe" class="btn-primary" style="width:100%; justify-content:center; min-height:44px; font-weight:600; gap:6px; margin-bottom:12px;">
          ${window.Visuals.icon('plus', 15)} Создать свой рецепт
        </button>

        ${list.length > 0 ? `
          <div style="background:var(--surface-soft); border:1px solid var(--border); border-radius:12px; padding:12px; margin-bottom:12px;">
            <div style="font-size:12px; font-weight:600; color:var(--ink-muted); margin-bottom:6px;">Куда поставить в план</div>
            <div class="grid-2" style="gap:8px;">
              <select id="book-plan-day" class="select-field" style="min-height:36px; padding:5px 9px; font-size:13px;">
                ${planDays.map((d, i) => `<option value="${i}" ${i === targetDay ? 'selected' : ''}>${d.dayName}</option>`).join('')}
              </select>
              <select id="book-plan-meal" class="select-field" style="min-height:36px; padding:5px 9px; font-size:13px;">
                ${availMeals.map(m => `<option value="${m}" ${m === targetMeal ? 'selected' : ''}>${window.RationEngine.MEAL_LABELS[m]}</option>`).join('')}
                <option value="__extra__" ${targetMeal === '__extra__' ? 'selected' : ''}>➕ Доп. приём (поверх меню)</option>
              </select>
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:10px;">
            ${list.map(r => {
              const ingPreview = (r.ingredients || []).map(ing => {
                const db = window.INGREDIENTS_DB[ing.id];
                const nm = db ? db.name : (ing.customName || ing.id);
                const u = db ? db.unit : (ing.customUnit || 'г');
                return `${nm} ${ing.qty} ${u}`;
              }).join(', ');
              return `
                <div class="panel" style="margin:0; padding:12px;">
                  <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px; margin-bottom:4px;">
                    <button type="button" data-book-edit="${escapeHtml(r.id)}" style="background:none; border:none; padding:0; text-align:left; cursor:pointer; flex:1; min-width:0; display:flex; align-items:flex-start; gap:10px;">
                      <img class="cr-list-thumb" src="${escapeHtml(window.Visuals.getRecipePhoto(r))}" alt="" loading="lazy" />
                      <div style="min-width:0; flex:1;">
                        <div style="font-weight:800; font-size:15px; color:var(--ink);">🍳 ${escapeHtml(r.name)}</div>
                        <div class="tabular" style="font-size:12.5px; font-weight:700; color:var(--brand); margin-top:3px;">
                          ${Math.round(r.kcal || 0)} ккал · Б ${Math.round(r.p || 0)} / Ж ${Math.round(r.f || 0)} / У ${Math.round(r.c || 0)}
                          ${r.eatenG ? `<span style="color:var(--ink-muted); font-weight:500;"> (порция ${r.eatenG} г)</span>` : ''}
                        </div>
                        ${ingPreview ? `<div style="font-size:12px; color:var(--ink-muted); line-height:1.4; margin-top:4px;">${escapeHtml(ingPreview)}</div>` : ''}
                      </div>
                    </button>
                    <div style="display:flex; gap:4px; flex-shrink:0;">
                      <button type="button" class="icon-btn" data-book-edit="${escapeHtml(r.id)}" title="Редактировать состав и граммовки" style="width:30px; height:30px; font-size:13px;">✎</button>
                      <button type="button" class="icon-btn" data-book-del="${escapeHtml(r.id)}" title="Удалить рецепт" style="width:30px; height:30px; font-size:13px;">🗑️</button>
                    </div>
                  </div>
                  <div style="display:grid; grid-template-columns:1.35fr 1fr; gap:6px; margin-top:9px;">
                    <button type="button" class="btn-primary" data-book-to-plan="${escapeHtml(r.id)}" style="min-height:38px; font-size:12.5px; padding:6px 10px; justify-content:center;">В план + корзину</button>
                    <button type="button" class="btn-secondary" data-book-to-diary="${escapeHtml(r.id)}" style="min-height:38px; font-size:12.5px; padding:6px 10px; justify-content:center;">${escapeHtml(diaryBtnLabel)}</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <div style="text-align:center; padding:22px 12px; color:var(--ink-muted); font-size:13.5px; line-height:1.5;">
            Здесь будет твоя личная книга рецептов 📖<br/>
            Нажми <strong>«➕ Создать свой рецепт»</strong> выше - собери блюдо из любых продуктов (включая сканер штрихкодов), и оно навсегда сохранится здесь!
          </div>
        `}
      `;

      document.getElementById('btn-book-back-to-extra')?.addEventListener('click', () => {
        if (opts.returnToExtra) {
          openExtraModal(opts.returnToExtra.dayIdx, { diaryMealKey: opts.returnToExtra.diaryMealKey });
        }
      });
      document.getElementById('btn-book-new-recipe')?.addEventListener('click', () => {
        openExtraModal(targetDay, { initialMode: 'recipe', targetMeal, recipeSubView: 'builder' });
      });
      document.getElementById('book-plan-day')?.addEventListener('change', e => {
        targetDay = Number(e.target.value) || 0;
      });
      document.getElementById('book-plan-meal')?.addEventListener('change', e => {
        targetMeal = e.target.value;
      });
      document.querySelectorAll('[data-book-to-plan]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rid = btn.dataset.bookToPlan;
          const rec = (state.customRecipes || []).find(x => x.id === rid);
          if (!rec || !state.plan?.days?.[targetDay]) return;
          putRecipeIntoPlanSlot(targetDay, targetMeal, rec.id);
          state.activeDay = targetDay;
          state.activeDiaryDate = getDayDateInfo(targetDay, state.plan).ymd;
          state.activeTab = 'menu';
          closeRecipeModal();
          render();
          showToast(`📅 «${rec.name}» добавлен в план (${state.plan.days[targetDay].dayShort}) и Корзину (${(rec.ingredients || []).length} прод.)!`);
        });
      });
      document.querySelectorAll('[data-book-to-diary]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rid = btn.dataset.bookToDiary;
          const rec = (state.customRecipes || []).find(x => x.id === rid);
          if (!rec) return;
          const eaten = rec.eatenG || 250;
          const p100 = rec.per100 || {
            kcal: Math.round((rec.kcal || 0) * 100 / eaten),
            p: Number(((rec.p || 0) * 100 / eaten).toFixed(1)),
            f: Number(((rec.f || 0) * 100 / eaten).toFixed(1)),
            c: Number(((rec.c || 0) * 100 / eaten).toFixed(1)),
          };
          closeRecipeModal();
          addExtraToDay(targetDiaryRef, {
            id: rec.id,
            name: rec.name,
            emoji: '🍳',
            unit: 'г',
            defaultQty: eaten,
            kcal: p100.kcal,
            p: p100.p,
            f: p100.f,
            c: p100.c,
          }, eaten, targetDiaryMeal);
        });
      });
      document.querySelectorAll('[data-book-edit]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rid = btn.dataset.bookEdit;
          openExtraModal(targetDay, { initialMode: 'recipe', targetMeal, editRecipeId: rid });
        });
      });
      document.querySelectorAll('[data-book-del]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rid = btn.dataset.bookDel;
          const rec = (state.customRecipes || []).find(x => x.id === rid);
          state.customRecipes = (state.customRecipes || []).filter(x => x.id !== rid);
          saveState();
          render();
          renderBook();
          if (rec) showToast(`Рецепт «${rec.name}» удалён из книги.`);
        });
      });
    };

    renderBook();
    openRecipeModalShell();
    syncTgBackButton();
  }

  function getCleanStopLabel(rawName) {
    let s = String(rawName || '').split(' (')[0].trim();
    s = s.replace(/\s+\d+(?:[.,]\d+)?%$/i, '').trim();
    s = s.replace(/\s+(?:конс\.|консервированный|консервированная|зам\.|замороженные|замороженная|свежие|свежий|свежая|свежемороженая|длиннозёрный|классический|натуральный|дижонская|цельнозерновой|цельнозерновые|тонкий|очищенные|колотый|сезонные)$/i, '').trim();
    if (/^чечевица\s+красная$/i.test(s)) s = 'Чечевица';
    return s || String(rawName || '').trim();
  }

  function pluralizeDishes(n) {
    const abs = Math.abs(n) % 100;
    const mod10 = abs % 10;
    if (abs > 10 && abs < 20) return 'блюд';
    if (mod10 === 1) return 'блюдо';
    if (mod10 >= 2 && mod10 <= 4) return 'блюда';
    return 'блюд';
  }

  function excludeIngredientEverywhere(rawName) {
    const stopLabel = getCleanStopLabel(rawName);
    if (!stopLabel) return;
    if (!Array.isArray(state.profile.customStops)) state.profile.customStops = [];
    const norm = stopLabel.toLowerCase();
    const exists = state.profile.customStops.some(x => String(x || '').trim().toLowerCase() === norm);
    if (!exists) {
      state.profile.customStops.push(stopLabel);
    }
    const res = window.RationEngine.replaceStopListMeals(state.plan, state.profile, state.customRecipes);
    try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light'); } catch (_) {}
    closeRecipeModal();
    render();
    if (res.replacedCount > 0) {
      showToast(`🚫 Исключили «${stopLabel}» - заменили ${res.replacedCount} ${pluralizeDishes(res.replacedCount)} в меню`);
    } else {
      showToast(`🚫 «${stopLabel}» добавлен в стоп-лист - больше не попадёт в меню`);
    }
  }

  function openStopListModal() {
    const p = state.profile;
    if (!Array.isArray(p.allergies)) p.allergies = [];
    if (!Array.isArray(p.dislikes)) p.dislikes = [];
    if (!Array.isArray(p.customStops)) p.customStops = [];

    const ingNames = Array.from(new Set(
      Object.values(window.INGREDIENTS_DB).map(i => getCleanStopLabel(i.name))
    ));

    const renderBody = () => {
      const matchInfo = window.RationEngine.countMatchingRecipes(p);
      const isLowPool = matchInfo.matched < 25;
      const hasAnyStop = p.allergies.length > 0 || p.dislikes.length > 0 || p.customStops.length > 0;

      document.getElementById('modal-hero').classList.add('hidden');
      document.getElementById('modal-header-std').classList.remove('hidden');
      document.getElementById('modal-emoji').textContent = '🚫';
      document.getElementById('modal-title').textContent = 'Стоп-лист и аллергии';
      document.getElementById('modal-subtitle').textContent = 'Исключённые продукты больше не попадут в меню и корзину';

      document.getElementById('modal-body').innerHTML = `
        <div class="section-caption" style="margin-top:0;">ИСКЛЮЧИТЬ КОНКРЕТНЫЙ ПРОДУКТ</div>
        <div class="input-row">
          <input id="modal-stop-input" class="text-input" type="text" list="modal-stop-ing-list" placeholder="Например: чечевица, нут, брокколи..." />
          <datalist id="modal-stop-ing-list">
            ${ingNames.map(n => `<option value="${escapeHtml(n)}"></option>`).join('')}
          </datalist>
          <button id="modal-stop-add" class="add-btn" type="button" aria-label="Добавить">+</button>
        </div>
        ${p.customStops.length > 0 ? `
          <div class="tags-wrap">
            ${p.customStops.map((s, idx) => `
              <span class="chip-tag">${escapeHtml(s)} <button type="button" data-modal-remove-stop="${idx}" aria-label="Удалить">×</button></span>
            `).join('')}
          </div>
        ` : `<div style="font-size:12.5px; color:var(--ink-muted); margin-top:6px;">Пока ничего не добавлено - введи продукт выше или нажми «🚫 Не ем» прямо в рецепте.</div>`}

        <div class="section-caption">${window.Visuals.icon('x', 13)} НЕ ЛЮБЛЮ (УБИРАЕМ ИЗ МЕНЮ)</div>
        <div class="grid-4">
          ${window.DISLIKES_LIST.map(d => `
            <div class="select-card ${p.dislikes.includes(d.id) ? 'selected-warn' : ''}" data-modal-dislike="${d.id}" role="button" tabindex="0" style="padding:11px 6px;">
              <span class="check-dot warn">${window.Visuals.icon('x', 11)}</span>
              <span class="emoji-md">${d.icon}</span>
              <div class="card-label" style="font-size:12px;">${d.label}</div>
            </div>
          `).join('')}
        </div>

        <div class="section-caption">🚫 АЛЛЕРГИИ (СТРОГО ИСКЛЮЧАЕМ)</div>
        <div class="grid-4">
          ${window.ALLERGIES_LIST.map(a => `
            <div class="select-card ${p.allergies.includes(a.id) ? 'selected-danger' : ''}" data-modal-allergy="${a.id}" style="padding:11px 6px;">
              <span class="check-dot danger">🚫</span>
              <span class="emoji-md">${a.icon}</span>
              <div class="card-label" style="font-size:12px;">${a.label}</div>
            </div>
          `).join('')}
        </div>

        <div class="callout ${isLowPool ? 'warn' : 'good'}" style="margin-top:14px; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div class="tabular" style="font-size:13px;">
            ${isLowPool
              ? `<strong>⚠️ Осталось ${matchInfo.matched} из ${matchInfo.total} блюд</strong> - если снять пару ограничений, меню будет разнообразнее.`
              : `<strong>✅ Под твои фильтры подходит ${matchInfo.matched} из ${matchInfo.total} блюд</strong>`}
          </div>
          ${hasAnyStop ? '<button type="button" id="btn-modal-reset-stops" class="link-btn" style="font-size:12.5px;">Сбросить всё</button>' : ''}
        </div>

        <button type="button" id="btn-modal-apply-stops" class="btn-primary" style="width:100%; justify-content:center; margin-top:14px; min-height:46px; font-weight:800;">
          🔄 Применить и обновить блюда в меню
        </button>
      `;

      const addStop = () => {
        const inp = document.getElementById('modal-stop-input');
        const val = (inp?.value || '').trim();
        if (!val) return;
        const norm = val.toLowerCase();
        if (!p.customStops.some(x => String(x || '').trim().toLowerCase() === norm)) {
          p.customStops.push(val);
        }
        render();
        renderBody();
      };

      document.getElementById('modal-stop-add')?.addEventListener('click', addStop);
      document.getElementById('modal-stop-input')?.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); addStop(); }
      });
      document.querySelectorAll('[data-modal-remove-stop]').forEach(btn => {
        btn.addEventListener('click', () => {
          p.customStops.splice(Number(btn.dataset.modalRemoveStop), 1);
          render();
          renderBody();
        });
      });
      document.querySelectorAll('[data-modal-dislike]').forEach(el => {
        el.addEventListener('click', () => {
          toggleArr(p.dislikes, el.dataset.modalDislike);
          render();
          renderBody();
        });
      });
      document.querySelectorAll('[data-modal-allergy]').forEach(el => {
        el.addEventListener('click', () => {
          toggleArr(p.allergies, el.dataset.modalAllergy);
          render();
          renderBody();
        });
      });
      document.getElementById('btn-modal-reset-stops')?.addEventListener('click', () => {
        p.allergies = [];
        p.dislikes = [];
        p.customStops = [];
        render();
        renderBody();
      });
      document.getElementById('btn-modal-apply-stops')?.addEventListener('click', () => {
        const res = window.RationEngine.replaceStopListMeals(state.plan, p, state.customRecipes);
        try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light'); } catch (_) {}
        closeRecipeModal();
        render();
        if (res.replacedCount > 0) {
          showToast(`🔄 Заменили ${res.replacedCount} ${pluralizeDishes(res.replacedCount)} по твоему стоп-листу`);
        } else {
          showToast('✅ Стоп-лист сохранён - в текущем меню конфликтов нет');
        }
      });
    };

    renderBody();
    openRecipeModalShell();
  }

  // ===== Карточка «Итоги недели / Моё меню» для Telegram Stories (PNG через Canvas) =====
  function loadCanvasImage(src, timeoutMs = 2500) {
    return new Promise(resolve => {
      if (!src) { resolve(null); return; }
      let settled = false;
      const finish = (val) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(val);
      };
      const timer = setTimeout(() => finish(null), timeoutMs);
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => finish(img);
      img.onerror = () => finish(null);
      img.src = src;
    });
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawImageCover(ctx, img, x, y, w, h, r = 0) {
    ctx.save();
    if (r > 0) {
      drawRoundRect(ctx, x, y, w, h, r);
      ctx.clip();
    } else {
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
    }
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = x + (w - dw) / 2;
    const dy = y + (h - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  }

  function drawWrappedText(ctx, text, x, y, maxW, lineH, maxLines = 2) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return y;
    const lines = [];
    let cur = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = `${cur} ${words[i]}`;
      if (ctx.measureText(test).width <= maxW) {
        cur = test;
      } else {
        lines.push(cur);
        cur = words[i];
        if (lines.length >= maxLines - 1) {
          const rest = words.slice(i).join(' ');
          cur = rest;
          break;
        }
      }
    }
    lines.push(cur);
    const finalLines = lines.slice(0, maxLines);
    const lastIdx = finalLines.length - 1;
    if (ctx.measureText(finalLines[lastIdx]).width > maxW) {
      let s = finalLines[lastIdx];
      while (s.length > 3 && ctx.measureText(`${s}…`).width > maxW) {
        s = s.slice(0, -1);
      }
      finalLines[lastIdx] = `${s.trim()}…`;
    }
    finalLines.forEach((line, idx) => {
      ctx.fillText(line, x, y + idx * lineH);
    });
    return y + finalLines.length * lineH;
  }

  function buildStoryCardMetrics(plan, summary) {
    const p = state.profile || {};
    const mCtx = getActiveMemberContext(plan);
    const budget = Number(p.weeklyBudget) || 6000;
    const isSplitActive = Boolean(state.cartSplitMode && summary.multiStoreSplit);
    const effectiveToBuy = isSplitActive ? summary.multiStoreSplit.remainingTotal : summary.remainingToBuyTotal;
    const ownedSavings = Math.max(0, Math.round(summary.totalCost - summary.remainingToBuyTotal));
    const underBudget = Math.max(0, Math.round(budget - effectiveToBuy));
    const maxStorePrice = Array.isArray(summary.storeComparison) && summary.storeComparison.length
      ? Math.max(...summary.storeComparison.map(st => Number(st.price) || 0))
      : 0;
    const curStoreComp = (summary.storeComparison || []).find(st => st.isCurrent);
    const storeSavings = curStoreComp ? Math.max(0, Math.round(maxStorePrice - (Number(curStoreComp.price) || 0))) : 0;

    const kpiKcal = Math.round(summary.avgDayKcal * mCtx.relMult);
    const kpiP = Math.round(summary.avgDayP * mCtx.relMult);
    const kpiF = Math.round(summary.avgDayF * mCtx.relMult);
    const kpiC = Math.round(summary.avgDayC * mCtx.relMult);
    const targetKcal = Math.round(mCtx.targetKcal || plan.targets?.kcal || 2000);

    const nq = window.RationEngine.calcPlanNutritionQuality(plan, p, {
      customRecipes: state.customRecipes,
      recipeEdits: state.recipeEdits,
    });

    // Считаем стрик дней в норме ±15% и количество отмеченных дней
    const normMap = {};
    Object.entries(state.foodHistory || {}).forEach(([ymd, rec]) => {
      const k = Number(rec?.kcal) || 0;
      const t = Number(rec?.targetKcal) || targetKcal;
      if (k > 0) normMap[ymd] = Math.abs(k - t) / Math.max(1, t) <= 0.15;
    });
    let trackedDays = 0;
    (plan.days || []).forEach((d, idx) => {
      const dKey = getDiaryKey(idx, 0);
      const f = window.RationEngine.calcDayFact(d, dKey, plan.targets, {
        customRecipes: state.customRecipes,
        recipeEdits: state.recipeEdits,
        dayLogs: state.dayLogs,
        dayExtras: state.dayExtras,
      });
      if (f.eatenKcal > 0) {
        trackedDays += 1;
        const t = plan.targets?.kcal || targetKcal;
        normMap[dKey] = Math.abs(f.eatenKcal - t) / Math.max(1, t) <= 0.15;
      }
    });

    let streakDays = 0;
    const todayD = new Date();
    for (let offset = 0; offset < 30; offset++) {
      const dt = new Date(todayD.getFullYear(), todayD.getMonth(), todayD.getDate() - offset);
      const ymd = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      if (normMap[ymd]) {
        streakDays += 1;
      } else if (offset === 0) {
        continue; // сегодня ещё можно не успеть закрыть день
      } else {
        break;
      }
    }

    // Собираем уникальные блюда плана для Топ-блюда и режима «Моё меню»
    const mealOrder = ['breakfast', 'lunch', 'dinner', 'snack'];
    const mealLabels = { breakfast: 'ЗАВТРАК', lunch: 'ОБЕД', dinner: 'УЖИН', snack: 'ПЕРЕКУС' };
    const seenIds = new Set();
    const candidates = [];
    (plan.days || []).forEach(day => {
      mealOrder.forEach(mk => {
        const entry = day?.meals?.[mk];
        if (!entry || entry.skipped || !entry.recipeId || seenIds.has(entry.recipeId)) return;
        const r = window.RationEngine.findRecipe(entry.recipeId, state.customRecipes);
        if (!r) return;
        seenIds.add(entry.recipeId);
        const mult = (Number(entry.portionMult) || 1) * mCtx.relMult;
        const kcal = Math.round((Number(r.kcal) || 0) * mult);
        const pr = Math.round((Number(r.p) || 0) * mult);
        const fa = Math.round((Number(r.f) || 0) * mult);
        const ca = Math.round((Number(r.c) || 0) * mult);
        const liked = p.swipes?.[r.id] === 'like';
        const score = (liked ? 100 : 0) + (mk === 'dinner' || mk === 'lunch' ? 30 : 10) + Math.min(40, pr);
        candidates.push({
          recipe: r,
          mealKey: mk,
          mealLabel: mealLabels[mk] || 'БЛЮДО',
          name: r.name,
          kcal,
          p: pr,
          f: fa,
          c: ca,
          photo: window.Visuals.getRecipePhoto(r),
          liked,
          score,
        });
      });
    });

    candidates.sort((a, b) => b.score - a.score);
    const topDish = candidates[0] || null;

    // 4 разнообразных блюда для карточки «Моё меню» (завтрак, обед, ужин + хит)
    const featuredDishes = [];
    const usedFeat = new Set();
    ['breakfast', 'lunch', 'dinner'].forEach(mk => {
      const found = candidates.find(c => c.mealKey === mk && !usedFeat.has(c.recipe.id));
      if (found) {
        featuredDishes.push(found);
        usedFeat.add(found.recipe.id);
      }
    });
    for (const c of candidates) {
      if (featuredDishes.length >= 4) break;
      if (!usedFeat.has(c.recipe.id)) {
        featuredDishes.push({ ...c, mealLabel: c.liked ? '★ ЛЮБИМОЕ' : c.mealLabel });
        usedFeat.add(c.recipe.id);
      }
    }

    return {
      budget,
      effectiveToBuy,
      ownedSavings,
      underBudget,
      storeSavings,
      kpiKcal,
      kpiP,
      kpiF,
      kpiC,
      targetKcal,
      nq,
      streakDays,
      trackedDays,
      topDish,
      featuredDishes,
    };
  }

  async function renderStoryCardCanvas({ mode = 'summary', theme = 'light', plan, summary, metrics }) {
    const W = 1080;
    const H = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 400))]);
    }

    const isDark = theme === 'dark';
    const pal = isDark ? {
      bgTop: '#0D1511',
      bgBot: '#13221B',
      glow1: 'rgba(16, 185, 129, 0.20)',
      glow2: 'rgba(245, 158, 11, 0.14)',
      card: '#18241E',
      cardSoft: '#1F2F27',
      border: 'rgba(255, 255, 255, 0.10)',
      ink: '#F3F7F4',
      muted: '#9AB0A4',
      brand: '#34D399',
      brandBg: 'rgba(16, 185, 129, 0.16)',
      accent: '#F59E0B',
      accentBg: 'rgba(245, 158, 11, 0.16)',
      macroP: '#10B981',
      macroF: '#F59E0B',
      macroC: '#38BDF8',
    } : {
      bgTop: '#FAF8F4',
      bgBot: '#EFEAE0',
      glow1: 'rgba(22, 138, 86, 0.13)',
      glow2: 'rgba(230, 126, 34, 0.12)',
      card: '#FFFFFF',
      cardSoft: '#F5F1E9',
      border: '#E5DDD0',
      ink: '#18201C',
      muted: '#5D6B64',
      brand: '#127347',
      brandBg: '#E6F5EE',
      accent: '#D97706',
      accentBg: '#FEF3E2',
      macroP: '#059669',
      macroF: '#D97706',
      macroC: '#0284C7',
    };

    const fmtMoney = (v) => window.RationEngine.formatRub(v);
    const fontDisplay = "'Rubik', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    const fontBody = "'Nunito Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

    // Предзагрузка картинок (важно: './brand_wordmark_*.png' корректно переписывается deploy_gh_pages.ps1)
    const logoSrc = isDark ? './brand_wordmark_dark.png' : './brand_wordmark_light.png';
    const logoPromise = loadCanvasImage(logoSrc);
    const dishPhotosToLoad = mode === 'summary'
      ? (metrics.topDish ? [metrics.topDish.photo] : [])
      : metrics.featuredDishes.map(d => d.photo);
    const [logoImg, ...dishImgs] = await Promise.all([logoPromise, ...dishPhotosToLoad.map(src => loadCanvasImage(src))]);

    // Фон + мягкие световые пятна
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, pal.bgTop);
    bgGrad.addColorStop(1, pal.bgBot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const g1 = ctx.createRadialGradient(180, 220, 40, 180, 220, 560);
    g1.addColorStop(0, pal.glow1);
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(920, 1520, 40, 920, 1520, 560);
    g2.addColorStop(0, pal.glow2);
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // Верхняя шапка бренда: центрированный каллиграфический логотип без фона (y: 56..210)
    const padX = 72;
    const contentW = W - padX * 2;
    ctx.save();
    if (logoImg && logoImg.naturalWidth > 0 && logoImg.naturalHeight > 0) {
      const wmH = 104;
      const wmW = Math.round(wmH * (logoImg.naturalWidth / logoImg.naturalHeight));
      const wmX = Math.round((W - wmW) / 2);
      ctx.drawImage(logoImg, wmX, 58, wmW, wmH);
    } else {
      ctx.fillStyle = pal.ink;
      ctx.font = `800 54px ${fontDisplay}`;
      ctx.textAlign = 'center';
      ctx.fillText('Сытый Бэг', W / 2, 134);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = pal.muted;
    ctx.font = `700 26px ${fontBody}`;
    const cycleMeta = `Цикл ${state.weekNumber} · ${summary.periodMeta.short} · ${summary.store.name}`;
    ctx.fillText(cycleMeta.slice(0, 48), W / 2, 198);
    ctx.restore();

    if (mode === 'summary') {
      // === РЕЖИМ 1: ИТОГИ НЕДЕЛИ ===
      // Главная карточка бюджета (y: 230..570)
      const heroY = 230;
      const heroH = 336;
      drawRoundRect(ctx, padX, heroY, contentW, heroH, 36);
      ctx.fillStyle = pal.card;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      ctx.fillStyle = pal.muted;
      ctx.font = `700 28px ${fontBody}`;
      ctx.fillText('ЧЕК КОРЗИНЫ НА ПЕРИОД', padX + 44, heroY + 68);

      ctx.fillStyle = pal.ink;
      ctx.font = `800 96px ${fontDisplay}`;
      ctx.fillText(fmtMoney(metrics.effectiveToBuy), padX + 44, heroY + 178);

      ctx.fillStyle = pal.muted;
      ctx.font = `700 30px ${fontBody}`;
      ctx.fillText(`из бюджета ${fmtMoney(metrics.budget)}`, padX + 44, heroY + 228);

      // Бейдж экономии / статуса бюджета
      const badgeText = metrics.ownedSavings > 0
        ? `✓ Сэкономлено ${fmtMoney(metrics.ownedSavings)} за счёт остатков дома`
        : metrics.underBudget > 0
          ? `✓ В бюджете с запасом ${fmtMoney(metrics.underBudget)}`
          : metrics.storeSavings > 0
            ? `✓ Выгоднее других сетей до ${fmtMoney(metrics.storeSavings)}`
            : `✓ Рацион собран по ценам ${summary.store.name}`;
      drawRoundRect(ctx, padX + 40, heroY + 256, contentW - 80, 56, 28);
      ctx.fillStyle = pal.brandBg;
      ctx.fill();
      ctx.fillStyle = pal.brand;
      ctx.font = `800 25px ${fontBody}`;
      ctx.fillText(badgeText.slice(0, 50), padX + 64, heroY + 293);

      // Сетка 2x2 с показателями (y: 600..1020)
      const gridY = 600;
      const gap = 24;
      const tileW = (contentW - gap) / 2;
      const tileH = 196;

      const drawStatTile = (col, row, label, value, sub, accentColor) => {
        const tx = padX + col * (tileW + gap);
        const ty = gridY + row * (tileH + gap);
        drawRoundRect(ctx, tx, ty, tileW, tileH, 30);
        ctx.fillStyle = pal.card;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = pal.border;
        ctx.stroke();

        ctx.fillStyle = pal.muted;
        ctx.font = `700 24px ${fontBody}`;
        ctx.fillText(label, tx + 32, ty + 52);

        ctx.fillStyle = accentColor || pal.ink;
        ctx.font = `800 46px ${fontDisplay}`;
        ctx.fillText(value, tx + 32, ty + 114);

        ctx.fillStyle = pal.muted;
        ctx.font = `700 23px ${fontBody}`;
        ctx.fillText(sub, tx + 32, ty + 158);
        return { tx, ty };
      };

      // 1. КБЖУ / день + полоска БЖУ
      const t1 = drawStatTile(0, 0, 'КАЛОРИИ / ДЕНЬ', `${metrics.kpiKcal} ккал`, `Цель: ${metrics.targetKcal} ккал`, pal.ink);
      const totalMacro = Math.max(1, metrics.kpiP + metrics.kpiF + metrics.kpiC);
      const barX = t1.tx + 32;
      const barY = t1.ty + 172;
      const barW = tileW - 64;
      const pW = (metrics.kpiP / totalMacro) * barW;
      const fW = (metrics.kpiF / totalMacro) * barW;
      const cW = Math.max(0, barW - pW - fW);
      drawRoundRect(ctx, barX, barY, barW, 10, 5);
      ctx.fillStyle = pal.cardSoft;
      ctx.fill();
      ctx.fillStyle = pal.macroP;
      ctx.fillRect(barX, barY, pW, 10);
      ctx.fillStyle = pal.macroF;
      ctx.fillRect(barX + pW, barY, fW, 10);
      ctx.fillStyle = pal.macroC;
      ctx.fillRect(barX + pW + fW, barY, cW, 10);

      // 2. Баланс Б/Ж/У
      drawStatTile(1, 0, 'БАЛАНС Б / Ж / У', `${metrics.kpiP} / ${metrics.kpiF} / ${metrics.kpiC} г`, 'в среднем за день', pal.brand);

      // 3. Стрик или Разнообразие
      if (metrics.streakDays > 0) {
        drawStatTile(0, 1, 'СТРИК В КБЖУ', `${metrics.streakDays} дн. 🔥`, 'подряд в норме ±15%', pal.accent);
      } else if (metrics.trackedDays > 0) {
        drawStatTile(0, 1, 'ДНЕВНИК ПИТАНИЯ', `${metrics.trackedDays} из ${plan.days.length} дн.`, 'отмечено в дневнике', pal.accent);
      } else {
        drawStatTile(0, 1, 'РАЗНООБРАЗИЕ', `${metrics.nq.plantDiversityCount} видов`, `овощи/фрукты ~${metrics.nq.avgVegFruitG} г/д`, pal.brand);
      }

      // 4. Экономия / Запас дома
      if (metrics.storeSavings > 0) {
        drawStatTile(1, 1, 'ЭКОНОМИЯ НА СЕТИ', `${fmtMoney(metrics.storeSavings)}`, 'vs дорогие сети города', pal.brand);
      } else {
        drawStatTile(1, 1, 'ЗАПАС В ХОЛОДИЛЬНИКЕ', `≈ ${fmtMoney(summary.leftoverValue)}`, 'перенесётся на след. цикл', pal.ink);
      }

      // Карточка «Топ-блюдо недели» (y: 1056..1606)
      const dishY = 1056;
      const dishH = 548;
      drawRoundRect(ctx, padX, dishY, contentW, dishH, 36);
      ctx.fillStyle = pal.card;
      ctx.fill();
      if (dishImgs[0]) {
        drawImageCover(ctx, dishImgs[0], padX, dishY, contentW, dishH, 36);
      } else {
        const fbGrad = ctx.createLinearGradient(padX, dishY, padX + contentW, dishY + dishH);
        fbGrad.addColorStop(0, '#127347');
        fbGrad.addColorStop(1, '#0B3D26');
        drawRoundRect(ctx, padX, dishY, contentW, dishH, 36);
        ctx.fillStyle = fbGrad;
        ctx.fill();
      }
      // Градиент-скрим снизу фото для читаемости
      ctx.save();
      drawRoundRect(ctx, padX, dishY, contentW, dishH, 36);
      ctx.clip();
      const scrim = ctx.createLinearGradient(0, dishY + dishH * 0.35, 0, dishY + dishH);
      scrim.addColorStop(0, 'rgba(10, 18, 14, 0)');
      scrim.addColorStop(0.55, 'rgba(10, 18, 14, 0.62)');
      scrim.addColorStop(1, 'rgba(10, 18, 14, 0.92)');
      ctx.fillStyle = scrim;
      ctx.fillRect(padX, dishY, contentW, dishH);
      ctx.restore();

      // Бейдж Топ-блюда
      drawRoundRect(ctx, padX + 36, dishY + 34, 340, 50, 25);
      ctx.fillStyle = 'rgba(15, 23, 20, 0.72)';
      ctx.fill();
      ctx.fillStyle = '#FCD34D';
      ctx.font = `800 22px ${fontBody}`;
      ctx.fillText('★  ТОП-БЛЮДО НЕДЕЛИ', padX + 60, dishY + 67);

      if (metrics.topDish) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 44px ${fontDisplay}`;
        drawWrappedText(ctx, metrics.topDish.name, padX + 40, dishY + dishH - 138, contentW - 80, 52, 2);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.font = `700 28px ${fontBody}`;
        ctx.fillText(
          `${metrics.topDish.kcal} ккал  ·  Б ${metrics.topDish.p} г  ·  Ж ${metrics.topDish.f} г  ·  У ${metrics.topDish.c} г`,
          padX + 40,
          dishY + dishH - 36
        );
      }
    } else {
      // === РЕЖИМ 2: МОЁ МЕНЮ ===
      // Компактная KPI-плашка (y: 224..374)
      const stripY = 224;
      const stripH = 148;
      drawRoundRect(ctx, padX, stripY, contentW, stripH, 32);
      ctx.fillStyle = pal.card;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      ctx.fillStyle = pal.muted;
      ctx.font = `700 24px ${fontBody}`;
      ctx.fillText('МОЁ МЕНЮ НА НЕДЕЛЮ', padX + 38, stripY + 48);

      ctx.fillStyle = pal.ink;
      ctx.font = `800 42px ${fontDisplay}`;
      ctx.fillText(`${metrics.kpiKcal} ккал/день  ·  ${fmtMoney(metrics.effectiveToBuy)}`, padX + 38, stripY + 104);

      // 4 карточки блюд (y: 404..1604)
      const listY = 404;
      const cardH = 276;
      const cardGap = 24;
      metrics.featuredDishes.slice(0, 4).forEach((item, idx) => {
        const cy = listY + idx * (cardH + cardGap);
        drawRoundRect(ctx, padX, cy, contentW, cardH, 32);
        ctx.fillStyle = pal.card;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = pal.border;
        ctx.stroke();

        const thumbSize = 216;
        const thumbX = padX + 30;
        const thumbY = cy + 30;
        if (dishImgs[idx]) {
          drawImageCover(ctx, dishImgs[idx], thumbX, thumbY, thumbSize, thumbSize, 24);
        } else {
          drawRoundRect(ctx, thumbX, thumbY, thumbSize, thumbSize, 24);
          ctx.fillStyle = pal.brandBg;
          ctx.fill();
        }

        const textX = thumbX + thumbSize + 32;
        const textMaxW = contentW - thumbSize - 92;

        // Тег приёма пищи
        ctx.fillStyle = pal.brand;
        ctx.font = `800 22px ${fontBody}`;
        ctx.fillText(item.mealLabel, textX, cy + 62);

        // Название блюда
        ctx.fillStyle = pal.ink;
        ctx.font = `800 34px ${fontDisplay}`;
        drawWrappedText(ctx, item.name, textX, cy + 112, textMaxW, 42, 2);

        // КБЖУ
        ctx.fillStyle = pal.muted;
        ctx.font = `700 25px ${fontBody}`;
        ctx.fillText(`${item.kcal} ккал · Б ${item.p} · Ж ${item.f} · У ${item.c}`, textX, cy + cardH - 42);
      });
    }

    // Брендированный футер (y: 1660..1850)
    const footY = 1668;
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, footY);
    ctx.lineTo(W - padX, footY);
    ctx.stroke();

    drawRoundRect(ctx, padX, footY + 34, contentW, 118, 28);
    ctx.fillStyle = pal.brandBg;
    ctx.fill();

    ctx.fillStyle = pal.brand;
    ctx.font = `800 36px ${fontDisplay}`;
    ctx.fillText(`@${TG_BOT_USERNAME}`, padX + 36, footY + 90);

    ctx.fillStyle = pal.muted;
    ctx.font = `700 25px ${fontBody}`;
    ctx.fillText('Бесплатный конструктор рациона и корзины · без рекламы', padX + 36, footY + 130);

    return canvas;
  }

  function openStoryCardModal(plan, summary) {
    document.getElementById('modal-hero').classList.add('hidden');
    document.getElementById('modal-header-std').classList.remove('hidden');
    document.getElementById('modal-emoji').textContent = '📸';
    document.getElementById('modal-title').textContent = 'Карточка для Stories';
    document.getElementById('modal-subtitle').textContent = 'PNG 9:16 для Telegram Stories и чатов';

    const metrics = buildStoryCardMetrics(plan, summary);
    let currentMode = 'summary';
    let currentTheme = document.documentElement.classList.contains('theme-dark') ? 'dark' : 'light';
    let lastCanvas = null;
    let renderToken = 0;

    document.getElementById('modal-body').innerHTML = `
      <div class="story-controls-wrap">
        <div class="story-seg" role="group" aria-label="Тип карточки">
          <button type="button" class="story-seg-btn active" data-story-mode="summary">📊 Итоги недели</button>
          <button type="button" class="story-seg-btn" data-story-mode="menu">🍽️ Моё меню</button>
        </div>
        <div class="story-seg is-theme" role="group" aria-label="Тема карточки">
          <button type="button" class="story-seg-btn ${currentTheme === 'light' ? 'active' : ''}" data-story-theme="light">☀️ Светлая</button>
          <button type="button" class="story-seg-btn ${currentTheme === 'dark' ? 'active' : ''}" data-story-theme="dark">🌙 Тёмная</button>
        </div>
      </div>

      <div class="story-preview-stage">
        <div class="story-preview-frame">
          <img id="story-preview-img" class="story-preview-img" alt="Предпросмотр карточки Stories" />
          <div id="story-preview-loading" class="story-preview-loading">Рисуем открытку…</div>
        </div>
      </div>

      <div class="story-actions-row">
        <button type="button" id="btn-story-share" class="btn-primary story-action-btn">
          ${window.Visuals.icon('share', 16)} Поделиться
        </button>
        <button type="button" id="btn-story-download" class="btn-secondary story-action-btn">
          ${window.Visuals.icon('download', 16)} Скачать PNG
        </button>
      </div>
      <div class="story-hint">
        Сохрани PNG или нажми «Поделиться», чтобы выложить в Telegram Stories или отправить в чат.
      </div>
    `;

    const previewImg = document.getElementById('story-preview-img');
    const loadingEl = document.getElementById('story-preview-loading');

    const redraw = async () => {
      const token = ++renderToken;
      if (loadingEl) loadingEl.classList.remove('hidden');
      try {
        const cvs = await renderStoryCardCanvas({
          mode: currentMode,
          theme: currentTheme,
          plan,
          summary,
          metrics,
        });
        if (token !== renderToken) return;
        lastCanvas = cvs;
        if (previewImg) previewImg.src = cvs.toDataURL('image/png');
      } catch (_) {
        if (token === renderToken) showToast('Не удалось отрисовать карточку.');
      } finally {
        if (token === renderToken && loadingEl) loadingEl.classList.add('hidden');
      }
    };

    const getPngBlob = () => new Promise(resolve => {
      if (!lastCanvas) { resolve(null); return; }
      lastCanvas.toBlob(b => resolve(b), 'image/png');
    });

    const downloadPng = async () => {
      const blob = await getPngBlob();
      if (!blob) { showToast('Карточка ещё рисуется, попробуй через секунду.'); return; }
      const filename = `sytyi-bag-${currentMode}-${getTodayYmd()}.png`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      haptic('success');
      showToast('📸 PNG-карточка сохранена!');
    };

    document.querySelectorAll('[data-story-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        currentMode = btn.dataset.storyMode;
        document.querySelectorAll('[data-story-mode]').forEach(b => b.classList.toggle('active', b === btn));
        haptic('selection');
        redraw();
      });
    });

    document.querySelectorAll('[data-story-theme]').forEach(btn => {
      btn.addEventListener('click', () => {
        currentTheme = btn.dataset.storyTheme;
        document.querySelectorAll('[data-story-theme]').forEach(b => b.classList.toggle('active', b === btn));
        haptic('selection');
        redraw();
      });
    });

    document.getElementById('btn-story-download')?.addEventListener('click', () => {
      downloadPng();
    });

    document.getElementById('btn-story-share')?.addEventListener('click', async () => {
      const blob = await getPngBlob();
      if (!blob) { showToast('Карточка ещё рисуется, попробуй через секунду.'); return; }
      const filename = `sytyi-bag-${currentMode}-${getTodayYmd()}.png`;
      if (typeof File !== 'undefined' && typeof navigator.canShare === 'function') {
        try {
          const file = new File([blob], filename, { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              files: [file],
              title: 'Мой рацион в «Сытом Бэге»',
              text: `Собрал меню и корзину в @${TG_BOT_USERNAME}`,
            });
            haptic('success');
            return;
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      await downloadPng();
    });

    openRecipeModalShell({ compact: true });
    redraw();
  }

  function openClearDayConfirmModal(dayIdx) {
    const day = state.plan?.days?.[dayIdx];
    if (!day) return;

    document.getElementById('modal-hero').classList.add('hidden');
    document.getElementById('modal-header-std').classList.remove('hidden');
    document.getElementById('modal-emoji').textContent = '🗑️';
    document.getElementById('modal-title').textContent = 'Очистить день?';
    document.getElementById('modal-subtitle').textContent = `${day.dayName} — удаление всех блюд`;

    document.getElementById('modal-body').innerHTML = `
      <div style="font-size:13.5px; color:var(--ink-muted); line-height:1.48; margin-bottom:16px;">
        Все приёмы пищи из «<strong>${escapeHtml(day.dayName)}</strong>» будут удалены из меню, а продукты и КБЖУ пересчитаются. Потом можно добавить нужные блюда вручную.
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <button type="button" id="btn-confirm-clear-day-cancel" class="btn-secondary" style="justify-content:center; min-height:44px; font-weight:800;">
          Отмена
        </button>
        <button type="button" id="btn-confirm-clear-day-yes" class="btn-primary" style="justify-content:center; min-height:44px; font-weight:800; background:#DC2626; border-color:#DC2626;">
          Да, очистить
        </button>
      </div>
    `;

    document.getElementById('btn-confirm-clear-day-cancel')?.addEventListener('click', () => {
      closeRecipeModal();
    });

    document.getElementById('btn-confirm-clear-day-yes')?.addEventListener('click', () => {
      day.meals = {};
      const ymd = getDayDateInfo(dayIdx, state.plan)?.ymd;
      if (ymd && state.dayLogs && typeof state.dayLogs === 'object') {
        Object.keys(state.dayLogs).forEach(k => {
          if (k === ymd || k.startsWith(`${ymd}_m`)) delete state.dayLogs[k];
        });
      }
      try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('warning'); } catch (_) {}
      closeRecipeModal();
      render();
      showToast('🗑️ День очищен — корзина и КБЖУ пересчитаны.');
    });

    openRecipeModalShell();
  }

  function openResetAllConfirmModal() {
    document.getElementById('modal-hero').classList.add('hidden');
    document.getElementById('modal-header-std').classList.remove('hidden');
    document.getElementById('modal-emoji').textContent = '🔄';
    document.getElementById('modal-title').textContent = 'Начать всё заново?';
    document.getElementById('modal-subtitle').textContent = 'Полный сброс данных приложения';

    document.getElementById('modal-body').innerHTML = `
      <div style="font-size:13.5px; color:var(--ink-muted); line-height:1.48; margin-bottom:16px;">
        Все текущие настройки, профиль, выбранный магазин, меню, корзина, стоп-лист, остатки и дневник будут удалены (твои сохранённые рецепты останутся). Приложение откроется с первого шага, как при первом запуске.
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <button type="button" id="btn-confirm-reset-cancel" class="btn-secondary" style="justify-content:center; min-height:44px; font-weight:800;">
          Отмена
        </button>
        <button type="button" id="btn-confirm-reset-yes" class="btn-primary" style="justify-content:center; min-height:44px; font-weight:800; background:#DC2626; border-color:#DC2626;">
          Да, сбросить
        </button>
      </div>
    `;

    document.getElementById('btn-confirm-reset-cancel')?.addEventListener('click', () => {
      closeRecipeModal();
    });

    document.getElementById('btn-confirm-reset-yes')?.addEventListener('click', () => {
      const savedCustomRecipes = Array.isArray(state.customRecipes) ? JSON.parse(JSON.stringify(state.customRecipes)) : [];
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
      state = JSON.parse(JSON.stringify(defaultState));
      state.customRecipes = savedCustomRecipes;
      state.activeDay = 0;
      saveState();
      try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('warning'); } catch (_) {}
      closeRecipeModal();
      applyTheme();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(savedCustomRecipes.length > 0
        ? '🔄 Всё сброшено, твои рецепты сохранены!'
        : '🔄 Всё сброшено - можно настроить с чистого листа!');
    });

    openRecipeModalShell();
  }

  function openFeedbackModal() {
    document.getElementById('modal-hero').classList.add('hidden');
    document.getElementById('modal-header-std').classList.remove('hidden');
    document.getElementById('modal-emoji').textContent = '💡';
    document.getElementById('modal-title').textContent = 'Предложить идею';
    document.getElementById('modal-subtitle').textContent = 'Мы постоянно докручиваем приложение - читаем каждое сообщение!';

    const tgUser = tg?.initDataUnsafe?.user;
    let defaultContact = '';
    try {
      defaultContact = localStorage.getItem('sytyi_bag_fb_contact') || '';
    } catch (_) {}
    if (!defaultContact && tgUser) {
      const fullName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ').trim();
      defaultContact = tgUser.username
        ? `@${tgUser.username}${fullName ? ` (${fullName})` : ''}`
        : fullName;
    }

    let selectedCat = 'idea';
    const categories = [
      { id: 'idea', label: '💡 Идея' },
      { id: 'recipe_store', label: '🏪 Магазин / рецепт' },
      { id: 'bug', label: '🐛 Косяк' },
      { id: 'praise', label: '❤️ Отзыв' },
    ];

    document.getElementById('modal-body').innerHTML = `
      <div style="margin-bottom:12px;">
        <div style="font-size:12px; font-weight:700; color:var(--ink-muted); margin-bottom:6px;">О чём сообщение?</div>
        <div style="display:flex; flex-wrap:wrap; gap:6px;" id="fb-cat-group">
          ${categories.map(c => `
            <button type="button" class="custom-period-chip ${c.id === selectedCat ? 'active' : ''}" data-fb-cat="${c.id}">
              ${c.label}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="stat-field" style="margin-bottom:12px;">
        <label for="fb-text-inp">Твоя идея, пожелание или замечание</label>
        <textarea id="fb-text-inp" rows="4" maxlength="1500" placeholder="Например: добавьте магазин «Чижик», возможность делить блюдо на двоих или опишите, что было неудобно…" style="width:100%; border-radius:12px; border:1px solid var(--border); background:var(--surface); color:var(--ink); padding:10px 12px; font:inherit; font-size:14px; line-height:1.45; resize:vertical;"></textarea>
      </div>

      <div class="stat-field" style="margin-bottom:14px;">
        <label for="fb-contact-inp">Контакт для обратной связи <span style="font-weight:500; color:var(--ink-muted);">(необязательно)</span></label>
        <input id="fb-contact-inp" type="text" maxlength="120" value="${escapeHtml(defaultContact)}" placeholder="@ник в Telegram или имя" />
      </div>

      <button type="button" id="btn-submit-feedback" class="btn-primary" style="width:100%; justify-content:center; min-height:46px; font-weight:800;">
        🚀 Отправить автору
      </button>
    `;

    document.querySelectorAll('[data-fb-cat]').forEach(chip => {
      chip.addEventListener('click', () => {
        selectedCat = chip.dataset.fbCat || 'idea';
        document.querySelectorAll('[data-fb-cat]').forEach(el => {
          el.classList.toggle('active', el.dataset.fbCat === selectedCat);
        });
      });
    });

    document.getElementById('btn-submit-feedback')?.addEventListener('click', async () => {
      const textEl = document.getElementById('fb-text-inp');
      const contactEl = document.getElementById('fb-contact-inp');
      const submitBtn = document.getElementById('btn-submit-feedback');
      const text = (textEl?.value || '').trim();
      const contact = (contactEl?.value || '').trim();

      if (text.length < 3) {
        showToast('Напиши хотя бы пару слов 🙂');
        textEl?.focus();
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Отправляем…';
      }

      try {
        try {
          localStorage.setItem('sytyi_bag_fb_contact', contact);
        } catch (_) {}

        const resp = await fetch(`${WORKER_BASE_URL}/v1/feedback`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category: selectedCat,
            text,
            contact,
            uid: getAnalyticsUid(),
            source: isTelegramEnv ? 'tg' : 'web',
            country: state.profile?.country || 'ru',
          }),
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || !data.ok) {
          if (resp.status === 429) {
            showToast('Слишком много сообщений подряд - подожди минутку 🙏');
          } else {
            showToast('Не удалось отправить. Проверь интернет и попробуй ещё раз.');
          }
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = '🚀 Отправить автору';
          }
          return;
        }

        try { tg?.HapticFeedback?.notificationOccurred('success'); } catch (_) {}
        closeRecipeModal();
        showToast('💚 Спасибо! Твоя идея уже улетела автору.');
      } catch (_) {
        showToast('Ошибка сети - попробуй ещё раз чуть позже.');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = '🚀 Отправить автору';
        }
      }
    });

    openRecipeModalShell();
    syncTgBackButton();
    setTimeout(() => document.getElementById('fb-text-inp')?.focus(), 100);
  }

  function openFavStoresModal() {
    document.getElementById('modal-hero').classList.add('hidden');
    document.getElementById('modal-header-std').classList.remove('hidden');
    document.getElementById('modal-emoji').textContent = '🏪';
    document.getElementById('modal-title').textContent = 'Мои частые магазины';
    document.getElementById('modal-subtitle').textContent = 'Выбери до 4 сетей - сможешь переключаться в 1 тап и раскладывать корзину по выгодным ценам.';

    const country = state.profile.country || 'ru';
    const countryStores = window.STORES_DATA.filter(s => (s.country || 'ru') === country);
    if (!Array.isArray(state.profile.favoriteStoreIds)) state.profile.favoriteStoreIds = [state.profile.storeId];

    const renderFavBody = () => {
      const favSet = new Set([state.profile.storeId, ...(state.profile.favoriteStoreIds || [])]);
      document.getElementById('modal-body').innerHTML = `
        <div class="store-grid" style="margin-bottom:14px;">
          ${countryStores.map(s => {
            const active = favSet.has(s.id);
            const isPrimary = s.id === state.profile.storeId;
            return `
              <div class="select-card ${active ? 'selected' : ''}" data-pick-fav-store="${s.id}" style="position:relative;">
                <span class="check-dot">${isPrimary ? '★' : '✓'}</span>
                <div class="store-logo-svg">${window.Visuals.getStoreLogoSvg(s.id)}</div>
                <div class="card-label">${s.name}</div>
                <div style="font-size:10.5px; color:var(--ink-muted);">${isPrimary ? 'основной' : s.tier.split('/')[0].trim()}</div>
              </div>
            `;
          }).join('')}
        </div>
        <button type="button" id="btn-fav-stores-done" class="btn-primary">Готово (${favSet.size} / 4)</button>
      `;

      document.querySelectorAll('[data-pick-fav-store]').forEach(el => {
        el.addEventListener('click', () => {
          const sid = el.dataset.pickFavStore;
          if (sid === state.profile.storeId) {
            showToast('Это основной магазин - сначала переключись на другой, чтобы убрать его.');
            return;
          }
          const cur = [...new Set([state.profile.storeId, ...(state.profile.favoriteStoreIds || [])])];
          if (cur.includes(sid)) {
            state.profile.favoriteStoreIds = cur.filter(x => x !== sid);
          } else {
            if (cur.length >= 4) {
              showToast('Можно выбрать максимум 4 магазина.');
              return;
            }
            state.profile.favoriteStoreIds = [...cur, sid];
          }
          renderFavBody();
        });
      });

      document.getElementById('btn-fav-stores-done')?.addEventListener('click', () => {
        closeRecipeModal();
        render();
        showToast('Список твоих магазинов обновлён!');
      });
    };

    renderFavBody();
    openRecipeModalShell();
    syncTgBackButton();
  }

  // ===== Модалка «Добавить съеденное (добор / свой продукт / свой рецепт в план)» =====
  function openExtraModal(dayIdx, opts = {}) {
    const modalEl = document.getElementById('recipe-modal');
    const isRecipeMode = opts.initialMode === 'recipe';
    if (modalEl) modalEl.classList.toggle('is-compact-sheet', !isRecipeMode);
    document.getElementById('modal-hero').classList.add('hidden');
    document.getElementById('modal-header-std').classList.remove('hidden');
    document.getElementById('modal-emoji').textContent = isRecipeMode ? '🍳' : '🍬';
    document.getElementById('modal-title').textContent = isRecipeMode ? 'Создать свой рецепт' : 'Добавить продукт в дневник';
    document.getElementById('modal-subtitle').textContent = isRecipeMode
      ? 'Собери блюдо из продуктов - сохранится в «Мои рецепты»'
      : '';

    let mode = opts.initialMode || 'search'; // 'search' | 'off' | 'recipe' | 'custom'
    let diaryMealKey = opts.diaryMealKey || 'extra';
    let sessionAdded = [];
    const frozenRecentList = getRecentFoodsSorted('recent');
    const frozenFrequentList = getRecentFoodsSorted('frequent');
    const pushSessionItem = (item, qty) => {
      const mult = item.unit === 'шт' ? qty : (qty / 100);
      sessionAdded.push({ name: item.name, kcal: Math.round((Number(item.kcal) || 0) * mult) });
    };
    let editingCustomFoodId = null;
    let cfDraft = { name: '', qty: 40, kcal: 320, p: 0, f: 0, c: 78 };
    const resolvedPlanIdx = isYmdString(dayIdx)
      ? findPlanDayIndexByYmd(state.plan, dayIdx)
      : (Number.isInteger(dayIdx) ? dayIdx : -1);
    let crPlanDay = resolvedPlanIdx >= 0 ? resolvedPlanIdx : (state.activeDay || 0);
    const activePlanMeals = Object.keys(state.plan?.days[crPlanDay]?.meals || { breakfast: true, lunch: true, dinner: true });
    let crPlanMeal = (opts.targetMeal && activePlanMeals.includes(opts.targetMeal))
      ? opts.targetMeal
      : (activePlanMeals.includes('lunch') ? 'lunch' : activePlanMeals[0]);
    let query = '';
    const boostMacro = ['p', 'f', 'c'].includes(opts.boostMacro)
      ? opts.boostMacro
      : (Number(opts.proteinBoostTarget) > 0 ? 'p' : '');
    const boostTarget = Number(opts.boostTarget ?? opts.proteinBoostTarget) || 0;
    const BOOST_META_MAP = {
      p: { key: 'p', short: 'Б', label: '💪 Добор белка', bannerPrefix: 'Готовые продукты от самых белковых' },
      f: { key: 'f', short: 'Ж', label: '🥑 Добор жиров', bannerPrefix: 'Готовые продукты с полезными жирами' },
      c: { key: 'c', short: 'У', label: '🍌 Добор углеводов', bannerPrefix: 'Готовые продукты для добора углеводов' },
    };
    const boostMeta = (boostMacro && boostTarget > 0) ? BOOST_META_MAP[boostMacro] : null;
    let activeCat = boostMeta ? '__macro_boost' : 'all';
    const PEREK_PROXY_URL = WORKER_BASE_URL;
    let offQuery = '';
    let offResults = [];
    let offLoading = false;
    let offError = '';
    let scannerOpen = false;
    let scannerTarget = 'off'; // 'off' | 'recipe'
    let scannerStream = null;
    let scannerTimer = null;
    let scannerZxingReader = null;
    let crOnlineResults = [];
    let crOnlineLoading = false;
    let crOnlineError = '';

    const BARCODE_SVG = uiIcon('barcode_scan', 'ui-icon-scan');

    const stopScanner = () => {
      if (scannerTimer) { clearTimeout(scannerTimer); scannerTimer = null; }
      if (scannerZxingReader) {
        try { scannerZxingReader.reset(); } catch (_) {}
        scannerZxingReader = null;
      }
      if (scannerStream) {
        try { scannerStream.getTracks().forEach(t => t.stop()); } catch (_) {}
        scannerStream = null;
      }
      if (activeBarcodeStop === stopScanner) activeBarcodeStop = null;
    };

    const handleBarcodeFound = (rawCode) => {
      const digits = String(rawCode || '').replace(/\D/g, '');
      if (!/^\d{8,14}$/.test(digits)) return false;
      stopScanner();
      scannerOpen = false;
      try { tg?.HapticFeedback?.notificationOccurred('success'); } catch (_) {}
      try { navigator.vibrate?.(60); } catch (_) {}
      showToast(`📷 Штрихкод ${digits} считан! Ищем товар…`);
      if (scannerTarget === 'recipe') {
        searchRecipeOnline(digits, true);
      } else {
        searchOpenFoodFacts(digits);
      }
      return true;
    };

    const startScanner = async () => {
      stopScanner();
      activeBarcodeStop = stopScanner;
      const videoEl = document.getElementById('barcode-video');
      const statusEl = document.getElementById('barcode-status');
      if (!videoEl) return;
      const setStatus = (txt) => { if (statusEl) statusEl.textContent = txt; };

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setStatus('Живая камера недоступна - нажми «📸 По фото» справа.');
        return;
      }

      setStatus('Открываем камеру…');
      try {
        scannerStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch (_) {
        setStatus('Нет доступа к камере - разреши камеру или нажми «📸 По фото».');
        return;
      }

      if (!scannerOpen) { stopScanner(); return; }
      videoEl.srcObject = scannerStream;
      videoEl.setAttribute('playsinline', 'true');
      try { await videoEl.play(); } catch (_) {}

      // 1. Нативный BarcodeDetector (Android Chrome / Edge / WebView - мгновенно)
      let useNative = false;
      if ('BarcodeDetector' in window) {
        try {
          const fmts = typeof window.BarcodeDetector.getSupportedFormats === 'function'
            ? await window.BarcodeDetector.getSupportedFormats()
            : ['ean_13', 'ean_8'];
          if (Array.isArray(fmts) && fmts.includes('ean_13')) useNative = true;
        } catch (_) {}
      }

      if (useNative) {
        setStatus('Наведи на штрихкод упаковки…');
        const detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] });
        const tick = async () => {
          if (!scannerOpen || !scannerStream) return;
          try {
            if (videoEl.readyState >= 2) {
              const found = await detector.detect(videoEl);
              if (found && found.length > 0 && handleBarcodeFound(found[0].rawValue)) return;
            }
          } catch (_) {}
          scannerTimer = setTimeout(tick, 180);
        };
        tick();
        return;
      }

      // 2. Кросс-платформенный fallback ZXing (iPhone Safari / iOS Telegram WebView / Firefox)
      setStatus('Подключаем распознавание штрихкодов…');
      try {
        const ZXing = await loadZxingLib();
        if (!scannerOpen || !scannerStream) { stopScanner(); return; }
        const hints = new Map();
        if (ZXing.DecodeHintType && ZXing.BarcodeFormat) {
          hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [
            ZXing.BarcodeFormat.EAN_13,
            ZXing.BarcodeFormat.EAN_8,
            ZXing.BarcodeFormat.UPC_A,
            ZXing.BarcodeFormat.UPC_E,
            ZXing.BarcodeFormat.CODE_128,
          ]);
        }
        scannerZxingReader = new ZXing.BrowserMultiFormatReader(hints, 220);
        setStatus('Наведи на штрихкод упаковки…');
        scannerZxingReader.decodeFromStream(scannerStream, videoEl, (result) => {
          if (result && result.getText) {
            handleBarcodeFound(result.getText());
          }
        });
      } catch (_) {
        setStatus('Не удалось загрузить сканер - нажми «📸 По фото» справа.');
      }
    };
    let aiParseText = '';
    let aiParseLoading = false;
    let aiParseStage = '';
    let aiParseError = '';
    let aiParseResult = null;
    let editingRec = opts.editRecipeId
      ? (state.customRecipes || []).find(x => x.id === opts.editRecipeId) || null
      : null;
    if (editingRec) {
      document.getElementById('modal-title').textContent = 'Редактировать рецепт';
      document.getElementById('modal-subtitle').textContent = 'Поменяй граммовки, замени бренд/продукт и сохрани в книгу';
    }
    const extractItemsFromRec = (rec) => {
      if (!rec) return [];
      if (Array.isArray(rec.rawItems) && rec.rawItems.length > 0) {
        return rec.rawItems.map(x => ({ ...x }));
      }
      return (rec.ingredients || []).map(ing => {
        const db = window.INGREDIENTS_DB[ing.id];
        if (db) {
          return {
            id: `ing_${ing.id}`,
            name: db.name,
            unit: db.unit || 'г',
            qty: ing.qty || 100,
            kcal: db.kcal || 0,
            p: db.p || 0,
            f: db.f || 0,
            c: db.c || 0,
          };
        }
        return {
          id: ing.id,
          name: ing.customName || ing.id,
          unit: ing.customUnit || 'г',
          qty: ing.qty || 100,
          kcal: ing.customKcal || 0,
          p: ing.customP || 0,
          f: ing.customF || 0,
          c: ing.customC || 0,
        };
      });
    };
    let crName = editingRec ? (editingRec.name || '') : '';
    let crPhoto = editingRec ? (editingRec.photo || '') : '';
    let crSteps = (editingRec && Array.isArray(editingRec.steps) && editingRec.steps.length > 0)
      ? editingRec.steps.map(s => String(s))
      : [];
    let crIngQuery = '';
    let crIngCat = 'all';
    let crItems = editingRec ? extractItemsFromRec(editingRec) : [];
    let crCustomOpen = false;
    let crCustomDraft = { name: '', qty: 100, unit: 'г', kcal: '', p: '', f: '', c: '', saveToMine: true };
    let crCookedG = editingRec && editingRec.cookedG ? String(editingRec.cookedG) : '';
    let crEatenG = editingRec && editingRec.eatenG ? Number(editingRec.eatenG) : 250;
    let crEatenTouched = Boolean(editingRec && editingRec.eatenG);
    const syncDefaultCrEaten = () => {
      if (crEatenTouched || crItems.length === 0) return;
      const calc = window.RationEngine.calcCustomRecipeMacros(crItems, Number(crCookedG) || 0);
      crEatenG = Math.max(10, Math.min(250, calc.finalCookedG));
    };
    let recipeSubView = opts.recipeSubView || ((!editingRec && (state.customRecipes || []).length > 0) ? 'list' : 'builder');

    const compressRecipePhotoFile = (file) => new Promise((resolve, reject) => {
      if (!file) return reject(new Error('Файл не выбран'));
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const maxSide = 640;
          let w = img.naturalWidth || img.width || maxSide;
          let h = img.naturalHeight || img.height || maxSide;
          if (w > maxSide || h > maxSide) {
            if (w >= h) {
              h = Math.max(1, Math.round((h * maxSide) / w));
              w = maxSide;
            } else {
              w = Math.max(1, Math.round((w * maxSide) / h));
              h = maxSide;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.74);
          URL.revokeObjectURL(url);
          resolve(dataUrl);
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Не удалось прочитать изображение'));
      };
      img.src = url;
    });

    const mapPerekFood = (f, idx = 0) => {
      const p100 = f.per100 || {};
      const brandName = f.brand && f.brand.name ? ` (${f.brand.name})` : '';
      const srv = Array.isArray(f.servings) && f.servings[0] && Number(f.servings[0].grams) > 0
        ? Math.round(Number(f.servings[0].grams))
        : 100;
      const emoji = f.type === 'chain' ? '🍔' : (f.type === 'branded' ? '🏷️' : '🥗');
      return {
        id: f.id ? `pk_${f.id}` : `pk_${Date.now()}_${idx}`,
        perekId: f.id || null,
        name: `${String(f.name || '').trim()}${brandName}`,
        emoji,
        photo: '',
        cat: 'perek.us',
        unit: f.unit === 'мл' ? 'мл' : 'г',
        defaultQty: srv,
        servingLabel: f.servings?.[0]?.label || '',
        kcal: Math.round(Number(p100.kcal) || 0),
        p: Number((Number(p100.protein) || 0).toFixed(1)),
        f: Number((Number(p100.fat) || 0).toFixed(1)),
        c: Number((Number(p100.carbs) || 0).toFixed(1)),
        sourceUrl: f.url || 'https://perek.us/food',
        isPerek: true,
      };
    };

    const searchOpenFoodFactsBarcodeFallback = async (digits) => {
      const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(digits)}.json?fields=code,product_name,product_name_ru,brands,nutriments,image_front_small_url`;
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 8000);
      const resp = await fetch(url, { signal: ctrl.signal });
      clearTimeout(t);
      if (!resp.ok) return [];
      const data = await resp.json();
      const pr = data?.product;
      if (!pr || data.status !== 1) return [];
      const title = String(pr.product_name_ru || pr.product_name || '').trim();
      const n = pr.nutriments || {};
      if (!title || (n['energy-kcal_100g'] == null && n.proteins_100g == null && n.carbohydrates_100g == null)) return [];
      const p = Number((Number(n.proteins_100g) || 0).toFixed(1));
      const f = Number((Number(n.fat_100g) || 0).toFixed(1));
      const c = Number((Number(n.carbohydrates_100g) || 0).toFixed(1));
      const kcal = Math.round(n['energy-kcal_100g'] != null ? Number(n['energy-kcal_100g']) : (p * 4 + f * 9 + c * 4));
      const rawBrand = Array.isArray(pr.brands) ? pr.brands[0] : (pr.brands ? String(pr.brands).split(',')[0] : '');
      const brand = rawBrand && rawBrand.trim() ? ` (${rawBrand.trim()})` : '';
      return [{
        id: `off_${pr.code || digits}`,
        name: `${title}${brand}`,
        emoji: '🌐',
        photo: pr.image_front_small_url || '',
        cat: 'Open Food Facts',
        unit: 'г',
        defaultQty: 100,
        kcal, p, f, c,
      }];
    };

    const searchOpenFoodFactsFallback = async (clean) => {
      const digitsOnly = String(clean || '').replace(/\s+/g, '');
      if (/^\d{8,14}$/.test(digitsOnly)) {
        return searchOpenFoodFactsBarcodeFallback(digitsOnly);
      }
      const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(clean)}&page_size=14&fields=code,product_name,brands,nutriments,image_front_small_url`;
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 8000);
      const resp = await fetch(url, { signal: ctrl.signal });
      clearTimeout(t);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      const items = data.hits || data.products || [];
      return items
        .filter(pr => pr.product_name && pr.nutriments && (pr.nutriments['energy-kcal_100g'] != null || pr.nutriments.proteins_100g != null || pr.nutriments.carbohydrates_100g != null))
        .map((pr, i) => {
          const n = pr.nutriments || {};
          const p = Number((Number(n.proteins_100g) || 0).toFixed(1));
          const f = Number((Number(n.fat_100g) || 0).toFixed(1));
          const c = Number((Number(n.carbohydrates_100g) || 0).toFixed(1));
          const kcal = Math.round(n['energy-kcal_100g'] != null ? Number(n['energy-kcal_100g']) : (p * 4 + f * 9 + c * 4));
          const rawBrand = Array.isArray(pr.brands) ? pr.brands[0] : (pr.brands ? String(pr.brands).split(',')[0] : '');
          const brand = rawBrand && rawBrand.trim() ? ` (${rawBrand.trim()})` : '';
          return {
            id: pr.code ? `off_${pr.code}` : `off_${Date.now()}_${i}`,
            name: `${String(pr.product_name).trim()}${brand}`,
            emoji: '🌐',
            photo: pr.image_front_small_url || '',
            cat: 'Open Food Facts',
            unit: 'г',
            defaultQty: 100,
            kcal, p, f, c,
          };
        });
    };

    const searchOpenFoodFacts = async (term) => {
      const clean = (term || '').trim();
      if (clean.length < 2) { showToast('Введи название продукта или штрихкод (например: воппер, сырок, 4606068171360).'); return; }
      offQuery = clean;
      offLoading = true;
      offError = '';
      renderModalBody();
      try {
        const digitsOnly = clean.replace(/\s+/g, '');
        const isBarcode = /^\d{8,14}$/.test(digitsOnly);
        const endpoint = isBarcode
          ? `${PEREK_PROXY_URL}/v1/barcode/${digitsOnly}`
          : `${PEREK_PROXY_URL}/v1/search?q=${encodeURIComponent(clean)}&limit=15`;
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 9000);
        const resp = await fetch(endpoint, { signal: ctrl.signal });
        clearTimeout(t);

        if (resp.status === 429) {
          const waitSec = resp.headers.get('Retry-After');
          offResults = await searchOpenFoodFactsFallback(clean);
          if (offResults.length === 0) offError = `Лимит онлайн-поиска временно исчерпан${waitSec ? ` (попробуй через ${waitSec} с)` : ''}.`;
        } else if (resp.status === 404 && isBarcode) {
          const errData = await resp.json().catch(() => ({}));
          offResults = await searchOpenFoodFactsBarcodeFallback(digitsOnly).catch(() => []);
          if (offResults.length === 0) {
            if (errData.product && errData.product.name) {
              offError = `По штрихкоду найден «${errData.product.name}», но без КБЖУ - попробуй найти его по названию.`;
            } else {
              offError = 'Товар с таким штрихкодом не найден ни в РФ, ни в мировой базе - попробуй поиск по названию или добавь вручную.';
            }
          }
        } else if (!resp.ok) {
          offResults = await searchOpenFoodFactsFallback(clean);
        } else {
          const data = await resp.json();
          const list = isBarcode ? (data.food ? [data.food] : []) : (Array.isArray(data.foods) ? data.foods : []);
          offResults = list.map((f, i) => mapPerekFood(f, i));
          if (offResults.length === 0) {
            offResults = await searchOpenFoodFactsFallback(clean).catch(() => []);
          }
          if (offResults.length === 0) {
            offError = 'Ничего не нашлось - попробуй другое название или ИИ-разбор ниже.';
          }
        }
      } catch (_) {
        try {
          offResults = await searchOpenFoodFactsFallback(clean);
          if (offResults.length === 0) offError = 'Ничего не нашлось - попробуй «База» или «➕ Своё».';
        } catch (__) {
          offError = 'Нет связи с онлайн-базой. Проверь интернет или используй «База» / «➕ Своё».';
        }
      } finally {
        offLoading = false;
        renderModalBody();
      }
    };

    const addItemToRecipe = (item) => {
      if (!item) return;
      const qty = item.defaultQty || (item.unit === 'шт' ? 2 : 100);
      crItems.push({
        id: item.id || `cr_it_${Date.now()}`,
        name: item.name,
        unit: item.unit || 'г',
        qty,
        kcal: Number(item.kcal) || 0,
        p: Number(item.p) || 0,
        f: Number(item.f) || 0,
        c: Number(item.c) || 0,
      });
      syncDefaultCrEaten();
      recordRecentFood(item, qty);
      saveState();
    };

    const searchRecipeOnline = async (term, autoAddSingle = false) => {
      const clean = (term || '').trim();
      if (clean.length < 2) { showToast('Введи название продукта или отсканируй штрихкод.'); return; }
      crIngQuery = clean;
      crOnlineLoading = true;
      crOnlineError = '';
      crOnlineResults = [];
      renderModalBody();
      try {
        const digitsOnly = clean.replace(/\s+/g, '');
        const isBarcode = /^\d{8,14}$/.test(digitsOnly);
        const endpoint = isBarcode
          ? `${PEREK_PROXY_URL}/v1/barcode/${digitsOnly}`
          : `${PEREK_PROXY_URL}/v1/search?q=${encodeURIComponent(clean)}&limit=12`;
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 9000);
        const resp = await fetch(endpoint, { signal: ctrl.signal });
        clearTimeout(t);
        let found = [];
        if (resp.ok) {
          const data = await resp.json();
          const list = isBarcode ? (data.food ? [data.food] : []) : (Array.isArray(data.foods) ? data.foods : []);
          found = list.map((f, i) => mapPerekFood(f, i));
        }
        if (found.length === 0) {
          found = await searchOpenFoodFactsFallback(clean).catch(() => []);
        }
        if (found.length === 0) {
          crOnlineError = isBarcode
            ? 'Товар с таким штрихкодом не найден - попробуй поиск по названию или нажми «➕ Свой продукт».'
            : 'В онлайн-базе ничего не нашлось - попробуй другое название или нажми «➕ Свой продукт».';
        } else if (autoAddSingle && found.length === 1) {
          addItemToRecipe(found[0]);
          crIngQuery = '';
          crOnlineResults = [];
          showToast(`✅ Добавили в рецепт: ${found[0].name}`);
        } else {
          crOnlineResults = found;
        }
      } catch (_) {
        crOnlineResults = await searchOpenFoodFactsFallback(clean).catch(() => []);
        if (crOnlineResults.length === 0) crOnlineError = 'Нет связи с онлайн-базой - используй локальный поиск или «➕ Свой продукт».';
      } finally {
        crOnlineLoading = false;
        renderModalBody();
      }
    };

    const compressImageToDataUrl = (file) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read_failed'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('img_failed'));
        img.onload = () => {
          const maxSide = 1024;
          let w = img.width, h = img.height;
          if (w > maxSide || h > maxSide) {
            if (w >= h) { h = Math.round(h * maxSide / w); w = maxSide; }
            else { w = Math.round(w * maxSide / h); h = maxSide; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });

    const runPerekAiParse = async ({ text = '', imageDataUrl = '' } = {}) => {
      const cleanText = (text || '').trim();
      if (!cleanText && !imageDataUrl) {
        showToast('Напиши, что ты съел, или выбери фото тарелки.');
        return;
      }
      aiParseLoading = true;
      aiParseError = '';
      aiParseResult = null;
      aiParseStage = imageDataUrl ? 'Распознаю фото тарелки...' : 'Считаю КБЖУ...';
      renderModalBody();
      try {
        const body = {};
        if (cleanText) body.text = cleanText;
        if (imageDataUrl) body.image = imageDataUrl;
        const fetchWithTimeout = async (url, opts = {}, ms = 25000) => {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), ms);
          try {
            return await fetch(url, { ...opts, signal: ctrl.signal });
          } finally {
            clearTimeout(timer);
          }
        };
        let resp = await fetchWithTimeout(`${PEREK_PROXY_URL}/v1/parse`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }, 30000);
        if (resp.status === 429) {
          throw new Error('Лимит ИИ-разборов на сегодня/месяц исчерпан - воспользуйся обычным поиском выше.');
        }
        let data = await resp.json().catch(() => ({}));
        let polls = 0;
        while (resp.status === 202 && data.id && polls < 8) {
          polls++;
          const stMap = { recognizing: 'Распознаю блюда...', researching: 'Уточняю граммовки и КБЖУ...', composition: 'Финализирую состав...' };
          aiParseStage = stMap[data.stage] || 'Обрабатываю...';
          renderModalBody();
          resp = await fetchWithTimeout(`${PEREK_PROXY_URL}/v1/parse/${encodeURIComponent(data.id)}?wait=15`, {}, 25000);
          data = await resp.json().catch(() => ({}));
        }
        if (!resp.ok && resp.status !== 200) {
          throw new Error(data.message || data.error || 'Не удалось разобрать блюдо.');
        }
        if (data.no_food) {
          aiParseError = 'На фото или в тексте не удалось распознать еду - попробуй уточнить.';
        } else if (data.question && (!data.items || data.items.length === 0)) {
          aiParseError = `Уточнение: ${data.question}`;
        } else if (Array.isArray(data.items) && data.items.length > 0) {
          aiParseResult = data;
        } else {
          aiParseError = 'Не удалось определить состав - попробуй описать подробнее (например: «200 г гречки и 2 яйца»).';
        }
      } catch (err) {
        aiParseError = err?.message || 'Ошибка ИИ-разбора. Попробуй обычный поиск выше.';
      } finally {
        aiParseLoading = false;
        aiParseStage = '';
        renderModalBody();
      }
    };

    const getCatalog = () => {
      const fromCustom = (state.customFoods || []).map(f => ({ ...f, isUser: true }));
      const fromExtras = window.EXTRAS_DB || [];
      const fromIngs = Object.entries(window.INGREDIENTS_DB).map(([id, db]) => ({
        id: `ing_${id}`,
        name: db.name,
        emoji: '🛒',
        cat: db.cat,
        unit: db.unit,
        defaultQty: db.unit === 'шт' ? 1 : 100,
        kcal: db.kcal || 0,
        p: db.p || 0,
        f: db.f || 0,
        c: db.c || 0,
      }));
      return [...fromCustom, ...fromExtras, ...fromIngs];
    };

    let lastRenderedViewKey = '';

    const getCrCatalogMatches = (catalog, recentList, frequentList) => {
      const crQ = crIngQuery.trim().toLowerCase();
      if (crOnlineResults.length > 0) {
        return crOnlineResults.slice(0, 12);
      }
      if (crQ.length >= 1) {
        const seenCr = new Set();
        return [...frequentList, ...catalog].filter(i => {
          const k = String(i.name || '').trim().toLowerCase();
          if (seenCr.has(k) || !k.includes(crQ)) return false;
          seenCr.add(k);
          return true;
        }).slice(0, 12);
      }
      if (crIngCat === '__my_custom') {
        return catalog.filter(i => i.isUser).slice(0, 20);
      }
      if (crIngCat === '__frequent') return frequentList.slice(0, 15);
      if (crIngCat === '__recent') return recentList.slice(0, 15);
      return catalog.filter(i => i.id.startsWith('ing_') && (crIngCat === 'all' || i.cat === crIngCat)).slice(0, 12);
    };

    const renderCrSearchItemsHtml = (matches) => matches.map(item => `
      <button type="button" class="cr-pick-row" data-cr-add="${escapeHtml(item.id)}">
        <div class="cr-pick-info">
          <div class="cr-pick-name">${item.isUser ? '⭐ ' : (item.isPerek || item.cat === 'Open Food Facts' ? '🌐 ' : '')}${escapeHtml(item.name)}</div>
          <div class="cr-pick-macros tabular">на ${item.unit === 'шт' ? '1 шт' : '100 ' + item.unit}: <strong>${Math.round(item.kcal)} ккал</strong> · Б ${item.p} / Ж ${item.f} / У ${item.c}</div>
        </div>
        <span class="cr-pick-plus">+</span>
      </button>
    `).join('') || `
      <div style="padding:10px; text-align:center; font-size:12.5px; color:var(--ink-muted);">
        <div style="margin-bottom:8px;">Нет в локальной базе — нажми <strong>🌐</strong> для поиска онлайн, <strong>сканер</strong> или добавь продукт вручную.</div>
        <button type="button" id="btn-cr-empty-custom" class="btn-secondary" style="width:auto; min-height:36px; padding:6px 12px; font-size:12.5px; margin:0 auto;">
          ➕ Добавить ${crIngQuery.trim() ? `«${escapeHtml(crIngQuery.trim())}»` : 'свой продукт'} вручную
        </button>
      </div>
    `;

    const renderCrMacroSummaryHtml = (calc, plate, eatenNum) => {
      const rawPer100Kcal = calc.rawWeightG > 0 ? Math.round((calc.total.kcal * 100) / calc.rawWeightG) : calc.per100.kcal;
      const diffNote = (calc.rawWeightG > 0 && rawPer100Kcal !== calc.per100.kcal)
        ? ` <span style="font-weight:600; opacity:0.85;">(было ${rawPer100Kcal} на 100 г сырого)</span>`
        : '';
      return `
        <div style="padding-bottom:6px; margin-bottom:6px; border-bottom:1px dashed var(--border-strong);">
          <div style="font-size:11.5px; font-weight:600; color:var(--ink-muted);">Всего в блюде (${calc.rawWeightG} г сырого → ${calc.finalCookedG} г готового)</div>
          <div style="font-weight:700; font-size:13px;">${calc.total.kcal} ккал · Б ${calc.total.p} / Ж ${calc.total.f} / У ${calc.total.c}</div>
        </div>
        <div>
          <div style="font-size:11.5px; font-weight:600; color:var(--ink-muted);">На 100 г готового${diffNote}</div>
          <div style="font-weight:700; font-size:14px;">${calc.per100.kcal} ккал · Б ${calc.per100.p} / Ж ${calc.per100.f} / У ${calc.per100.c}</div>
        </div>
        <div style="border-top:1px dashed var(--border-strong); padding-top:6px; margin-top:6px;">
          <div style="font-size:11.5px; font-weight:600; color:var(--brand-hover);">В твоей тарелке (${eatenNum} г)</div>
          <div style="font-weight:700; font-size:15px; color:var(--brand-hover);">${plate.kcal} ккал · Б ${plate.p} / Ж ${plate.f} / У ${plate.c}</div>
        </div>
      `;
    };

    const updateCrMacrosUI = () => {
      const crCalc = window.RationEngine.calcCustomRecipeMacros(crItems, Number(crCookedG) || 0);
      const crEatenNum = Math.max(1, Number(crEatenG) || 250);
      const crPlate = {
        kcal: Math.round(crCalc.per100.kcal * crEatenNum / 100),
        p: Math.round(crCalc.per100.p * crEatenNum / 100),
        f: Math.round(crCalc.per100.f * crEatenNum / 100),
        c: Math.round(crCalc.per100.c * crEatenNum / 100),
      };
      crItems.forEach((it, idx) => {
        const rowEl = document.querySelector(`[data-cr-row-macros="${idx}"]`);
        if (!rowEl) return;
        const m = it.unit === 'шт' ? it.qty : (it.qty / 100);
        const ik = Math.round((it.kcal || 0) * m);
        const ip = Math.round((it.p || 0) * m);
        const ifat = Math.round((it.f || 0) * m);
        const ic = Math.round((it.c || 0) * m);
        rowEl.textContent = `${ik} ккал · Б ${ip} / Ж ${ifat} / У ${ic}`;
      });
      const weightsEl = document.getElementById('cr-weights-info');
      if (weightsEl) {
        weightsEl.innerHTML = `<span>Сырой вес: <strong>${crCalc.rawWeightG} г</strong></span><span>Авто-оценка готового: <strong>~${crCalc.estCookedG} г</strong> (×${crCalc.yieldRatio})</span>`;
      }
      const cookedInp = document.getElementById('cr-cooked-g');
      if (cookedInp) cookedInp.placeholder = String(crCalc.estCookedG);
      const presetsEl = document.getElementById('cr-eaten-presets');
      if (presetsEl) {
        presetsEl.innerHTML = `${[2, 3, 4].map(parts => {
          const pg = Math.max(10, Math.round(crCalc.finalCookedG / parts));
          return `<button type="button" class="custom-period-chip ${crEatenNum === pg ? 'active' : ''}" data-cr-eaten-preset="${pg}">1/${parts} (${pg} г)</button>`;
        }).join('')}<button type="button" class="custom-period-chip ${crEatenNum === crCalc.finalCookedG ? 'active' : ''}" data-cr-eaten-preset="${crCalc.finalCookedG}">Всё (${crCalc.finalCookedG} г)</button>`;
        presetsEl.querySelectorAll('[data-cr-eaten-preset]').forEach(btn => {
          btn.addEventListener('click', () => {
            crEatenG = Math.max(10, Number(btn.dataset.crEatenPreset) || 250);
            const eatenInp = document.getElementById('cr-eaten-g');
            if (eatenInp) eatenInp.value = String(crEatenG);
            updateCrMacrosUI();
          });
        });
      }
      const summaryEl = document.getElementById('cr-macro-summary');
      if (summaryEl) {
        summaryEl.innerHTML = renderCrMacroSummaryHtml(crCalc, crPlate, crEatenNum);
      }
      const saveDiaryBtn = document.getElementById('btn-save-custom-recipe');
      if (saveDiaryBtn) {
        saveDiaryBtn.textContent = `Сохранить и в дневник (${crEatenNum} г)`;
      }
    };

    const renderModalBody = () => {
      const modalSheetEl = document.querySelector('#recipe-modal .modal-sheet');
      const modalBodyEl = document.getElementById('modal-body');
      const pickerListEl = modalBodyEl?.querySelector('.extra-picker-list');
      const viewKey = `${mode}:${recipeSubView}`;
      const sameView = lastRenderedViewKey === viewKey;
      const prevScrollTop = (modalSheetEl && sameView) ? modalSheetEl.scrollTop : 0;
      const prevBodyScrollTop = (modalBodyEl && sameView) ? modalBodyEl.scrollTop : 0;
      const prevPickerScrollTop = (pickerListEl && sameView) ? pickerListEl.scrollTop : 0;
      lastRenderedViewKey = viewKey;
      const q = query.trim().toLowerCase();
      const catalog = getCatalog();
      const recentList = frozenRecentList;
      const frequentList = frozenFrequentList;
      const hasRecents = recentList.length > 0;
      const cats = [
        ...(boostMeta ? [
          { id: '__macro_boost', label: boostMeta.label },
        ] : []),
        ...(hasRecents ? [
          { id: '__frequent', label: '⭐ Частые' },
          { id: '__recent', label: '🕒 Недавние' },
        ] : []),
        { id: 'all', label: 'Все' },
        { id: 'Мои рецепты', label: '🍳 Мои рецепты' },
        { id: 'Сладости', label: '🍫 Сладости' },
        { id: 'Фитнес', label: '💪 Фитнес' },
        { id: 'Напитки', label: '☕ Напитки' },
        { id: 'Молочка', label: '🥛 Молочка' },
        { id: 'Фрукты и орехи', label: '🍎 Фрукты/орехи' },
        { id: 'Кафе и фастфуд', label: '🍔 Кафе' },
      ];
      let filtered = [];
      const RAW_PANTRY_RE = /сыр(ой|ая|ое)\b|фарш|филе\s+(кур|инд|говя|свин|лосос|сёмг|форел|минт|треск)|грудк.*сыр|окороч|голень|рёбр|ребр|лопатк|вырезк|шейк|корейк|крыл|субпрод|печень\s+(кур|говя|свин)|сердечк|желудк|крупа|мука\b|макарон|спагетти|вермишел|лапша|греч|овсян|булгур|кус.?кус|пшено|перлов|ячнев|чечевиц|нут\b|горох\s+сух|фасоль\s+сух|желатин|дрожж|крахмал|какао.?порош|сода|уксус|горчиц|томатн.*паст|сахар\b|соль\b|яйц[оа]\s+сыр/i;
      const isEdibleMacroSnack = (it, macroKey) => {
        const cat = String(it.cat || '');
        const name = String(it.name || '');
        if (RAW_PANTRY_RE.test(name)) return false;

        if (macroKey === 'p') {
          const pVal = Number(it.p) || 0;
          if (it.unit === 'шт' ? pVal < 5 : pVal < 8) return false;
          if (/бакале|круп|масла|соус|овощ|хлеб|специ/i.test(cat)) return false;
          if (/масло\b/i.test(name)) return false;
          if (/фитнес|молочк|мои рецепты|кафе|фрукты и орехи|напитки/i.test(cat)) return true;
          if (/протеин|творог|йогурт|скир|экспонент|кефир|ряженк|тунец|сардин|шпрот|консерв|яйц.*вар|омлет|сыр\b|моцарелл|пармезан|брынз|фета|сулугуни|батончик|печенье\s+прот|ветчин|балык|буженин|креветк|кальмар|крабов|эдамаме|хумус|арахис|миндал|кешью|грецк|тыквен.*семеч|семена\s+чиа|семена\s+льна/i.test(name)) {
            return true;
          }
          return !/мясо и рыба/i.test(cat);
        }

        if (macroKey === 'f') {
          const fVal = Number(it.f) || 0;
          if (it.unit === 'шт' ? fVal < 4 : fVal < 10) return false;
          if (/бакале|круп|мясо и рыба|масла|соус|специ|напитк/i.test(cat)) return false;
          if (/масло\s+(подсолн|растит|кокос|кукуруз|рапсов)|майонез|маргарин/i.test(name)) return false;
          return true;
        }

        if (macroKey === 'c') {
          const cVal = Number(it.c) || 0;
          if (it.unit === 'шт' ? cVal < 8 : cVal < 10) return false;
          if (/бакале|круп|мясо и рыба|масла|соус|специ/i.test(cat)) return false;
          if (/картофел(?!.*фри)|свёкл|свекл|капуст|лук\b|чеснок|морков|кабач|баклаж|шпинат|броккол|вино\b|пиво\b|энергетик/i.test(name)) return false;
          return true;
        }

        return false;
      };
      const calcBoostQty = (it, macroKey) => {
        const mVal = Math.max(1, Number(it[macroKey]) || 1);
        if (it.unit === 'шт') {
          return Math.max(1, Math.min(6, Math.round(boostTarget / mVal)));
        }
        const rawG = (boostTarget / mVal) * 100;
        const rounded = Math.round(rawG / 5) * 5;
        const minG = macroKey === 'f' ? 10 : 15;
        const maxG = macroKey === 'f' ? 250 : 400;
        return Math.max(minG, Math.min(maxG, rounded));
      };
      const scoreBoostItem = (it, macroKey) => {
        const val = Number(it[macroKey]) || 0;
        const base = it.unit === 'шт' ? val * 1.6 : val;
        const cat = String(it.cat || '');
        if (macroKey === 'f') {
          const isCleanFat = /фрукты и орехи|орехи и снеки|фитнес|молочк/i.test(cat);
          const isTreat = /сладост|кафе/i.test(cat);
          return base + (isCleanFat ? 18 : 0) - (isTreat ? 14 : 0);
        }
        if (macroKey === 'c') {
          const fVal = Number(it.f) || 0;
          const isCleanCarb = /фрукты и орехи|фитнес|хлеб|овощи и фрукты/i.test(cat);
          return base - fVal * 0.9 + (isCleanCarb ? 14 : 0);
        }
        return base;
      };
      if (!q && activeCat === '__macro_boost' && boostMeta) {
        const pool = hasRecents ? [...frequentList, ...catalog] : catalog;
        const seenNames = new Set();
        const mKey = boostMeta.key;
        filtered = pool
          .filter(it => {
            const k = String(it.name || '').trim().toLowerCase();
            if (!k || seenNames.has(k)) return false;
            if (!isEdibleMacroSnack(it, mKey)) return false;
            seenNames.add(k);
            return true;
          })
          .map(it => {
            const bQty = calcBoostQty(it, mKey);
            const mGain = it.unit === 'шт'
              ? Math.round((Number(it[mKey]) || 0) * bQty)
              : Math.round(((Number(it[mKey]) || 0) * bQty) / 100);
            return { ...it, defaultQty: bQty, _boostGain: mGain };
          })
          .sort((a, b) => scoreBoostItem(b, mKey) - scoreBoostItem(a, mKey))
          .slice(0, 35);
      } else if (!q && activeCat === '__frequent') {
        filtered = frequentList.slice(0, 35);
      } else if (!q && activeCat === '__recent') {
        filtered = recentList.slice(0, 35);
      } else if (!q && activeCat === 'all' && hasRecents) {
        const seenNames = new Set();
        const combined = [];
        frequentList.slice(0, 6).forEach(r => {
          seenNames.add(String(r.name || '').trim().toLowerCase());
          combined.push(r);
        });
        catalog.forEach(c => {
          const k = String(c.name || '').trim().toLowerCase();
          if (!seenNames.has(k)) { seenNames.add(k); combined.push(c); }
        });
        filtered = combined.slice(0, 35);
      } else {
        const pool = hasRecents ? [...frequentList, ...catalog] : catalog;
        const seenNames = new Set();
        filtered = pool.filter(i => {
          const k = String(i.name || '').trim().toLowerCase();
          if (seenNames.has(k)) return false;
          if (!q && activeCat !== 'all' && i.cat !== activeCat) return false;
          if (q && !k.includes(q) && !(i.cat || '').toLowerCase().includes(q)) return false;
          seenNames.add(k);
          return true;
        }).slice(0, 35);
      }

      const crQ = crIngQuery.trim().toLowerCase();
      const hasMyCustomFoods = (state.customFoods || []).length > 0;
      const crCats = [
        ...(hasMyCustomFoods ? [
          { id: '__my_custom', label: 'Мои' },
        ] : []),
        ...(hasRecents ? [
          { id: '__frequent', label: 'Частые' },
          { id: '__recent', label: 'Недавние' },
        ] : []),
        { id: 'all', label: 'Все' },
        { id: 'Мясо и рыба', label: 'Мясо и рыба' },
        { id: 'Бакалея и крупы', label: 'Крупы' },
        { id: 'Молочка и яйца', label: 'Молочка' },
        { id: 'Овощи и фрукты', label: 'Овощи' },
        { id: 'Масла и соусы', label: 'Соусы' },
      ];
      let crCatalogMatches = getCrCatalogMatches(catalog, recentList, frequentList);
      const crCalc = window.RationEngine.calcCustomRecipeMacros(crItems, Number(crCookedG) || 0);
      const crEatenNum = Math.max(1, Number(crEatenG) || 250);
      const crPlate = {
        kcal: Math.round(crCalc.per100.kcal * crEatenNum / 100),
        p: Math.round(crCalc.per100.p * crEatenNum / 100),
        f: Math.round(crCalc.per100.f * crEatenNum / 100),
        c: Math.round(crCalc.per100.c * crEatenNum / 100),
      };

      document.getElementById('modal-body').innerHTML = `
        ${mode !== 'recipe' ? `
          <div class="compact-sheet-topbar">
            <span class="compact-sheet-title">Добавить продукт</span>
            <button type="button" id="btn-compact-sheet-close" class="compact-sheet-close" aria-label="Закрыть">${window.Visuals.icon('x', 15)}</button>
          </div>
          ${sessionAdded.length > 0 ? (() => {
            const sKcal = sessionAdded.reduce((s, x) => s + (x.kcal || 0), 0);
            return `
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; border-radius:10px; background:var(--brand-soft); border:1px solid rgba(22,138,86,0.3); margin-bottom:10px;">
                <div class="tabular" style="font-size:12.5px; color:var(--ink); min-width:0; flex:1;">
                  ✅ Добавлено: <strong>${sessionAdded.length}</strong> (${sKcal} ккал)
                </div>
                <button type="button" id="btn-extra-session-done" class="btn-primary" style="width:auto; min-height:32px; padding:5px 12px; font-size:12px;">Готово</button>
              </div>
            `;
          })() : ''}
          <div class="pill-group modal-tabs-4" style="margin-bottom:10px;">
            <button type="button" class="pill-btn ${mode === 'search' ? 'active' : ''}" id="ex-tab-search">${uiIcon('search_cart')} База</button>
            <button type="button" class="pill-btn ${mode === 'off' ? 'active' : ''}" id="ex-tab-off">${uiIcon('globe')} Онлайн</button>
            <button type="button" class="pill-btn" id="ex-tab-my-recipes">${window.Visuals.icon('book', 14)} Рецепты</button>
            <button type="button" class="pill-btn ${mode === 'custom' ? 'active' : ''}" id="ex-tab-custom">${uiIcon('custom_note')} Своё</button>
          </div>
          ${(() => {
            const targetDayMeals = (resolvedPlanIdx >= 0 ? state.plan?.days?.[resolvedPlanIdx]?.meals : null)
              || state.plan?.days?.[0]?.meals
              || { breakfast: {}, lunch: {}, dinner: {} };
            const mealKeys = Object.keys(targetDayMeals);
            if (!mealKeys.length) return '';
            return `
              <div style="margin-bottom:10px;">
                <div style="font-size:12px; font-weight:600; color:var(--ink-muted); margin-bottom:6px;">Куда добавить</div>
                <div class="extras-suggest-chips" style="gap:6px;">
                  ${mealKeys.map(mk => `
                    <button type="button" class="suggest-chip ${diaryMealKey === mk ? 'active-cat' : ''}" data-diary-target-meal="${mk}" style="${diaryMealKey === mk ? 'background:var(--brand); color:#fff; border-color:var(--brand);' : ''}">${escapeHtml(targetDayMeals[mk]?.extraMealLabel || window.RationEngine.getMealLabel(mk))}</button>
                  `).join('')}
                  <button type="button" class="suggest-chip ${diaryMealKey === 'extra' ? 'active-cat' : ''}" data-diary-target-meal="extra" style="${diaryMealKey === 'extra' ? 'background:var(--brand); color:#fff; border-color:var(--brand);' : ''}">Внепланово</button>
                </div>
              </div>
            `;
          })()}
        ` : ''}

        ${mode === 'search' ? `
          <div class="search-scan-wrap" style="margin-bottom:8px;">
            <input id="extra-search-inp" class="text-input" type="text" placeholder="Поиск: творог, сыр, батончик..." value="${escapeHtml(query)}" />
            <button type="button" id="btn-search-jump-scan" class="search-scan-inline-btn" title="Сканировать штрихкод камерой" aria-label="Сканировать штрихкод">${BARCODE_SVG}</button>
          </div>
          <div class="extras-suggest-chips" style="margin-bottom:10px;">
            ${cats.map(c => `
              <button type="button" class="suggest-chip ${activeCat === c.id && !q ? 'active-cat' : ''}" data-extra-cat="${c.id}" style="${activeCat === c.id && !q ? 'background:var(--brand); color:#fff; border-color:var(--brand);' : ''}">${c.label}</button>
            `).join('')}
          </div>
          ${activeCat === '__macro_boost' && boostMeta && !q ? `
            <div class="extra-boost-banner is-${boostMeta.key}">
              ${boostMeta.bannerPrefix} — вес уже посчитан под <strong>+${boostTarget} г ${boostMeta.short}</strong>
            </div>
          ` : ''}
          <div class="extra-picker-list">
            ${filtered.map((item, idx) => `
              <div class="extra-picker-row">
                <div class="extra-picker-info">
                  <div class="extra-picker-name" style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                    <span>${item.emoji || '🍽️'} ${escapeHtml(item.name)}</span>
                    ${item.isUser ? `
                      <button type="button" class="icon-btn" data-edit-cf="${escapeHtml(item.id)}" title="Редактировать продукт" style="width:24px; height:24px;">${window.Visuals.icon('edit', 12)}</button>
                      <button type="button" class="icon-btn" data-del-cf="${escapeHtml(item.id)}" title="Удалить продукт" style="width:24px; height:24px; font-size:12px;">🗑️</button>
                    ` : ''}
                  </div>
                  <div class="extra-picker-meta tabular">на ${item.unit === 'шт' ? '1 шт' : '100 ' + item.unit}: ${Math.round(item.kcal)} ккал · Б ${item.p} / Ж ${item.f} / У ${item.c}${item._boostGain && boostMeta ? ` · <strong class="extra-boost-gain is-${boostMeta.key}">≈ +${item._boostGain} г ${boostMeta.short}</strong>` : ''}</div>
                </div>
                <div class="extra-picker-actions">
                  <input type="number" class="extra-qty-inp tabular" data-qty-idx="${idx}" min="1" max="2000" value="${item.defaultQty}" />
                  <span class="extra-unit-lbl">${item.unit}</span>
                  <button type="button" class="btn-primary extra-add-btn" data-add-extra-idx="${idx}">+</button>
                </div>
              </div>
            `).join('') || '<div style="padding:14px; text-align:center; color:var(--ink-muted); font-size:13.5px;">Ничего не найдено - попробуй «🌐 Онлайн» или «➕ Своё».</div>'}
          </div>
        ` : mode === 'off' ? `
          <div style="font-size:12.5px; color:var(--ink-muted); margin-bottom:8px;">
            Живой поиск по <strong>77 800+ товарам РФ</strong>, <strong>3,5+ млн штрихкодов мира</strong> и меню сетей.
          </div>
          <div style="display:flex; gap:8px; margin-bottom:10px;">
            <div class="search-scan-wrap">
              <input id="off-search-inp" class="text-input" type="text" placeholder="Название, бренд, код..." value="${escapeHtml(offQuery)}" />
              <button type="button" id="btn-off-scan-barcode" class="search-scan-inline-btn ${scannerOpen && scannerTarget === 'off' ? 'active' : ''}" title="Сканировать штрихкод камерой" aria-label="Сканировать штрихкод">${BARCODE_SVG}</button>
            </div>
            <button type="button" id="btn-off-search" class="btn-primary" style="width:auto; min-height:42px; padding:8px 14px;" ${offLoading ? 'disabled' : ''}>${offLoading ? '...' : 'Найти'}</button>
          </div>
          ${scannerOpen && scannerTarget === 'off' ? `
            <div class="barcode-scanner-box" id="barcode-scanner-box">
              <div class="barcode-video-wrap">
                <video id="barcode-video" playsinline muted autoplay></video>
                <div class="barcode-reticle"><div class="barcode-laser"></div></div>
              </div>
              <div class="barcode-scanner-bar">
                <div class="barcode-scanner-status" id="barcode-status">Открываем камеру…</div>
                <div class="barcode-scanner-actions">
                  <label for="barcode-photo-fallback" class="barcode-bar-btn" style="margin:0;">${uiIcon('camera')} По фото</label>
                  <input id="barcode-photo-fallback" type="file" accept="image/*" capture="environment" style="display:none;" />
                  <button type="button" id="btn-barcode-close" class="barcode-bar-btn" style="display:inline-flex; align-items:center; gap:4px;">${window.Visuals.icon('x', 12)} Закрыть</button>
                </div>
              </div>
            </div>
          ` : ''}
          ${offLoading ? `<div class="geo-progress-bar" style="margin-bottom:10px;"><div class="geo-progress-fill"></div></div>` : ''}
          ${offError ? `<div style="padding:10px; font-size:13px; color:var(--ink-muted); text-align:center;">${offError}</div>` : ''}
          ${offResults.length > 0 ? `
            <div class="extra-picker-list" style="margin-bottom:12px;">
              ${offResults.map((item, idx) => `
                <div class="extra-picker-row">
                  <div style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;">
                    ${item.photo ? `<img class="off-thumb" src="${item.photo}" alt="" loading="lazy" decoding="async" />` : `<span style="font-size:20px; width:34px; text-align:center; flex-shrink:0;">${item.emoji || '🌐'}</span>`}
                    <div class="extra-picker-info" style="min-width:0;">
                      <div class="extra-picker-name">${escapeHtml(item.name)}</div>
                      <div class="extra-picker-meta tabular">
                        на 100 ${item.unit || 'г'}: ${Math.round(item.kcal)} ккал · Б ${item.p} / Ж ${item.f} / У ${item.c}
                        ${item.isPerek ? ` · <a href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--brand-hover); text-decoration:underline;">Данные: perek.us</a>` : ''}
                      </div>
                    </div>
                  </div>
                  <div class="extra-picker-actions">
                    <input type="number" class="extra-qty-inp tabular" data-off-qty-idx="${idx}" min="1" max="2000" value="${item.defaultQty}" />
                    <span class="extra-unit-lbl">${item.unit || 'г'}</span>
                    <button type="button" class="btn-primary extra-add-btn" data-add-off-idx="${idx}">+</button>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <div style="background:var(--surface-soft); border:1px solid var(--border); border-radius:14px; padding:12px; margin-top:8px;">
            <div style="font-weight:700; font-size:13.5px; margin-bottom:4px; display:flex; align-items:center; gap:6px;">${window.Visuals.icon('spark', 15)} Разбор по тексту или фото тарелки</div>
            <div style="font-size:12px; color:var(--ink-muted); margin-bottom:8px;">
              Опиши приём пищи словами или сфоткай тарелку - КБЖУ посчитается автоматически.
            </div>
            <div style="display:flex; gap:6px; align-items:center; margin-bottom:8px;">
              <input id="ai-parse-inp" class="text-input" style="flex:1; min-width:0;" type="text" placeholder="200 г гречки и 2 яйца" value="${escapeHtml(aiParseText)}" ${aiParseLoading ? 'disabled' : ''} />
              <label for="ai-parse-photo" class="btn-secondary" style="width:auto; min-height:42px; padding:8px 11px; margin:0; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;" title="Сфотографировать тарелку">📷</label>
              <input id="ai-parse-photo" type="file" accept="image/*" capture="environment" style="display:none;" ${aiParseLoading ? 'disabled' : ''} />
              <button type="button" id="btn-ai-parse" class="btn-primary" style="width:auto; min-height:42px; padding:8px 12px; flex-shrink:0;" ${aiParseLoading ? 'disabled' : ''}>${aiParseLoading ? '...' : '✨'}</button>
            </div>
            ${aiParseLoading ? `
              <div style="font-size:12.5px; color:var(--brand-hover); font-weight:700; margin-bottom:6px;">⏳ ${escapeHtml(aiParseStage || 'Считаю КБЖУ...')}</div>
              <div class="geo-progress-bar"><div class="geo-progress-fill"></div></div>
            ` : ''}
            ${aiParseError ? `<div style="font-size:12.5px; color:#b45309; padding:6px 0;">${escapeHtml(aiParseError)}</div>` : ''}
            ${aiParseResult && Array.isArray(aiParseResult.items) ? `
              <div style="margin-top:8px; padding-top:8px; border-top:1px dashed var(--border);">
                ${aiParseResult.items.map(it => {
                  const n = it.nutrients || {};
                  const g = Math.round(Number(it.grams) || Number(it.amount) || 100);
                  const u = it.unit === 'мл' ? 'мл' : 'г';
                  return `
                    <div style="display:flex; justify-content:space-between; gap:8px; font-size:12.5px; padding:4px 0;">
                      <span style="font-weight:700;">🍽️ ${escapeHtml(it.name || 'Блюдо')} <span style="color:var(--ink-muted); font-weight:500;">(${g} ${u})</span></span>
                      <span class="tabular" style="color:var(--ink-muted); white-space:nowrap;">${Math.round(n.kcal || 0)} ккал · Б ${Math.round(n.protein || 0)} / Ж ${Math.round(n.fat || 0)} / У ${Math.round(n.carbs || 0)}</span>
                    </div>
                  `;
                }).join('')}
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:8px; flex-wrap:wrap;">
                  <div style="font-size:12px; color:var(--ink-muted);" class="tabular">
                    Итого: <strong>${Math.round(aiParseResult.total?.kcal || 0)} ккал</strong> · <a href="https://perek.us" target="_blank" rel="noopener noreferrer" style="color:var(--brand-hover); text-decoration:underline;">Данные: perek.us</a>
                  </div>
                  <button type="button" id="btn-ai-parse-add-all" class="btn-primary" style="width:auto; min-height:36px; padding:6px 14px; font-size:13px;">✅ Добавить в дневник</button>
                </div>
              </div>
            ` : ''}
          </div>
        ` : mode === 'custom' ? `
          <div style="font-size:13px; color:var(--ink-muted); margin-bottom:10px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <span>${editingCustomFoodId ? '✏️ <strong>Редактирование продукта</strong> - поправь название, граммы или КБЖУ.' : 'Укажи название и КБЖУ на 100 г - продукт сохранится в твоей личной базе и добавится в дневник.'}</span>
            ${editingCustomFoodId ? `<button type="button" id="btn-cancel-edit-cf" class="link-btn" style="font-size:12.5px; flex-shrink:0;">Отмена</button>` : ''}
          </div>
          <div class="stat-field" style="margin-bottom:10px;">
            <label for="cf-name">Название продукта</label>
            <input id="cf-name" type="text" enterkeyhint="next" placeholder="Например: Батончик Bombbar" value="${escapeHtml(cfDraft.name)}" />
          </div>
          <div class="stats-grid" style="margin-top:0; margin-bottom:10px;">
            <div class="stat-field">
              <label for="cf-qty">Съедено (г)</label>
              <input id="cf-qty" class="tabular" type="number" inputmode="decimal" enterkeyhint="next" min="1" max="2000" value="${cfDraft.qty}" />
            </div>
            <div class="stat-field">
              <label for="cf-kcal">Ккал / 100г</label>
              <input id="cf-kcal" class="tabular" type="number" inputmode="decimal" enterkeyhint="next" min="0" max="950" value="${cfDraft.kcal}" />
            </div>
            <div class="stat-field">
              <label for="cf-p">Белки / 100г</label>
              <input id="cf-p" class="tabular" type="number" inputmode="decimal" enterkeyhint="next" min="0" max="100" step="0.5" value="${cfDraft.p}" />
            </div>
          </div>
          <div class="grid-2" style="margin-bottom:12px;">
            <div class="stat-field">
              <label for="cf-f">Жиры / 100г</label>
              <input id="cf-f" class="tabular" type="number" inputmode="decimal" enterkeyhint="next" min="0" max="100" step="0.5" value="${cfDraft.f}" />
            </div>
            <div class="stat-field">
              <label for="cf-c">Углеводы / 100г</label>
              <input id="cf-c" class="tabular" type="number" inputmode="decimal" enterkeyhint="done" min="0" max="100" step="0.5" value="${cfDraft.c}" />
            </div>
          </div>
          <div id="cf-live-preview" class="cf-live-preview tabular"></div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${editingCustomFoodId ? `
              <button type="button" id="btn-save-custom-food-only" class="btn-primary">💾 Сохранить изменения</button>
              <button type="button" id="btn-save-custom-food" class="btn-secondary" style="justify-content:center;">Сохранить и добавить в день</button>
            ` : `
              <button type="button" id="btn-save-custom-food" class="btn-primary">Сохранить и добавить в день</button>
            `}
          </div>
          ${(state.customFoods || []).length > 0 ? `
            <div style="margin-top:16px; padding-top:12px; border-top:1px solid var(--border);">
              <div style="font-size:12px; font-weight:600; color:var(--ink-muted); margin-bottom:8px;">Мои сохранённые продукты</div>
              <div style="display:flex; flex-direction:column; gap:6px;">
                ${state.customFoods.map(cf => `
                  <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; border-radius:10px; background:var(--surface-soft); border:1px solid var(--border);">
                    <div style="min-width:0; flex:1;">
                      <div style="font-weight:600; font-size:13px; color:var(--ink);">${escapeHtml(cf.name)}</div>
                      <div class="tabular" style="font-size:11.5px; color:var(--ink-muted);">на 100 г: ${Math.round(cf.kcal)} ккал · Б ${cf.p} / Ж ${cf.f} / У ${cf.c}</div>
                    </div>
                    <div style="display:flex; gap:4px; flex-shrink:0;">
                      <button type="button" class="icon-btn" data-edit-cf="${escapeHtml(cf.id)}" title="Редактировать" style="width:28px; height:28px;">${window.Visuals.icon('edit', 13)}</button>
                      <button type="button" class="icon-btn" data-del-cf="${escapeHtml(cf.id)}" title="Удалить" style="width:28px; height:28px;">${window.Visuals.icon('trash', 13)}</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        ` : ''}

        ${mode === 'recipe' ? (() => {
          const savedList = Array.isArray(state.customRecipes) ? state.customRecipes : [];
          const showSavedList = recipeSubView === 'list' && savedList.length > 0;
          return `
            ${savedList.length > 0 ? `
              <div class="pill-group" style="margin-bottom:12px; gap:6px;">
                <button type="button" class="pill-btn ${showSavedList ? 'active' : ''}" id="btn-cr-sub-list" style="flex:1; justify-content:center; white-space:nowrap;">
                  📖 Мои (${savedList.length})
                </button>
                <button type="button" class="pill-btn ${!showSavedList ? 'active' : ''}" id="btn-cr-sub-new" style="flex:1; justify-content:center; white-space:nowrap;">
                  ${editingRec ? '✎ Правка' : '➕ Новый рецепт'}
                </button>
              </div>
            ` : ''}

            ${showSavedList ? `
              <div style="font-size:12.5px; color:var(--ink-muted); margin-bottom:10px; line-height:1.4;">
                Выбери свой рецепт - укажи <strong>граммы на весах</strong> для Дневника, поставь в План + Корзину или нажми на название, чтобы поменять состав.
              </div>
              <div style="display:flex; flex-direction:column; gap:10px;">
                ${savedList.map(rec => {
                  const resolvedRec = window.RationEngine.resolveRecipe(rec, state.recipeEdits, null);
                  const cInfo = window.RationEngine.calcRecipeCookedPer100(resolvedRec, 1);
                  const defGrams = rec.eatenG || cInfo.portionCookedG || 250;
                  const ingPreview = (resolvedRec.ingredients || []).map(ing => {
                    const db = window.INGREDIENTS_DB[ing.id];
                    const nm = db ? db.name : (ing.customName || ing.id);
                    const u = db ? db.unit : (ing.customUnit || 'г');
                    return `${nm} ${Math.round(ing.qty)} ${u}`;
                  }).join(', ');
                  return `
                    <div class="panel" style="margin:0; padding:12px;">
                      <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px; margin-bottom:4px;">
                        <button type="button" data-sr-edit="${escapeHtml(rec.id)}" style="background:none; border:none; padding:0; text-align:left; cursor:pointer; flex:1; min-width:0; display:flex; align-items:flex-start; gap:10px;">
                          <img class="cr-list-thumb" src="${escapeHtml(window.Visuals.getRecipePhoto(rec))}" alt="" loading="lazy" />
                          <div style="min-width:0; flex:1;">
                            <div style="font-weight:800; font-size:15px; color:var(--ink);">🍳 ${escapeHtml(rec.name)}</div>
                            <div class="tabular" style="font-size:12px; font-weight:800; color:var(--brand); margin-top:2px;">
                              на 100 г готового: ${cInfo.per100.kcal} ккал · Б ${cInfo.per100.p} / Ж ${cInfo.per100.f} / У ${cInfo.per100.c}
                            </div>
                            ${ingPreview ? `<div style="font-size:12px; color:var(--ink-muted); line-height:1.38; margin-top:4px;">${escapeHtml(ingPreview)}</div>` : ''}
                          </div>
                        </button>
                        <div style="display:flex; gap:4px; flex-shrink:0;">
                          <button type="button" class="icon-btn" data-sr-edit="${escapeHtml(rec.id)}" title="Изменить граммовки или продукты" style="width:30px; height:30px; font-size:13px;">✎</button>
                          <button type="button" class="icon-btn" data-sr-del="${escapeHtml(rec.id)}" title="Удалить рецепт" style="width:30px; height:30px; font-size:13px;">🗑️</button>
                        </div>
                      </div>
                      <div style="display:flex; align-items:center; gap:6px; margin-top:10px; flex-wrap:wrap;">
                        <div style="display:inline-flex; align-items:center; gap:4px;" class="tabular">
                          <input type="number" class="extra-qty-inp" style="width:68px; height:38px;" min="10" max="3000" step="10" value="${defGrams}" data-sr-grams="${escapeHtml(rec.id)}" aria-label="Граммы в дневник" />
                          <span style="font-size:12.5px; font-weight:700; color:var(--ink-muted);">г</span>
                        </div>
                        <button type="button" class="btn-primary" data-sr-to-diary="${escapeHtml(rec.id)}" style="flex:1; min-height:38px; font-size:13px; padding:6px 12px; justify-content:center;">🔥 В дневник</button>
                        <button type="button" class="btn-secondary" data-sr-to-plan="${escapeHtml(rec.id)}" style="min-height:38px; font-size:12.5px; padding:6px 10px; justify-content:center;">📅 В план</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `
          <div style="font-size:12.5px; color:var(--ink-muted); margin-bottom:10px; line-height:1.4;">
            Введи <strong>сырые/сухие</strong> продукты, а потом впиши <strong>вес готового блюда</strong> после готовки - пересчитаем точный КБЖУ на 100 г готового и сохраним в «Мои созданные».
          </div>

          <div class="stat-field" style="margin-bottom:10px;">
            <label for="cr-name">Название блюда</label>
            <input id="cr-name" type="text" placeholder="Например: Моя паста с фаршем" value="${escapeHtml(crName)}" />
          </div>

          ${(() => {
            const previewSrc = window.Visuals.getRecipePhoto({ name: crName || '', meal: crPlanMeal, photo: crPhoto });
            const photoStatus = crPhoto
              ? (crPhoto.startsWith('data:') ? 'Своё фото (загружено)' : 'Картинка выбрана вручную')
              : 'Подберётся автоматически по названию';
            return `
              <div class="cr-photo-card">
                <div class="cr-photo-row">
                  <img class="cr-photo-thumb" src="${escapeHtml(previewSrc)}" alt="Фото блюда" />
                  <div style="min-width:0; flex:1;">
                    <div style="font-size:12px; font-weight:600; color:var(--ink-muted);">Фото блюда</div>
                    <div style="font-size:12px; color:var(--ink-muted); margin-top:2px;">${photoStatus}</div>
                    <div class="cr-photo-actions">
                      <label for="cr-photo-camera" class="cr-photo-btn">${window.Visuals.icon('camera', 13)} Снять</label>
                      <input id="cr-photo-camera" type="file" accept="image/*" capture="environment" style="display:none;" />
                      <label for="cr-photo-upload" class="cr-photo-btn">Загрузить</label>
                      <input id="cr-photo-upload" type="file" accept="image/*" style="display:none;" />
                      ${crPhoto ? `<button type="button" id="btn-cr-photo-reset" class="cr-photo-btn">✕ Сбросить</button>` : ''}
                    </div>
                  </div>
                </div>
              </div>
            `;
          })()}

          <div class="cr-builder-box">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px;">
              <div style="font-size:12.5px; font-weight:600; color:var(--ink-muted);">1. Добавь продукты</div>
              <button type="button" id="btn-cr-toggle-custom" class="cr-photo-btn ${crCustomOpen ? 'is-active' : ''}">${crCustomOpen ? 'Скрыть форму' : '+ Свой продукт'}</button>
            </div>
            ${crCustomOpen ? (() => {
              const perLabel = crCustomDraft.unit === 'шт' ? '1 шт' : `100 ${crCustomDraft.unit}`;
              return `
                <div class="cr-custom-ing-form" id="cr-custom-ing-form">
                  <div style="font-size:12px; font-weight:800; color:var(--ink); margin-bottom:8px;">Добавить свой продукт вручную</div>
                  <div class="stat-field" style="margin-bottom:8px;">
                    <label for="cr-cf-name">Название продукта</label>
                    <input id="cr-cf-name" type="text" placeholder="Например: Устричный соус или Говяжья вырезка" value="${escapeHtml(crCustomDraft.name)}" />
                  </div>
                  <div class="stats-grid" style="margin-top:0; margin-bottom:8px;">
                    <div class="stat-field">
                      <label for="cr-cf-qty">В рецепте</label>
                      <input id="cr-cf-qty" class="tabular" type="number" inputmode="decimal" min="1" max="5000" value="${escapeHtml(String(crCustomDraft.qty))}" />
                    </div>
                    <div class="stat-field">
                      <label for="cr-cf-unit">Ед. изм.</label>
                      <select id="cr-cf-unit" class="select-field" style="min-height:42px; padding:6px 8px; font-size:13.5px;">
                        <option value="г" ${crCustomDraft.unit === 'г' ? 'selected' : ''}>г</option>
                        <option value="мл" ${crCustomDraft.unit === 'мл' ? 'selected' : ''}>мл</option>
                        <option value="шт" ${crCustomDraft.unit === 'шт' ? 'selected' : ''}>шт</option>
                      </select>
                    </div>
                    <div class="stat-field">
                      <label for="cr-cf-kcal" id="cr-cf-kcal-lbl">Ккал / ${perLabel}</label>
                      <input id="cr-cf-kcal" class="tabular" type="number" inputmode="decimal" min="0" max="1500" placeholder="авто" value="${escapeHtml(String(crCustomDraft.kcal))}" />
                    </div>
                  </div>
                  <div class="stats-grid" style="margin-top:0; margin-bottom:10px;">
                    <div class="stat-field">
                      <label for="cr-cf-p">Белки</label>
                      <input id="cr-cf-p" class="tabular" type="number" inputmode="decimal" min="0" max="100" step="0.1" placeholder="0" value="${escapeHtml(String(crCustomDraft.p))}" />
                    </div>
                    <div class="stat-field">
                      <label for="cr-cf-f">Жиры</label>
                      <input id="cr-cf-f" class="tabular" type="number" inputmode="decimal" min="0" max="100" step="0.1" placeholder="0" value="${escapeHtml(String(crCustomDraft.f))}" />
                    </div>
                    <div class="stat-field">
                      <label for="cr-cf-c">Углеводы</label>
                      <input id="cr-cf-c" class="tabular" type="number" inputmode="decimal" min="0" max="100" step="0.1" placeholder="0" value="${escapeHtml(String(crCustomDraft.c))}" />
                    </div>
                  </div>
                  <label class="cr-cf-save-check">
                    <input type="checkbox" id="cr-cf-save" ${crCustomDraft.saveToMine ? 'checked' : ''} />
                    <span>Сохранить в «⭐ Мои» продукты для будущих рецептов</span>
                  </label>
                  <div style="display:flex; gap:8px; margin-top:10px;">
                    <button type="button" id="btn-cr-cf-add" class="btn-primary" style="flex:1; min-height:40px; font-size:13.5px;">➕ Добавить в рецепт</button>
                    <button type="button" id="btn-cr-cf-cancel" class="btn-secondary" style="width:auto; min-height:40px; padding:8px 12px; font-size:13px;">Отмена</button>
                  </div>
                </div>
              `;
            })() : ''}
            <div style="display:flex; gap:6px; margin-bottom:8px;">
              <div class="search-scan-wrap">
                <input id="cr-ing-search" class="text-input" type="text" placeholder="Продукт, бренд или штрихкод..." value="${escapeHtml(crIngQuery)}" />
                <button type="button" id="btn-cr-scan-barcode" class="search-scan-inline-btn ${scannerOpen && scannerTarget === 'recipe' ? 'active' : ''}" title="Сканировать штрихкод упаковки в рецепт" aria-label="Сканировать штрихкод">${BARCODE_SVG}</button>
              </div>
              <button type="button" id="btn-cr-online-search" class="btn-secondary" style="width:auto; min-height:42px; padding:8px 11px; flex-shrink:0; font-weight:800;" title="Искать в онлайн-базе 77 800+" ${crOnlineLoading ? 'disabled' : ''}>${crOnlineLoading ? '…' : uiIcon('globe')}</button>
            </div>
            ${scannerOpen && scannerTarget === 'recipe' ? `
              <div class="barcode-scanner-box" id="barcode-scanner-box">
                <div class="barcode-video-wrap">
                  <video id="barcode-video" playsinline muted autoplay></video>
                  <div class="barcode-reticle"><div class="barcode-laser"></div></div>
                </div>
                <div class="barcode-scanner-bar">
                  <div class="barcode-scanner-status" id="barcode-status">Открываем камеру…</div>
                  <div class="barcode-scanner-actions">
                    <label for="barcode-photo-fallback" class="barcode-bar-btn" style="margin:0;">${uiIcon('camera')} По фото</label>
                    <input id="barcode-photo-fallback" type="file" accept="image/*" capture="environment" style="display:none;" />
                    <button type="button" id="btn-barcode-close" class="barcode-bar-btn" style="display:inline-flex; align-items:center; gap:4px;">${window.Visuals.icon('x', 12)} Закрыть</button>
                  </div>
                </div>
              </div>
            ` : ''}
            ${crOnlineLoading ? `<div class="geo-progress-bar" style="margin-bottom:8px;"><div class="geo-progress-fill"></div></div>` : ''}
            ${crOnlineError ? `<div style="font-size:12px; color:#b45309; margin-bottom:6px;">${escapeHtml(crOnlineError)}</div>` : ''}
            <div class="extras-suggest-chips" style="margin-bottom:8px;">
              ${crCats.map(c => `
                <button type="button" class="suggest-chip" data-cr-cat="${c.id}" style="${crIngCat === c.id && !crQ && crOnlineResults.length === 0 ? 'background:var(--brand); color:#fff; border-color:var(--brand);' : ''}">${c.label}</button>
              `).join('')}
            </div>
            <div class="cr-search-list" id="cr-search-list">
              ${renderCrSearchItemsHtml(crCatalogMatches)}
            </div>

          ${crItems.length > 0 ? `
              <div class="cr-added-list">
                ${crItems.map((it, idx) => {
                  const m = it.unit === 'шт' ? it.qty : (it.qty / 100);
                  const ik = Math.round((it.kcal || 0) * m);
                  const ip = Math.round((it.p || 0) * m);
                  const ifat = Math.round((it.f || 0) * m);
                  const ic = Math.round((it.c || 0) * m);
                  return `
                    <div class="cr-added-row tabular">
                      <div style="min-width:0; flex:1;">
                        <div class="cr-added-name">${escapeHtml(it.name)}</div>
                        <div class="cr-pick-macros" data-cr-row-macros="${idx}">${ik} ккал · Б ${ip} / Ж ${ifat} / У ${ic}</div>
                      </div>
                      <div style="display:flex; align-items:center; gap:6px;">
                        <input type="number" inputmode="decimal" class="extra-qty-inp" style="width:66px;" min="1" max="5000" value="${it.qty}" data-cr-qty-idx="${idx}" />
                        <span style="font-size:12px; color:var(--ink-muted);">${it.unit}</span>
                        <button type="button" class="icon-btn" style="width:28px; height:28px; font-size:12px;" data-cr-del-idx="${idx}" aria-label="Удалить">✕</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `<div style="font-size:12.5px; color:var(--ink-muted); margin-top:8px;">Пока ничего не добавлено - нажми «+» у нужного продукта выше.</div>`}
          </div>

          ${crItems.length > 0 ? `
            <div class="cr-result-card tabular">
              <div style="font-size:12.5px; font-weight:600; color:var(--ink-muted); margin-bottom:8px;">2. Вес готового блюда (ужарка / разварка)</div>
              <div class="cr-weights-info" id="cr-weights-info">
                <span>Сырой вес: <strong>${crCalc.rawWeightG} г</strong></span>
                <span>Авто-оценка готового: <strong>~${crCalc.estCookedG} г</strong> (×${crCalc.yieldRatio})</span>
              </div>
              <div class="grid-2" style="margin:8px 0 10px;">
                <div class="stat-field">
                  <label for="cr-cooked-g">Вес готового на весах (г)</label>
                  <input id="cr-cooked-g" class="tabular" type="number" inputmode="decimal" min="10" max="10000" placeholder="${crCalc.estCookedG}" value="${crCookedG}" />
                </div>
                <div class="stat-field">
                  <label for="cr-eaten-g">Порция в тарелке (г)</label>
                  <input id="cr-eaten-g" class="tabular" type="number" inputmode="decimal" min="10" max="5000" value="${crEatenNum}" />
                </div>
              </div>
              <div id="cr-eaten-presets" style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px;">
                ${[2, 3, 4].map(parts => {
                  const pg = Math.max(10, Math.round(crCalc.finalCookedG / parts));
                  return `<button type="button" class="custom-period-chip ${crEatenNum === pg ? 'active' : ''}" data-cr-eaten-preset="${pg}">1/${parts} (${pg} г)</button>`;
                }).join('')}
                <button type="button" class="custom-period-chip ${crEatenNum === crCalc.finalCookedG ? 'active' : ''}" data-cr-eaten-preset="${crCalc.finalCookedG}">Всё (${crCalc.finalCookedG} г)</button>
              </div>
              <div class="cr-macro-summary" id="cr-macro-summary">
                ${renderCrMacroSummaryHtml(crCalc, crPlate, crEatenNum)}
              </div>
            </div>
          ` : ''}

          <div class="cr-steps-box">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px;">
              <div style="font-size:12.5px; font-weight:600; color:var(--ink-muted);">${crItems.length > 0 ? '3' : '2'}. Шаги приготовления (по желанию)</div>
              <button type="button" id="btn-cr-add-step" class="cr-photo-btn">+ Добавить шаг</button>
            </div>
            ${crSteps.length > 0 ? `
              <div class="cr-steps-list">
                ${crSteps.map((st, idx) => `
                  <div class="cr-step-row">
                    <span class="cr-step-badge">${idx + 1}</span>
                    <textarea class="cr-step-inp" rows="2" data-cr-step-idx="${idx}" placeholder="Например: Обжарить на сковороде 7 минут под крышкой...">${escapeHtml(st)}</textarea>
                    <button type="button" class="icon-btn" style="width:28px; height:28px; font-size:12px; margin-top:4px;" data-cr-step-del="${idx}" aria-label="Удалить шаг">✕</button>
                  </div>
                `).join('')}
              </div>
            ` : `
              <div style="font-size:12px; color:var(--ink-muted); line-height:1.4;">
                Если оставить пустым - подставим базовые шаги автоматически. Нажми <strong>«+ Добавить шаг»</strong>, чтобы записать свой способ готовки.
              </div>
            `}
          </div>

          ${crItems.length > 0 ? `
            ${editingRec ? `
              <button type="button" id="btn-save-recipe-book-only" class="btn-primary" style="width:100%; justify-content:center; min-height:44px; font-size:14px; font-weight:600; margin-bottom:12px;">
                Сохранить изменения в книгу
              </button>
            ` : ''}
            <div style="background:var(--surface-soft); border:1px solid var(--border); border-radius:12px; padding:12px; margin-bottom:12px;">
              <div style="font-size:12px; font-weight:600; color:var(--ink-muted); margin-bottom:8px;">Поставить в план меню и корзину</div>
              <div class="grid-2" style="margin-bottom:8px;">
                <select id="cr-plan-day" class="select-field" style="min-height:38px; padding:6px 10px; font-size:13px;">
                  ${(state.plan?.days || []).map((d, i) => `<option value="${i}" ${i === crPlanDay ? 'selected' : ''}>${d.dayName}</option>`).join('')}
                </select>
                <select id="cr-plan-meal" class="select-field" style="min-height:38px; padding:6px 10px; font-size:13px;">
                  ${activePlanMeals.map(m => `<option value="${m}" ${m === crPlanMeal ? 'selected' : ''}>${window.RationEngine.MEAL_LABELS[m]}</option>`).join('')}
                  <option value="__extra__" ${crPlanMeal === '__extra__' ? 'selected' : ''}>Доп. приём (поверх меню)</option>
                </select>
              </div>
              <button type="button" id="btn-save-recipe-to-plan" class="btn-primary" style="min-height:40px; font-size:13.5px;">Сохранить и поставить в план + корзину</button>
            </div>
            <button type="button" id="btn-save-custom-recipe" class="btn-secondary" style="width:100%; justify-content:center; min-height:40px;">Сохранить и в дневник (${crEatenNum} г)</button>
          ` : ''}
            `}
          `;
        })() : ''}
      `;

      document.getElementById('btn-cr-sub-list')?.addEventListener('click', () => {
        stopScanner();
        scannerOpen = false;
        recipeSubView = 'list';
        renderModalBody();
      });
      document.getElementById('btn-cr-sub-new')?.addEventListener('click', () => {
        stopScanner();
        scannerOpen = false;
        if (recipeSubView === 'list' && editingRec) {
          editingRec = null;
          crName = '';
          crPhoto = '';
          crSteps = [];
          crItems = [];
          crCookedG = '';
          crEatenG = 250;
        }
        recipeSubView = 'builder';
        renderModalBody();
      });
      document.querySelectorAll('[data-sr-edit]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rec = (state.customRecipes || []).find(x => x.id === btn.dataset.srEdit);
          if (!rec) return;
          editingRec = rec;
          crName = rec.name || '';
          crPhoto = rec.photo || '';
          crSteps = Array.isArray(rec.steps) ? rec.steps.map(s => String(s)) : [];
          crItems = extractItemsFromRec(rec);
          crCookedG = rec.cookedG ? String(rec.cookedG) : '';
          crEatenG = rec.eatenG ? Number(rec.eatenG) : 250;
          recipeSubView = 'builder';
          renderModalBody();
        });
      });
      document.querySelectorAll('[data-sr-del]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rid = btn.dataset.srDel;
          const rec = (state.customRecipes || []).find(x => x.id === rid);
          state.customRecipes = (state.customRecipes || []).filter(x => x.id !== rid);
          if (state.recipeEdits) delete state.recipeEdits[rid];
          saveState();
          render();
          if ((state.customRecipes || []).length === 0) recipeSubView = 'builder';
          renderModalBody();
          if (rec) showToast(`Рецепт «${rec.name}» удалён.`);
        });
      });
      document.querySelectorAll('[data-sr-to-diary]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rid = btn.dataset.srToDiary;
          const rec = (state.customRecipes || []).find(x => x.id === rid);
          if (!rec) return;
          const resolvedRec = window.RationEngine.resolveRecipe(rec, state.recipeEdits, null);
          const cInfo = window.RationEngine.calcRecipeCookedPer100(resolvedRec, 1);
          const gInp = document.querySelector(`[data-sr-grams="${CSS.escape ? CSS.escape(rid) : rid}"]`);
          const eaten = Math.max(10, Math.round(Number(gInp?.value) || rec.eatenG || 250));
          closeRecipeModal();
          addExtraToDay(dayIdx, {
            id: rec.id,
            name: rec.name,
            emoji: '🍳',
            unit: 'г',
            defaultQty: eaten,
            kcal: cInfo.per100.kcal,
            p: cInfo.per100.p,
            f: cInfo.per100.f,
            c: cInfo.per100.c,
          }, eaten, diaryMealKey);
        });
      });
      document.querySelectorAll('[data-sr-to-plan]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rid = btn.dataset.srToPlan;
          const rec = (state.customRecipes || []).find(x => x.id === rid);
          if (!rec || !state.plan?.days?.[crPlanDay]) return;
          const targetMeal = rec.meal && state.plan.days[crPlanDay].meals[rec.meal] ? rec.meal : crPlanMeal;
          const prevEntry = state.plan.days[crPlanDay].meals[targetMeal] || {
            portionFactor: window.RationEngine.getPortionFactor(targetMeal, state.profile),
            calScale: state.plan.calScale || 1,
          };
          state.plan.days[crPlanDay].meals[targetMeal] = {
            ...prevEntry,
            recipeId: rec.id,
            isBatchRepeat: false,
            isBatchCookDay: false,
            isSoupPotCookDay: false,
            isSoupPotRepeat: false,
          };
          state.activeDay = crPlanDay;
          state.activeDiaryDate = getDayDateInfo(crPlanDay, state.plan).ymd;
          state.activeTab = 'menu';
          closeRecipeModal();
          render();
          showToast(`📅 «${rec.name}» поставлен в план (${state.plan.days[crPlanDay].dayShort}) и Корзину!`);
        });
      });

      document.getElementById('btn-compact-sheet-close')?.addEventListener('click', () => {
        closeRecipeModal();
      });

      document.getElementById('btn-extra-session-done')?.addEventListener('click', () => {
        closeRecipeModal();
      });

      document.querySelectorAll('[data-diary-target-meal]').forEach(btn => {
        btn.addEventListener('click', () => {
          diaryMealKey = btn.dataset.diaryTargetMeal || 'extra';
          renderModalBody();
        });
      });

      document.getElementById('ex-tab-search')?.addEventListener('click', () => { stopScanner(); scannerOpen = false; mode = 'search'; renderModalBody(); });
      document.getElementById('ex-tab-off')?.addEventListener('click', () => { mode = 'off'; renderModalBody(); });
      document.getElementById('ex-tab-my-recipes')?.addEventListener('click', () => {
        stopScanner();
        scannerOpen = false;
        openMyRecipesBookModal({
          defaultDay: dayIdx,
          defaultDiaryMeal: diaryMealKey,
          returnToExtra: { dayIdx, diaryMealKey },
        });
      });
      document.getElementById('ex-tab-custom')?.addEventListener('click', () => { stopScanner(); scannerOpen = false; mode = 'custom'; renderModalBody(); });

      // События конструктора своего рецепта (сырое -> готовое)
      document.getElementById('cr-name')?.addEventListener('input', e => { crName = e.target.value; });
      const handlePhotoInput = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          crPhoto = await compressRecipePhotoFile(file);
          renderModalBody();
          showToast('📸 Фото блюда добавлено!');
        } catch (err) {
          showToast(err?.message || 'Не удалось загрузить фото.');
        } finally {
          e.target.value = '';
        }
      };
      document.getElementById('cr-photo-camera')?.addEventListener('change', handlePhotoInput);
      document.getElementById('cr-photo-upload')?.addEventListener('change', handlePhotoInput);
      document.getElementById('btn-cr-photo-reset')?.addEventListener('click', () => {
        crPhoto = '';
        renderModalBody();
      });
      document.getElementById('btn-cr-add-step')?.addEventListener('click', () => {
        crSteps.push('');
        renderModalBody();
        const inputs = document.querySelectorAll('.cr-step-inp');
        const last = inputs[inputs.length - 1];
        if (last) last.focus();
      });
      document.querySelectorAll('[data-cr-step-idx]').forEach(inp => {
        inp.addEventListener('input', e => {
          const idx = Number(inp.dataset.crStepIdx);
          if (idx >= 0 && idx < crSteps.length) {
            crSteps[idx] = e.target.value;
          }
        });
      });
      document.querySelectorAll('[data-cr-step-del]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.crStepDel);
          if (idx >= 0 && idx < crSteps.length) {
            crSteps.splice(idx, 1);
            renderModalBody();
          }
        });
      });
      const openCrCustomForm = (prefillName = '') => {
        stopScanner();
        scannerOpen = false;
        crCustomOpen = true;
        const cleanPrefill = String(prefillName || '').trim();
        if (cleanPrefill && !crCustomDraft.name.trim()) {
          crCustomDraft.name = cleanPrefill;
        }
        renderModalBody();
        const targetFocus = crCustomDraft.name.trim()
          ? document.getElementById('cr-cf-qty')
          : document.getElementById('cr-cf-name');
        if (targetFocus) targetFocus.focus();
      };

      document.getElementById('btn-cr-toggle-custom')?.addEventListener('click', () => {
        if (crCustomOpen) {
          crCustomOpen = false;
          renderModalBody();
        } else {
          openCrCustomForm(crIngQuery);
        }
      });
      document.getElementById('btn-cr-cf-cancel')?.addEventListener('click', () => {
        crCustomOpen = false;
        renderModalBody();
      });
      document.getElementById('cr-cf-name')?.addEventListener('input', e => { crCustomDraft.name = e.target.value; });
      document.getElementById('cr-cf-qty')?.addEventListener('input', e => { crCustomDraft.qty = e.target.value; });
      document.getElementById('cr-cf-unit')?.addEventListener('change', e => {
        crCustomDraft.unit = e.target.value || 'г';
        if (crCustomDraft.unit === 'шт' && Number(crCustomDraft.qty) >= 50) {
          crCustomDraft.qty = 1;
          const qInp = document.getElementById('cr-cf-qty');
          if (qInp) qInp.value = '1';
        }
        const lbl = document.getElementById('cr-cf-kcal-lbl');
        if (lbl) lbl.textContent = crCustomDraft.unit === 'шт' ? 'Ккал / 1 шт' : `Ккал / 100 ${crCustomDraft.unit}`;
      });
      document.getElementById('cr-cf-kcal')?.addEventListener('input', e => { crCustomDraft.kcal = e.target.value; });
      document.getElementById('cr-cf-p')?.addEventListener('input', e => { crCustomDraft.p = e.target.value; });
      document.getElementById('cr-cf-f')?.addEventListener('input', e => { crCustomDraft.f = e.target.value; });
      document.getElementById('cr-cf-c')?.addEventListener('input', e => { crCustomDraft.c = e.target.value; });
      document.getElementById('cr-cf-save')?.addEventListener('change', e => { crCustomDraft.saveToMine = !!e.target.checked; });
      document.getElementById('btn-cr-cf-add')?.addEventListener('click', () => {
        const name = String(document.getElementById('cr-cf-name')?.value || crCustomDraft.name || '').trim();
        if (!name) {
          showToast('Введи название продукта.');
          document.getElementById('cr-cf-name')?.focus();
          return;
        }
        const unit = document.getElementById('cr-cf-unit')?.value || crCustomDraft.unit || 'г';
        const qty = Math.max(1, Number(document.getElementById('cr-cf-qty')?.value || crCustomDraft.qty) || (unit === 'шт' ? 1 : 100));
        const p = Math.max(0, Number(String(document.getElementById('cr-cf-p')?.value ?? crCustomDraft.p).replace(',', '.')) || 0);
        const f = Math.max(0, Number(String(document.getElementById('cr-cf-f')?.value ?? crCustomDraft.f).replace(',', '.')) || 0);
        const c = Math.max(0, Number(String(document.getElementById('cr-cf-c')?.value ?? crCustomDraft.c).replace(',', '.')) || 0);
        const rawKcalStr = String(document.getElementById('cr-cf-kcal')?.value ?? crCustomDraft.kcal ?? '').trim().replace(',', '.');
        const kcal = rawKcalStr !== '' ? Math.max(0, Math.round(Number(rawKcalStr) || 0)) : Math.round(p * 4 + f * 9 + c * 4);
        const saveToMine = document.getElementById('cr-cf-save')?.checked ?? crCustomDraft.saveToMine;

        const newFood = {
          id: `cf_${Date.now()}`,
          name,
          emoji: '⭐',
          cat: 'Мои продукты',
          unit,
          defaultQty: qty,
          kcal,
          p: Number(p.toFixed(1)),
          f: Number(f.toFixed(1)),
          c: Number(c.toFixed(1)),
        };

        if (saveToMine) {
          if (!Array.isArray(state.customFoods)) state.customFoods = [];
          const normName = name.toLowerCase();
          const existIdx = state.customFoods.findIndex(x => String(x.name || '').trim().toLowerCase() === normName);
          if (existIdx >= 0) {
            state.customFoods[existIdx] = { ...state.customFoods[existIdx], ...newFood, id: state.customFoods[existIdx].id };
          } else {
            state.customFoods.unshift(newFood);
          }
        }

        addItemToRecipe(newFood);
        crCustomOpen = false;
        crCustomDraft = { name: '', qty: 100, unit: 'г', kcal: '', p: '', f: '', c: '', saveToMine };
        crIngQuery = '';
        crOnlineResults = [];
        crOnlineError = '';
        renderModalBody();
        showToast(`✅ «${name}» (${qty} ${unit}) добавлен в рецепт`);
      });

      const bindCrAddButtons = (matches) => {
        document.querySelectorAll('#cr-search-list [data-cr-add]').forEach(btn => {
          btn.addEventListener('click', () => {
            const item = matches.find(x => x.id === btn.dataset.crAdd)
              || crOnlineResults.find(x => x.id === btn.dataset.crAdd)
              || catalog.find(x => x.id === btn.dataset.crAdd);
            if (!item) return;
            addItemToRecipe(item);
            crIngQuery = '';
            crOnlineResults = [];
            renderModalBody();
          });
        });
        document.getElementById('btn-cr-empty-custom')?.addEventListener('click', () => {
          openCrCustomForm(crIngQuery);
        });
      };
      const refreshCrSearchSection = () => {
        const matches = getCrCatalogMatches(catalog, recentList, frequentList);
        const listEl = document.getElementById('cr-search-list');
        if (listEl) {
          listEl.innerHTML = renderCrSearchItemsHtml(matches);
          bindCrAddButtons(matches);
        }
        const qClean = crIngQuery.trim();
        document.querySelectorAll('[data-cr-cat]').forEach(btn => {
          const isActive = crIngCat === btn.dataset.crCat && !qClean && crOnlineResults.length === 0;
          btn.style.background = isActive ? 'var(--brand)' : '';
          btn.style.color = isActive ? '#fff' : '';
          btn.style.borderColor = isActive ? 'var(--brand)' : '';
        });
      };

      const crSearchEl = document.getElementById('cr-ing-search');
      if (crSearchEl) {
        crSearchEl.addEventListener('input', e => {
          crIngQuery = e.target.value;
          crOnlineResults = [];
          crOnlineError = '';
          refreshCrSearchSection();
        });
        crSearchEl.addEventListener('keydown', e => {
          if (e.key === 'Enter' && crIngQuery.trim().length >= 2) {
            e.preventDefault();
            searchRecipeOnline(crIngQuery);
          }
        });
      }
      document.getElementById('btn-cr-online-search')?.addEventListener('click', () => {
        stopScanner();
        scannerOpen = false;
        searchRecipeOnline(document.getElementById('cr-ing-search')?.value || crIngQuery);
      });
      document.getElementById('btn-cr-scan-barcode')?.addEventListener('click', () => {
        haptic('light');
        if (scannerOpen && scannerTarget === 'recipe') {
          stopScanner();
          scannerOpen = false;
          renderModalBody();
        } else {
          scannerTarget = 'recipe';
          scannerOpen = true;
          renderModalBody();
          startScanner();
        }
      });
      document.querySelectorAll('[data-cr-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
          crIngCat = btn.dataset.crCat;
          crIngQuery = '';
          crOnlineResults = [];
          crOnlineError = '';
          if (crSearchEl) crSearchEl.value = '';
          refreshCrSearchSection();
        });
      });
      bindCrAddButtons(crCatalogMatches);
      document.querySelectorAll('[data-cr-qty-idx]').forEach(inp => {
        inp.addEventListener('input', e => {
          const idx = Number(inp.dataset.crQtyIdx);
          const val = Number(e.target.value);
          if (crItems[idx] && val > 0) {
            crItems[idx].qty = val;
            updateCrMacrosUI();
          }
        });
        inp.addEventListener('change', e => {
          const idx = Number(inp.dataset.crQtyIdx);
          if (crItems[idx]) {
            const norm = Math.max(1, Number(e.target.value) || 1);
            crItems[idx].qty = norm;
            e.target.value = String(norm);
            updateCrMacrosUI();
          }
        });
      });
      document.querySelectorAll('[data-cr-del-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          crItems.splice(Number(btn.dataset.crDelIdx), 1);
          syncDefaultCrEaten();
          renderModalBody();
        });
      });
      document.getElementById('cr-cooked-g')?.addEventListener('input', e => {
        crCookedG = e.target.value;
        syncDefaultCrEaten();
        const eatenInp = document.getElementById('cr-eaten-g');
        if (!crEatenTouched && eatenInp) eatenInp.value = String(crEatenG);
        updateCrMacrosUI();
      });
      document.getElementById('cr-cooked-g')?.addEventListener('change', e => {
        crCookedG = e.target.value;
        syncDefaultCrEaten();
        const eatenInp = document.getElementById('cr-eaten-g');
        if (!crEatenTouched && eatenInp) eatenInp.value = String(crEatenG);
        updateCrMacrosUI();
      });
      document.getElementById('cr-eaten-g')?.addEventListener('input', e => {
        const val = Number(e.target.value);
        if (val > 0) {
          crEatenTouched = true;
          crEatenG = val;
          updateCrMacrosUI();
        }
      });
      document.getElementById('cr-eaten-g')?.addEventListener('change', e => {
        const norm = Math.max(10, Number(e.target.value) || 250);
        crEatenTouched = true;
        crEatenG = norm;
        e.target.value = String(norm);
        updateCrMacrosUI();
      });
      document.querySelectorAll('[data-cr-eaten-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
          crEatenTouched = true;
          crEatenG = Math.max(10, Number(btn.dataset.crEatenPreset) || 250);
          const eatenInp = document.getElementById('cr-eaten-g');
          if (eatenInp) eatenInp.value = String(crEatenG);
          updateCrMacrosUI();
        });
      });
      document.getElementById('cr-plan-day')?.addEventListener('change', e => {
        crPlanDay = Number(e.target.value) || 0;
      });
      document.getElementById('cr-plan-meal')?.addEventListener('change', e => {
        crPlanMeal = e.target.value;
      });
      const buildCustomRecipeRecord = (title, finalCalc, eaten) => {
        const portionShare = finalCalc.finalCookedG > 0 ? (eaten / finalCalc.finalCookedG) : 1;
        const planKcal = Math.max(20, Math.round(finalCalc.per100.kcal * eaten / 100));
        const planP = Math.max(0, Math.round(finalCalc.per100.p * eaten / 100));
        const planF = Math.max(0, Math.round(finalCalc.per100.f * eaten / 100));
        const planC = Math.max(0, Math.round(finalCalc.per100.c * eaten / 100));

        // Сохраняем ВСЕ ингредиенты (и из базовой БД, и онлайн/сканированные/свои - чтобы все попали в Корзину!)
        const recipeIngs = [];
        for (const it of crItems) {
          const rawId = String(it.id || '').replace(/^ing_/, '');
          const db = window.INGREDIENTS_DB[rawId];
          if (db) {
            const scaledQty = db.unit === 'шт'
              ? Math.max(1, Math.round(it.qty * portionShare))
              : Math.max(5, Math.round((it.qty * portionShare) / 5) * 5);
            recipeIngs.push({ id: rawId, qty: scaledQty });
          } else {
            const unit = it.unit || 'г';
            const scaledQty = unit === 'шт'
              ? Math.max(1, Math.round(it.qty * portionShare))
              : Math.max(5, Math.round((it.qty * portionShare) / 5) * 5);
            const cleanKey = 'cust_' + String(it.name || 'item').toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '_').slice(0, 32);
            recipeIngs.push({
              id: cleanKey,
              customName: String(it.name || 'Продукт').trim(),
              customUnit: unit,
              customCat: 'Из моих рецептов',
              customKcal: Number(it.kcal) || 0,
              customP: Number(it.p) || 0,
              customF: Number(it.f) || 0,
              customC: Number(it.c) || 0,
              qty: scaledQty,
            });
          }
        }
        const newRecId = editingRec ? editingRec.id : `ur_plan_${Date.now()}`;
        const cleanSteps = crSteps.map(s => String(s || '').trim()).filter(Boolean);
        return {
          id: newRecId,
          name: title,
          photo: crPhoto || '',
          meal: crPlanMeal,
          emoji: '🍳',
          diets: [state.profile.diet || 'omnivore'],
          allergens: [],
          dislikes: [],
          appliances: ['stove'],
          time: 20,
          kidFriendly: true,
          batchFriendly: true,
          tasteGroup: 'Мои рецепты',
          isUserRecipe: true,
          kcal: planKcal,
          p: planP,
          f: planF,
          c: planC,
          per100: finalCalc.per100,
          cookedG: finalCalc.finalCookedG,
          eatenG: eaten,
          rawItems: crItems.map(i => ({ ...i })),
          ingredients: recipeIngs,
          steps: cleanSteps.length > 0 ? cleanSteps : [
            `Подготовь все ингредиенты (${crItems.map(i => `${i.name} ${i.qty} ${i.unit}`).join(', ')}).`,
            'Приготовь блюдо по своему домашнему рецепту - КБЖУ и все продукты для корзины рассчитаны автоматически.',
          ],
        };
      };

      const upsertCustomRecipe = (rec) => {
        if (!Array.isArray(state.customRecipes)) state.customRecipes = [];
        const idx = state.customRecipes.findIndex(x => x.id === rec.id);
        if (idx >= 0) state.customRecipes[idx] = rec;
        else state.customRecipes.unshift(rec);
      };

      document.getElementById('btn-save-recipe-book-only')?.addEventListener('click', () => {
        const title = (document.getElementById('cr-name')?.value || crName || '').trim() || 'Мой рецепт';
        const finalCalc = window.RationEngine.calcCustomRecipeMacros(crItems, Number(document.getElementById('cr-cooked-g')?.value || crCookedG) || 0);
        const eaten = Math.max(10, Number(document.getElementById('cr-eaten-g')?.value || crEatenG) || 250);
        const updatedRec = buildCustomRecipeRecord(title, finalCalc, eaten);
        if (state.recipeEdits) delete state.recipeEdits[updatedRec.id];
        upsertCustomRecipe(updatedRec);
        editingRec = null;
        recipeSubView = 'list';
        saveState();
        render();
        renderModalBody();
        showToast(`✅ Рецепт «${title}» обновлён (и в плане/корзине)!`);
      });

      document.getElementById('btn-save-recipe-to-plan')?.addEventListener('click', () => {
        const title = (document.getElementById('cr-name')?.value || crName || '').trim() || 'Мой рецепт';
        const finalCalc = window.RationEngine.calcCustomRecipeMacros(crItems, Number(document.getElementById('cr-cooked-g')?.value || crCookedG) || 0);
        const eaten = Math.max(10, Number(document.getElementById('cr-eaten-g')?.value || crEatenG) || 250);
        const newPlanRecipe = buildCustomRecipeRecord(title, finalCalc, eaten);

        upsertCustomRecipe(newPlanRecipe);

        if (!Array.isArray(state.customFoods)) state.customFoods = [];
        state.customFoods.unshift({
          id: `ur_${Date.now()}`,
          name: title,
          emoji: '🍳',
          cat: 'Мои рецепты',
          unit: 'г',
          defaultQty: eaten,
          kcal: finalCalc.per100.kcal,
          p: finalCalc.per100.p,
          f: finalCalc.per100.f,
          c: finalCalc.per100.c,
        });

        if (state.plan?.days?.[crPlanDay]) {
          putRecipeIntoPlanSlot(crPlanDay, crPlanMeal, newPlanRecipe.id);
          state.activeDay = crPlanDay;
          state.activeDiaryDate = getDayDateInfo(crPlanDay, state.plan).ymd;
          state.activeTab = 'menu';
        }
        closeRecipeModal();
        render();
        showToast(`🍳 «${title}» сохранён в «📖 Мои рецепты», план (${state.plan?.days?.[crPlanDay]?.dayShort || ''}) и Корзину (${newPlanRecipe.ingredients.length} прод.)!`);
      });

      document.getElementById('btn-save-custom-recipe')?.addEventListener('click', () => {
        const title = (document.getElementById('cr-name')?.value || crName || '').trim() || 'Мой рецепт';
        const finalCalc = window.RationEngine.calcCustomRecipeMacros(crItems, Number(document.getElementById('cr-cooked-g')?.value || crCookedG) || 0);
        const eaten = Math.max(10, Number(document.getElementById('cr-eaten-g')?.value || crEatenG) || 250);
        const newPlanRecipe = buildCustomRecipeRecord(title, finalCalc, eaten);
        upsertCustomRecipe(newPlanRecipe);

        const savedRecipeFood = {
          id: `ur_${Date.now()}`,
          name: title,
          emoji: '🍳',
          cat: 'Мои рецепты',
          unit: 'г',
          defaultQty: eaten,
          kcal: finalCalc.per100.kcal,
          p: finalCalc.per100.p,
          f: finalCalc.per100.f,
          c: finalCalc.per100.c,
        };
        if (!Array.isArray(state.customFoods)) state.customFoods = [];
        state.customFoods.unshift(savedRecipeFood);
        closeRecipeModal();
        addExtraToDay(dayIdx, savedRecipeFood, eaten);
      });

      document.querySelectorAll('[data-extra-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeCat = btn.dataset.extraCat;
          query = '';
          renderModalBody();
        });
      });

      const offInp = document.getElementById('off-search-inp');
      if (offInp) {
        offInp.addEventListener('input', e => { offQuery = e.target.value; });
        offInp.addEventListener('keydown', e => { if (e.key === 'Enter') searchOpenFoodFacts(offInp.value); });
      }
      document.getElementById('btn-off-search')?.addEventListener('click', () => {
        stopScanner();
        scannerOpen = false;
        searchOpenFoodFacts(document.getElementById('off-search-inp')?.value || offQuery);
      });
      document.getElementById('btn-off-scan-barcode')?.addEventListener('click', () => {
        haptic('light');
        if (scannerOpen && scannerTarget === 'off') {
          stopScanner();
          scannerOpen = false;
          renderModalBody();
        } else {
          scannerTarget = 'off';
          scannerOpen = true;
          renderModalBody();
          startScanner();
        }
      });
      document.getElementById('btn-barcode-close')?.addEventListener('click', () => {
        stopScanner();
        scannerOpen = false;
        renderModalBody();
      });
      document.getElementById('barcode-photo-fallback')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const st = document.getElementById('barcode-status');
        if (st) st.textContent = 'Распознаём штрихкод на фото…';
        try {
          const digits = await decodeBarcodeFromFile(file);
          if (digits) {
            handleBarcodeFound(digits);
          } else {
            if (st) st.textContent = 'Штрихкод не распознан - попробуй чётче или введи цифры.';
            showToast('Не удалось прочитать штрихкод с фото - попробуй чуть ближе и при свете.');
          }
        } catch (_) {
          if (st) st.textContent = 'Ошибка чтения фото - попробуй ещё раз.';
        } finally {
          e.target.value = '';
        }
      });
      document.querySelectorAll('[data-add-off-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.addOffIdx);
          const item = offResults[idx];
          if (!item) return;
          const qtyInp = document.querySelector(`[data-off-qty-idx="${idx}"]`);
          const qty = Number(qtyInp?.value) || item.defaultQty;
          addExtraToDay(dayIdx, item, qty, diaryMealKey);
          pushSessionItem(item, qty);
          renderModalBody();
        });
      });

      const aiInp = document.getElementById('ai-parse-inp');
      if (aiInp) {
        aiInp.addEventListener('input', e => { aiParseText = e.target.value; });
        aiInp.addEventListener('keydown', e => {
          if (e.key === 'Enter') runPerekAiParse({ text: aiInp.value });
        });
      }
      document.getElementById('btn-ai-parse')?.addEventListener('click', () => {
        runPerekAiParse({ text: document.getElementById('ai-parse-inp')?.value || aiParseText });
      });
      document.getElementById('ai-parse-photo')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const dataUrl = await compressImageToDataUrl(file);
          runPerekAiParse({
            text: document.getElementById('ai-parse-inp')?.value || aiParseText,
            imageDataUrl: dataUrl,
          });
        } catch (_) {
          showToast('Не удалось прочитать фото - попробуй другой снимок.');
        }
      });
      document.getElementById('btn-ai-parse-add-all')?.addEventListener('click', () => {
        if (!aiParseResult || !Array.isArray(aiParseResult.items)) return;
        const itemsToAdd = aiParseResult.items;
        closeRecipeModal();
        itemsToAdd.forEach((it, idx) => {
          const grams = Math.max(1, Math.round(Number(it.grams) || Number(it.amount) || 100));
          const p100 = it.per100 || {};
          const n = it.nutrients || {};
          const kcal100 = p100.kcal != null ? Number(p100.kcal) : (grams > 0 ? (Number(n.kcal) || 0) * 100 / grams : 0);
          const pVal = p100.protein != null ? Number(p100.protein) : (grams > 0 ? (Number(n.protein) || 0) * 100 / grams : 0);
          const fVal = p100.fat != null ? Number(p100.fat) : (grams > 0 ? (Number(n.fat) || 0) * 100 / grams : 0);
          const cVal = p100.carbs != null ? Number(p100.carbs) : (grams > 0 ? (Number(n.carbs) || 0) * 100 / grams : 0);
          addExtraToDay(dayIdx, {
            id: `pk_ai_${Date.now()}_${idx}`,
            name: `${it.name || 'Блюдо'}${it.brand ? ` (${it.brand})` : ''}`,
            emoji: '✨',
            unit: it.unit === 'мл' ? 'мл' : 'г',
            kcal: Math.round(kcal100),
            p: Number(pVal.toFixed(1)),
            f: Number(fVal.toFixed(1)),
            c: Number(cVal.toFixed(1)),
          }, grams, diaryMealKey);
        });
      });

      const searchInp = document.getElementById('extra-search-inp');
      if (searchInp) {
        searchInp.addEventListener('input', e => {
          query = e.target.value;
          renderModalBody();
          const next = document.getElementById('extra-search-inp');
          if (next) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
        });
      }

      document.getElementById('btn-search-jump-scan')?.addEventListener('click', () => {
        haptic('light');
        mode = 'off';
        scannerTarget = 'off';
        scannerOpen = true;
        renderModalBody();
        startScanner();
      });

      document.querySelectorAll('[data-add-extra-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.addExtraIdx);
          const item = filtered[idx];
          if (!item) return;
          const qtyInp = document.querySelector(`[data-qty-idx="${idx}"]`);
          const qty = Number(qtyInp?.value) || item.defaultQty;
          addExtraToDay(dayIdx, item, qty, diaryMealKey);
          pushSessionItem(item, qty);
          renderModalBody();
        });
      });

      document.querySelectorAll('[data-edit-cf]').forEach(btn => {
        btn.addEventListener('click', () => {
          const cfId = btn.dataset.editCf;
          const found = (state.customFoods || []).find(x => x.id === cfId);
          if (!found) return;
          editingCustomFoodId = cfId;
          cfDraft = {
            name: found.name || '',
            qty: found.defaultQty || 40,
            kcal: Math.round(found.kcal || 0),
            p: found.p || 0,
            f: found.f || 0,
            c: found.c || 0,
          };
          mode = 'custom';
          renderModalBody();
        });
      });

      document.querySelectorAll('[data-del-cf]').forEach(btn => {
        btn.addEventListener('click', () => {
          const cfId = btn.dataset.delCf;
          const found = (state.customFoods || []).find(x => x.id === cfId);
          state.customFoods = (state.customFoods || []).filter(x => x.id !== cfId);
          if (editingCustomFoodId === cfId) {
            editingCustomFoodId = null;
            cfDraft = { name: '', qty: 40, kcal: 320, p: 0, f: 0, c: 78 };
          }
          saveState();
          renderModalBody();
          if (found) showToast(`Продукт «${found.name}» удалён`);
        });
      });

      document.getElementById('btn-cancel-edit-cf')?.addEventListener('click', () => {
        editingCustomFoodId = null;
        cfDraft = { name: '', qty: 40, kcal: 320, p: 0, f: 0, c: 78 };
        renderModalBody();
      });

      const saveCustomFoodRecord = (andAddToDay) => {
        const name = (document.getElementById('cf-name')?.value || '').trim();
        if (!name) { showToast('Введи название продукта.'); return; }
        const qty = Math.max(1, Number(document.getElementById('cf-qty')?.value) || 40);
        const p = sanitizeMacroPer100(Math.max(0, Number(document.getElementById('cf-p')?.value) || 0));
        const f = sanitizeMacroPer100(Math.max(0, Number(document.getElementById('cf-f')?.value) || 0));
        const c = sanitizeMacroPer100(Math.max(0, Number(document.getElementById('cf-c')?.value) || 0));
        const rawKcal = Number(document.getElementById('cf-kcal')?.value);
        const kcal = rawKcal > 0 ? rawKcal : Math.round(p * 4 + f * 9 + c * 4);

        if (!Array.isArray(state.customFoods)) state.customFoods = [];
        let savedFood;
        if (editingCustomFoodId) {
          const idx = state.customFoods.findIndex(x => x.id === editingCustomFoodId);
          if (idx >= 0) {
            savedFood = { ...state.customFoods[idx], name, defaultQty: qty, kcal, p, f, c };
            state.customFoods[idx] = savedFood;
          }
        }
        if (!savedFood) {
          savedFood = {
            id: `cf_${Date.now()}`,
            name,
            emoji: '⭐',
            cat: 'Мои продукты',
            unit: 'г',
            defaultQty: qty,
            kcal, p, f, c,
          };
          state.customFoods.unshift(savedFood);
        }
        editingCustomFoodId = null;
        cfDraft = { name: '', qty: 40, kcal: 320, p: 0, f: 0, c: 78 };
        saveState();
        if (andAddToDay) {
          addExtraToDay(dayIdx, savedFood, qty, diaryMealKey);
          pushSessionItem(savedFood, qty);
          renderModalBody();
        } else {
          showToast(`✅ Продукт «${savedFood.name}» обновлён`);
          renderModalBody();
        }
      };

      const cfFieldIds = ['cf-name', 'cf-qty', 'cf-kcal', 'cf-p', 'cf-f', 'cf-c'];
      const updateCfLivePreview = () => {
        const prevEl = document.getElementById('cf-live-preview');
        if (!prevEl) return;
        const qty = Math.max(0, Number(document.getElementById('cf-qty')?.value) || 0);
        const p = Math.max(0, Number(document.getElementById('cf-p')?.value) || 0);
        const f = Math.max(0, Number(document.getElementById('cf-f')?.value) || 0);
        const c = Math.max(0, Number(document.getElementById('cf-c')?.value) || 0);
        const rawKcal = Number(document.getElementById('cf-kcal')?.value) || 0;
        const kcal100 = rawKcal > 0 ? rawKcal : Math.round(p * 4 + f * 9 + c * 4);
        const mult = qty / 100;
        const totK = Math.round(kcal100 * mult);
        const totP = Math.round(p * mult);
        const totF = Math.round(f * mult);
        const totC = Math.round(c * mult);
        const hasWarn = (p > 100 || f > 100 || c > 100 || (p + f + c) > 105 || kcal100 > 950);
        prevEl.classList.toggle('is-warn', hasWarn);
        prevEl.innerHTML = `
          <div>Итого за <strong>${qty} г</strong>: <strong>${totK} ккал</strong> · Б ${totP} / Ж ${totF} / У ${totC}</div>
          ${hasWarn ? `<div style="color:var(--accent); font-weight:700; margin-top:3px;">⚠️ Проверь КБЖУ на 100 г - похоже на опечатку</div>` : ''}
        `;
      };
      if (mode === 'custom') {
        updateCfLivePreview();
        cfFieldIds.forEach((fid, idx) => {
          const inp = document.getElementById(fid);
          if (!inp) return;
          inp.addEventListener('input', updateCfLivePreview);
          inp.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              const nextInp = cfFieldIds[idx + 1] ? document.getElementById(cfFieldIds[idx + 1]) : null;
              if (nextInp) nextInp.focus();
              else inp.blur();
            }
          });
        });
      }

      document.getElementById('btn-save-custom-food-only')?.addEventListener('click', () => saveCustomFoodRecord(false));
      document.getElementById('btn-save-custom-food')?.addEventListener('click', () => saveCustomFoodRecord(true));
      if (sameView && (prevScrollTop > 0 || prevBodyScrollTop > 0 || prevPickerScrollTop > 0)) {
        const nextPickerListEl = modalBodyEl?.querySelector('.extra-picker-list');
        if (modalSheetEl && prevScrollTop > 0) modalSheetEl.scrollTop = prevScrollTop;
        if (modalBodyEl && prevBodyScrollTop > 0) modalBodyEl.scrollTop = prevBodyScrollTop;
        if (nextPickerListEl && prevPickerScrollTop > 0) nextPickerListEl.scrollTop = prevPickerScrollTop;
        requestAnimationFrame(() => {
          if (modalSheetEl && prevScrollTop > 0) modalSheetEl.scrollTop = prevScrollTop;
          if (modalBodyEl && prevBodyScrollTop > 0) modalBodyEl.scrollTop = prevBodyScrollTop;
          if (nextPickerListEl && prevPickerScrollTop > 0) nextPickerListEl.scrollTop = prevPickerScrollTop;
        });
      }
    };

    renderModalBody();
    openRecipeModalShell();
    syncModalKeyboardViewport();
  }

  // ===== Модалка рецепта (с живой заменой ингредиентов и граммовок!) =====
  function openRecipeModal(recipeId, dayIdx, mealKey, expandedSwapIdx = -1) {
    const rawR = window.RationEngine.findRecipe(recipeId, state.customRecipes);
    const entry = state.plan?.days[dayIdx]?.meals[mealKey];
    if (!rawR || !entry) return;

    const r = window.RationEngine.resolveRecipe(rawR, state.recipeEdits, state.profile.dislikes);
    const mCtx = getActiveMemberContext(state.plan);
    const extraGuests = Number(entry.extraGuests) || 0;
    const effPortion = Math.max(1, (entry.portionFactor || 1) + extraGuests);
    const totalMult = effPortion * (entry.calScale || 1);
    const scale = (entry.calScale || 1) * mCtx.relMult;
    const soupShelf = window.RationEngine.getSoupShelfLife(r);
    const potDays = entry.isSoupPotCookDay ? (entry.soupPotDays || 2) : 1;
    const cookMult = totalMult * potDays;
    const store = window.RationEngine.getStore(state.profile.storeId);
    const storeFactor = window.RationEngine.getStorePriceFactor(store);
    const promos = state.usePromos ? window.RationEngine.getStorePromos(store.id) : null;
    const cost = Math.round(window.RationEngine.calcRecipeBaseCost(r, storeFactor, promos) * totalMult);
    const potCost = Math.round(window.RationEngine.calcRecipeBaseCost(r, storeFactor, promos) * cookMult);

    document.getElementById('modal-header-std').classList.add('hidden');
    document.getElementById('modal-hero').classList.remove('hidden');
    document.getElementById('modal-hero-img').src = window.Visuals.getRecipePhoto(r);
    document.getElementById('modal-hero-img').alt = r.name;
    document.getElementById('modal-hero-title').textContent = r.name;
    const portionTitle = mCtx.hasMembers ? mCtx.member.name : '1 порц.';
    document.getElementById('modal-hero-subtitle').textContent =
      `${entry.isSoupPotRepeat ? '5 мин (разогреть)' : `${r.time}\u00A0мин`} · ${portionTitle}: ${Math.round(r.kcal * scale)}\u00A0ккал (Б\u00A0${Math.round(r.p * scale)} / Ж\u00A0${Math.round(r.f * scale)} / У\u00A0${Math.round(r.c * scale)})${potDays > 1 ? ` · кастрюля на ${potDays}\u00A0дня ≈\u00A0${window.RationEngine.formatRub(potCost)}` : `${entry.portionFactor > 1 ? ` · вся кастрюля ×${entry.portionFactor}` : ''} · ≈\u00A0${window.RationEngine.formatRub(cost)}`}`;

    const fmtDelta = (val, label) => {
      if (!val) return '';
      const sign = val > 0 ? `+${val}` : `−${Math.abs(val)}`;
      const cls = label === 'Ж' && val < 0 ? 'good' : (label === 'Б' && val > 0 ? 'good' : '');
      return `<span class="swap-delta ${cls}">${sign} ${label}</span>`;
    };

    const totalKcal = Math.round(r.kcal * scale);
    const totalP = Math.round(r.p * scale);
    const totalF = Math.round(r.f * scale);
    const totalC = Math.round(r.c * scale);

    const fridgeSet = new Set(state.profile.fridgeIds || []);
    const carrySet = new Set(Object.keys(state.profile.carryoverStock || {}).filter(k => state.profile.carryoverStock[k] > 0));

    const ingHtml = r.ingredients.map((ing, idx) => {
      const db = window.INGREDIENTS_DB[ing.id] || (ing.customName ? {
        name: ing.customName,
        unit: ing.customUnit || 'г',
        kcal: ing.customKcal || 0,
        p: ing.customP || 0,
        f: ing.customF || 0,
        c: ing.customC || 0,
        isCustom: true,
      } : null);
      if (!db) return '';
      const isFromFridge = !db.isCustom && fridgeSet.has(ing.id);
      const isFromCarry = !db.isCustom && carrySet.has(ing.id);
      const displayQty = ing.qty <= 0
        ? 0
        : (db.unit === 'шт'
          ? Math.max(1, Math.round(ing.qty * cookMult))
          : Math.max(1, Math.round(ing.qty * cookMult)));
      const ingM = ing.qty > 0
        ? (db.isCustom
          ? {
              kcal: (db.kcal || 0) * (db.unit === 'шт' ? ing.qty * scale : (ing.qty * scale) / 100),
              p: (db.p || 0) * (db.unit === 'шт' ? ing.qty * scale : (ing.qty * scale) / 100),
              f: (db.f || 0) * (db.unit === 'шт' ? ing.qty * scale : (ing.qty * scale) / 100),
              c: (db.c || 0) * (db.unit === 'шт' ? ing.qty * scale : (ing.qty * scale) / 100),
            }
          : window.RationEngine.calcIngMacros(ing.id, ing.qty * scale))
        : { kcal: 0, p: 0, f: 0, c: 0 };
      const iKcal = Math.round(ingM.kcal || 0);
      const iP = Math.round(ingM.p || 0);
      const iF = Math.round(ingM.f || 0);
      const iC = Math.round(ingM.c || 0);
      const hiF = totalF > 0 && iF >= 4 && (iF / totalF) >= 0.35;
      const hiP = totalP > 0 && iP >= 8 && (iP / totalP) >= 0.40;
      const swaps = db.isCustom ? [] : window.RationEngine.getSwapOptions(ing.id, Math.max(1, ing.qty || rawR.ingredients[idx]?.qty || 50));
      const isSwapped = Boolean(state.recipeEdits?.[r.id]?.[idx]);
      const isExpanded = expandedSwapIdx === idx;

      return `
        <li class="recipe-ing-row ${ing.qty <= 0 ? 'is-omitted' : ''}">
          <div class="recipe-ing-main">
            <div class="recipe-ing-left-col">
              <div class="recipe-ing-name-wrap">
                <span class="recipe-ing-name">${escapeHtml(db.name)}${isSwapped ? ' <span class="ing-edited-dot">изм.</span>' : ''}${isFromCarry ? ' <span class="fridge-pill-soft">🧊 Из остатков</span>' : (isFromFridge ? ' <span class="fridge-pill-soft">🧊 Из холодильника</span>' : '')}</span>
                ${swaps.length > 0 ? `<button type="button" class="ing-swap-trigger ${isExpanded ? 'active' : ''}" data-expand-swap="${idx}" title="Заменить продукт">⇄ Заменить</button>` : ''}
                <button type="button" class="ing-stop-trigger" data-stop-ing="${idx}" data-stop-name="${escapeHtml(db.name)}" title="Исключить все блюда с этим продуктом">🚫 Не ем</button>
              </div>
              <div class="recipe-ing-macros tabular">
                ${ing.qty <= 0
                  ? '<span>0 ккал</span>'
                  : `<span>${iKcal} ккал</span>
                     <span class="${hiP ? 'ing-macro-hi-p' : ''}">Б ${iP}</span>
                     <span class="${hiF ? 'ing-macro-hi-f' : ''}">Ж ${iF}</span>
                     <span>У ${iC}</span>`}
              </div>
            </div>
            <div class="ing-stepper tabular">
              <button type="button" class="ing-step-btn" data-ing-step="-1" data-ing-idx="${idx}" aria-label="Уменьшить">−</button>
              <div class="ing-qty-edit-wrap">
                <input type="number" class="ing-qty-inp" min="0" max="5000" step="${db.unit === 'шт' ? '1' : '5'}" value="${displayQty}" data-ing-direct="${idx}" aria-label="Количество ${escapeHtml(db.name)}" />
                <span class="ing-qty-unit">${ing.qty <= 0 ? 'убр.' : db.unit}</span>
              </div>
              <button type="button" class="ing-step-btn" data-ing-step="1" data-ing-idx="${idx}" aria-label="Увеличить">+</button>
            </div>
          </div>
          ${isExpanded && swaps.length > 0 ? `
            <div class="ing-swap-drawer">
              <div class="ing-swap-hint">Выберите замену (КБЖУ и корзина пересчитаются сразу):</div>
              ${swaps.map(sw => `
                <button type="button" class="ing-swap-option" data-apply-swap="${sw.id}" data-ing-idx="${idx}">
                  <span class="ing-swap-opt-name">${sw.name}</span>
                  <span class="ing-swap-opt-deltas tabular">
                    ${fmtDelta(Math.round(sw.dKcal * scale), 'ккал')}
                    ${fmtDelta(Math.round(sw.dP * scale), 'Б')}
                    ${fmtDelta(Math.round(sw.dF * scale), 'Ж')}
                    ${fmtDelta(Math.round(sw.dC * scale), 'У')}
                  </span>
                </button>
              `).join('')}
            </div>
          ` : ''}
        </li>
      `;
    }).join('');

    const stepsHtml = r.steps.map((s, i) => `
      <li class="recipe-step-item" data-step-toggle>
        <span class="recipe-step-num">${i + 1}</span>
        <span class="recipe-step-text">${linkifyStepTimers(s)}</span>
      </li>
    `).join('');
    const plates = window.RationEngine.calcMemberPlateBreakdown(r, entry, state.profile);
    const platesHtml = plates ? `
      <div class="plates-breakdown">
        <div style="font-size:12px; font-weight:800; color:var(--ink-muted); margin-bottom:8px; letter-spacing:0.04em;">
          🍽️ КОМУ СКОЛЬКО ПОЛОЖИТЬ В ТАРЕЛКУ (ИЗ ОБЩЕЙ КАСТРЮЛИ)
        </div>
        <div class="plates-grid">
          ${plates.map(pl => `
            <div class="plate-card tabular">
              <div class="plate-head">
                <strong>${pl.gender === 'female' ? '👩' : '👨'} ${escapeHtml(pl.name)}</strong>
                <span class="plate-kcal">${pl.mealKcal} ккал</span>
              </div>
              <div class="plate-macros">Б ${pl.mealP} / Ж ${pl.mealF} / У ${pl.mealC}</div>
              <ul class="plate-ings">
                ${pl.items.map(it => `<li><span>${escapeHtml(it.name)}</span><strong>${window.RationEngine.formatQty(it.qty, it.unit)}</strong></li>`).join('')}
              </ul>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    const soupPotBannerHtml = (entry.isSoupPotCookDay || entry.isSoupPotRepeat || soupShelf) ? `
      <div class="soup-pot-banner ${entry.isSoupPotRepeat ? 'is-repeat' : ''}">
        <div class="soup-pot-banner-title">
          ${entry.isSoupPotCookDay
            ? `🍲 Варим 1 кастрюлю сразу на ${potDays} дня`
            : (entry.isSoupPotRepeat
              ? '♻️ Суп уже готов со вчерашней кастрюли!'
              : '🍲 Совет по хранению супа')}
          ${soupShelf ? `<span class="soup-shelf-pill">⏱️ ${soupShelf.label}</span>` : ''}
        </div>
        <div class="soup-pot-banner-text">
          ${entry.isSoupPotCookDay
            ? `Ингредиенты ниже уже посчитаны на всю кастрюлю (сегодня + завтра). Завтра на обед уйдёт всего 5 минут на разогрев.${soupShelf ? ' ' + soupShelf.note : ''}`
            : (entry.isSoupPotRepeat
              ? `Просто разогрей 1 порцию за 5 минут. Ниже указан состав 1 твоей порции для контроля КБЖУ.${soupShelf ? ' ' + soupShelf.note : ''}`
              : (soupShelf ? soupShelf.note : ''))}
        </div>
      </div>
    ` : '';

    const adaptedBannerHtml = (r.autoAdaptedNotes && r.autoAdaptedNotes.length > 0) ? `
      <div style="background:#EFF9F3; border:1px solid #C5E8D5; color:#0F6E43; border-radius:10px; padding:8px 11px; font-size:12.5px; font-weight:700; margin-bottom:10px;">
        ✨ Адаптировано под твои предпочтения: ${r.autoAdaptedNotes.join(', ')}
      </div>
    ` : '';

    const cookedInfo = window.RationEngine.calcRecipeCookedPer100(r, scale);
    const basePortion = Number(entry.portionFactor) || 1;
    const displayPortions = Math.max(1, Number((basePortion + (Number(entry.extraGuests) || 0)).toFixed(1)));
    const lightenInfo = window.RationEngine.getLightenRecipeEdits(r, state.profile.dislikes, state.profile.allergies);
    const lightenKcalLabel = lightenInfo.totalDKcal < 0 ? `${Math.round(lightenInfo.totalDKcal * scale)} ккал` : 'меньше жира';
    const fridgeIdSet = new Set([
      ...(state.profile.fridgeIds || []),
      ...Object.keys(state.ownedIngredients || {}).filter(k => state.ownedIngredients[k]),
    ]);
    const matchedFridgeIngIds = [...new Set((r.ingredients || []).map(i => i.id).filter(id => fridgeIdSet.has(id)))];

    document.getElementById('modal-body').innerHTML = `
      <div class="recipe-per100-banner tabular">
        <div class="recipe-per100-title">⚖️ Базовая мерка · на 100 г готового</div>
        <div class="recipe-per100-vals">${macroPills(cookedInfo.per100.kcal, cookedInfo.per100.p, cookedInfo.per100.f, cookedInfo.per100.c)}</div>
      </div>
      <div style="font-size:11.5px; font-weight:800; color:var(--ink-muted); letter-spacing:0.03em; margin:8px 0 5px;">
        ТВОЯ ЛИЧНАЯ ПОРЦИЯ (~${cookedInfo.portionCookedG} г готового)
      </div>
      <div class="recipe-macro-bar tabular">
        <div class="recipe-macro-cell"><span>Ккал</span><strong style="color:#C2410C;">${totalKcal}</strong></div>
        <div class="recipe-macro-cell"><span>Белки</span><strong style="color:#059669;">${totalP} г</strong></div>
        <div class="recipe-macro-cell"><span>Жиры</span><strong style="color:#D97706;">${totalF} г</strong></div>
        <div class="recipe-macro-cell"><span>Углеводы</span><strong style="color:#0284C7;">${totalC} г</strong></div>
      </div>
      ${adaptedBannerHtml}
      <div class="meal-plan-controls">
        <button type="button" id="btn-modal-skip-meal" class="btn-secondary" style="padding:7px 11px; font-size:12.5px;">🍽️ Не готовлю</button>
        <div class="guest-stepper tabular">
          <span style="font-size:12.5px; font-weight:700; color:var(--ink-muted);">🍲 Порций:</span>
          <button type="button" id="btn-modal-guest-minus" class="ing-step-btn" aria-label="Меньше порций">−</button>
          <strong style="min-width:26px; text-align:center; font-size:13.5px;">${displayPortions}</strong>
          <button type="button" id="btn-modal-guest-plus" class="ing-step-btn" aria-label="Больше порций">+</button>
        </div>
      </div>
      ${soupPotBannerHtml}
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
        <div style="font-size:12px; font-weight:800; color:var(--ink-muted); letter-spacing:0.04em;">
          ${potDays > 1
            ? `ИНГРЕДИЕНТЫ НА КАСТРЮЛЮ (${potDays} дня · ×${Number((displayPortions * potDays).toFixed(1))})`
            : `ИНГРЕДИЕНТЫ (${displayPortions > 1 ? `на кастрюлю · ${displayPortions} порц.` : 'на 1 порцию'})`}
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          ${matchedFridgeIngIds.length > 0 ? `<button type="button" id="btn-deduct-fridge" class="ing-swap-trigger" style="background:#EFF6FF; border-color:#BFDBFE; color:#1D4ED8;">🧊 Списать (${matchedFridgeIngIds.length})</button>` : ''}
          ${lightenInfo.changes.length > 0 ? `<button type="button" id="btn-lighten-recipe" class="ing-swap-trigger" style="background:#EFF9F3; border-color:#C5E8D5; color:#0F6E43;">🌿 Облегчить (${lightenKcalLabel})</button>` : ''}
          ${r.isEdited ? `<button type="button" id="btn-reset-recipe-edits" class="link-btn" style="font-size:12px; display:inline-flex; align-items:center; gap:4px;">${window.Visuals.icon('undo', 12)} Сбросить замены</button>` : ''}
        </div>
      </div>
      <div style="font-size:12px; color:var(--ink-muted); margin-bottom:10px;">
        Нажми <strong>⇄ Заменить</strong> или <strong>− / +</strong> - корзина и БЖУ обновятся сами.
      </div>
      <ul class="recipe-ing-list">${ingHtml}</ul>
      ${platesHtml}
      <div class="recipe-cook-card">
        <div class="recipe-cook-header">
          <div class="recipe-cook-title">👨‍🍳 Как готовить</div>
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <button type="button" class="cook-wakelock-btn" data-cook-wakelock>☀️ Экран не гаснет</button>
            <span class="recipe-cook-badge tabular">⏱️ ${r.time} мин · ${r.steps.length} шаг${r.steps.length === 1 ? '' : r.steps.length < 5 ? 'а' : 'ов'}</span>
          </div>
        </div>
        <div class="recipe-cook-hint">Нажимай на шаг, чтобы отмечать выполненное, или на время (например, 15 мин) — запустится таймер</div>
        <ol class="recipe-steps-cards">${stepsHtml}</ol>
        ${r.tip ? `
          <div class="recipe-chef-tip">
            <span class="recipe-chef-tip-icon">💡</span>
            <div><strong>Совет по готовке:</strong> ${escapeHtml(r.tip)}</div>
          </div>
        ` : ''}
      </div>
    `;

    openRecipeModalShell();

    if (!detailedStepsLoaded) {
      loadDetailedRecipeSteps().then(ok => {
        if (!ok || !isModalOpen()) return;
        const freshRaw = window.RationEngine.findRecipe(recipeId, state.customRecipes);
        if (!freshRaw) return;
        const freshR = window.RationEngine.resolveRecipe(freshRaw, state.recipeEdits, state.profile.dislikes);
        const card = document.querySelector('#modal-body .recipe-cook-card');
        if (!card) return;
        const freshStepsHtml = freshR.steps.map((s, i) => `
          <li class="recipe-step-item" data-step-toggle>
            <span class="recipe-step-num">${i + 1}</span>
            <span class="recipe-step-text">${linkifyStepTimers(s)}</span>
          </li>
        `).join('');
        card.innerHTML = `
          <div class="recipe-cook-header">
            <div class="recipe-cook-title">👨‍🍳 Как готовить</div>
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <button type="button" class="cook-wakelock-btn" data-cook-wakelock>☀️ Экран не гаснет</button>
              <span class="recipe-cook-badge tabular">⏱️ ${freshR.time} мин · ${freshR.steps.length} шаг${freshR.steps.length === 1 ? '' : freshR.steps.length < 5 ? 'а' : 'ов'}</span>
            </div>
          </div>
          <div class="recipe-cook-hint">Нажимай на шаг, чтобы отмечать выполненное, или на время (например, 15 мин) — запустится таймер</div>
          <ol class="recipe-steps-cards">${freshStepsHtml}</ol>
          ${freshR.tip ? `
            <div class="recipe-chef-tip">
              <span class="recipe-chef-tip-icon">💡</span>
              <div><strong>Совет по готовке:</strong> ${escapeHtml(freshR.tip)}</div>
            </div>
          ` : ''}
        `;
        card.querySelectorAll('[data-step-toggle]').forEach(el => {
          el.addEventListener('click', () => {
            el.classList.toggle('is-done');
            try { window.Telegram?.WebApp?.HapticFeedback?.selectionChanged(); } catch (_) {}
          });
        });
        bindCookModeControls(card);
      });
    }

    bindCookModeControls(document.querySelector('#modal-body .recipe-cook-card'));

    document.querySelectorAll('[data-step-toggle]').forEach(el => {
      el.addEventListener('click', () => {
        el.classList.toggle('is-done');
        try { window.Telegram?.WebApp?.HapticFeedback?.selectionChanged(); } catch (_) {}
      });
    });

    document.getElementById('btn-modal-skip-meal')?.addEventListener('click', () => {
      entry.skipped = true;
      closeRecipeModal();
      render();
      showToast('Приём пищи убран - продукты вычтены из корзины.');
    });

    document.getElementById('btn-modal-guest-minus')?.addEventListener('click', () => {
      const minExtra = -(Math.max(1, Number(entry.portionFactor) || 1) - 1);
      entry.extraGuests = Math.max(minExtra, (Number(entry.extraGuests) || 0) - 1);
      render();
      openRecipeModal(recipeId, dayIdx, mealKey, expandedSwapIdx);
    });

    document.getElementById('btn-modal-guest-plus')?.addEventListener('click', () => {
      entry.extraGuests = Math.min(8, (Number(entry.extraGuests) || 0) + 1);
      render();
      openRecipeModal(recipeId, dayIdx, mealKey, expandedSwapIdx);
    });

    document.getElementById('btn-deduct-fridge')?.addEventListener('click', () => {
      if (!matchedFridgeIngIds.length) return;
      const removeSet = new Set(matchedFridgeIngIds);
      if (state.ownedIngredients) {
        for (const id of removeSet) delete state.ownedIngredients[id];
      }
      if (Array.isArray(state.profile.fridgeIds)) {
        state.profile.fridgeIds = state.profile.fridgeIds.filter(id => !removeSet.has(id));
      }
      haptic('light');
      render();
      openRecipeModal(recipeId, dayIdx, mealKey, expandedSwapIdx);
      showToast(`🧊 Списали ${matchedFridgeIngIds.length} прод. из холодильника`);
    });

    document.getElementById('btn-lighten-recipe')?.addEventListener('click', () => {
      if (!lightenInfo.changes.length) return;
      if (!state.recipeEdits) state.recipeEdits = {};
      if (!state.recipeEdits[r.id]) state.recipeEdits[r.id] = {};
      Object.assign(state.recipeEdits[r.id], lightenInfo.edits);
      render();
      openRecipeModal(recipeId, dayIdx, mealKey, -1);
      const names = lightenInfo.changes.map(c => c.toName).slice(0, 2).join(', ');
      showToast(`🌿 Облегчили: ${names}${lightenInfo.changes.length > 2 ? '…' : ''} (${lightenKcalLabel})`);
    });

    // События внутри модалки рецепта
    document.querySelectorAll('[data-expand-swap]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.expandSwap);
        openRecipeModal(recipeId, dayIdx, mealKey, expandedSwapIdx === idx ? -1 : idx);
      });
    });

    document.querySelectorAll('[data-stop-ing]').forEach(btn => {
      btn.addEventListener('click', () => {
        excludeIngredientEverywhere(btn.dataset.stopName || '');
      });
    });

    document.querySelectorAll('[data-apply-swap]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.ingIdx);
        const newId = btn.dataset.applySwap;
        if (!state.recipeEdits) state.recipeEdits = {};
        if (!state.recipeEdits[r.id]) state.recipeEdits[r.id] = {};
        const curQty = r.ingredients[idx]?.qty || rawR.ingredients[idx]?.qty || 50;
        state.recipeEdits[r.id][idx] = { id: newId, qty: curQty };
        render();
        openRecipeModal(recipeId, dayIdx, mealKey, -1);
        showToast(`Заменено на «${window.INGREDIENTS_DB[newId]?.name}» - КБЖУ и корзина обновлены.`);
      });
    });

    const applyIngredientDisplayQty = (idx, nextDisplay) => {
      const curIng = r.ingredients[idx];
      if (!curIng) return;
      const safeDisp = Math.max(0, Math.min(5000, Math.round(Number(nextDisplay) || 0)));
      const nextBaseQty = safeDisp === 0 ? 0 : Number((safeDisp / Math.max(0.01, cookMult)).toFixed(4));
      if (!state.recipeEdits) state.recipeEdits = {};
      if (!state.recipeEdits[r.id]) state.recipeEdits[r.id] = {};
      state.recipeEdits[r.id][idx] = { id: curIng.id, qty: nextBaseQty };
      render();
      openRecipeModal(recipeId, dayIdx, mealKey, expandedSwapIdx);
    };

    document.querySelectorAll('[data-ing-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.ingIdx);
        const dir = Number(btn.dataset.ingStep);
        const curIng = r.ingredients[idx];
        if (!curIng) return;
        const db = window.INGREDIENTS_DB[curIng.id];
        const unit = db ? db.unit : (curIng.customUnit || 'г');
        const curDisp = curIng.qty <= 0 ? 0 : Math.max(1, Math.round(curIng.qty * cookMult));
        const step = unit === 'шт' ? 1 : (curDisp <= 30 ? 5 : 10);
        applyIngredientDisplayQty(idx, curDisp + dir * step);
      });
    });

    document.querySelectorAll('[data-ing-direct]').forEach(inp => {
      const commitDirect = () => {
        const idx = Number(inp.dataset.ingDirect);
        applyIngredientDisplayQty(idx, inp.value);
      };
      inp.addEventListener('change', commitDirect);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); commitDirect(); } });
    });

    document.getElementById('btn-reset-recipe-edits')?.addEventListener('click', () => {
      if (state.recipeEdits) delete state.recipeEdits[r.id];
      render();
      openRecipeModal(recipeId, dayIdx, mealKey, -1);
      showToast('Состав рецепта возвращён к исходному.');
    });
  }

  document.getElementById('app')?.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const btn = e.target?.closest?.('[role="button"][tabindex="0"]');
    if (!btn) return;
    e.preventDefault();
    btn.click();
  });

  document.getElementById('modal-close')?.addEventListener('click', () => {
    closeRecipeModal();
  });
  document.getElementById('modal-close-hero')?.addEventListener('click', () => {
    closeRecipeModal();
  });
  document.getElementById('recipe-modal')?.addEventListener('click', e => {
    if (e.target.id === 'recipe-modal') closeRecipeModal();
  });

  function buildTelegramExportText() {
    const summary = window.RationEngine.computePlanSummary(state.plan, state.profile, state.ownedIngredients, {
      usePromos: state.usePromos,
      customRecipes: state.customRecipes,
      recipeEdits: state.recipeEdits,
    });

    const formatItemLine = i => {
      let qtyTxt = '';
      if (i.packsCount) {
        qtyTxt = /^1\s*шт\b/i.test(i.packLabel || '')
          ? `${i.packsCount} шт`
          : `${i.packsCount} уп.`;
      } else if (i.boughtQty) {
        qtyTxt = window.RationEngine.formatQty(i.boughtQty, i.unit);
      }
      return qtyTxt ? `${i.name} ${qtyTxt}` : i.name;
    };

    const appendStoreBlock = (lines, storeName, items, totalRub) => {
      lines.push(`Нужно купить в ${storeName}`);
      if (!items.length) {
        lines.push('всё уже есть дома');
      } else {
        items.forEach(i => lines.push(formatItemLine(i)));
      }
      lines.push(`будет стоить ~ ${window.RationEngine.formatRub(totalRub)}`);
    };

    const lines = [];
    if (state.cartSplitMode && summary.multiStoreSplit?.groups?.length) {
      const nonEmptyGroups = summary.multiStoreSplit.groups
        .map(grp => ({
          storeName: grp.store.name,
          items: grp.items.filter(i => !i.owned),
          remainingSubtotal: grp.remainingSubtotal,
        }))
        .filter(g => g.items.length > 0);

      if (!nonEmptyGroups.length) {
        appendStoreBlock(lines, summary.store.name, [], 0);
      } else {
        nonEmptyGroups.forEach((g, idx) => {
          if (idx > 0) lines.push('');
          appendStoreBlock(lines, g.storeName, g.items, g.remainingSubtotal);
        });
      }
    } else {
      const toBuy = summary.shoppingList.filter(i => !i.owned);
      appendStoreBlock(lines, summary.store.name, toBuy, summary.remainingToBuyTotal);
    }

    return lines.join('\n');
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          fallbackCopy(text, successMsg);
        }
      }, 350);
      navigator.clipboard.writeText(text).then(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          showToast(successMsg);
        }
      }).catch(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          fallbackCopy(text, successMsg);
        }
      });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed; top:0; left:0; width:1px; height:1px; opacity:0; font-size:16px;';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { ta.setSelectionRange(0, text.length); } catch (_) {}
    try { document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
    showToast(successMsg);
  }

  function downloadFile(filename, content, mime) {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    const blob = new Blob([content], { type: mime });

    // На iPhone/iPad для .ics открываем напрямую через data URI (сразу предлагает Apple Календарь)
    if (isIOS && filename.endsWith('.ics')) {
      try {
        const dataUrl = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(content);
        const win = window.open(dataUrl, '_blank');
        if (!win) location.href = dataUrl;
        return;
      } catch (_) {}
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try { a.remove(); } catch (_) {}
      URL.revokeObjectURL(url);
    }, 5000);
  }

  function toggleArr(arr, val) {
    const idx = arr.indexOf(val);
    if (idx >= 0) arr.splice(idx, 1);
    else arr.push(val);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  render();
  if (pendingShareToast) {
    showToast(pendingShareToast);
    pendingShareToast = '';
  }
  hydrateFromTgCloud();

  window.addEventListener('hashchange', () => {
    if (checkIncomingShareLink()) {
      render();
      if (pendingShareToast) {
        showToast(pendingShareToast);
        pendingShareToast = '';
      }
    }
  });

  // ===== АНОНИМНЫЙ СЧЁТЧИК УНИКАЛЬНЫХ ПОЛЬЗОВАТЕЛЕЙ (1 ПИНГ В СУТКИ) =====
  function getAnalyticsUid() {
    const tgId = tg?.initDataUnsafe?.user?.id;
    if (tgId) return `tg_${tgId}`;
    try {
      let webId = localStorage.getItem('sytyi_bag_uid_v1');
      if (!webId) {
        webId = 'web_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        localStorage.setItem('sytyi_bag_uid_v1', webId);
      }
      return webId;
    } catch (_) {
      return 'web_anon';
    }
  }

  function pingUniqueUser() {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const lastPing = localStorage.getItem('sytyi_bag_ping_day');
      if (lastPing === today) return;
      const uid = getAnalyticsUid();
      fetch(`${WORKER_BASE_URL}/v1/ping`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid,
          source: isTelegramEnv ? 'tg' : 'web',
          country: state.profile?.country || 'ru',
        }),
      }).then(r => {
        if (r.ok) {
          try { localStorage.setItem('sytyi_bag_ping_day', today); } catch (_) {}
        }
      }).catch(() => {});
    } catch (_) {}
  }

  function triggerHaptic(kind = 'light') {
    try {
      const hf = window.Telegram?.WebApp?.HapticFeedback;
      if (!hf) return;
      if (kind === 'selection') hf.selectionChanged();
      else if (kind === 'success' || kind === 'warning' || kind === 'error') hf.notificationOccurred(kind);
      else hf.impactOccurred(kind);
    } catch (_) {}
  }

  function withViewTransition(fn) {
    if (
      typeof document.startViewTransition === 'function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      try {
        document.startViewTransition(fn);
        return;
      } catch (_) {}
    }
    fn();
  }

  function smoothScrollLeft(container, targetLeft, duration = 460) {
    if (!container) return;
    if (container._smoothScrollRaf) {
      cancelAnimationFrame(container._smoothScrollRaf);
      container._smoothScrollRaf = 0;
    }
    const maxLeft = Math.max(0, container.scrollWidth - container.clientWidth);
    const clampedTarget = Math.max(0, Math.min(maxLeft, targetLeft));
    const startLeft = container.scrollLeft;
    const delta = clampedTarget - startLeft;
    if (Math.abs(delta) < 1 || duration <= 0) {
      container.scrollLeft = clampedTarget;
      return;
    }
    const startTime = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Soft cubic ease-out for calm, seamless gliding slower than the page snap
      const eased = 1 - Math.pow(1 - t, 3);
      container.scrollLeft = startLeft + delta * eased;
      if (t < 1) {
        container._smoothScrollRaf = requestAnimationFrame(step);
      } else {
        container._smoothScrollRaf = 0;
      }
    };
    container._smoothScrollRaf = requestAnimationFrame(step);
  }

  function scrollDayPillCenter(smooth = true, duration = 460) {
    const pill = document.querySelector('.day-pill.active');
    const container = pill?.closest('.day-pills');
    if (!pill || !container) return;
    const maxLeft = Math.max(0, container.scrollWidth - container.clientWidth);
    const targetLeft = Math.max(0, Math.min(maxLeft, pill.offsetLeft - (container.clientWidth - pill.offsetWidth) / 2));
    if (!smooth) {
      container.scrollLeft = targetLeft;
      return;
    }
    if (typeof container.scrollTo === 'function') {
      try {
        container.scrollTo({ left: targetLeft, behavior: 'smooth' });
        return;
      } catch (_) {}
    }
    smoothScrollLeft(container, targetLeft, duration);
  }

  function initModernGestures() {
    if (window.__sytyiGesturesInit) return;
    window.__sytyiGesturesInit = true;

    // Плавное раскрытие и сворачивание всех <details> (аккордеонов и меню)
    document.addEventListener('click', (e) => {
      const summary = e.target.closest?.('details > summary');
      if (!summary) return;
      const det = summary.parentElement;
      if (!det || det.tagName !== 'DETAILS') return;
      if (typeof det.animate !== 'function' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        return;
      }
      e.preventDefault();
      if (det._smoothAnim) {
        det._smoothAnim.cancel();
        det._smoothAnim = null;
      }
      const cs = getComputedStyle(det);
      const padV = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      const borderV = (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
      const closedHeight = summary.offsetHeight + padV + borderV;

      if (!det.open) {
        const startH = det.offsetHeight || closedHeight;
        det.open = true;
        const endH = det.scrollHeight;
        det.style.overflow = 'hidden';
        const anim = det.animate(
          { height: [`${startH}px`, `${endH}px`] },
          { duration: 250, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
        det._smoothAnim = anim;
        anim.onfinish = anim.oncancel = () => {
          det._smoothAnim = null;
          det.style.overflow = '';
          det.style.height = '';
        };
      } else {
        const startH = det.offsetHeight;
        det.style.overflow = 'hidden';
        const anim = det.animate(
          { height: [`${startH}px`, `${closedHeight}px`] },
          { duration: 210, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
        det._smoothAnim = anim;
        anim.onfinish = () => {
          det._smoothAnim = null;
          det.open = false;
          det.style.overflow = '';
          det.style.height = '';
          det.dispatchEvent(new Event('toggle'));
        };
        anim.oncancel = () => {
          det._smoothAnim = null;
          det.style.overflow = '';
          det.style.height = '';
        };
      }
    });

    let sheetTouch = null;

    document.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];

      // Bottom sheet swipe-down to dismiss on mobile (handlebar/header always draggable + body when at top)
      const sheet = e.target.closest?.('.modal-sheet');
      if (sheet && window.innerWidth < 600) {
        const backdrop = sheet.closest('.modal-backdrop');
        if (backdrop?.classList.contains('is-closing')) return;
        const sheetRect = sheet.getBoundingClientRect();
        const inHandleZone = (t.clientY - sheetRect.top) <= 52 || Boolean(e.target.closest?.('.modal-header, .recipe-modal-hero'));
        const scrollEl = e.target.closest('.modal-body, .recipe-modal-body, [data-modal-scroll]') || sheet.querySelector('.modal-body, .recipe-modal-body');
        const atTop = inHandleZone || !scrollEl || scrollEl.scrollTop <= 2;
        if (atTop) {
          sheetTouch = {
            sheet,
            backdrop,
            startY: t.clientY,
            startX: t.clientX,
            startTime: performance.now(),
            dy: 0,
            active: false,
          };
        }
      }
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (e.touches.length !== 1 || !sheetTouch) return;
      const t = e.touches[0];
      const dy = t.clientY - sheetTouch.startY;
      const dx = Math.abs(t.clientX - sheetTouch.startX);
      if (!sheetTouch.active) {
        if (dy > 10 && dy > dx * 1.25) {
          sheetTouch.active = true;
          sheetTouch.sheet.style.transition = 'none';
          if (sheetTouch.backdrop) sheetTouch.backdrop.style.transition = 'none';
        } else if (dy < -8 || dx > 14) {
          sheetTouch = null;
          return;
        }
      }
      if (sheetTouch.active) {
        if (dy > 0) {
          sheetTouch.dy = dy;
          const sheetH = sheetTouch.sheet.offsetHeight || 420;
          sheetTouch.sheet.style.transform = `translate3d(0, ${Math.min(dy, sheetH)}px, 0)`;
          if (sheetTouch.backdrop) {
            const fade = 1 - Math.min(1, dy / (sheetH * 0.85)) * 0.65;
            sheetTouch.backdrop.style.opacity = fade.toFixed(3);
          }
        } else {
          // Subtle rubber-band if dragged slightly above rest position
          sheetTouch.dy = 0;
          sheetTouch.sheet.style.transform = `translate3d(0, ${Math.max(-14, dy * 0.14).toFixed(1)}px, 0)`;
        }
      }
    }, { passive: true });

    const finishTouches = () => {
      if (!sheetTouch) return;
      const { sheet, backdrop, dy, active, startTime } = sheetTouch;
      sheetTouch = null;
      if (active) {
        const elapsed = Math.max(16, performance.now() - startTime);
        const velocity = dy / elapsed; // px/ms
        const sheetH = sheet.offsetHeight || 420;
        const shouldDismiss = dy > Math.min(110, sheetH * 0.24) || (dy > 40 && velocity > 0.45);
        if (shouldDismiss) {
          sheet.style.transition = 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)';
          sheet.style.transform = 'translate3d(0, 100%, 0)';
          if (backdrop) {
            backdrop.style.transition = 'opacity 0.22s ease-out';
            backdrop.style.opacity = '0';
          }
          triggerHaptic('light');
          if (backdrop?.id === 'recipe-modal') {
            closeRecipeModal(true);
          } else if (backdrop) {
            const closeBtn = backdrop.querySelector('[data-close-modal], .modal-close, .icon-btn');
            if (closeBtn) closeBtn.click();
            else backdrop.classList.add('hidden');
          }
        } else {
          sheet.style.transition = 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)';
          sheet.style.transform = 'translate3d(0, 0, 0)';
          if (backdrop) {
            backdrop.style.transition = 'opacity 0.24s ease-out';
            backdrop.style.opacity = '';
          }
          setTimeout(() => {
            if (!backdrop?.classList.contains('is-closing')) {
              sheet.style.transition = '';
              sheet.style.transform = '';
              if (backdrop) backdrop.style.transition = '';
            }
          }, 310);
        }
      }
    };

    document.addEventListener('touchend', finishTouches, { passive: true });
    document.addEventListener('touchcancel', finishTouches, { passive: true });
  }

  function maybeShowDailyDefrostNotice() {
    if (window.__sytyiDefrostNoticeChecked) return;
    if (state.view !== 'dashboard' || state.isSharedView || !state.plan?.days?.length) return;
    if (state.activeTab !== 'menu') return;
    const todayYmd = getTodayYmd();
    if (state.defrostDismissedDate === todayYmd) {
      window.__sytyiDefrostNoticeChecked = true;
      return;
    }
    const tomorrowYmd = addDaysYmd(todayYmd, 1);
    const tomorrowIdx = findPlanDayIndexByYmd(state.plan, tomorrowYmd);
    if (tomorrowIdx < 0 || !state.plan.days[tomorrowIdx]) {
      window.__sytyiDefrostNoticeChecked = true;
      return;
    }
    const remCfg = getRemindersConfig();
    const tomorrowDay = state.plan.days[tomorrowIdx];
    const defrostList = window.RationEngine.analyzeDayDefrost(
      tomorrowDay,
      state.profile,
      state.ownedIngredients,
      state.customRecipes,
      state.recipeEdits,
      remCfg.includeFrozenVeg
    );
    window.__sytyiDefrostNoticeChecked = true;
    if (!defrostList.length) return;

    document.getElementById('defrost-daily-notice')?.remove();
    const tomorrowMeta = getDateMeta(tomorrowYmd);
    const wrap = document.createElement('div');
    wrap.id = 'defrost-daily-notice';
    wrap.className = 'defrost-notice-popup';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-label', 'Напоминание о разморозке на завтра');
    wrap.innerHTML = `
      <div class="defrost-notice-head">
        <span class="defrost-notice-title">${uiIcon('freeze')} Достать на завтра (${escapeHtml(tomorrowDay.dayShort)}, ${tomorrowMeta.dateStr})</span>
      </div>
      <div class="defrost-chips" style="margin-top:8px;">
        ${defrostList.map(item => `
          <span class="defrost-chip ${item.inFridge ? 'is-home' : ''}">
            <strong>${escapeHtml(item.name)}</strong> ${window.RationEngine.formatQty(item.qty, item.unit)}${item.inFridge ? ' · дома' : (item.isBought ? ' · куплено' : '')}
          </span>
        `).join('')}
      </div>
      <div class="defrost-notice-actions">
        <button type="button" id="btn-defrost-notice-close" class="btn-secondary">Закрыть</button>
        <button type="button" id="btn-defrost-notice-remind" class="btn-primary">${uiIcon('clock')} Напомнить</button>
      </div>
    `;
    document.body.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add('is-visible'));

    const dismissForToday = () => {
      state.defrostDismissedDate = todayYmd;
      saveState();
      wrap.classList.remove('is-visible');
      setTimeout(() => wrap.remove(), 220);
    };

    wrap.querySelector('#btn-defrost-notice-close')?.addEventListener('click', () => {
      haptic('light');
      dismissForToday();
    });
    wrap.querySelector('#btn-defrost-notice-remind')?.addEventListener('click', () => {
      haptic('light');
      dismissForToday();
      state.activeTab = 'analytics';
      render();
      setTimeout(() => {
        document.getElementById('reminders-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    });
  }

  initModernGestures();
  if (state.view === 'dashboard') {
    requestAnimationFrame(() => {
      scrollDayPillCenter(false);
    });
    setTimeout(() => maybeShowDailyDefrostNotice(), 320);
  }
  pingUniqueUser();
  const _incomingCartId = extractIncomingCartRoomId();
  if (_incomingCartId) {
    state.liveCart = { roomId: _incomingCartId, updatedAt: 0 };
    setTimeout(() => openLiveCartModal(_incomingCartId), 120);
  }

  // Фоновое обновление цен РФ, курсов RS/ME/US и краудсорс-медиан
  if (window.RationEngine?.syncLivePrices) {
    window.RationEngine.syncLivePrices({
      country: state.profile.country || 'ru',
      storeId: state.profile.storeId,
    }).then(meta => {
      if (meta && (meta.updatedAt || meta.fxUpdatedAt || meta.crowdCount > 0) && state.view === 'dashboard') {
        render();
      }
    }).catch(() => {});
  }

  // Ленивая предзагрузка подробных шагов рецептов (364 КБ) после первого рендера
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(() => { loadDetailedRecipeSteps(); }, { timeout: 3500 });
  } else {
    setTimeout(() => { loadDetailedRecipeSteps(); }, 2500);
  }
})();