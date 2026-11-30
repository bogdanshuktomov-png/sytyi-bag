// База магазинов РФ и Сербии (реалистичные ценовые коэффициенты и позиционирование)
window.COUNTRIES = {
  ru: { id: 'ru', name: 'Россия', flag: '🇷🇺', currency: '₽', priceScale: 1.0, defaultWeeklyBudget: 6000 },
  rs: { id: 'rs', name: 'Сербия', flag: '🇷🇸', currency: 'RSD', priceScale: 1.38, defaultWeeklyBudget: 8500 },
};

window.STORES_DATA = [
  // ===== РОССИЯ =====
  { id: 'pyaterochka', country: 'ru', name: 'Пятёрочка', short: '5', color: '#E52322', bg: '#FDECEC', multiplier: 1.00, tier: 'Эконом / у дома', delivery: false },
  { id: 'magnit', country: 'ru', name: 'Магнит', short: 'М', color: '#D81B2A', bg: '#FCEBEE', multiplier: 1.01, tier: 'Эконом / у дома', delivery: false },
  { id: 'diksi', country: 'ru', name: 'Дикси', short: 'Д', color: '#F37021', bg: '#FEF1E8', multiplier: 1.03, tier: 'У дома', delivery: false },
  { id: 'chizhik', country: 'ru', name: 'Чижик', short: 'Ч', color: '#F5B800', bg: '#FFF8DF', multiplier: 0.84, tier: 'Жёсткий дискаунтер', delivery: false },
  { id: 'svetofor', country: 'ru', name: 'Светофор', short: 'С', color: '#C92A2A', bg: '#FDECEC', multiplier: 0.78, tier: 'Склад-дискаунтер', delivery: false },
  { id: 'perekrestok', country: 'ru', name: 'Перекрёсток', short: 'П', color: '#2F8A3E', bg: '#EAF6EC', multiplier: 1.14, tier: 'Супермаркет', delivery: true },
  { id: 'lenta', country: 'ru', name: 'Лента', short: 'Л', color: '#004B9B', bg: '#E8F0FA', multiplier: 1.06, tier: 'Гипермаркет', delivery: true },
  { id: 'auchan', country: 'ru', name: 'Ашан', short: 'А', color: '#D71920', bg: '#FCEAEB', multiplier: 0.96, tier: 'Гипермаркет', delivery: true },
  { id: 'metro', country: 'ru', name: 'Метро', short: 'M', color: '#002D72', bg: '#E7EDF6', multiplier: 0.98, tier: 'Мелкий опт', delivery: true },
  { id: 'vkusvill', country: 'ru', name: 'ВкусВилл', short: 'ВВ', color: '#1F9E54', bg: '#E8F7EE', multiplier: 1.38, tier: 'Здоровые продукты', delivery: true },
  { id: 'azbuka', country: 'ru', name: 'Азбука вкуса', short: 'АВ', color: '#3E7A2A', bg: '#EDF4EA', multiplier: 1.78, tier: 'Премиум', delivery: true },
  { id: 'lavka', country: 'ru', name: 'Яндекс Лавка', short: 'ЯЛ', color: '#009BF5', bg: '#E6F5FE', multiplier: 1.24, tier: 'Экспресс-доставка', delivery: true },
  { id: 'samokat', country: 'ru', name: 'Самокат', short: 'СК', color: '#FF335F', bg: '#FFEBEF', multiplier: 1.22, tier: 'Экспресс-доставка', delivery: true },
  { id: 'vernyi', country: 'ru', name: 'Верный', short: 'В', color: '#E31E24', bg: '#FDECEC', multiplier: 0.99, tier: 'Эконом / у дома', delivery: false },
  { id: 'okey', country: 'ru', name: 'О’КЕЙ', short: 'ОК', color: '#D71920', bg: '#FCEAEB', multiplier: 1.07, tier: 'Гипермаркет', delivery: true },
  { id: 'kb', country: 'ru', name: 'Красное&Белое', short: 'КБ', color: '#C8102E', bg: '#FCEAEB', multiplier: 0.92, tier: 'У дома / дискаунтер', delivery: false },
  { id: 'monetka', country: 'ru', name: 'Монетка', short: 'МН', color: '#E52322', bg: '#FDECEC', multiplier: 0.97, tier: 'У дома', delivery: false },
  { id: 'spar', country: 'ru', name: 'SPAR', short: 'SP', color: '#007A33', bg: '#E8F5EE', multiplier: 1.15, tier: 'Супермаркет', delivery: true },
  { id: 'yarche', country: 'ru', name: 'Ярче!', short: 'Я!', color: '#78BE20', bg: '#EFF9E4', multiplier: 0.95, tier: 'У дома', delivery: false },

  // ===== СЕРБИЯ =====
  { id: 'lidl_rs', country: 'rs', name: 'Lidl', short: 'L', color: '#0050AA', bg: '#E7F0FA', multiplier: 0.92, tier: 'Дискаунтер', delivery: false },
  { id: 'maxi_rs', country: 'rs', name: 'Maxi', short: 'MX', color: '#E30613', bg: '#FCEAEB', multiplier: 1.07, tier: 'Супермаркет', delivery: true },
  { id: 'idea_rs', country: 'rs', name: 'Idea', short: 'ID', color: '#D81E28', bg: '#FCEAEB', multiplier: 1.05, tier: 'Супермаркет', delivery: true },
  { id: 'univerexport_rs', country: 'rs', name: 'Univerexport', short: 'UE', color: '#0056A6', bg: '#E7F0FA', multiplier: 1.02, tier: 'Супермаркет', delivery: true },
  { id: 'dis_rs', country: 'rs', name: 'DIS', short: 'DIS', color: '#E31E24', bg: '#FDECEC', multiplier: 0.96, tier: 'Гипермаркет', delivery: false },
  { id: 'roda_rs', country: 'rs', name: 'Roda', short: 'RD', color: '#E2001A', bg: '#FCEAEB', multiplier: 1.03, tier: 'Гипермаркет', delivery: false },
  { id: 'aroma_rs', country: 'rs', name: 'Aroma', short: 'AR', color: '#2B8A3E', bg: '#EAF6EC', multiplier: 1.08, tier: 'У дома', delivery: false },
  { id: 'aman_rs', country: 'rs', name: 'Aman', short: 'AM', color: '#1E40AF', bg: '#E8EEFC', multiplier: 0.97, tier: 'У дома', delivery: false },
  { id: 'mercator_rs', country: 'rs', name: 'Mercator', short: 'MC', color: '#004E9E', bg: '#E7F0FA', multiplier: 1.12, tier: 'Гипермаркет', delivery: true },
  { id: 'svetofor_rs', country: 'rs', name: 'Svetofor', short: 'SV', color: '#C92A2A', bg: '#FDECEC', multiplier: 0.80, tier: 'Жёсткий дискаунтер', delivery: false },
  { id: 'wolt_rs', country: 'rs', name: 'Wolt Market', short: 'W', color: '#009DE0', bg: '#E5F6FD', multiplier: 1.24, tier: 'Экспресс-доставка', delivery: true },
  { id: 'glovo_rs', country: 'rs', name: 'Glovo Market', short: 'GL', color: '#FFC244', bg: '#FFF7E0', multiplier: 1.25, tier: 'Экспресс-доставка', delivery: true },
];

