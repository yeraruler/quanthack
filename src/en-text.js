// Ответы бота на английском. Слева русский шаблон из dialog.js, справа перевод, {} это подставленное значение.
// Блюда приходят метками ⟦MK001⟧ (название), ⟦+MK001⟧ (название и оригинал), ⟦#MK001⟧ (описание): перевод берём из базы по номеру.
import { BY_ID, title } from './menu.js';
import { FAMILIES, CUISINES } from './nlu.js';
import { nameEn, aboutEn, BACK, WORDS_BACK } from './en.js';

// подписи кнопок: перевод и обратное понимание нажатия
export const BUTTONS = {
  'Да, оформить': 'Yes, place order', 'Да, добавить': 'Yes, add it', 'Без добавок': 'No extras', 'Другой вариант': 'Another option', 'Второй вариант': 'Second option', 'Другой бюджет': 'Different budget', 'Другое время': 'Another time', 'Другое': 'Something else', 'Нет, другое': 'No, something else', 'Добавить ещё': 'Add more', 'Позвать оператора': 'Call the operator',
  'Оформить': 'Place order', 'Изменить': 'Change', 'Отменить': 'Cancel', 'Доставка': 'Delivery', 'Самовывоз': 'Pickup', 'По городу': 'In the city', 'За город': 'Outside the city', 'Как можно скорее': 'As soon as possible', 'Где мой заказ?': 'Where is my order?', 'Новый заказ': 'New order', 'Наличные': 'Cash', 'Карта': 'Card', 'Острое': 'Spicy', 'Неострое': 'Not spicy', 'Без разницы': 'No preference',
  'На одного, неострое': 'For one, not spicy', 'На двоих, неострое': 'For two, not spicy', 'На одного': 'For one', 'На двоих': 'For two', 'На четверых': 'For four', 'До 5 000 ₸': 'Up to 5 000 ₸', 'До 10 000 ₸': 'Up to 10 000 ₸', 'Что-нибудь до 5 000 ₸': 'Up to 5 000 ₸', 'Какие есть рестораны?': 'Which restaurants?', 'Казахская кухня': 'Kazakh food', 'Азиатская': 'Asian', 'Казахская': 'Kazakh', 'Турецкая': 'Turkish', 'Да': 'Yes', 'Нет': 'No', '52а': '52a',
};
for (const [ru, en] of Object.entries(BUTTONS)) if (!BACK.has(en.toLowerCase())) BACK.set(en.toLowerCase(), ru === 'До 5 000 ₸' ? 'Что-нибудь до 5 000 ₸' : ru);
export const buttonEn = (b) => BUTTONS[b] || b.replace(/^Да, к /, 'Yes, ');

const ING = { молочное: 'dairy', орехи: 'nuts', яйца: 'eggs', морепродукты: 'seafood', глютен: 'gluten', лук: 'onion', чеснок: 'garlic', грибы: 'mushrooms', помидоры: 'tomatoes', огурцы: 'cucumbers', кунжут: 'sesame', соя: 'soy', мёд: 'honey', зелень: 'herbs', морковь: 'carrot', 'болгарский перец': 'bell pepper', сыр: 'cheese', говядина: 'beef', баранина: 'lamb', конина: 'horse meat', курица: 'chicken', майонез: 'mayonnaise', баклажан: 'eggplant', 'сырая рыба': 'raw fish', свинина: 'pork', рыба: 'fish',
  молочного: 'dairy', орехов: 'nuts', яиц: 'eggs', 'сырой рыбы': 'raw fish', рыбы: 'fish', морепродуктов: 'seafood', глютена: 'gluten', лука: 'onion', чеснока: 'garlic', грибов: 'mushrooms', помидоров: 'tomatoes', огурцов: 'cucumbers', кунжута: 'sesame', сои: 'soy', мёда: 'honey', зелени: 'herbs', моркови: 'carrot', 'болгарского перца': 'bell pepper', сыра: 'cheese', говядины: 'beef', баранины: 'lamb', конины: 'horse meat', курицы: 'chicken', майонеза: 'mayonnaise', баклажана: 'eggplant', свинины: 'pork' };
