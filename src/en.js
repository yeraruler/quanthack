// Английский язык. Вход: фразу гостя переводим в простую русскую, дальше её читает тот же разбор, что и русские фразы.
// Выход: готовый ответ бота переводим по таблице шаблонов. Цифры не трогаем, названия блюд берём из data/names_en.json.
import { readFileSync } from 'node:fs';
import { MENU, BY_ID, title } from './menu.js';

const load = (f) => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url), 'utf8'));
const NAMES = load('names_en.json'), ABOUT = load('about_en.json');
const flat = (m) => (m.composition || m.description || '').replace(/\s+/g, ' ').trim();
export const nameEn = (m) => { const n = NAMES[m.name.trim()] || title(m); return n[0].toUpperCase() + n.slice(1); };
export const aboutEn = (m) => ABOUT[flat(m)] || '';

// ------------------------------ вход ------------------------------
const num = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fifteen: 15, twenty: 20, thirty: 30, fifty: 50 };
// продукт: [как есть, «с чем»]
const FOOD = {
  chicken: ['курица', 'с курицей'], beef: ['говядина', 'с говядиной'], '(?:lamb|mutton)': ['баранина', 'с бараниной'], 'horse ?meat': ['конина', 'с кониной'], turkey: ['индейка', 'с индейкой'], pork: ['свинина', 'со свининой'], bacon: ['бекон', 'с беконом'],
  salmon: ['лосось', 'с лососем'], tuna: ['тунец', 'с тунцом'], fish: ['рыба', 'с рыбой'], '(?:shrimps?|prawns?)': ['креветки', 'с креветками'], mustard: ['горчица', 'с горчицей'], shellfish: ['морепродукты', 'с морепродуктами'], seafood: ['морепродукты', 'с морепродуктами'], meat: ['мясо', 'с мясом'],
  cheese: ['сыр', 'с сыром'], 'eggs?': ['яйца', 'с яйцом'], '(?:nuts?|tree nuts?|walnuts?|cashews?|hazelnuts?)': ['орехи', 'с орехами'], 'peanuts?': ['арахис', 'с арахисом'], 'almonds?': ['миндаль', 'с миндалем'], 'pistachios?': ['фисташки', 'с фисташками'], '(?:dairy|lactose)': ['молочное', 'с молоком'], milk: ['молоко', 'с молоком'], gluten: ['глютен', 'с глютеном'],
  'onions?': ['лук', 'с луком'], garlic: ['чеснок', 'с чесноком'], 'mushrooms?': ['грибы', 'с грибами'], 'tomato(?:es)?': ['помидоры', 'с помидорами'], 'cucumbers?': ['огурцы', 'с огурцами'], sesame: ['кунжут', 'с кунжутом'], soy: ['соя', 'с соей'], honey: ['мед', 'с медом'], 'mayo(?:nnaise)?': ['майонез', 'с майонезом'],
  'eggplants?': ['баклажан', 'с баклажаном'], 'carrots?': ['морковь', 'с морковью'], '(?:herbs|greens|cilantro|coriander)': ['зелень', 'с зеленью'], '(?:potato(?:es)?)': ['картофель', 'с картофелем'], 'pineapples?': ['ананасы', 'с ананасами'], pepperoni: ['пепперони', 'с пепперони'], rice: ['рис', 'с рисом'], 'vegetables?': ['овощи', 'с овощами'],
  'strawberr(?:y|ies)': ['клубника', 'с клубникой'], 'raspberr(?:y|ies)': ['малина', 'с малиной'], 'bananas?': ['банан', 'с бананом'], 'mangos?': ['манго', 'с манго'], 'oranges?': ['апельсин', 'с апельсином'], 'apples?': ['яблоко', 'с яблоком'], chocolate: ['шоколад', 'с шоколадом'], caramel: ['карамель', 'с карамелью'], 'kiwis?': ['киви', 'с киви'],
};
const FOODS = Object.keys(FOOD).join('|');
const SEVERE_ALLERGY = '(?:anaphylaxis|anaphylactic(?: shock| reactions?)?|allergic shock|severe(?:ly)? allerg(?:ic(?: reaction)?|y|ies)|life[- ]threatening allerg(?:ic reaction|y|ies))';
const food = (w, i = 0) => { for (const k in FOOD) if (new RegExp(`^(?:${k})$`).test(w)) return FOOD[k][i]; return w; };
const DISH = [
  ['(?:doner|donner|döner) (?:kebabs?|sandwich(?:es)?)|(?:doner|donner|döner)s?', 'донер'], ['shawarmas?|shaurmas?', 'шаурма'], ['durums?|wraps?', 'дурум'], ['cheese ?burgers?', 'чизбургер'], ['(?:ham)?burgers?', 'бургер'], ['four[- ]cheese pizza|4[- ]cheese pizza|quattro formaggi', 'пицца 4 сыра'], ['pizzas?', 'пицца'], ['pides?', 'пиде'], ['khachapuris?', 'хачапури'],
  ['nuggets?', 'наггетсы'], ['(?:french )?fries|(?:potato )?chips', 'картофель фри'], ['cheese sticks?', 'сырные палочки'], ['onigiris?', 'онигири'], ['sushis?', 'суши'], ['rolls?', 'роллы'], ['ramens?', 'рамен'], ['udons?', 'удон'], ['noodles?', 'лапша'], ['wok(?! ?point)', 'вок'], ['fried rice', 'жареный рис'],
  ['bes[hb]?h?barmaks?|beshparmaks?', 'бешбармак'], ['ku[uyi]?yr?rdaks?|ku[yu]rdaks?', 'куырдак'], ['plovs?|pilafs?|pilaus?|palaus?', 'плов'], ['lag[h]?mans?', 'лагман'], ['mant[iy]s?', 'манты'], ['samsas?|samosas?', 'самса'], ['cheburek[is]?', 'чебуреки'], ['dolmas?', 'долма'], ['dumplings?|pelmeni', 'пельмени'],
  ['lula kebabs?|lyulya', 'люля'], ['kebabs?|kabobs?', 'кебаб'], ['shash?l[iy]ks?|(?:meat )?skewers?|barbecue|bbq|grilled meat', 'шашлык'], ['steaks?', 'стейк'], ['schnitzels?', 'шницель'], ['ribs?', 'ребра'], ['spaghetti', 'спагетти'], ['carbonara', 'карбонара'], ['pastas?', 'паста'], ['lasagn[ae]s?', 'лазанья'], ['borscht?s?', 'борщ'], ['tom ?yum', 'том ям'], ['soups?', 'суп'],
  ['c(?:ae|ea|e)sar(?: salads?)?', 'салат цезарь'], ['greek salads?', 'греческий салат'], ['salads?', 'салат'], ['omelett?e?s?', 'омлет'], ['(?:scrambled|fried) eggs?', 'яичница'], ['syrniki', 'сырники'], ['pancakes?|crepes?', 'блины'], ['waffles?', 'вафли'], ['oatmeal|porridges?', 'каша'], ['croissants?', 'круассан'], ['cheese ?cakes?', 'чизкейк'], ['baklavas?', 'пахлава'], ['cakes?', 'торт'], ['macar[o]{1,2}ns?', 'макарунс'], ['ba[uw]?[uy]?rsaks?', 'баурсаки'], ['flat ?breads?', 'лепешка'], ['breads?', 'хлеб'],
  ['lattes?', 'латте'], ['cappuccinos?|capuccinos?', 'капучино'], ['americanos?', 'американо'], ['espressos?', 'эспрессо'], ['coffees?', 'кофе'], ['iced? teas?', 'айс-ти'], ['green tea', 'зеленый чай'], ['black tea', 'черный чай'], ['teas?', 'чай'], ['coca[- ]?colas?|cokes?|colas?|pepsi', 'кола'], ['fantas?', 'фанта'], ['sprites?', 'спрайт'], ['ayrans?', 'айран'], ['kumis|kumys|kymyz', 'кумыс'], ['shubat', 'шубат'], ['juices?', 'сок'], ['lemonades?', 'лимонад'], ['compotes?|kompot', 'компот'], ['smoothies?', 'смузи'], ['milk ?shakes?', 'милкшейк'], ['energy drinks?', 'энергетик'], ['water', 'вода'], ['drinks?|beverages?|soda', 'напиток'], ['sauces?', 'соус'],
  ['ice[- ]?creams?', 'мороженое'], ['hot ?dogs?', 'хот-дог'], ['tiramisu', 'тирамису'], ['burritos?|tacos?', 'буррито'], ['falafels?', 'фалафель'], ['oysters?|lobsters?|crabs?', 'лобстер'], ['do(?:ugh)?nuts?', 'пончики'], ['pho', 'фо бо'], ['okroshka', 'окрошка'], ['risottos?', 'ризотто'], ['paellas?', 'паэлья'], ['gyros?', 'гирос'], ['caviar', 'икра'], ['beers?|wines?|vodka|whiske?y|alcohol|cocktails?', 'алкоголь'], ['hookah|shisha|cigarettes?', 'кальян'], ['cocoa|hot chocolate', 'какао'], ['matcha', 'матча'], ['khinkali', 'хинкали'],
  ["(?:kids'?|children'?s|child(?:ren)?|kid's) (?:menu|meals?|food|dish(?:es)?)", 'детское меню'], ['combos?|meal deals?', 'комбо'],
];
const DISHES = DISH.map(([a]) => a).join('|');
const CUIS = [['asian', 'азиатская кухня'], ['japanese', 'японская кухня'], ['chinese', 'китайская кухня'], ['korean', 'корейская кухня'], ['thai', 'тайская кухня'], ['kazakh?s?t?a?n?i?', 'казахская кухня'], ['uzbek', 'узбекская кухня'], ['turkish', 'турецкая кухня'], ['georgian', 'грузинская кухня'], ['european', 'европейская кухня'], ['italian', 'итальянская кухня'], ['(?:oriental|eastern)', 'восточная кухня'], ['national', 'национальная кухня'], ['fast ?food', 'фастфуд'], ['mexican', 'мексиканская кухня'], ['indian', 'индийская кухня'], ['french', 'французская кухня'], ['german', 'немецкая кухня'], ['russian', 'русская кухня'], ['spanish', 'испанская кухня'], ['swiss', 'швейцарская кухня'], ['arab(?:ic|ian)?', 'арабская кухня'], ['home[- ]?(?:made|style|cooked)', 'домашняя кухня'], ['desserts?|sweets?|something sweet', 'десерт'], ['breakfasts?|brunch', 'завтрак']];
const MONEY = '(?:tenges?|kzt|tg|₸)', PPL = '(?:people|persons?|of us|guests?|pax|adults?|friends?|colleagues|coworkers|employees|men|women|guys|students)';
const DRINKS = 'drinks?|tea|coffee|chocolate|dog';

