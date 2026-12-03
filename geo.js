// Геолокация, поиск реальных магазинов рядом (OpenStreetMap Overpass + Nominatim) и покрытие доставок по городам РФ
window.GeoStores = (() => {
  // Ключевые слова для сопоставления реальных точек OSM с нашими 13 сетями
  const OSM_BRAND_MATCHERS = {
    pyaterochka: ['пятёрочка', 'пятерочка', 'pyaterochka', '5ka'],
    magnit: ['магнит', 'magnit'],
    diksi: ['дикси', 'dixy', 'diksi'],
    chizhik: ['чижик', 'chizhik'],
    svetofor: ['светофор', 'svetofor', 'маяк'],
    perekrestok: ['перекрёсток', 'перекресток', 'perekrestok'],
    lenta: ['лента', 'lenta'],
    auchan: ['ашан', 'auchan', 'атак'],
    metro: ['metro', 'метро кэш', 'metro cash'],
    vkusvill: ['вкусвилл', 'vkusvill'],
    azbuka: ['азбука вкуса', 'azbuka vkusa', 'ав дейли'],
    lavka: ['яндекс лавка', 'лавка'],
    samokat: ['самокат', 'samokat'],
    vernyi: ['верный', 'verny'],
    okey: ['окей', 'о\'кей', 'о’кей', 'o\'key', 'okey'],
    kb: ['красное и белое', 'красное&белое', 'красное белое', 'k&b'],
    monetka: ['монетка', 'monetka'],
    spar: ['spar', 'спар', 'eurospar'],
    yarche: ['ярче', 'yarche'],
    // Сербия
    lidl_rs: ['lidl', 'лидл'],
    maxi_rs: ['maxi', 'shop&go', 'макси'],
    idea_rs: ['idea', 'идеа'],
    univerexport_rs: ['univerexport', 'универекспорт'],
    dis_rs: ['dis market', ' dis ', 'дис'],
    roda_rs: ['roda', 'рода'],
    aroma_rs: ['aroma', 'арома'],
    aman_rs: ['aman', 'аман'],
    mercator_rs: ['mercator', 'меркатор'],
    svetofor_rs: ['svetofor', 'светофор', 'mere'],
    sunce_rs: ['sunce', 'сунце'],
    wolt_rs: ['wolt'],
    glovo_rs: ['glovo'],
    // Черногория
    voli_me: ['voli', 'воли'],
    hdl_me: ['hdl', 'lakovic', 'laković', 'лакович'],
    nasdiskont_me: ['nas diskont', 'naš diskont', 'наш дисконт'],
    conto_me: ['conto', 'конто'],
    franca_me: ['franca', 'франца'],
    megapromet_me: ['mega promet', 'megapromet', 'мега промет'],
    idea_me: ['idea', 'идеа'],
    citymarket_me: ['city market'],
    aroma_me: ['aroma', 'арома'],
    mixmarkt_me: ['mix markt', 'mixmarkt', 'микс маркт'],
    cogimar_me: ['cogimar', 'когимар'],
    glovo_me: ['glovo'],
    // США
    walmart_us: ['walmart'],
    winco_us: ['winco'],
    groceryoutlet_us: ['grocery outlet'],
    aldi_us: ['aldi'],
    traderjoes_us: ['trader joe'],
    costco_us: ['costco'],
    target_us: ['target'],
    kroger_us: ['kroger', 'ralphs', 'fred meyer', 'king soopers', 'food 4 less'],
    publix_us: ['publix'],
    safeway_us: ['safeway', 'albertsons', 'vons'],
    raleys_us: ["raley's", 'raleys', 'bel air', 'nob hill'],
    sprouts_us: ['sprouts'],
    nugget_us: ['nugget market'],
    wholefoods_us: ['whole foods'],
    amazonfresh_us: ['amazon fresh'],
  };

  // Региональное покрытие доставок и нишевых сетей по городам РФ
  const LAVKA_CITIES = [
    'москва', 'санкт-петербург', 'нижний новгород', 'казань', 'екатеринбург',
    'новосибирск', 'ростов-на-дону', 'краснодар', 'тюмень', 'иркутск',
    'сочи', 'пермь', 'челябинск', 'воронеж', 'уфа', 'самара',
    'химки', 'мытищи', 'балашиха', 'подольск', 'королёв', 'люберцы', 'одинцово', 'красногорск', 'мурино', 'кудрово'
  ];

  const SAMOKAT_CITIES = [
    ...LAVKA_CITIES,
    'волгоград', 'омск', 'красноярск', 'саратов', 'тольятти', 'барнаул',
    'ижевск', 'ульяновск', 'хабаровск', 'ярославль', 'томск', 'кемерово',
    'рязань', 'набережные челны', 'пенза', 'липецк', 'тула', 'киров',
    'чебоксары', 'калининград', 'курск', 'ставрополь', 'тверь', 'белгород',
    'сургут', 'брянск', 'иваново', 'магнитогорск', 'калуга', 'владимир', 'смоленск', 'орёл', 'новокузнецк'
  ];

  const AZBUKA_CITIES = [
    'москва', 'санкт-петербург', 'химки', 'мытищи', 'балашиха', 'одинцово', 'красногорск', 'люберцы', 'подольск'
  ];

  const VKUSVILL_CITIES = [
    ...LAVKA_CITIES,
    'калининград', 'ярославль', 'тула', 'тверь', 'рязань', 'калуга',
    'владимир', 'курск', 'белгород', 'липецк', 'саратов', 'волгоград', 'ставрополь', 'брянск', 'смоленск', 'иваново', 'тольятти', 'пенза',
    'кингисепп', 'кировск', 'гатчина', 'выборг', 'всеволожск', 'сосновый бор', 'тихвин', 'кириши', 'вологда', 'череповец', 'петрозаводск', 'псков', 'великий новгород', 'обнинск', 'серпухов', 'коломна', 'ногинск', 'раменское', 'домодедово', 'пушкино', 'щёлково'
  ];

  const DIKSI_CITIES = [
    'москва', 'санкт-петербург', 'екатеринбург', 'челябинск', 'тюмень', 'тула',
    'тверь', 'ярославль', 'калуга', 'рязань', 'смоленск', 'брянск', 'владимир',
    'иваново', 'кострома', 'псков', 'великий новгород', 'мурманск', 'калининград',
    'химки', 'мытищи', 'балашиха', 'подольск', 'люберцы', 'одинцово', 'красногорск',
    'кингисепп', 'кировск', 'гатчина', 'выборг', 'всеволожск', 'сосновый бор', 'тихвин', 'кириши', 'тосно', 'луга', 'сланцы', 'волхов', 'приозерск', 'мурино', 'кудрово'
  ];

  const VERNYI_CITIES = [
    'москва', 'санкт-петербург', 'казань', 'екатеринбург', 'тула', 'калуга', 'владимир', 'ярославль', 'тверь', 'великий новгород',
    'кингисепп', 'кировск', 'гатчина', 'выборг', 'всеволожск', 'сосновый бор', 'тосно', 'луга', 'волхов', 'тихвин', 'кириши',
    'химки', 'мытищи', 'балашиха', 'подольск', 'люберцы', 'одинцово', 'красногорск', 'коломна', 'серпухов', 'раменское', 'домодедово', 'ногинск', 'пушкино', 'обнинск'
  ];

  const LENTA_PEREKRESTOK_EXTRA = [
    'кингисепп', 'кировск', 'гатчина', 'выборг', 'всеволожск', 'сосновый бор', 'тихвин', 'кириши', 'петрозаводск', 'великий новгород', 'псков', 'вологда', 'череповец', 'мурманск', 'архангельск', 'сыктывкар', 'обнинск', 'серпухов', 'коломна', 'новороссийск', 'анапа', 'геленджик', 'пятигорск', 'таганрог'
  ];

  const MONETKA_CITIES = ['екатеринбург', 'челябинск', 'тюмень', 'сургут', 'нижневартовск', 'курган', 'пермь', 'уфа', 'нижний тагил', 'магнитогорск', 'златоуст', 'миасс', 'каменск-уральский', 'нефтеюганск', 'ханты-мансийск', 'новый уренгой', 'ноябрьск'];
  const YARCHE_CITIES = ['новосибирск', 'томск', 'кемерово', 'барнаул', 'омск', 'красноярск', 'новокузнецк', 'бийск', 'бердск', 'северск', 'москва', 'балашиха', 'химки', 'мытищи', 'люберцы', 'подольск'];
  const SPAR_CITIES = ['нижний новгород', 'москва', 'санкт-петербург', 'калининград', 'казань', 'челябинск', 'тула', 'рязань', 'пенза', 'саранск', 'чебоксары', 'йошкар-ола', 'дзержинск', 'арзамас', 'томск', 'новосибирск'];

  const SERBIAN_CITIES = [
    'Белград', 'Нови-Сад', 'Ниш', 'Крагуевац', 'Суботица',
    'Зренянин', 'Панчево', 'Чачак', 'Кралево', 'Нови-Пазар',
    'Смедерево', 'Лесковац', 'Вране', 'Ужице', 'Валево',
    'Крушевац', 'Шабац', 'Сомбор', 'Пожаревац', 'Пирот',
    'Заечар', 'Сремска-Митровица', 'Лозница', 'Ягодина', 'Земун'
  ];

  const SERBIAN_BIG_CITIES = [
    'белград', 'београд', 'belgrade', 'beograd', 'земун', 'zemun',
    'нови-сад', 'нови сад', 'novi sad',
    'ниш', 'nis', 'niš',
    'крагуевац', 'kragujevac',
    'суботица', 'subotica',
    'панчево', 'pancevo', 'pančevo',
    'чачак', 'cacak', 'čačak',
    'зренянин', 'zrenjanin'
  ];

  const SERBIAN_WOLT_CITIES = [
    ...SERBIAN_BIG_CITIES,
    'кралево', 'kraljevo', 'смедерево', 'smederevo', 'лесковац', 'leskovac',
    'ужице', 'uzice', 'крушевац', 'krusevac', 'шабац', 'sabac', 'сомбор', 'sombor', 'валево', 'valjevo', 'ягодина', 'jagodina'
  ];

  const POPULAR_CITIES = [
    'Москва', 'Санкт-Петербург', 'Новосибирск', 'Екатеринбург', 'Казань',
    'Нижний Новгород', 'Красноярск', 'Челябинск', 'Самара', 'Уфа',
    'Ростов-на-Дону', 'Краснодар', 'Омск', 'Воронеж', 'Пермь', 'Волгоград',
    'Саратов', 'Тюмень', 'Тольятти', 'Ижевск', 'Барнаул', 'Ульяновск',
    'Иркутск', 'Хабаровск', 'Махачкала', 'Ярославль', 'Владивосток', 'Оренбург',
    'Томск', 'Кемерово', 'Новокузнецк', 'Рязань', 'Набережные Челны', 'Астрахань',
    'Киров', 'Пенза', 'Севастополь', 'Балашиха', 'Липецк', 'Чебоксары',
    'Калининград', 'Тула', 'Ставрополь', 'Курск', 'Улан-Удэ', 'Сочи',
    'Тверь', 'Магнитогорск', 'Иваново', 'Брянск', 'Сургут', 'Белгород',
    'Владимир', 'Чита', 'Нижний Тагил', 'Архангельск', 'Симферополь', 'Калуга',
    'Смоленск', 'Волжский', 'Якутск', 'Саранск', 'Череповец', 'Курган',
    'Вологда', 'Орёл', 'Подольск', 'Грозный', 'Владикавказ', 'Тамбов',
    'Мурманск', 'Петрозаводск', 'Нижневартовск', 'Кострома', 'Новороссийск', 'Йошкар-Ола',
    'Химки', 'Таганрог', 'Комсомольск-на-Амуре', 'Сыктывкар', 'Нальчик', 'Нижнекамск',
    'Шахты', 'Дзержинск', 'Братск', 'Орск', 'Ангарск', 'Энгельс',
    'Благовещенск', 'Старый Оскол', 'Великий Новгород', 'Королёв', 'Псков', 'Мытищи',
    'Бийск', 'Люберцы', 'Прокопьевск', 'Южно-Сахалинск', 'Балаково', 'Армавир',
    'Рыбинск', 'Северодвинск', 'Абакан', 'Петропавловск-Камчатский', 'Норильск', 'Сызрань',
    'Волгодонск', 'Уссурийск', 'Каменск-Уральский', 'Новочеркасск', 'Златоуст', 'Электросталь',
    'Альметьевск', 'Красногорск', 'Салават', 'Миасс', 'Находка', 'Керчь',
    'Копейск', 'Пятигорск', 'Рубцовск', 'Березники', 'Коломна', 'Майкоп',
    'Одинцово', 'Хасавюрт', 'Ковров', 'Кисловодск', 'Нефтекамск', 'Нефтеюганск',
    'Новочебоксарск', 'Серпухов', 'Щёлково', 'Новомосковск', 'Батайск', 'Первоуральск',
    'Домодедово', 'Дербент', 'Черкесск', 'Орехово-Зуево', 'Невинномысск', 'Димитровград',
    'Назрань', 'Кызыл', 'Октябрьский', 'Обнинск', 'Каспийск', 'Новый Уренгой',
    'Раменское', 'Камышин', 'Муром', 'Жуковский', 'Новошахтинск', 'Северск',
    'Ессентуки', 'Ноябрьск', 'Артём', 'Пушкино', 'Евпатория', 'Ачинск',
    'Елец', 'Сергиев Посад', 'Арзамас', 'Долгопрудный', 'Элиста', 'Бердск',
    'Новокуйбышевск', 'Ногинск', 'Железногорск', 'Ханты-Мансийск', 'Ухта', 'Анапа',
    'Геленджик', 'Гатчина', 'Выборг', 'Кингисепп', 'Всеволожск', 'Сосновый Бор', 'Тихвин', 'Кириши', 'Мурино', 'Кудрово', 'Воркута', 'Магадан'
  ];

  function haversineMeters(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  function formatDistance(meters) {
    if (meters == null) return '';
    if (meters < 1000) return `${Math.round(meters / 10) * 10} м`;
    return `${(meters / 1000).toFixed(1)} км`;
  }

  function normalizeCity(city) {
    return String(city || '').trim().toLowerCase().replace(/ё/g, 'е');
  }

  // Точное совпадение города (исключает ложные срабатывания вроде «Кировск» -> «Киров»)
  function cityMatchesList(cityNorm, list) {
    if (!cityNorm) return false;
    const clean = cityNorm.replace(/^г\.\s*/, '').split(',')[0].trim();
    return list.some(c => {
      const cn = c.replace(/ё/g, 'е');
      return clean === cn;
    });
  }

  // Оценка доступности сетей по названию города, региону и стране (ru | rs)
  const US_CITIES = [
    'Sacramento', 'New York', 'Los Angeles', 'Chicago', 'Miami', 'Austin', 'Seattle',
    'San Francisco', 'Boston', 'Denver', 'Dallas', 'Houston', 'Atlanta',
    'San Diego', 'Philadelphia', 'Phoenix', 'Las Vegas', 'Portland', 'Washington', 'Orlando', 'Brooklyn', 'Roseville', 'Davis'
  ];

  const MONTENEGRO_CITIES = [
    'Подгорица', 'Будва', 'Котор', 'Тиват', 'Бар', 'Херцег-Нови',
    'Никшич', 'Улцинь', 'Цетине', 'Бечичи', 'Петровац', 'Сутоморе',
    'Игало', 'Жабляк', 'Колашин', 'Беране', 'Биело-Поле', 'Даниловград'
  ];

  const MONTENEGRO_COAST_CITIES = [
    'будва', 'budva', 'бечичи', 'becici', 'bečići', 'рафаиловичи', 'петровaц', 'петровац', 'petrovac',
    'котор', 'kotor', 'тиват', 'tivat', 'бар', 'bar', 'сутоморе', 'sutomore',
    'херцег-нови', 'херцег нови', 'herceg novi', 'игало', 'igalo', 'улцинь', 'улцињ', 'ulcinj'
  ];

  const MONTENEGRO_GLOVO_CITIES = [
    ...MONTENEGRO_COAST_CITIES,
    'подгорица', 'podgorica', 'никшич', 'никшић', 'niksic', 'nikšić', 'цетине', 'цетиње', 'cetinje'
  ];

  function getAvailabilityByCity(cityName, regionName = '', country = 'ru') {
    const norm = normalizeCity(cityName);
    const reg = normalizeCity(regionName);
    const result = {};

    const isME = country === 'me' ||
      reg.includes('черногор') || reg.includes('crna gora') || reg.includes('montenegro') ||
      cityMatchesList(norm, MONTENEGRO_GLOVO_CITIES) ||
      MONTENEGRO_CITIES.some(c => normalizeCity(c) === norm);

    if (isME) {
      ['voli_me', 'hdl_me', 'idea_me', 'aroma_me', 'conto_me', 'franca_me', 'citymarket_me'].forEach(id => {
        result[id] = { available: true, reason: id === 'voli_me' ? 'магазин / доставка' : 'в городе', distance: null };
      });
      const isPodgorica = norm.includes('подгориц') || norm.includes('podgorica') || !norm;
      const isCoast = cityMatchesList(norm, MONTENEGRO_COAST_CITIES) || !norm;
      const hasGlovo = cityMatchesList(norm, MONTENEGRO_GLOVO_CITIES) || !norm;
      if (isPodgorica || norm.includes('котор') || norm.includes('kotor') || norm.includes('радaновичи')) {
        result.nasdiskont_me = { available: true, reason: 'гипермаркет', distance: null };
      }
      if (isCoast) {
        result.megapromet_me = { available: true, reason: 'в городе', distance: null };
      }
      if (isCoast || isPodgorica) {
        result.mixmarkt_me = { available: true, reason: 'в городе', distance: null };
        result.cogimar_me = { available: true, reason: 'в городе', distance: null };
      }
      if (hasGlovo) {
        result.glovo_me = { available: true, reason: 'доставка 25–45 мин', distance: null };
      }
      return result;
    }

    const isUS = country === 'us' ||
      reg.includes('united states') || reg.includes('сша') || reg.includes('california') || reg.includes('калифорни') ||
      norm.includes('sacramento') || norm.includes('сакраменто') ||
      US_CITIES.some(c => normalizeCity(c) === norm);

    if (isUS) {
      const isSacOrNorCal = norm.includes('sacramento') || norm.includes('сакраменто') || norm.includes('roseville') || norm.includes('davis') || norm.includes('san francisco') || reg.includes('california') || reg.includes('калифорни');
      const ids = isSacOrNorCal
        ? ['winco_us', 'groceryoutlet_us', 'walmart_us', 'costco_us', 'traderjoes_us', 'safeway_us', 'raleys_us', 'target_us', 'sprouts_us', 'nugget_us', 'kroger_us', 'wholefoods_us', 'amazonfresh_us']
        : ['walmart_us', 'aldi_us', 'traderjoes_us', 'costco_us', 'target_us', 'kroger_us', 'publix_us', 'safeway_us', 'sprouts_us', 'wholefoods_us', 'amazonfresh_us'];
      ids.forEach(id => {
        result[id] = { available: true, reason: id === 'amazonfresh_us' ? 'доставка 1–2 ч' : 'в городе', distance: null };
      });
      return result;
    }

    const isSerbia = country === 'rs' ||
      reg.includes('серби') || reg.includes('srbij') || reg.includes('serbia') || reg.includes('войводин') || reg.includes('vojvodin') ||
      cityMatchesList(norm, SERBIAN_WOLT_CITIES) ||
      SERBIAN_CITIES.some(c => normalizeCity(c) === norm);

    if (isSerbia) {
      ['lidl_rs', 'maxi_rs', 'idea_rs', 'roda_rs', 'dis_rs', 'svetofor_rs'].forEach(id => {
        result[id] = { available: true, reason: 'в городе', distance: null };
      });
      const isBigRs = cityMatchesList(norm, SERBIAN_BIG_CITIES);
      const hasWolt = cityMatchesList(norm, SERBIAN_WOLT_CITIES);
      if (isBigRs || reg.includes('войводин') || reg.includes('vojvodin')) {
        result.univerexport_rs = { available: true, reason: 'в городе', distance: null };
      }
      if (isBigRs) {
        result.aroma_rs = { available: true, reason: 'в городе', distance: null };
        result.aman_rs = { available: true, reason: 'в городе', distance: null };
        result.mercator_rs = { available: true, reason: 'в городе', distance: null };
        result.sunce_rs = { available: true, reason: 'в городе', distance: null };
      }
      if (hasWolt) {
        result.wolt_rs = { available: true, reason: 'доставка 20–35 мин', distance: null };
        result.glovo_rs = { available: true, reason: 'доставка 20–40 мин', distance: null };
      }
      return result;
    }

    // Федеральные сети, присутствующие практически во всех городах РФ
    ['pyaterochka', 'magnit', 'svetofor', 'kb'].forEach(id => {
      result[id] = { available: true, reason: 'в городе', distance: null };
    });

    const isBig = norm.length > 0 && (
      cityMatchesList(norm, SAMOKAT_CITIES) ||
      ['владивосток', 'архангельск', 'сыктывкар', 'мурманск', 'оренбург', 'астрахань', 'севастополь', 'симферополь'].some(c => norm.includes(c))
    );
    const hasLentaPerek = isBig || (norm && cityMatchesList(norm, LENTA_PEREKRESTOK_EXTRA));

    if (hasLentaPerek) {
      ['lenta', 'perekrestok', 'chizhik'].forEach(id => {
        result[id] = { available: true, reason: 'в городе', distance: null };
      });
    } else if (norm) {
      result.chizhik = { available: true, reason: 'в регионе', distance: null };
    }

    if (isBig) {
      ['auchan', 'metro', 'okey'].forEach(id => {
        result[id] = { available: true, reason: 'в городе', distance: null };
      });
    }

    if ((norm && cityMatchesList(norm, DIKSI_CITIES)) || reg.includes('ленинградск') || reg.includes('московск')) {
      result.diksi = { available: true, reason: 'в городе', distance: null };
    }
    if ((norm && cityMatchesList(norm, VERNYI_CITIES)) || reg.includes('ленинградск') || reg.includes('московск')) {
      result.vernyi = { available: true, reason: 'в городе', distance: null };
    }
    if (norm && cityMatchesList(norm, VKUSVILL_CITIES)) {
      result.vkusvill = { available: true, reason: 'магазин / доставка', distance: null };
    }
    if (norm && cityMatchesList(norm, AZBUKA_CITIES)) {
      result.azbuka = { available: true, reason: 'в городе', distance: null };
    }
    if (norm && cityMatchesList(norm, SAMOKAT_CITIES)) {
      result.samokat = { available: true, reason: 'доставка 15–30 мин', distance: null };
    }
    if (norm && cityMatchesList(norm, LAVKA_CITIES)) {
      result.lavka = { available: true, reason: 'доставка 15–30 мин', distance: null };
    }
    if (norm && cityMatchesList(norm, MONETKA_CITIES)) {
      result.monetka = { available: true, reason: 'в городе', distance: null };
    }
    if (norm && cityMatchesList(norm, YARCHE_CITIES)) {
      result.yarche = { available: true, reason: 'в городе', distance: null };
    }
    if (norm && cityMatchesList(norm, SPAR_CITIES)) {
      result.spar = { available: true, reason: 'в городе', distance: null };
    }

    return result;
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = 3500) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  // Параллельный быстрый запрос к 2 зеркалам Overpass с жёстким таймаутом 3.5 сек
  async function queryOverpass(lat, lon, radius = 6500) {
    const q = `[out:json][timeout:4];(node["shop"~"supermarket|convenience"](around:${radius},${lat},${lon});way["shop"~"supermarket|convenience"](around:${radius},${lat},${lon}););out center tags;`;
    const endpoints = [
      'https://overpass-api.de/api/interpreter',
      'https://overpass.kumi.systems/api/interpreter',
    ];
    const tasks = endpoints.map(async ep => {
      const resp = await fetchWithTimeout(ep, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: 'data=' + encodeURIComponent(q),
      }, 3500);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const json = await resp.json();
      if (!json || !Array.isArray(json.elements)) throw new Error('bad json');
      return json.elements;
    });
    try {
      return await Promise.any(tasks);
    } catch (_) {
      return [];
    }
  }

  // Реальный поиск ближайших супермаркетов по GPS через OpenStreetMap (Overpass + Nominatim)
  async function detectByGPS() {
    if (!('geolocation' in navigator)) {
      throw new Error('Браузер не поддерживает геолокацию. Выбери город вручную.');
    }

    const pos = await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, err => {
        if (err.code === 1) reject(new Error('Доступ к геолокации запрещён. Разреши его в настройках или выбери город вручную.'));
        else reject(new Error('Не удалось определить координаты. Попробуй ещё раз или выбери город вручную.'));
      }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
    });

    const { latitude: lat, longitude: lon } = pos.coords;

    // 1. Определяем город, область и страну через Nominatim
    let city = '';
    let region = '';
    let country = 'ru';
    try {
      const nomResp = await fetchWithTimeout(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=12&accept-language=ru`,
        { headers: { 'Accept': 'application/json' } },
        4000
      );
      if (nomResp.ok) {
        const nom = await nomResp.json();
        const addr = nom.address || {};
        city = addr.city || addr.town || addr.village || addr.state || '';
        region = addr.state || addr.region || '';
        if (addr.country_code === 'rs') country = 'rs';
        else if (addr.country_code === 'me') country = 'me';
        else if (addr.country_code === 'us') country = 'us';
      }
    } catch (_) {}

    const availability = city ? getAvailabilityByCity(city, region, country) : {};

    // 2. Ищем реальные магазины в радиусе 6.5 км через 2 зеркала Overpass API
    let foundOsmCount = 0;
    const elements = await queryOverpass(lat, lon, 6500);
    for (const el of elements) {
      const tags = el.tags || {};
      const label = `${tags.name || ''} ${tags.brand || ''} ${tags['name:ru'] || ''}`.toLowerCase();
      if (!label.trim()) continue;
      const elLat = el.lat != null ? el.lat : el.center?.lat;
      const elLon = el.lon != null ? el.lon : el.center?.lon;
      const dist = (elLat != null && elLon != null) ? haversineMeters(lat, lon, elLat, elLon) : null;

      for (const [storeId, patterns] of Object.entries(OSM_BRAND_MATCHERS)) {
        if (patterns.some(p => label.includes(p))) {
          foundOsmCount++;
          const prev = availability[storeId];
          if (!prev || prev.distance == null || (dist != null && dist < prev.distance)) {
            availability[storeId] = {
              available: true,
              distance: dist,
              reason: dist != null ? `рядом · ${formatDistance(dist)}` : 'рядом',
            };
          }
        }
      }
    }

    return {
      city: region && normalizeCity(region) !== normalizeCity(city) ? `${city}, ${region}` : (city || 'Ваше местоположение'),
      country,
      lat,
      lon,
      foundOsmCount,
      availability,
      source: foundOsmCount > 0 ? 'gps+osm' : 'gps+city',
    };
  }

  // Поиск кандидатов городов РФ и Сербии с указанием региона
  async function searchCityCandidates(cityInput, preferredCountry = null) {
    const cleanCity = String(cityInput || '').trim();
    if (!cleanCity) return [];

    try {
      const codes = preferredCountry === 'us' ? 'us' : (preferredCountry === 'me' ? 'me' : (preferredCountry === 'rs' ? 'rs,ru' : 'ru,rs,me'));
      const lang = preferredCountry === 'us' ? 'en,ru' : 'ru';
      const nomResp = await fetchWithTimeout(
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=${codes}&limit=8&addressdetails=1&accept-language=${lang}&q=${encodeURIComponent(cleanCity)}`,
        { headers: { 'Accept': 'application/json' } },
        4000
      );
      if (!nomResp.ok) return [];
      const list = await nomResp.json();
      const seen = new Set();
      const candidates = [];

      for (const item of (list || [])) {
        const addr = item.address || {};
        const name = addr.city || addr.town || addr.village || addr.hamlet || (item.display_name || '').split(',')[0].trim();
        const region = addr.state || addr.region || addr.county || '';
        const cc = addr.country_code === 'us' ? 'us' : (addr.country_code === 'me' ? 'me' : (addr.country_code === 'rs' ? 'rs' : 'ru'));
        if (!name) continue;
        const key = `${cc}|${normalizeCity(name)}|${normalizeCity(region)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const countryTag = cc === 'us' ? 'США' : (cc === 'me' ? 'Черногория' : (cc === 'rs' ? 'Сербия' : ''));
        const suffix = [region && normalizeCity(region) !== normalizeCity(name) ? region : '', countryTag].filter(Boolean).join(', ');
        candidates.push({
          name,
          region,
          country: cc,
          label: suffix ? `${name}, ${suffix}` : name,
          lat: Number(item.lat),
          lon: Number(item.lon),
        });
        if (candidates.length >= 5) break;
      }
      return candidates;
    } catch (_) {
      return [];
    }
  }

  // Поиск реальных магазинов для конкретного выбранного города (с точными координатами и регионом)
  async function detectForCandidate(cand) {
    const country = cand.country || 'ru';
    const availability = getAvailabilityByCity(cand.name, cand.region, country);
    let foundOsmCount = 0;

    if (cand.lat != null && cand.lon != null && !Number.isNaN(cand.lat)) {
      const elements = await queryOverpass(cand.lat, cand.lon, 7000);
      for (const el of elements) {
        const tags = el.tags || {};
        const label = `${tags.name || ''} ${tags.brand || ''} ${tags['name:ru'] || ''}`.toLowerCase();
        if (!label.trim()) continue;
        for (const [storeId, patterns] of Object.entries(OSM_BRAND_MATCHERS)) {
          const stObj = window.STORES_DATA.find(s => s.id === storeId);
          if (stObj && stObj.country !== country) continue;
          if (patterns.some(p => label.includes(p))) {
            foundOsmCount++;
            if (!availability[storeId]) {
              availability[storeId] = { available: true, distance: null, reason: 'есть в городе' };
            } else {
              availability[storeId].reason = availability[storeId].reason || 'есть в городе';
            }
          }
        }
      }
    }

    return {
      city: cand.label,
      country,
      foundOsmCount,
      availability,
      source: foundOsmCount > 0 ? 'city+osm' : 'city',
    };
  }

  // Поиск по строке: если найдено несколько городов-тёзок — возвращаем список на выбор!
  async function detectByCityName(cityInput, preferredCountry = null) {
    const cleanCity = String(cityInput || '').trim();
    if (!cleanCity) throw new Error('Введи название города');

    const candidates = await searchCityCandidates(cleanCity, preferredCountry);
    if (candidates.length > 1) {
      return { needsChoice: true, candidates };
    }
    if (candidates.length === 1) {
      return detectForCandidate(candidates[0]);
    }
    const isUs = preferredCountry === 'us' || US_CITIES.some(c => normalizeCity(c) === normalizeCity(cleanCity));
    const isMe = preferredCountry === 'me' || MONTENEGRO_CITIES.some(c => normalizeCity(c) === normalizeCity(cleanCity));
    const isRs = preferredCountry === 'rs' || SERBIAN_CITIES.some(c => normalizeCity(c) === normalizeCity(cleanCity));
    const country = isUs ? 'us' : (isMe ? 'me' : (isRs ? 'rs' : 'ru'));
    return {
      city: cleanCity,
      country,
      foundOsmCount: 0,
      availability: getAvailabilityByCity(cleanCity, '', country),
      source: 'city',
    };
  }

  return {
    POPULAR_CITIES,
    SERBIAN_CITIES,
    MONTENEGRO_CITIES,
    US_CITIES,
    formatDistance,
    getAvailabilityByCity,
    detectByGPS,
    detectByCityName,
    detectForCandidate,
  };
})();