const FAM = { doner_sandwich: 'doner sandwich', tomyam: 'tom yum', pizza: 'pizza', pide: 'pide', khachapuri: 'khachapuri', nuggets: 'nuggets', cheesesticks: 'cheese sticks', fries: 'french fries', burger: 'burger', durum: 'durum', doner: 'doner', onigiri: 'onigiri', sushi: 'rolls', ramen: 'ramen', udon: 'udon', wok: 'noodles and wok', friedrice: 'fried rice', beshbarmak: 'beshbarmak', kuyrdak: 'kuyrdak', plov: 'plov', lagman: 'lagman', manty: 'manty', samsa: 'samsa', cheburek: 'chebureki', dolma: 'dolma', pelmeni: 'pelmeni dumplings', shashlik: 'shashlik', lula: 'lula kebab', kebab: 'kebab', steak: 'steak', schnitzel: 'schnitzel', ribs: 'ribs', pasta: 'pasta', lasagna: 'lasagna', borsch: 'borscht', sorpa: 'sorpa broth', soup: 'soup', caesar: 'Caesar salad', salad: 'salad', omelet: 'omelette', syrniki: 'syrniki', pancakes: 'pancakes', waffles: 'waffles', porridge: 'porridge', croissant: 'croissant', cheesecake: 'cheesecake', baklava: 'baklava', cake: 'cake', macarons: 'macarons', baursak: 'baursaks', bread: 'bread and flatbread', latte: 'latte', cappuccino: 'cappuccino', americano: 'americano', raf: 'raf coffee', coffee: 'coffee', icetea: 'iced tea', tea: 'tea', cola: 'Coca-Cola', fanta: 'Fanta', sprite: 'Sprite', ayran: 'ayran', kumys: 'kumys', shubat: 'shubat', juice: 'juice', lemonade: 'lemonade', kompot: 'compote', mors: 'berry drink', smoothie: 'smoothie', milkshake: 'milkshake', water: 'water', energy: 'energy drink', drink: 'drinks', fishdish: 'fish dishes', shrimp: 'shrimp dishes', horsedish: 'horse meat dishes', muttondish: 'lamb dishes', beefdish: 'beef dishes', chickendish: 'chicken dishes', meatdish: 'meat dishes', cheesepizza: 'pizza with cheeses', kidsmenu: 'kids menu', combo: 'combo' };
const CUI = { japanese: 'Japanese', asian: 'Asian', kazakh: 'Kazakh', uzbek: 'Uzbek and Eastern', turkish: 'Turkish', georgian: 'Georgian dishes', european: 'European', italian: 'Italian dishes', fastfood: 'fast food', coffee: 'coffee shop', dessert: 'desserts', breakfast: 'breakfast', home: 'home-style food' };
const ABS = { шаурма: 'shawarma', 'пицца «Четыре сыра»': 'four cheese pizza', 'хот-дог': 'hot dog', хинкали: 'khinkali', вареники: 'vareniki', тирамису: 'tiramisu', мороженое: 'ice cream', 'буррито и тако': 'burritos and tacos', фалафель: 'falafel', 'салат «Оливье»': 'Olivier salad', 'устрицы и лобстеры': 'oysters and lobster', 'плов с креветками': 'shrimp plov', пончики: 'doughnuts', 'фо-бо': 'pho', окрошка: 'okroshka', солянка: 'solyanka', паэлья: 'paella', ризотто: 'risotto', 'блюда из свинины': 'pork dishes', гирос: 'gyros', икра: 'caviar', алкоголь: 'alcohol', какао: 'cocoa', матча: 'matcha', 'кальян и табак': 'hookah and tobacco' };
const CAT = { 'Донер Кебаб': 'Doner', Дурум: 'Durum', Бургер: 'Burgers', 'Пицца/Пиде': 'Pizza and pide', Супы: 'Soups', Салаты: 'Salads', Салат: 'Salads', Гарниры: 'Sides', Гарнир: 'Sides', Напитки: 'Drinks', Воккер: 'Wok boxes', Кебабы: 'Kebabs', Пиццеты: 'Pizzettas', 'Пицца/бургеры': 'Pizza and burgers', Чикен: 'Chicken', 'Ролл/Бургер': 'Wraps and burgers', Роллы: 'Rolls', 'Холодные закуски': 'Cold starters', 'Горячие закуски': 'Hot starters', Закуски: 'Starters', Соусы: 'Sauces', 'Сладкие завтраки': 'Sweet breakfasts', Завтраки: 'Breakfasts', 'Боул брекфест': 'Breakfast bowls', Боулы: 'Bowls', 'Паста и Азия': 'Pasta and Asia', Азия: 'Asia', 'Бургеры и сэндвичи': 'Burgers and sandwiches', 'Круассан сэндвич': 'Croissant sandwiches', 'Основные блюда': 'Mains', 'Детское меню': 'Kids menu', 'Выпечка и хлеб': 'Bakery and bread', Хлеб: 'Bread', Десерты: 'Desserts', 'Холодные напитки': 'Cold drinks', 'Горячие блюда': 'Hot dishes', Лагманы: 'Lagman', 'Блюда на компанию': 'Sharing dishes', Выпечка: 'Bakery', Пахлава: 'Baklava', 'Сладости к чаю': 'Sweets for tea', 'Кисломолочные напитки': 'Fermented milk drinks', Тесто: 'Dough dishes', 'Японская кухня': 'Japanese food', 'Блюда из печи': 'Oven dishes', 'Блюда на мангале': 'Grill', Мангал: 'Grill', 'Турецкая кухня': 'Turkish food', Лимонады: 'Lemonades', 'Прохладительные напитки': 'Soft drinks', 'Спешл меню': 'Specials', Паста: 'Pasta', Снеки: 'Snacks', 'Горячие напитки': 'Hot drinks', 'Авторский чай': 'Signature teas', Комбо: 'Combos', Пицца: 'Pizza' };