// Базовая база продуктов (цены ориентировочно для Пятёрочки = 1.0x)
// packQty + packLabel — реальная фасовка на полке (целая упаковка / банка / бутылка / лоток)
// soldByWeight: true — весовые овощи/фрукты (берём на развес с шагом 50–100 г)
window.INGREDIENTS_DB = {
  // Мясо, птица, рыба
  chicken_breast: { name: 'Куриное филе', cat: 'Мясо и рыба', unit: 'г', pricePer100: 42, packQty: 700, packLabel: 'лоток 700 г' },
  chicken_thigh: { name: 'Куриные бёдра (филе)', cat: 'Мясо и рыба', unit: 'г', pricePer100: 36, packQty: 700, packLabel: 'лоток 700 г' },
  turkey_fillet: { name: 'Филе индейки', cat: 'Мясо и рыба', unit: 'г', pricePer100: 54, packQty: 500, packLabel: 'лоток 500 г' },
  beef_mince: { name: 'Фарш говяжий', cat: 'Мясо и рыба', unit: 'г', pricePer100: 68, packQty: 400, packLabel: 'лоток 400 г' },
  chicken_mince: { name: 'Фарш куриный', cat: 'Мясо и рыба', unit: 'г', pricePer100: 39, packQty: 400, packLabel: 'лоток 400 г' },
  pork_loin: { name: 'Свиная вырезка', cat: 'Мясо и рыба', unit: 'г', pricePer100: 48, packQty: 500, packLabel: 'лоток 500 г' },
  salmon: { name: 'Сёмга / форель филе', cat: 'Мясо и рыба', unit: 'г', pricePer100: 155, packQty: 200, packLabel: 'уп. 200 г' },
  pollock: { name: 'Филе минтая', cat: 'Мясо и рыба', unit: 'г', pricePer100: 34, packQty: 600, packLabel: 'уп. 600 г' },
  tuna_can: { name: 'Тунец консервированный', cat: 'Мясо и рыба', unit: 'г', pricePer100: 78, packQty: 185, packLabel: 'банка 185 г' },
  shrimp: { name: 'Креветки очищенные', cat: 'Мясо и рыба', unit: 'г', pricePer100: 135, packQty: 300, packLabel: 'уп. 300 г' },
  mackerel: { name: 'Скумбрия свежемороженая', cat: 'Мясо и рыба', unit: 'г', pricePer100: 38, packQty: 500, packLabel: 'тушка ~500 г' },

  // Молочка и яйца
  eggs: { name: 'Яйца куриные С1', cat: 'Молочка и яйца', unit: 'шт', pricePerUnit: 13, packQty: 10, packLabel: 'уп. 10 шт' },
  cottage_cheese: { name: 'Творог 5%', cat: 'Молочка и яйца', unit: 'г', pricePer100: 44, packQty: 200, packLabel: 'пачка 200 г' },
  milk: { name: 'Молоко 2.5%', cat: 'Молочка и яйца', unit: 'мл', pricePer100: 9.5, packQty: 900, packLabel: 'бутылка 900 мл' },
  plant_milk: { name: 'Овсяное молоко', cat: 'Молочка и яйца', unit: 'мл', pricePer100: 16, packQty: 1000, packLabel: 'пакет 1 л' },
  greek_yogurt: { name: 'Греческий йогурт', cat: 'Молочка и яйца', unit: 'г', pricePer100: 38, packQty: 140, packLabel: 'банка 140 г' },
  kefir: { name: 'Кефир 2.5%', cat: 'Молочка и яйца', unit: 'мл', pricePer100: 10, packQty: 900, packLabel: 'бутылка 900 мл' },
  sour_cream: { name: 'Сметана 15%', cat: 'Молочка и яйца', unit: 'г', pricePer100: 28, packQty: 300, packLabel: 'банка 300 г' },
  cheese: { name: 'Сыр твёрдый', cat: 'Молочка и яйца', unit: 'г', pricePer100: 88, packQty: 200, packLabel: 'уп. 200 г' },
  feta: { name: 'Сыр фета / брынза', cat: 'Молочка и яйца', unit: 'г', pricePer100: 75, packQty: 200, packLabel: 'уп. 200 г' },
  mozzarella: { name: 'Моцарелла', cat: 'Молочка и яйца', unit: 'г', pricePer100: 82, packQty: 125, packLabel: 'уп. 125 г' },
  butter: { name: 'Масло сливочное', cat: 'Молочка и яйца', unit: 'г', pricePer100: 105, packQty: 180, packLabel: 'пачка 180 г' },
  cream: { name: 'Сливки 10%', cat: 'Молочка и яйца', unit: 'мл', pricePer100: 32, packQty: 200, packLabel: 'пакет 200 мл' },
  cream_cheese: { name: 'Сыр творожный', cat: 'Молочка и яйца', unit: 'г', pricePer100: 98, packQty: 140, packLabel: 'банка 140 г' },

  // Бакалея, крупы, бобовые
  oats: { name: 'Овсяные хлопья', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 14, packQty: 500, packLabel: 'пачка 500 г' },
  buckwheat: { name: 'Гречка', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 12, packQty: 800, packLabel: 'пачка 800 г' },
  rice: { name: 'Рис длиннозёрный', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 16, packQty: 800, packLabel: 'пачка 800 г' },
  bulgur: { name: 'Булгур', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 24, packQty: 450, packLabel: 'пачка 450 г' },
  quinoa: { name: 'Киноа', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 62, packQty: 350, packLabel: 'пачка 350 г' },
  chia: { name: 'Семена чиа', cat: 'Орехи и снеки', unit: 'г', pricePer100: 95, packQty: 200, packLabel: 'пачка 200 г' },
  pasta: { name: 'Макароны твёрдых сортов', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 19, packQty: 450, packLabel: 'пачка 450 г' },
  gf_pasta: { name: 'Рисовая лапша / безглютен', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 42, packQty: 400, packLabel: 'пачка 400 г' },
  lentils: { name: 'Чечевица красная', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 28, packQty: 450, packLabel: 'пачка 450 г' },
  chickpeas: { name: 'Нут консервированный', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 34, packQty: 400, packLabel: 'банка 400 г' },
  beans: { name: 'Фасоль красная конс.', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 26, packQty: 400, packLabel: 'банка 400 г' },
  tofu: { name: 'Тофу классический', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 55, packQty: 250, packLabel: 'уп. 250 г' },
  flour: { name: 'Мука пшеничная', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 8, packQty: 1000, packLabel: 'пачка 1 кг' },
  rice_flour: { name: 'Мука рисовая', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 24, packQty: 500, packLabel: 'пачка 500 г' },
  bread: { name: 'Хлеб цельнозерновой', cat: 'Хлеб и выпечка', unit: 'г', pricePer100: 22, packQty: 350, packLabel: 'буханка 350 г' },
  lavash: { name: 'Лаваш тонкий', cat: 'Хлеб и выпечка', unit: 'г', pricePer100: 32, packQty: 200, packLabel: 'уп. 200 г' },
  crispbread: { name: 'Хлебцы цельнозерновые', cat: 'Хлеб и выпечка', unit: 'г', pricePer100: 48, packQty: 100, packLabel: 'пачка 100 г' },

  // Овощи и зелень
  potato: { name: 'Картофель', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 6.5, soldByWeight: true },
  sweet_potato: { name: 'Батат', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 28, soldByWeight: true },
  sun_dried_tomato: { name: 'Вяленые томаты', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 145, packQty: 200, packLabel: 'банка 200 г' },
  carrot: { name: 'Морковь', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 6, soldByWeight: true },
  onion: { name: 'Лук репчатый', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 5.5, soldByWeight: true },
  garlic: { name: 'Чеснок', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 35, packQty: 60, packLabel: 'головка ~60 г' },
  tomato: { name: 'Томаты свежие', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 24, soldByWeight: true },
  tomato_paste: { name: 'Томаты в собств. соку', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 28, packQty: 400, packLabel: 'банка 400 г' },
  cucumber: { name: 'Огурцы свежие', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 21, soldByWeight: true },
  bell_pepper: { name: 'Перец болгарский', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 32, soldByWeight: true },
  cabbage: { name: 'Капуста белокочанная', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 6, soldByWeight: true },
  broccoli: { name: 'Брокколи (свеж./замор.)', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 34, packQty: 400, packLabel: 'пакет 400 г' },
  zucchini: { name: 'Кабачок', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 19, soldByWeight: true },
  eggplant: { name: 'Баклажан', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 26, soldByWeight: true },
  mushrooms: { name: 'Шампиньоны', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 38, packQty: 300, packLabel: 'лоток 300 г' },
  spinach: { name: 'Шпинат / салат айсберг', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 58, packQty: 125, packLabel: 'уп. 125 г' },
  greens: { name: 'Зелень (укроп/петрушка)', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 65, packQty: 50, packLabel: 'пучок 50 г' },
  avocado: { name: 'Авокадо', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 78, packQty: 180, packLabel: '1 шт (~180 г)' },
  beet: { name: 'Свёкла', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 6.5, soldByWeight: true },
  green_beans: { name: 'Фасоль стручковая зам.', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 32, packQty: 400, packLabel: 'пакет 400 г' },
  olives: { name: 'Маслины / оливки', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 55, packQty: 300, packLabel: 'банка 300 г' },
  corn_can: { name: 'Кукуруза консервированная', cat: 'Бакалея и крупы', unit: 'г', pricePer100: 25, packQty: 340, packLabel: 'банка 340 г' },

  // Фрукты, ягоды, орехи
  banana: { name: 'Бананы', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 15, soldByWeight: true },
  apple: { name: 'Яблоки сезонные', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 14, soldByWeight: true },
  berries: { name: 'Ягоды замороженные', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 52, packQty: 300, packLabel: 'пакет 300 г' },
  orange: { name: 'Апельсины / цитрусы', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 18, soldByWeight: true },
  lemon: { name: 'Лимон', cat: 'Овощи и фрукты', unit: 'г', pricePer100: 22, packQty: 120, packLabel: '1 шт (~120 г)' },
  nuts: { name: 'Орехи (грецкие / миндаль)', cat: 'Орехи и снеки', unit: 'г', pricePer100: 115, packQty: 150, packLabel: 'пачка 150 г' },
  peanut_butter: { name: 'Арахисовая паста', cat: 'Орехи и снеки', unit: 'г', pricePer100: 78, packQty: 250, packLabel: 'банка 250 г' },
  seeds: { name: 'Семена тыквы / подсолн.', cat: 'Орехи и снеки', unit: 'г', pricePer100: 58, packQty: 150, packLabel: 'пачка 150 г' },
  dark_choc: { name: 'Горький шоколад 70%', cat: 'Орехи и снеки', unit: 'г', pricePer100: 120, packQty: 90, packLabel: 'плитка 90 г' },

  // Масла, соусы, специи
  olive_oil: { name: 'Масло оливковое / подсолн.', cat: 'Масла и соусы', unit: 'мл', pricePer100: 45, packQty: 500, packLabel: 'бутылка 500 мл' },
  soy_sauce: { name: 'Соевый соус', cat: 'Масла и соусы', unit: 'мл', pricePer100: 32, packQty: 250, packLabel: 'бутылка 250 мл' },
  coconut_milk: { name: 'Кокосовое молоко', cat: 'Масла и соусы', unit: 'мл', pricePer100: 42, packQty: 400, packLabel: 'банка 400 мл' },
  honey: { name: 'Мёд натуральный', cat: 'Масла и соусы', unit: 'г', pricePer100: 68, packQty: 250, packLabel: 'банка 250 г' },
  sesame: { name: 'Кунжут', cat: 'Масла и соусы', unit: 'г', pricePer100: 62, packQty: 50, packLabel: 'пакетик 50 г' },
  mustard: { name: 'Горчица дижонская', cat: 'Масла и соусы', unit: 'г', pricePer100: 55, packQty: 170, packLabel: 'банка 170 г' },
  spices: { name: 'Специи (соль, перец, паприка)', cat: 'Масла и соусы', unit: 'г', pricePer100: 40, packQty: 30, packLabel: 'пакетик 30 г' },
};