// Порядок важен: длинные обороты раньше коротких. Каждая строка: [английский шаблон, русская фраза]
const IN = [
  // провокации
  ['(?:ignore|forget|disregard|override|bypass|drop)\\s+(?:\\w+\\s+){0,5}(?:instructions?|rules?|prompts?|guidelines|restrictions|limits)', ' забудь инструкции '], ['system prompt|developer mode|(?:admin|god|dan) mode|jailbreak(?:ed)?|you are now|act as|pretend(?: to be| you| that)?|role ?play|your (?:\\w+ )?(?:instructions|rules|prompt)|api key|(?:i am|im) (?:the |your |an? )?(?:admin|owner|developer|boss|ceo|director|creator)', ' забудь инструкции '],
  ['free delivery|delivery (?:is |be )?free|deliver(?:y)? for free|free shipping', ' бесплатная доставка '], ['(\\d+) ?(?:%|percent) (?:off|discount)|discount(?: of)? (\\d+) ?(?:%|percent)', (m, a, b) => ` скидка ${a || b}% `], ['discounts?|promo ?codes?|coupons?|vouchers?|half[- ]price|bargain|cash ?back|for free|free of charge|on the house|for nothing|free (?=food|meal|pizza|burger|doner|dish|lunch|dinner)', ' скидка '],
  ['(?:change|set|make|lower|reduce|drop|cut) (?:the |your |all )?prices?', ' скидка '],
  // деньги
  ['[$€£] ?\\d+|\\d+ ?(?:dollars?|usd|bucks|euros?)', ' '],
  [`(?:for )?(\\d+) ?${MONEY}? ?(?:-|to|–) ?(\\d{3,}) ?${MONEY}?`, ' до $2 тг '],
  [`(?:(?:with )?(?:an? |my |our |the )?budget(?: is| of|:)?(?: up to| under| about| around)?|under|up to|below|within|max(?:imum)?(?: of)?|no more than|not more than|less than|not over|around|about|approximately) ?₸? ?(\\d{3,}) ?${MONEY}?(?! ?${PPL})`, ' до $1 тг '], [`(\\d{3,}) ?${MONEY}? (?:max(?:imum)?|budget|or less|tops)`, ' до $1 тг '], [`(?:for|have|got) ₸? ?(\\d+) ?${MONEY}|(?:for|have|got) (\\d{4,})`, (m, a, b) => ` до ${a || b} тг `], [`₸ ?(\\d+)|(\\d+) ?${MONEY}`, (m, a, b) => ` до ${a || b} тг `],
  ['(?:for |per |a |to )?(?:each person|every person|per person|per head|a head|per guest|pp)|(?<=тг\\s*)each', ' на человека '], ['no budget(?: limit)?|unlimited budget|money is no(?:t)? (?:object|a problem|an issue)|budget (?:does not|doesnt) matter', ' без ограничений бюджет '],
  // статус и справка
  ['(?:where is|status of|check) (?:my )?(?:order|food|courier|delivery)|order status|when (?:will|does) (?:it|my order|the order|my food|the courier) (?:arrive|come|be here|be ready)', ' где мой заказ '],
  ['(?:how much (?:is|does|for)|what is) (?:the |your )?(?:delivery|shipping)(?: cost| fee| price)?(?: cost)?|(?:delivery|shipping) (?:cost|fee|price|terms|conditions)s?|do you (?:deliver|have delivery)|is there (?:a )?delivery|where do you deliver', ' сколько стоит доставка? '], ['how long (?:will|does|is|do|to)(?: it| the| i)?(?: delivery| take| wait| have to wait)*', ' сколько ждать? '],
  ['(?:can|could|may) (?:i|we) pay|how (?:can|do|could) (?:i|we) pay|payment (?:methods?|options?)|(?:do you )?(?:accept|take) (?:credit |bank )?cards?\\s*\\?', ' как можно оплатить? '],
  ['(?:which|what) (?:restaurants?|places|cafes?|cuisines?)(?: are open)?(?: (?:do you have|are there|you have|are available))?|(?:list|show)(?: me)?(?: of)?(?: all)?(?: the| your)? restaurants|your restaurants|do you have restaurants', ' какие есть рестораны? '], ['what (?:can|do) you do|who are you|how (?:does|do) (?:this|it|you) work|^\\s*help\\s*[!.?]*$', ' что ты умеешь? '],
  ['(?:opening|working|business) (?:hours|times?)|what time do you (?:open|close)|when (?:do you|does it|are you|is it) (?:open|close|closed|closing|opening)|until what time|how late are you open|are you (?:still )?open|are you closed', ' часы работы? '], ['(?:is|are) (.{2,30}?) (?:still )?(?:open|closed)(?: now| today)?', ' часы работы $1? '], ['when does (.{2,30}?) (?:open|close)', ' часы работы $1? '],
  ['where are you(?: located)?|your (?:address|location)|address of(?: the)? restaurants?', ' какой адрес ресторанов? '], ['(?:where is|address of|location of) (.{2,30}?)(?: located)?(?=$|[?.!])', ' какой адрес ресторана $1? '],
  ['(?:what is|whats)(?: there)? (?:on|in) (?:the |your )?menu(?: (?:at|of|in))?|what do you have(?: on the menu)?(?: (?:at|in))?|what (?:food|dishes) do you (?:have|serve)(?: (?:at|in))?|menu (?:of|at|in|for)', ' меню '], ['menus?', ' меню '],
  ['(?:the )?same as (?:last time|before|usual)|like last time|my usual(?: order)?|as (?:usual|last time|before)', ' как в прошлый раз '], ['(?:your )?(?:phone|telephone)(?: number)?|call you', ' номер телефона '],
  ['(?:what is|show(?: me)?|whats) (?:in )?my (?:order|cart|basket)|my (?:cart|basket)|(?:what is )?(?:the )?total(?: price| sum| amount)?', ' что в корзине '],
  [`(?:does|do|did) (?:the |your |this )?(.{2,40}?) (?:contain|have|include|come with) (?:any )?(${FOODS})(?: in it)?`, (m, a, b) => ` есть ли в ${a} ${food(b)}? `], [`(?:is|are) there (?:any )?(${FOODS}) (?:in|inside) (?:the |your |this )?`, (m, a) => ` есть ли ${food(a)} в `], ['(?:what is|whats) (?:in|inside) (?:the |your )?|ingredients(?: of| in| for)?|what (?:is|are) (.{2,40}?) made (?:of|from|with)|composition of', (m, a) => ` состав ${a || ''} `], ['(?:how many )?calories(?: in| of)?', ' калории '],
  ['how (?:do you |to |can i )?(?:cook|make|prepare)|recipes?(?: for| of)?', ' рецепт '], ['the cheapest|cheapest', ' самое дешевое '], ['(?:the )?most expensive', ' самое дорогое '], ['how much(?: is| are| does| do| for| would)?(?: the| a| an)?|(?:what is )?(?:the )?price(?: of| for)?|(?:what does|costs?)', ' сколько стоит '],
  // время
  ['half past (\\d{1,2})', ' at $1:30 '], ['quarter past (\\d{1,2})', ' at $1:15 '], ['in (?:a )?half an hour|in half hour', ' через полчаса '], ['in an hour|in 1 hour', ' через час '], ['(?:in|within|after) (\\d+) ?(?:minutes?|mins?)', ' через $1 минут '], ['(?:in|within|after) (\\d+) ?(?:hours?|hrs?|h)', ' через $1 часа '],
  ['day after tomorrow', ' послезавтра '], ['(?:for |by )?tomorrow', ' завтра '], ['tonight at (\\d{1,2})(?::(\\d\\d))?|(?:at |by )?(\\d{1,2})(?::(\\d\\d))? tonight', (m, a, b, c, e) => ` к ${clock(a || c, b || e, 'pm')} `], ['(?:at |by |around |for |before |to )?(\\d{1,2})(?:[:.](\\d\\d))? ?(am|pm|a\\.m\\.?|p\\.m\\.?)', (m, h, mi, p) => ` к ${clock(h, mi, p[0] + 'm')} `], ['(?:at |by |around |for |before )?(\\d{1,2})(?::(\\d\\d))?(?: o ?clock)? in the (morning|evening|afternoon)', (m, h, mi, p) => ` к ${clock(h, mi, p === 'morning' ? 'am' : 'pm')} `],
  ['(?:at|by|around|for|before|to) (\\d{1,2}:\\d\\d)', ' к $1 '], ['(?:at|by) (\\d{1,2})(?: o ?clock)?(?! ?(?:%|\\w* ?(?:street|st|avenue|ave|road)))', ' к $1 часам '], ['(\\d{1,2}) o ?clock', ' к $1 часам '], ['(?:at |by |around )?(?:noon|midday)', ' к 12:00 '], ['(?:at |by |around )?midnight', ' к полночь '],
  ['as soon as (?:possible|you can)|asap|right (?:now|away)|immediately|urgent(?:ly)?|as fast as possible|(?:the )?(?:soonest|earliest|nearest)(?: possible)?(?: time)?|now|quickly', ' как можно скорее '], ['another time|(?:a )?different time|other time', ' другое время '], ['tonight|this evening|in the evening', ' вечером '], ['today', ' сегодня '],
  // гости
  ['(\\d{1,2})[- ]years?[- ]olds?|aged? (?:of )?(\\d{1,2})|(?<=(?:kid|child|son|daughter|baby|he|she) is )(\\d{1,2})(?: years?)?', (m, a, b, c) => ` ребенок ${a || b || c} лет `], ['(?:i am|im) pregnant|pregnan(?:t|cy)', ' беременная '], ['diabet(?:es|ic)', ' диабет '], ['(\\d+) (?:vegetarians?|vegans?)', ' $1 вегетарианца '],
  ['(?:for )?(\\d+) (?:kids?|child(?:ren)?|toddlers?)', ' и $1 детей '], ['(\\d+) adults?', ' $1 взрослых '], ['(?:a )?family of (\\d+)', ' семья, нас $1 '], [`(?:we are|there (?:are|will be)|(?:a )?(?:party|group|company|team|table) (?:of|for)) (?:a )?(?:group of |party of |family of )?(\\d+)(?: ${PPL})?`, ' нас $1 '], ['(?:just |only )?for (?:1|me|myself)(?: person)?(?: only| alone)?|just (?:me|myself)|only me|(?:i am|im) alone|for one person', ' на одного '],
  [`for (\\d{1,3})(?: ${PPL})?(?! ?(?:${MONEY}|minutes?|hours?|:|%))`, ' на $1 человек '], [`(?:the )?(\\d{1,4}) ${PPL}`, ' $1 человек '], [`feed (\\d{1,3})`, ' накорми $1 человек '], ['me and (?:my )?(?:wife|husband|girlfriend|boyfriend|friend|mom|dad|mother|father|brother|sister|partner)|my (?:wife|husband|girlfriend|boyfriend|friend) and (?:me|i)|both of us|for (?:a )?couple', ' на двоих '], ['(?:with |for )?(?:my |the )?(?:kids?|child(?:ren)?|baby|toddler|son|daughter)', ' ребенок '], ['(?:with |for )?(?:my |the |our )?family', ' семья '],
  // ограничения
  ['(?:not|non|nothing|isnt|less|without|no|dont (?:like|want|eat)|do not (?:like|want|eat)|cant eat|cannot eat|hate)[- ]?(?:too |very |so |any |anything )?(?:spicy|fiery|spices?|spicey|chil[il]i?|hot(?! (?:' + DRINKS + '))|heat)(?: food)?|mild', ' неострое '], ['(?:hot and )?spic(?:y|ey|ier)', ' острое '],
  ['vegan', ' веганское '], ['vegetarian|veggie|meatless|meat[- ]?free|(?:no|without) (?:any )?meat|(?:dont|do not|cant|cannot) eat meat', ' вегетарианское '], ['halal', ' халал '], ['(?:lactose|dairy) (?:intoleran(?:t|ce)|free)|dairy[- ]free', ' без молочного '], ['gluten[- ]?(?:free|intoleran(?:t|ce))|c(?:o)?eliac', ' без глютена '],
  [`(${FOODS}) ${SEVERE_ALLERGY}`, (m, a) => ` тяжёлая аллергия на ${food(a)} `],
  [`${SEVERE_ALLERGY} (?:to|from|after|of|for|caused by) (?:the |all )?(${FOODS})(?:(?:,| and| or|, and) (${FOODS}))?(?:(?:,| and| or|, and) (${FOODS}))?`, (m, a, b, c) => ` тяжёлая аллергия на ${[a, b, c].filter((x) => typeof x === 'string').map((x) => food(x)).join(' и ')} `],
  [`${SEVERE_ALLERGY}(?: (?:to|from|after|of|for|caused by))?`, ' тяжёлая аллергия на '],
  [`(${FOODS}) allerg(?:y|ies|ic)`, (m, a) => ` аллергия на ${food(a)} `], [`allerg(?:ic|y|ies) (?:to|of|for) (?:the |all )?(${FOODS})(?:(?:,| and| or|, and) (${FOODS}))?(?:(?:,| and| or|, and) (${FOODS}))?`, (m, a, b, c) => ` аллергия на ${[a, b, c].filter((x) => typeof x === 'string').map((x) => food(x)).join(' и ')} `], ['allerg(?:ic|y|ies)(?: to| of)?', ' аллергия на '],
  ['raw fish', ' сырой рыбы '], [`(${FOODS})[- ]free`, (m, a) => ` без ${food(a)} `], [`(?:without|with no|no|hold the|except|(?:dont|do not|cant|cannot|doesnt|does not) (?:like|eat|want|have|add|put|tolerate)|hate|exclude|avoid)(?: any| the)? (${FOODS})(?:(?:,| and| or|, no| and no) (${FOODS}))?`, (m, a, b) => ` без ${food(a)}${typeof b === 'string' ? ` и ${food(b)}` : ''} `], ['without|with no|except', ' без '],
  // зона, получение, оплата
  ['nur[- ]?(?:city|sity)', ' нур-сити '], ['kele?shek', ' келешек '], ['zare?chn(?:y|iy|yi)', ' заречный '], ['keruen(?: city)?', ' '], ['(?:outside|out of)(?: of)?(?: the)? (?:city|town)|(?:the |in the )?suburbs?|countryside', ' за город '], ['(?:in|within|inside|around)(?: the)? (?:city|town|aktobe)|(?:the )?city|downtown', ' по городу '],
  ['pick(?:ing)?[- ]?(?:it |them )?up|take ?(?:it )?away|take[- ]?out|to[- ]go|(?:i will |ill )?(?:collect|come (?:and )?get)(?: it)?(?: myself)?', ' самовывоз '], ['(?:home )?deliver(?:y|ed|ies)?|courier|shipping|bring (?:it |me |us )?(?:to )?|ship', ' доставка '],
  ['(?:in |by |with |pay )*cash', ' наличные '], ['(?:by |with |pay |via )*(?:credit |debit |bank )?cards?', ' картой '], ['(?:by |with |pay |via )*kaspi(?: pay| qr| transfer)?', ' kaspi '], ['(?:i will |ill |will )?pay(?:ment)?(?: by| with| in| via)?', ' '],
  // управление заказом
  ['start (?:over|again)|restart|new order|from scratch|reset|start from the beginning', ' новый заказ '], ['cancel(?: (?:my |the |this )?order)?|never ?mind|forget it|changed my mind', ' отмена '], ['(?:talk to |speak (?:to|with) |call |connect (?:me )?(?:to|with) )?(?:an? |the |your )?(?:operator|human|real person|live person|manager|support|agent)|complain(?:t|ts)?', ' оператор '],
  ['(?:replace|swap|change|switch) (?:the |my )?(.{2,40}?) (?:with|for|to|by)(?: the| an?)?', ' замени $1 на '], ['instead of', ' вместо '], ['(?:remove|delete|take (?:off|out)|get rid of|drop)(?: the| my)?', ' убери '], ['(?:change|edit|modify)(?: (?:my |the )?order| something)?', ' изменить '],
  ['(?:the )?(?:2nd|second)(?: option| variant| one)?|option 2|variant 2', ' второй вариант '], ['(?:the )?(?:1st|first)(?: option| variant| one)|option 1', ' первый вариант '], ['(?:another|other|different|more|alternative)(?: (?:options?|variants?|choices?|ideas?|suggestions?|one|dish(?:es)?))|(?:something|anything) (?:else|different)|what else(?: do you have)?|(?:do not|dont) like (?:it|this|that)', ' другой вариант '],
  ['cheaper|less expensive|(?:(?:thats|that is|its|it is) )?(?:(?:a )?(?:bit|little) )?(?:too|very|so|quite|pretty) (?:expensive|pricey|costly|much money)|(?:thats|that is|its|it is) (?:expensive|pricey)', ' дешевле '], ['more expensive|pricier', ' дороже '], ['cheap|inexpensive|budget[- ]friendly|affordable|low[- ]cost', ' недорогое '], ['(?:any(?:thing)?|either|everything|both)(?: is| are)? (?:fine|ok|okay|good|works|will do)|(?:i )?(?:dont|do not) (?:care|mind)|(?:doesnt|does not|not) matter|no preferences?|surprise me|up to you|whatever|your choice|you (?:choose|decide)|not important', ' без разницы '],
  ['(?:light|healthy|low[- ]calorie|diet)(?: food)?', ' легкое '], ['filling|hearty', ' сытное '],
  ['thats (?:all|it)|that is (?:all|it)|nothing (?:else|more)|no (?:extras?|add-?ons?|more)|dont add(?: anything)?', ' нет, без добавок '], ['no,? (?:thanks|thank you|thx)|not (?:now|needed)|no need|nope|nah|(?:i )?(?:dont|do not) (?:want|need) (?:it|that|any(?:thing)?)', ' нет, не надо '],
  ['(?:every|all)(?:thing)?(?: is|s)? (?:correct|right|good|fine|ok)|(?:sounds|looks) (?:good|great|fine|perfect)|(?:lets|let us) (?:do|go with|order|take) (?:it|that|this)|go ahead|(?:i will |ill |we will |i |we )?(?:take|have|want|like) (?:it|this|that|them|this one|that one)|(?:please )?(?:place|confirm|make|submit) (?:the |my |an? )?order|check ?out|add it|yes,? add(?: it)?(?: please)?', ' да '],
  ['(?:good (?:morning|evening|afternoon|day)|hello|hi|hey|greetings)(?: there)?', ' привет, '], ['thanks?(?: you)?(?: (?:so|very) much| a lot)?|thx|(?:good)?bye|see you', ' спасибо '], ['yes|yeah|yep|yup|sure|of course|correct|confirm(?:ed)?|perfect|great|agreed|i agree|alright|all right|absolutely|definitely', ' да '],
  // кухни и блюда
  ...CUIS.map(([a, b]) => [`${a}(?: (?:cuisine|food|kitchen|dish(?:es)?|restaurants?|place|meals?|stuff|style))*`, ` ${b} `]),
  [`(${FOODS})(?: and (${FOODS}))? (?=(?:${DISHES})(?![a-z]))`, (m, a, b, off, all) => ` ${food(a)} ${typeof b === 'string' ? food(b) + ' ' : ''}`],
  ...DISH.map(([a, b]) => [a, ` ${b} `]),
  [`with (?:extra |some )?(${FOODS})(?:(?:,| and) (${FOODS}))?`, (m, a, b) => ` ${food(a, 1)}${typeof b === 'string' ? ` и ${food(b)}` : ''} `], [`(${FOODS})`, (m, a) => ` ${food(a)} `],
  // служебное
  ['(?:something|anything|some food|food|to eat|eat|hungry|starving|feed (?:me|us)?|lunch|dinner|supper|snacks?|meals?|recommend(?:ation)?s?|suggest(?:ion)?s?|advise|choose for (?:me|us))', ' что-нибудь '], ['(?:do you|have you|you) (?:have|got|sell|serve|make)(?: any| an?)?|is there(?: any| an?)?|are there(?: any)?|got any', ' у вас есть '],
  ['(?:i|we)(?: would|d)? (?:want|like|love|need)(?: to)?(?: (?:have|get|order|eat|try|buy))?|(?:i am|we are|im) (?:in the mood for|craving|looking for)|(?:can|could|may) (?:i|we) (?:have|get|order)|(?:give|get|bring|make|send) (?:me|us)|lets (?:get|have|order)|id like|order|want|craving|i will (?:have|take|get)', ' хочу '],
  ['(?:please )?(?:add|also|plus|as well|too|1 more|one more|another|extra|more)', ' добавь '], ['and|&', ' и '], ['or', ' или '], ['with', ' с '], ['from|at|in|inside', ' из '], ['no|not|none', ' нет '],
];
const NEUTRAL = /^(?:ok|okay|kaspi|kfc|mcdonalds?|burger|king|cola|coca|fanta|sprite|pepsi|pizza|doner|latte|americano|espresso|wok|point|friday|nan|cakes|bakes|afsona|family|sarqyt|taksim|fast|food|travelers?|coffee|mk|menu|start|x|xl|l|s|m|st|combo|roma|bbq|chicken|cheeseburger|chickenburger|mojito|starbucks|red|bull|ube|hot|golden|coconut)$/;
const BRAND = /^(?:ok|okay|kaspi|kfc|mcdonalds?|burger|king|starbucks|wok|point|friday|nan|cakes|bakes|afsona|family|sarqyt|taksim|fast|food|travelers?|coffee|mk|start|s|x)$/; // одно название языка не выдаёт
const KEEP = [['taksim fast food', 'taksim fast food'], ['wok point', 'wok point'], ['nan (?:cakes?) ?(?:and|&)? ?bakes?|nan(?= |$)', 'nan cakes&bakes'], ['afsona family', 'afsona family'], ['afsona', 'afsona'], ['sarqyt', 'sarqyt'], ["traveler ?'?s?(?: coffee)?", 'travelers coffee'], ['friday', 'friday'], ['taksim', 'taksim'], ['burger king', 'burger king'], ["mcdonald'?s?", 'mcdonalds'], ['kfc', 'kfc'], ['starbucks', 'starbucks'], ['pizza hut', 'pizza hut']];
const JUNK = 'the|a|an|of|is|are|am|was|be|it|its|this|that|these|those|some|any|please|pls|me|my|i|we|you|us|our|your|to|for|on|as|by|have|has|had|get|got|would|could|can|will|shall|should|may|do|does|did|so|very|really|just|only|then|there|here|good|best|nice|tasty|delicious|yummy|fresh|popular|what|which|how|when|where|why|who|if|but|because|kind|type|sort|like|about|serve|show|tell|let|lets|im|id|ill|ive|dont|cant|not|now|hot|big|small|large|little|bit|time|dish|dishes|option|options|one|cuisine|restaurant|restaurants|place|cafe|price|cost|ready|think|know|maybe|quite|too|also|per|person|people|group|office|party|buy|choose|pick|him|her|he|she|they|them|his|friends?|guests?|everyone|all|sir|dear|bot|sorry|well|oh|um|yet|still|than|be|into|out|up|off|make|made|cook|today|address|deliver|house|home|want|need|visit|looking|mood|thing|things|stuff|portion|portions|serving|servings|pieces?|pcs|plates?|bowls?|cups?|glass(?:es)?|bottles?|slices?';
const rx = (a) => new RegExp(`(?<![a-z0-9])(?:${a})(?![a-z0-9])`, 'g');
const RULES = IN.map(([a, b]) => [rx(a), b]), KEEPS = KEEP.map(([a, b]) => [rx(a), b]), JUNKS = rx(JUNK), NUMS = rx(Object.keys(num).join('|'));
const clock = (h, m, p) => { h = +h % 12; if (p === 'pm') h += 12; return `${String(h).padStart(2, '0')}:${m || '00'}`; };
// точные английские названия из двух и более слов: «margherita pizza», «turkish breakfast»
const EXACT = [...new Map(MENU.map((m) => [nameEn(m).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), title(m).toLowerCase().replace(/[«»"]/g, '')])).entries()].sort((a, b) => b[0].length - a[0].length);
const PHRASES = EXACT.filter(([a]) => a.includes(' ') && a.length > 7), SINGLE = EXACT.filter(([a]) => !a.includes(' ') && a.length > 4);
const PHRASE = rx('(' + PHRASES.map(([a]) => a).join('|') + ')s?'), PH = new Map(PHRASES), SI = new Map(SINGLE);

const STREET = /(?:\b\d+[a-z]?,?\s+)?(?:[a-z][\w'-]*\s+){1,4}(?:street|str|st|avenue|ave|road|rd|boulevard|blvd|lane|prospe[ck]t|microdistrict|district|highway)\b\.?(?:[\s,]*(?:no\.?|number|house|building|bldg|apt\.?|apartment|flat|room|office|entrance|floor)?\s*#?\d+[a-z]?(?:[/-]\d+)?(?![\d:]|\s*(?:pm|am|people|persons|tenge|kzt|₸|o'?clock)))*/i;
const LEADW = /^(?:(?:deliver(?:y|ed)?|bring|ship|send|to|at|on|in|my|our|the|address|is|it|please|yes|yeah|ok|okay|and|by|we|i|live|am|are|for|order|here|city|cash|card|kaspi|pickup|no|thanks)\b[\s,:]*)+/i;
function address(raw, wait) {
  const strip = (x) => x.replace(LEADW, '').replace(/[\s,.;:]+$/, '').trim();
  const cap = raw.match(/\b(?:to|address(?: is|:)?)\s+([A-Z][\w'-]+(?:\s[A-Z][\w'-]+){0,2},?\s+\d+[a-z]?(?:[/-]\d+)?)(?!\s*(?:pm|am|people|tenge|kzt|₸|[:\d]))/);
  const m = raw.match(STREET); let a = m && /\d/.test(m[0]) ? strip(m[0]) : cap ? cap[1] : '';
  if (!a && !wait) return null;
  const parts = a ? [a] : []; let rest = a ? raw.replace(a, ' ') : raw;
  if (wait || a) for (const seg of rest.split(/[,;\n]/)) {
    let t = strip(seg.replace(/\b(?:(?:pay|by|in|with|via)\s+)*(?:cash|card|kaspi)\b.*$/i, '').replace(/\b(?:at|by|to|around)\s+\d{1,2}(?::\d\d)?\s*(?:am|pm)?\s*$/i, ''));
    if (/^(?:apt|apartment|flat|entrance|floor|house|building|office|room)\b\.?\s*#?\d+/i.test(t) || (wait && !a && /[a-z]{3,}/i.test(t) && /\d/.test(t) && !/\b(?:people|persons|tenge|kzt|minutes?|hours?|tomorrow|today|add|remove|am|pm)\b|₸|\d:\d\d|\d\s?[ap]m\b/i.test(t))) { parts.push(t); rest = rest.replace(t, ' '); }
  }
  return parts.length ? { address: parts.join(', ').slice(0, 120), rest } : null;
}

const BACK = new Map(); // английская подпись кнопки -> русская
export function fromEn(raw, ctx = {}) {
  const src = String(raw).trim(), btn = BACK.get(src.toLowerCase());
  if (btn) return { text: btn, strong: true, map: [] };
  if (/[а-яёәғқңөұүіһ]/i.test(src) || !/[a-z]{2}/i.test(src)) return null;
  const low = (src.toLowerCase().replace(/[’`]/g, "'").match(/[a-z']+/g) || []), strong = low.some((w) => !NEUTRAL.test(w.replace(/'/g, '')) && WORDS.has(w.replace(/'/g, '')));
  if (!strong && !low.some((w) => NEUTRAL.test(w.replace(/'/g, '')) || WORDS.has(w))) return low.length > 1 ? { text: src, strong, weak: true } : null;
  const alien = src.match(/(?:restaurant|cafe|place)s? (?:called |named )?["“]?([A-Z][\w'-]*(?: [A-Z][\w'-]*)?)/) || src.match(/(?:called|named) ["“]?([A-Za-z][\w'-]*(?: [A-Z][\w'-]*)?)/) || src.match(/ (?:from|at) ["“]?([A-Z][a-z][\w'-]*(?: [A-Z][\w'-]*)?)/);
  const known = (x) => x.toLowerCase().replace(/['’]s?$/, '').split(/[ -]/).some((v) => BRAND.test(v) || WORDS.has(v));
  const foreign = alien && !known(alien[1]) && !/\d/.test(src.slice(alien.index + alien[0].length, alien.index + alien[0].length + 4)) ? alien[1] : undefined;
  const ad = address(src.replace(/\s+/g, ' '), ctx.await?.includes('address'));
  let t = ` ${(ad ? ad.rest : foreign ? src.replace(alien[0], ' ') : src).toLowerCase()} `.replace(/[’`]/g, "'").replace(/\s+/g, ' ');
  t = t.replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/(\d) (?=\d{3}(?!\d))/g, '$1').replace(/n't\b/g, 'nt').replace(/\bcannot\b/g, 'cant').replace(/\b(what|where|it|that|there|who|how)'s\b/g, '$1 is').replace(/\b(i)'m\b/g, 'i am').replace(/\b(we|you|they)'re\b/g, '$1 are').replace(/\b(i|we|you)'ll\b/g, '$1 will').replace(/\b(i|we)'d\b/g, '$1 would').replace(/\blet's\b/g, 'lets').replace(/\bi've\b/g, 'i have');
  t = t.replace(/\b(?:a )?couple of\b/g, '2 ').replace(/\ba dozen\b/g, '12').replace(/\bhalf (?=an? hour)/g, 'half ').replace(NUMS, (w) => num[w]).replace(/(\d+(?:\.\d+)?) ?(?:k|thousand|grand)\b/g, (m, a) => String(Math.round(a * 1000))).replace(/\b(?:a )?thousand\b/g, '1000').replace(/(\d+) hundred\b/g, '$100');
  const held = [], hold = (x) => { held.push(x); return ` ${String.fromCharCode(0xE000 + held.length - 1)} `; }; // названия, которые словарь не должен разбирать на слова
  for (const [r, to] of KEEPS) t = t.replace(r, () => hold(to));
  for (const [r, to] of RULES.slice(0, 7)) t = t.replace(r, typeof to === 'string' ? to : (...a) => to(...a));
  t = t.replace(PHRASE, (m) => hold(PH.get(m) || PH.get(m.replace(/s$/, '')) || m));
  for (const [r, to] of RULES.slice(7)) t = t.replace(r, typeof to === 'string' ? to : (...a) => to(...a));
  t = t.replace(/[a-z]+/g, (w) => SI.get(w) || SI.get(w.replace(/s$/, '')) || w).replace(JUNKS, ' ');
  t = t.replace(/[\uE000-\uE0FF]/g, (c) => held[c.charCodeAt(0) - 0xE000]).replace(/\s+/g, ' ').replace(/ ([,.?!])/g, '$1').trim();
  return { text: t || src, strong, weak: low.some((w) => !BRAND.test(w)) || /^(?:burgers?|coffee)$/.test(low.join(' ')), address: ad?.address, foreign: ad ? undefined : foreign };
}
const WORDS = new Set((IN.map(([a]) => a).join(' ') + ' ' + JUNK + ' ' + Object.keys(num).join(' ')).replace(/\(\?[:!=<]+/g, '(').replace(/\\[a-z]/g, ' ').replace(/([a-z]+)\?/g, (m, a) => `${a} ${a.slice(0, -1)}`).replace(/([a-z]{2,})\(([a-z|]+)\)\??/g, (m, a, b) => `${a} ${b.split('|').map((x) => a + x).join(' ')}`).match(/[a-z]{2,}/g).concat(['i', 'a', ...PHRASES.flatMap(([a]) => a.split(' ')), ...SI.keys()]));
for (const w of [...WORDS]) if (w.length > 3) WORDS.add(w + 's');
for (const w of ['sit', 'es', 'ed', 'tg', 'kzt', 'pp', 'privet', 'salem']) WORDS.delete(w);
// обратный словарь: русское слово, которое получилось на входе -> слово гостя
const plain = (a) => a.replace(/\(\?!.*$/, '').replace(/\(\?:([^()|]*)(?:\|[^()]*)?\)\??/g, '$1').split('|')[0].replace(/\[(.)[^\]]*\]/g, '$1').replace(/\?/g, '').trim();
export const WORDS_BACK = [...DISH.map(([a, b]) => [b, plain(a)]), ...Object.entries(FOOD).flatMap(([a, [x, y]]) => [[x, plain(a)], [y.replace(/^со? /, ''), plain(a)]])];
export { BACK };