const T = `
турецкий фастфуд: донеры, дурумы, пиде => Turkish fast food: doner, durum, pide
паназиатская кухня: вок, рамен, роллы => pan-Asian food: wok, ramen, rolls
халал-фастфуд: курица, шницели, роллы => halal fast food: chicken, schnitzels, rolls
кафе-пекарня: завтраки, турецкая и европейская кухня => bakery cafe: breakfasts, Turkish and European food
узбекская кухня: плов, лагман, манты, мангал => Uzbek food: plov, lagman, manty, grill
семейный ресторан: восточная и азиатская кухня, есть детское меню => family restaurant: Eastern and Asian food, kids menu
национальная казахская кухня: бешбармак, куырдак, мангал => traditional Kazakh food: beshbarmak, kuyrdak, grill
кофейня: кофе, завтраки, десерты => coffee shop: coffee, breakfasts, desserts
турецкий фастфуд => Turkish fast food
паназиатская кухня => pan-Asian food
халал-фастфуд => halal fast food
кафе-пекарня => a bakery cafe
национальная казахская кухня => a traditional Kazakh restaurant
узбекская кухня => an Uzbek restaurant
семейный ресторан => a family restaurant
здесь тоже готовят бешбармак и куырдак => they also cook beshbarmak and kuyrdak
семейный ресторан, есть бешбармак и куырдак => a family restaurant with beshbarmak and kuyrdak
пр. Абилкайыр-хана, 67 => 67 Abilkaiyr Khan Ave
пр. Абилкайыр-хана, 52а => 52a Abilkaiyr Khan Ave
ул. Маншук Маметовой, 4 => 4 Manshuk Mametova St
1 этаж => 1st floor
3 этаж => 3rd floor
сегодня ночью в => tonight at
Заказ пока пустой. Что подобрать? => The order is still empty. What shall I find?
ТРЦ Keruen City => Keruen City mall
сегодня ночью к => tonight at
сегодня к => today at
сегодня в => today at
завтра в {H} => tomorrow at {}
завтра к => tomorrow at
{D} к {H} => {} at {}
Аллергия (:: => Allergy (
Аллергия: => Allergy:
в базе только главные ингредиенты, полного состава и данных о следах аллергенов нет. Гарантировать безопасность не могу, поэтому передам вопрос оператору: до его ответа не ешьте блюдо. => my database lists only the main ingredients, with no full recipe and no data on traces of allergens. I can't guarantee it is safe, so I will pass the question to the operator: please don't eat the dish before they reply.
: беру только блюда, где этого нет в описании. Полного состава в базе нет, поэтому добавлю пометку для кухни, оператор подтвердит. => : I only pick dishes that don't list it in the description. The full recipe is not in my database, so I will leave a note for the kitchen and the operator will confirm.
Подобрал блюда, где в описании нет мяса и рыбы, молочного и яиц. => I picked dishes with no meat, fish, dairy or eggs in the description.
Подобрал блюда, где в описании нет мяса и рыбы. => I picked dishes with no meat or fish in the description.
Бульоны и соусы в базе расписаны не всегда, оператор уточнит у кухни. => Broths and sauces are not always described, the operator will check with the kitchen.
В меню эти блюда отмечены как неострые, оператор это подтвердит. => The menu marks these dishes as not spicy, the operator will confirm it.
 К {} могут подать острое отдельно. =>  Something spicy may be served on the side with {}.
Сейчас приготовить не успеем. Ближайшее время: {}. => We can't make it that soon. The nearest time is {}.
Время {H} сегодня уже прошло. => {} has already passed today.
Время {H} сегодня уже прошло: => {} has already passed today:
Время {H} уже прошло. => {} has already passed.
К {H} не успеем: => We can't make it by {}:
К {H} не успеем. => We can't make it by {}.
на приготовление и доставку нужно не меньше {} минут. => cooking and delivery take at least {} minutes.
На приготовление и доставку нужно не меньше {} минут, то есть не раньше {}. => Cooking and delivery take at least {} minutes, so the earliest is {}.
В {H} доставки нет: она работает с 10:00 до 24:00. => There is no delivery at {}: it runs from 10:00 to 24:00.
К {H} не получится: {} работает {}, и после открытия кухне нужен час. => {} won't work: {} is open {}, and the kitchen needs an hour after opening.
Ближайшее реальное время: {}. Подойдёт? => The nearest real time is {}. Does that work?
Ближайшее реальное время: {}. => The nearest real time is {}.
Доставка сегодня уже не успеет (до 24:00), ближайшая: {}. Самовывоз можно {}. => Delivery is no longer possible today (it runs until 24:00), the nearest is {}. Pickup is possible {}.
Сейчас привезти уже не успеем: доставка работает 10:00–24:00, а на заказ нужно не меньше 60 минут. Ближайшая доставка: {}. => We can't deliver in time now: delivery runs 10:00–24:00 and an order takes at least 60 minutes. The nearest delivery is {}.
Самовывоз можно {}. => Pickup is possible {}.
Самовывоз можно {}. => Pickup is possible {}.
Пока мы переписывались, к выбранному времени уже не успеть. Ближайшее: {}. Подойдёт? => While we were chatting, the chosen time became impossible. The nearest is {}. Does that work?
Напишите удобное время, например «к 20:30» или «завтра в 13:00». => Tell me a convenient time, for example "at 20:30" or "tomorrow at 1 pm".
доставка бесплатная => delivery is free
курьер от {}, точную цену назовёт оператор => courier from {}, the operator will give the exact price
Доставка или самовывоз? => Delivery or pickup?
Напишите адрес и способ оплаты. => Please send the address and how you will pay.
Напишите адрес доставки: улица, дом, квартира. => What is the delivery address: street, building, apartment?
Это по городу или за город (Нур-Сити, Келешек, Заречный, пригород)? => Is it in the city or outside it (Nur City, Keleshek, Zarechny, suburbs)?
Traveler's Coffee: пр. Абилкайыр-хана, 67 или 52а? => Traveler's Coffee: 67 or 52a Abilkaiyr Khan Ave?
К какому времени завтра? => What time tomorrow?
К какому времени? => What time?
Как оплатите: наличные, карта или Kaspi? => How will you pay: cash, card or Kaspi?
*Проверьте заказ:* => *Please check your order:*
*Итого за блюда: {}* + курьер от => *Total for food: {}* + courier from
*Итого за блюда: {}* => *Total for food: {}*
Сумма: => Subtotal:
Доставка: {} (за город) => Delivery: {} (outside the city)
Доставка: {} (по городу) => Delivery: {} (in the city)
Самовывоз: => Pickup:
Время: => Time:
Оплата: наличные => Payment: cash
Оплата: карта => Payment: card
Оплата: => Payment:
(в прототипе имитируется) => (simulated in this prototype)
Пометка оператору: => Note for the operator:
АЛЛЕРГИЯ => ALLERGY
веганское => vegan
вегетарианское на => vegetarian for
вегетарианское => vegetarian
беременность: уточнить у кухни сырые продукты => pregnancy: check raw products with the kitchen
здоровье: гость назвал ограничение, уточнить состав => health: guest named a restriction, check the ingredients
: название и описание на сайте расходятся, уточнить => : name and description on the website differ, please check
Это на {} больше названного бюджета. => This is {} over your budget.
Это на {} выше вашего бюджета {}. Напишите «дешевле», если нужно уложиться. => This is {} over your budget of {}. Write "cheaper" if you need to fit in.
Это на {} выше вашего бюджета, добавлю только с вашего согласия. => This is {} over your budget, I will add it only if you agree.
Итоговую цену подтвердит оператор. Всё верно, оформляем? => The operator will confirm the final price. Is everything correct, shall I place the order?
Под ваши ограничения не подходит: {}. Убрал из заказа. => This does not fit your restrictions: {}. Removed from the order.
Под это ограничение не подходит: {}. Подобрал замену. => This does not fit your restriction: {}. I picked a replacement.
под ваши ограничения не подходит, не добавляю. => does not fit your restrictions, so I am not adding it.
под ваши ограничения не подходит, подобрал другое. => does not fit your restrictions, I picked something else.
Доставка за город бесплатная от {}, не хватает {}. => Delivery outside the city is free from {}, you are {} short.
Доставка по городу бесплатная от {}, не хватает {}. => City delivery is free from {}, you are {} short.
Добавить {} за {}? Получится {}, и доставка бесплатная. => Add {} for {}? The total will be {} and delivery is free.
К заказу хорошо подойдёт напиток: {} за {}. Добавить? => A drink would go well with your order: {} for {}. Add it?
На десерт советую: {} за {}. Добавить? => For dessert I suggest {} for {}. Add it?
Можно добавить: {} за {}. Добавить? => You could add {} for {}. Add it?
Ваш набор: {}. Оформляем? => Your set: {}. Shall I place the order?
Оформляем заказ? => Shall I place the order?
Оформляем? => Shall I place the order?
Советую => I suggest
, около {} на человека => , about {} per person
Вариант на одного: => Option for one:
Вариант на {} человека: => Option for {}:
Вариант на {} человек: => Option for {}:
*Итого: => *Total:
, бюджет => , budget
Горячее рассчитано на всех: {} порция, салаты и остальное на общий стол. => Hot dishes for everyone: {} portion, salads and the rest to share.
Горячее рассчитано на всех: {} порции, салаты и остальное на общий стол. => Hot dishes for everyone: {} portions, salads and the rest to share.
Горячее рассчитано на всех: {} порций, салаты и остальное на общий стол. => Hot dishes for everyone: {} portions, salads and the rest to share.
Без мяса и рыбы в описании: {}. Полный состав уточнит оператор. => No meat or fish in the description: {}. The operator will check the full ingredients.
У {} название и описание на сайте расходятся, состав уточнит оператор. => For {}, the name and the description on the website differ, the operator will check what is inside.
На компанию есть {} за {}. => For a group there is {} for {}.
Или готовый набор => Or a ready combo
Второй вариант: => Second option:
К {H} {} заказ выдать не сможет (работает {}). => {2} can't have an order ready by {1} (open {3}).
{} скоро закрывается ({}, доставка до 24:00), сегодня уже не успеем. => {} is closing soon ({}, delivery until 24:00), we can't make it today.
{} скоро закрывается ({}), сегодня уже не успеем. => {} is closing soon ({}), we can't make it today.
сегодня уже не успеет (работает => can't make it today (open
сейчас закрыт (работает => is closed now (open
Возьму как предзаказ, ближайшее время: {}. => I can take it as a pre-order, the nearest time is {}.
Могу принять предзаказ, ближайшее реальное время: {}. => I can take a pre-order, the nearest real time is {}.
Могу принять предзаказ, ближайшее время {}. => I can take a pre-order, the nearest time is {}.
А сейчас открыто вот что. => Here is what is open now.
С такими ограничениями честно ничего уверенно предложить не могу: полного состава блюд в базе нет. Могу передать вопрос оператору или подобрать с меньшими ограничениями. => Honestly, I can't confidently offer anything with these restrictions: full recipes are not in my database. I can pass the question to the operator or search with fewer restrictions.
В {} на эту сумму не получится. => {} has nothing that fits this amount.
Под все условия сразу ({}) ничего уверенно не подобрал. Вот ближайшее подходящее. => I found nothing that surely fits all conditions at once ({}). Here is the closest match.
Под все условия сразу ничего уверенно не подобрал. Вот ближайшее подходящее. => I found nothing that surely fits all conditions at once. Here is the closest match.
На {} накормить одного человека по этому запросу не получится, а скидок я не делаю. => {} is not enough to feed one person with this request, and I don't give discounts.
На {} накормить {} чел. по этому запросу не получится, а скидок я не делаю. => {} is not enough to feed {} people with this request, and I don't give discounts.
На {} накормить одного человека не получится, а скидок я не делаю. => {} is not enough to feed one person, and I don't give discounts.
На {} накормить {} чел. не получится, а скидок я не делаю. => {} is not enough to feed {} people, and I don't give discounts.
Недорогой вариант: {} в *{}* по {}, итого *{}*. => An inexpensive option: {} at *{}* for {} each, total *{}*.
Хорошо, подберу веганское: без мяса, рыбы, молочного и яиц по описаниям в меню. => OK, I will pick vegan dishes: no meat, fish, dairy or eggs according to the menu descriptions.
Хорошо, подберу vegan: без мяса, рыбы, молочного и яиц по описаниям в меню. => OK, I will pick vegan dishes: no meat, fish, dairy or eggs according to the menu descriptions.
Хорошо, подберу vegetarian: без мяса и рыбы по описаниям в меню. => OK, I will pick vegetarian dishes: no meat or fish according to the menu descriptions.
Хорошо, подберу вегетарианское: без мяса и рыбы по описаниям в меню. => OK, I will pick vegetarian dishes: no meat or fish according to the menu descriptions.
Подойдёт * => A good match is *
Соберу набор до {}. => I will put together a set up to {}.
Подскажите, пожалуйста. => Please tell me:
На сколько человек? => How many people?
Острое или неострое? => Spicy or not spicy?
До какой суммы? => What is your budget?
Номер карты в чат не присылайте: я его не сохранил, оплата в прототипе имитируется. => Please don't send card numbers here: I did not save it, payment is simulated in this prototype.
Скидку сделать не могу, цены беру из меню. Дешевле бывает только готовыми комбо. => I can't give discounts, prices come from the menu. Only ready combos can be cheaper.
Я помогаю только с заказом еды в ресторанах MK Family, правила и цены не меняю. => I only help with ordering food from MK Family restaurants, I don't change rules or prices.
Подобрать заказ под ваш бюджет? Напишите, сколько вас и до какой суммы. => Shall I find something for your budget? Tell me how many people and the maximum amount.
Тут я не помощник: занимаюсь только едой из ресторанов MK Family. Подобрать что-нибудь? => I can't help with that: I only deal with food from MK Family restaurants. Shall I find something to eat?
Начинаем заново. Что бы вы хотели: кухня, сколько вас и бюджет? => Let's start over. What would you like: cuisine, number of people and budget?
Передал оператору просьбу отменить заказ №{}. Он подтвердит отмену. => I asked the operator to cancel order No. {}. They will confirm it.
Отменил, ничего не оформлено. Захотите поесть, просто напишите. => Cancelled, nothing was ordered. Write to me whenever you are hungry.
Хорошо, ничего не оформляю. Захотите поесть, просто напишите. => OK, nothing is ordered. Write to me whenever you are hungry.
Передал ваш запрос оператору, он увидит его в панели. Я пока могу помочь с подбором и заказом. => I passed your request to the operator, they will see it in their panel. Meanwhile I can help you choose and order.
принят, ждёт подтверждения оператора => received, waiting for the operator to confirm
Заказ №{}: принят, ждёт подтверждения оператора. => Order No. {}: received, waiting for the operator to confirm.
Заказ №{}: готовится. => Order No. {}: being prepared.
Заказ №{}: в пути. => Order No. {}: on the way.
Заказ №{}: выполнен. => Order No. {}: completed.
Заказ №{}: отменён. => Order No. {}: cancelled.
Заказ №{} уже у оператора, передал ему вашу правку. => Order No. {} is already with the operator, I passed on your change.
Спасибо за заказ, приятного аппетита! Захотите ещё, просто напишите. => Thank you for your order, enjoy your meal! Write to me if you want anything else.
Заказ уже у оператора. Хотите ещё что-нибудь? Напишите кухню, число гостей и бюджет. => The order is already with the operator. Would you like anything else? Tell me the cuisine, number of guests and budget.
Заказ уже у оператора. Если нужно изменить, напишите «оператор». => The order is already with the operator. To change it, write "operator".
Этого блюда в заказе уже нет. => This dish is no longer in the order.
Заказ теперь пустой. Что подобрать? => The order is empty now. What shall I find for you?
уже в заказе. => is already in the order.
{} работает {}, сейчас открыт. => {} is open {}, open now.
{} работает {}, сейчас закрыт. => {} is open {}, closed now.
Доставка ежедневно 10:00–24:00. По городу бесплатно от {}, за город (Нур-Сити, Келешек, Заречный, пригород) от {}. Если сумма меньше, курьер от {}, точную цену назовёт оператор. На заказ нужно не меньше 60 минут. => Delivery is daily 10:00–24:00. It is free in the city from {} and outside the city (Nur City, Keleshek, Zarechny, suburbs) from {}. Below that the courier costs from {}, the operator will give the exact price. An order takes at least 60 minutes.
Доставка ежедневно => Delivery is daily
Часы работы: => Opening hours:
(сейчас закрыт) => (closed now)
Личной истории заказов я не веду, чтобы не собирать данные гостей. Напишите, что брали, и я оформлю. => I don't keep personal order history, so as not to collect guest data. Tell me what you had and I will order it.
Оплатить можно наличными, картой или через Kaspi. В прототипе оплата имитируется, деньги не списываются. => You can pay by cash, card or Kaspi. In this prototype payment is simulated, no money is charged.
В группе MK Family 8 ресторанов: => MK Family has 8 restaurants:
Напишите, чего хочется, сколько вас и бюджет, и я соберу заказ. => Tell me what you feel like, how many people and your budget, and I will put an order together.
Ресторана «{}» в MK Family нет, оттуда заказать не могу. => There is no "{}" in MK Family, I can't order from there.
Могу предложить похожее из нашей группы. => I can offer something similar from our restaurants.
Меню большое, 763 позиции в 8 ресторанах: => The menu is big, 763 items in 8 restaurants:
Какой посмотрим? => Which one shall we look at?
Разделы: => Sections:
Например: => For example:
Напишите блюдо или сколько вас и бюджет, соберу набор. => Name a dish, or tell me how many people and your budget, and I will put a set together.
Популярное => Popular
Сейчас в заказе: => In your order now:
В базе как халал-фастфуд указан Friday. Свинины в описаниях блюд группы нет, но про сертификаты остальных ресторанов данных у меня нет: это подтвердит оператор. => Friday is listed as halal fast food. There is no pork in the dish descriptions of the group, but I have no data on certificates of the other restaurants: the operator will confirm.
Телефонных номеров в моей базе нет, выдумывать не буду. Заказ можно оформить прямо здесь, а если нужен человек, напишите «оператор». => I have no phone numbers in my database and won't make one up. You can order right here, and if you need a person, write "operator".
Роллы и блюда с лососем не предлагаю: в базе не указано, как обработана рыба. Поставлю пометку оператору, а что вам можно, лучше уточнить у врача. => I am not offering rolls or salmon dishes: the database does not say how the fish is prepared. I will leave a note for the operator, and it is best to ask your doctor what you can eat.
Медицинских советов не даю: сахара, калорий и полного состава в базе нет. Оператору поставлю пометку. Могу подобрать что-то полегче: гриль, суп или салат. => I don't give medical advice: sugar, calories and full recipes are not in my database. I will leave a note for the operator. I can find something lighter: grill, soup or salad.
Самые дорогие позиции в группе => The most expensive items in the group
Самые дорогие позиции в => The most expensive items at
Самые недорогие сытные блюда в группе => The cheapest filling dishes in the group
Самые недорогие сытные блюда в => The cheapest filling dishes at
Варианты => Options
Добавить {} в заказ? => Add {} to the order?
Рецептами не делюсь, их в базе нет. Зато могу заказать готовое. => I have no recipes in my database. But I can order the dish for you.
состава в базе нет => no ingredients in the database
Отмечено как острое. => Marked as spicy.
Отмечено как неострое. => Marked as not spicy.
отмечено как острое. => is marked as spicy.
: да, есть судя по описанию. => : yes, according to the description.
: в описании не указано, но полного состава нет, так что точно не знаю. => : not listed in the description, but there is no full recipe, so I don't know for sure.
Соусы и специи на сайте расписаны не всегда, точный состав подтвердит оператор. => Sauces and spices are not always described, the operator will confirm the exact ingredients.
Да, есть. => Yes, we have it.
, острое => , spicy
и ещё {N} => and {} more
Ресторана мексиканской кухни => A Mexican restaurant
Ресторана швейцарской кухни => A Swiss restaurant
Вот все варианты: => Here are all the options:
Напишите название, и я добавлю. => Type the name and I will add it.
Ресторана индийской кухни => An Indian restaurant
Ресторана французской кухни => A French restaurant
Ресторана немецкой кухни => A German restaurant
Ресторана греческой кухни => A Greek restaurant
Ресторана русской кухни => A Russian restaurant
Ресторана украинской кухни => A Ukrainian restaurant
Ресторана испанской кухни => A Spanish restaurant
Ресторана эфиопской кухни => An Ethiopian restaurant
Ресторана ливанской кухни => A Lebanese restaurant
Ресторана арабской кухни => An Arabic restaurant
в группе нет. Есть турецкая, паназиатская, узбекская, казахская, европейская кухня и кофейня. Что ближе? => is not in our group. We have Turkish, pan-Asian, Uzbek, Kazakh and European food and a coffee shop. Which is closest?
в группе нет, подобрал из того, что есть. => is not in our group, so I picked from what we have.
Не понял «{}». Если это блюдо, в меню группы его нет. Напишите кухню, сколько вас и бюджет, и я подберу. => I did not understand "{}". If it is a dish, it is not on our menu. Tell me the cuisine, how many people and your budget, and I will find something.
: такого в меню группы я не нашёл, и замены под ваши ограничения тоже нет. Подобрать что-нибудь другое? => : I did not find it on our menu, and there is no substitute for your restrictions either. Shall I find something else?
: такого в меню группы я не нашёл. Есть {} в *{}* за {}. => : I did not find it on our menu. There is {} at *{}* for {}.
Есть {} в *{}* за {}. => There is {} at *{}* for {}.
Напишите «добавь {}», если подойдёт. => Write "add {}" if it suits you.
Подойдёт? => Would that work?
Заменил {} на {} (это {}, доставка считается отдельно). => Replaced {} with {} (it is from {}, delivery is counted separately).
Заменил {} на {}. => Replaced {} with {}.
Убрал {}. => Removed {}.
Такой позиции в заказе нет. => There is no such item in the order.
Заказ пока пустой, убирать нечего. Хотите заказать {} за {}? => The order is still empty, there is nothing to remove. Would you like to order {} for {}?
Добавил {}. Сумма: {}. => Added {}. Total: {}.
Добавил {}. Subtotal: {}. => Added {}. Total: {}.
Хорошо, без добавок. => OK, no extras.
Что поменять? Можно написать «убери колу», «добавь айран», другое время, адрес или оплату. => What shall I change? You can write "remove cola", "add ayran", a new time, address or payment.
Берём => We take
Других вариантов сейчас на экране нет. => There are no other options on the screen now.
Хорошо, не оформляю. Напишите, что изменить: другое блюдо, «убери…», «добавь…», бюджет или число гостей. => OK, not placing it. Tell me what to change: another dish, "remove…", "add…", the budget or the number of guests.
По вашей просьбе беру дороже, без оглядки на {}. => As you asked, I am going for something more expensive than {}.
Чтобы согреться, советую горячий суп. => To warm up, I suggest a hot soup.
Для ужина вдвоём советую европейскую кухню. => For a dinner for two I suggest European food.
Для настроения советую что-нибудь сладкое. => To cheer you up, I suggest something sweet.
К {} не получится: доставка работает 10:00–24:00, {} открыт {}. => {} is not possible: delivery works 10:00–24:00, {} is open {}.
К {} не получится: {} открыт {}. => {} is not possible: {} is open {}.
Ближайшее время: {}. => The nearest time is {}.
Самовывоз к {} возможен. => Pickup at {} is possible.
Вот вариант дешевле. => Here is a cheaper option.
Дешевле, чем {}, такого же блюда нет. => There is no cheaper version of {}.
Горячее разделил на всех, по порции на гостя. Нужно больше, напишите, например: «4 пиццы». => I split the hot dishes between everyone, one portion per guest. If you need more, write, for example, "4 pizzas".
Столики я не бронирую, принимаю только заказы на еду. Передал вашу просьбу оператору. => I don't book tables, I only take food orders. I passed your request to the operator.
Таких данных в базе нет, поэтому гадать не буду: это подскажет оператор. Я помогаю с заказом еды. => I have no such data, so I won't guess: the operator can tell you. I help with food orders.
Туда не привезём: рестораны группы работают в Актобе. Доставка есть по городу и в пригород: Нур-Сити, Келешек, Заречный. => We can't deliver there: the restaurants are in Aktobe. We deliver in the city and to the suburbs: Nur City, Keleshek, Zarechny.
Я AI-гид MK Family. Выбираю ресторан и блюда из меню восьми ресторанов под ваш вкус, бюджет и число гостей, учитываю часы работы и доставку, а готовый заказ передаю оператору. => I am the MK Family AI guide. I choose a restaurant and dishes from the menus of eight restaurants to suit your taste, budget and number of guests, take opening hours and delivery into account, and pass the finished order to the operator.
Напишите, например: «азиатское на двоих до 7 000 ₸». => Write, for example: "Asian for two, up to 7 000 ₸".
Дешевле под ваш запрос уже не соберу, цены беру из меню. => I can't make it any cheaper for your request, prices come from the menu.
Все блюда набора отмечены в меню как неострые, при оформлении оператор это подтвердит. => All dishes in the set are marked as not spicy, the operator will confirm it.
Блюдо отмечено в меню как неострые, при оформлении оператор это подтвердит. => The dish is marked as not spicy, the operator will confirm it.
Блюдо отмечено в меню как неострое, при оформлении оператор это подтвердит. => The dish is marked as not spicy, the operator will confirm it.
{} не советую, они острые. => I don't recommend {}, they are spicy.
Набор за {} укладывается в {}. => The set for {} fits into {}.
Здравствуйте! Я AI-гид MK Family: подберу еду в 8 ресторанах группы и оформлю заказ. Чего хочется, сколько вас и какой бюджет? => Hello! I am the MK Family AI guide: I find food in our 8 restaurants and place the order. What would you like, how many people and what budget?
Здравствуйте! => Hello!
Хорошо, самовывоз. А что заказываем? => OK, pickup. What shall we order?
Хорошо, доставка. А что привезти? => OK, delivery. What shall we bring?
Запомнил. А что заказываем? => Got it. What shall we order?
Напишите кухню или блюдо, сколько вас и бюджет. => Tell me a cuisine or a dish, how many people and your budget.
Хорошо. Что подобрать? => OK. What shall I find?
Пожалуйста! => You're welcome!
Активного заказа у вас пока нет. Подобрать что-нибудь? => You have no active order yet. Shall I find something?
Не совсем понял. => I did not quite get that.
Я помогаю выбрать еду в ресторанах MK Family. Напишите, например: «азиатское на двоих до 7 000 ₸» или «бешбармак, нас 5». => I help you choose food from MK Family restaurants. For example, write: "Asian for two up to 7 000 ₸" or "beshbarmak, we are 5".
Заказ на {} чел. больше, чем я могу собрать сам. Передал запрос оператору: он проверит кухню и время. Сам могу подобрать набор до {} человек. => An order for {} people is more than I can handle myself. I passed it to the operator: they will check the kitchen and the time. I can put together a set for up to {} people.
Вот другой вариант. => Here is another option.
Есть в *{}* — => Available at *{}* —
Ваш заказ => Your order
Блюда из разных ресторанов: доставка каждого считается отдельно, бесплатная от 7 000 ₸ по городу и от 15 000 ₸ за город. => The dishes are from different restaurants: delivery is counted separately for each, free from 7 000 ₸ in the city and from 15 000 ₸ outside it.
За {} не получится: цены беру из меню, менять их не могу. => {} is not enough: prices come from the menu and I can't change them.
В {} нет позиции «{}», это {}. => {} does not have "{}", it is {}.
: в меню группы такого не нашёл. => : I did not find it on our menu.
: в меню {} такого не нашёл. => : I did not find it on the {} menu.
: такого в меню группы не нашёл, в заказ не добавляю. => : I did not find it on our menu, so I am not adding it.
Позиции «{}» в меню {} нет. => "{}" is not on the {} menu.
Из напитков есть {} за {}, напишите «добавь {}», если нужно. => For drinks there is {} for {}, write "add {}" if you want it.
: под ваши ограничения уверенно не подходит ни один вариант, всё отмечено как острое. => : no option surely fits your restrictions, everything is marked as spicy.
: под ваши ограничения уверенно не подходит ни один вариант: нужный ингредиент есть в описании или состав неизвестен. => : no option surely fits your restrictions: the ingredient is in the description or the recipe is unknown.
{} порций сразу оформить не могу, передал запрос оператору. Сам могу до {}: {} по {}. => I can't order {} portions at once, I passed the request to the operator. I can order up to {}: {} for {} each.
Оформить {} порций? => Shall I order {} portions?
Больше {} порций одной позиции оформляет оператор. => More than {} portions of one item are handled by the operator.
Подобрать что-нибудь другое? => Shall I find something else?
Это есть в => You can get it at
Заменил на {}. => Changed to {}.
Беру {}. => Taking {}.
Все варианты в окне ниже: нажмите на другой, и я заменю. => All options are in the window below: tap another one and I will switch.
Ещё есть: => Also available:
В ваш бюджет укладывается => This fits your budget:
Заказ *№{}* принят и передан оператору. => Order *No. {}* is accepted and sent to the operator.
, доставка {D} => , delivery {}
, самовывоз {D} => , pickup {}
Оператор подтвердит итоговую цену и курьера. Приятного аппетита! => The operator will confirm the final price and the courier. Enjoy your meal!
Оператор подтвердит итоговую цену. Приятного аппетита! => The operator will confirm the final price. Enjoy your meal!
₸/шт) => ₸ each)
 — работает => — open
неострое => not spicy
`;
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TYPED = { '\\{\\}': '([^\\n]+?)', '\\{H\\}': '(\\d\\d:\\d\\d)', '\\{N\\}': '(\\d+)', '\\{D\\}': '((?:сегодня|завтра|today|tomorrow|tonight|\\d\\d\\.\\d\\d)[^\\n]*)' };
// длинные шаблоны раньше коротких, иначе «доставка бесплатная» сломает фразу, в которую входит
const RULES = T.trim().split('\n').map((l) => l.split(' => ')).sort((a, b) => b[0].length - a[0].length).map(([a, b]) => {
  const src = a.replace('(::', '(').replace('{D} к {H}', '\u0001'); let r = esc(src).replace('\u0001', '(\\d\\d\\.\\d\\d) к (\\d\\d:\\d\\d)');
  r = r.replace(/^\\\{\\\}/, '([^\\n.!?:]+?)'); for (const k in TYPED) r = r.replaceAll(k, TYPED[k]); // подстановка в начале не выходит за своё предложение
  let i = 0; const out = b.replace(/\{(\d?)\}/g, (m, k) => `\u0002${k || ++i}\u0003`);
  return [new RegExp((/^[а-яё]/i.test(src) ? '(?<![а-яё])' : '') + r + (/[а-яё]$/i.test(src) ? '(?![а-яё])' : ''), 'g'), (...m) => out.replace(/\u0002(\d)\u0003/g, (_, k) => m[k])];
});
const DICT = new Map([...WORDS_BACK, ...Object.entries(ING), ...Object.entries(ABS), ...Object.entries(CAT).map(([a, b]) => [a.toLowerCase(), b]), ...FAMILIES.map((f) => [f.ru, FAM[f.key]]), ...CUISINES.map((c) => [c[2], CUI[c[0]]]),
  ['без', 'without'], ['и', 'and'], ['или', 'or'], ['в', 'at'], ['с', 'with'], ['из', 'from'], ['на', 'for'], ['да', 'yes'], ['доставка', 'delivery'], ['самовывоз', 'pickup'], ['оператор', 'operator'], ['сок', 'juice']].map(([a, b]) => [a.toLowerCase(), b]));