// Справочники для анкеты (чистые эмодзи без битых символов на Windows/iOS/Android)
window.ALLERGIES_LIST = [
  { id: 'nuts', label: 'Орехи', icon: '🌰' },
  { id: 'gluten', label: 'Глютен', icon: '🌾' },
  { id: 'lactose', label: 'Лактоза', icon: '🥛' },
  { id: 'peanut', label: 'Арахис', icon: '🥜' },
  { id: 'seafood', label: 'Морепродукты', icon: '🦐' },
  { id: 'eggs', label: 'Яйца', icon: '🥚' },
  { id: 'honey', label: 'Мёд', icon: '🍯' },
  { id: 'soy', label: 'Соя', icon: '🌱' },
  { id: 'fish', label: 'Рыба', icon: '🐟' },
  { id: 'citrus', label: 'Цитрусовые', icon: '🍊' },
  { id: 'sesame', label: 'Кунжут', icon: '🌾' },
];

window.DISLIKES_LIST = [
  { id: 'mushrooms', label: 'Грибы', icon: '🍄' },
  { id: 'onion', label: 'Лук', icon: '🥗' },
  { id: 'garlic', label: 'Чеснок', icon: '🌿' },
  { id: 'olives', label: 'Оливки', icon: '🟢' },
  { id: 'eggplant', label: 'Баклажаны', icon: '🍆' },
  { id: 'cilantro', label: 'Кинза', icon: '🌿' },
  { id: 'spicy', label: 'Острое', icon: '🌶️' },
  { id: 'sugar', label: 'Сахар', icon: '🍬' },
  { id: 'pork', label: 'Свинина', icon: '🥓' },
  { id: 'red_meat', label: 'Красное мясо', icon: '🥩' },
  { id: 'caffeine', label: 'Кофеин', icon: '☕' },
  { id: 'tofu', label: 'Тофу', icon: '⬜' },
];

window.APPLIANCES_LIST = [
  { id: 'stove', label: 'Плита', icon: '🔥', defaultOn: true },
  { id: 'oven', label: 'Духовка', icon: '🥧', defaultOn: true },
  { id: 'microwave', label: 'Микроволновка', icon: '⏱️', defaultOn: true },
  { id: 'multicooker', label: 'Мультиварка', icon: '🍲', defaultOn: false },
  { id: 'airfryer', label: 'Аэрогриль', icon: '💨', defaultOn: false },
  { id: 'blender', label: 'Блендер', icon: '🥤', defaultOn: false },
  { id: 'steamer', label: 'Пароварка', icon: '♨️', defaultOn: false },
  { id: 'grill_pan', label: 'Сковорода-гриль', icon: '🍳', defaultOn: false },
];