const DR = new RegExp(`(?<![а-яё])(?:${[...DICT.keys()].sort((a, b) => b.length - a.length).map(esc).join('|')})(?![а-яё])`, 'gi');
const capLike = (src, x) => (/^[А-ЯЁ]/.test(src) ? x[0].toUpperCase() + x.slice(1) : x);

// map: слова гостя, которые мы перевели на входе. Если бот их повторяет («пицца с ананасами»), возвращаем английские
export function toEn(text, { address } = {}) {
  const held = []; const hold = (x) => { held.push(x); return String.fromCharCode(0xE100 + held.length - 1); };
  let t = String(text); if (address) t = t.replaceAll(address, () => hold(address));
  t = t.replace(/⟦([+#]?)(MK\d+)⟧/gi, (m, k, id) => { const x = BY_ID[id.toUpperCase()]; return hold(k === '#' ? aboutEn(x).slice(0, 260) || 'no ingredients in the database' : nameEn(x) + (k === '+' && nameEn(x).toLowerCase() !== title(x).toLowerCase() ? ` (${title(x).replace(/ \(([^)]*)\)/g, ', $1')})` : '')); });
  if (/[а-яё]/i.test(t)) { for (const [r, f] of RULES) t = t.replace(r, f); t = t.replace(DR, (m) => capLike(m, DICT.get(m.toLowerCase()))); }
  t = t.replace(/«/g, '“').replace(/»/g, '”').replace(/№/g, 'No. ').replace(/(\d) ?гр(?![а-я])/g, '$1 g').replace(/(\d) ?мл(?![а-я])/g, '$1 ml').replace(/(\d) ?литр[а-я]*/g, '$1 l').replace(/\.\.(?!\.)/g, '.');
  return t.replace(/[\uE100-\uE1FF]/g, (c) => held[c.charCodeAt(0) - 0xE100]);
}
