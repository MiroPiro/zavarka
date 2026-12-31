/*
  Данные уроков. Логики здесь нет: её читает app.js.

  У каждого урока есть:
    title, goal  название и чему он учит
    words        слова урока: [по-английски, по-русски], из них же собираются карточки
    rule         правило: title, text, example (пример), ru (его перевод)
    tasks        задания

  Типы заданий:
    choice  выбор перевода:       text, answer, wrong, note
    build   сборка фразы:         ru, answers, extra (лишние слова), note
    listen  аудирование:          text, ru, wrong, note
    input   ввод перевода:        ru, answers, note
    reply   реплика в диалоге:    scene, line, answer, wrong, note

  answers: первый вариант показывается ученику как правильный, остальные тоже засчитываются.
  Фигурные скобки задают варианты на выбор: "{Can|Could} I pay?" значит
  "Can I pay?" или "Could I pay?". Пустой вариант "{please|}" значит, что слово можно пропустить.
  Регистр, пунктуацию и сокращения (I'm = I am) app.js учитывает сам.
*/
window.LESSONS = [
  {
    title: 'Кафе',
    goal: 'Заказать кофе и попросить счёт',
    words: [
      ['coffee', 'кофе'], ['tea', 'чай'], ['the menu', 'меню'], ['the bill', 'счёт'],
      ['sugar', 'сахар'], ['without', 'без'], ['take away', 'с собой'], ['please', 'пожалуйста']
    ],
    rule: {
      title: 'Can I have…? — «Можно мне…?»',
      text: 'Чтобы что-нибудь заказать, скажите Can I have, назовите блюдо или напиток и добавьте please.',
      example: 'Can I have a coffee, please?',
      ru: 'Можно мне кофе, пожалуйста?'
    },
    tasks: [
      {
        type: 'choice',
        text: 'Can I have a coffee, please?',
        answer: 'Можно мне кофе, пожалуйста?',
        wrong: ['Где можно купить кофе?', 'Вы будете кофе?', 'Кофе уже готов?'],
        note: 'Can I have…? — простой и вежливый способ что-нибудь заказать.'
      },
      {
        type: 'listen',
        text: 'A cup of tea, please.',
        ru: 'Чашку чая, пожалуйста.',
        wrong: ['A cup of coffee, please.', 'A piece of cake, please.'],
        note: 'A cup of… — «чашка чего-нибудь». После of название напитка идёт без артикля.'
      },
      {
        type: 'build',
        ru: 'Можно меню, пожалуйста?',
        answers: ['Can I have the menu, please?', 'Please can I have the menu?', 'Can I please have the menu?'],
        extra: ['give', 'is'],
        note: 'The menu — с артиклем the, потому что речь о меню именно этого кафе.'
      },
      {
        type: 'reply',
        scene: 'Вы хотите взять напиток с собой.',
        line: 'Eat in or take away?',
        answer: 'Take away, please.',
        wrong: ['Yes, I eat.', 'I\'m fine, thank you.'],
        note: 'Eat in — «здесь», take away — «с собой». В США вместо take away говорят to go.'
      },
      {
        type: 'choice',
        text: 'Счёт, пожалуйста.',
        answer: 'The bill, please.',
        wrong: ['The ticket, please.', 'The menu, please.', 'The spoon, please.'],
        note: 'Bill — счёт в кафе или ресторане. В США чаще говорят check.'
      },
      {
        type: 'build',
        ru: 'Мне хотелось бы чаю без сахара.',
        answers: ['I\'d like tea without sugar.'],
        extra: ['with', 'me'],
        note: 'I\'d like = I would like. Это вежливее, чем I want. Without — «без».'
      },
      {
        type: 'input',
        ru: 'Можно мне кофе, пожалуйста?',
        answers: [
          'Can I have a coffee, please?',
          '{Can|Could|May} I {have|get} {a|some|a cup of|} coffee please',
          '{Can|Could|May} I please {have|get} {a|some|a cup of|} coffee',
          'Please {can|could|may} I {have|get} {a|some|a cup of|} coffee'
        ],
        note: 'Could I have…? звучит ещё вежливее и тоже подходит.'
      },
      {
        type: 'reply',
        scene: 'Вы больше ничего не хотите заказывать.',
        line: 'Anything else?',
        answer: 'No, thank you. That\'s all.',
        wrong: ['Yes, I am.', 'Nice to meet you.'],
        note: 'Anything else? — «Что-нибудь ещё?» That\'s all — «Это всё».'
      }
    ]
  },
  {
    title: 'Знакомство',
    goal: 'Представиться и расспросить собеседника',
    words: [
      ['name', 'имя'], ['friend', 'друг, подруга'], ['live', 'жить'], ['big', 'большой'],
      ['city', 'город'], ['from', 'из'], ['fine', 'хорошо, в порядке'], ['too', 'тоже']
    ],
    rule: {
      title: 'Am, is, are',
      text: 'В английском предложении всегда есть глагол. По-русски мы говорим «я из Казани», а по-английски — «я есть из Казани»: I am, you are, he is, she is, it is.',
      example: 'I\'m from Kazan.',
      ru: 'Я из Казани.'
    },
    tasks: [
      {
        type: 'choice',
        text: 'Nice to meet you.',
        answer: 'Приятно познакомиться.',
        wrong: ['До скорой встречи.', 'Хорошего дня.', 'Давайте встретимся.'],
        note: 'Так говорят при первой встрече. В ответ добавляют too: Nice to meet you too.'
      },
      {
        type: 'listen',
        text: 'What\'s your name?',
        ru: 'Как вас зовут?',
        wrong: ['Where\'s your home?', 'What\'s your number?'],
        note: 'What\'s = What is. Дословно: «Какое ваше имя?»'
      },
      {
        type: 'build',
        ru: 'Я живу в большом городе.',
        answers: ['I live in a big city.'],
        extra: ['on', 'am'],
        note: 'С городами и странами нужен предлог in: in a city, in London.'
      },
      {
        type: 'reply',
        scene: 'Вы знакомитесь с человеком на курсах.',
        line: 'Where are you from?',
        answer: 'I\'m from Kazan.',
        wrong: ['I\'m fine, thanks.', 'I\'m twenty.'],
        note: 'Where are you from? — «Откуда вы?» Ответ начинается с I\'m from…'
      },
      {
        type: 'choice',
        text: 'Сколько вам лет?',
        answer: 'How old are you?',
        wrong: ['How are you?', 'How many years have you?', 'How old is it?'],
        note: 'О возрасте говорят через глагол be: How old are you? — I\'m thirty.'
      },
      {
        type: 'build',
        ru: 'Это моя подруга Анна.',
        answers: ['This is my friend Anna.'],
        extra: ['me', 'are'],
        note: 'Когда кого-то представляют, говорят This is… Friend — и друг, и подруга.'
      },
      {
        type: 'input',
        ru: 'Меня зовут Анна.',
        answers: ['My name is Anna.', '{I am|I am called|They call me} Anna'],
        note: 'Короткий вариант I\'m Anna тоже верный.'
      },
      {
        type: 'reply',
        scene: 'Знакомый здоровается и спрашивает, как дела.',
        line: 'Hi! How are you?',
        answer: 'I\'m fine, thanks. And you?',
        wrong: ['I\'m a teacher.', 'I\'m from Moscow.'],
        note: 'На How are you? отвечают коротко и спрашивают в ответ: And you?'
      }
    ]
  },
  {
    title: 'Дорога',
    goal: 'Спросить путь и понять ответ',
    words: [
      ['station', 'вокзал, станция'], ['bus stop', 'автобусная остановка'], ['bank', 'банк'], ['museum', 'музей'],
      ['left', 'налево'], ['right', 'направо'], ['straight on', 'прямо'], ['far', 'далеко']
    ],
    rule: {
      title: 'Where is…? — «Где…?»',
      text: 'Скажите Where is и назовите место с артиклем the. Чтобы вежливо обратиться к прохожему, начните с Excuse me.',
      example: 'Excuse me, where is the station?',
      ru: 'Извините, где вокзал?'
    },
    tasks: [
      {
        type: 'choice',
        text: 'Where is the station?',
        answer: 'Где вокзал?',
        wrong: ['Когда поезд?', 'Где выход?', 'Куда идёт поезд?'],
        note: 'Station — вокзал или станция. Автобусная остановка — bus stop.'
      },
      {
        type: 'listen',
        text: 'Turn left at the bank.',
        ru: 'У банка поверните налево.',
        wrong: ['Turn right at the bank.', 'Turn left at the park.'],
        note: 'Turn left — «поверните налево», turn right — «поверните направо».'
      },
      {
        type: 'build',
        ru: 'Как мне добраться до музея?',
        answers: ['How do I get to the museum?'],
        extra: ['am', 'in'],
        note: 'How do I get to…? — «Как добраться до…?» После to назовите место.'
      },
      {
        type: 'reply',
        scene: 'Прохожий спрашивает дорогу, а вы не местный житель.',
        line: 'Excuse me, where is the bank?',
        answer: 'Sorry, I\'m not from here.',
        wrong: ['Yes, it is a bank.', 'You\'re welcome.'],
        note: 'Excuse me говорят, чтобы обратиться, а sorry — чтобы извиниться.'
      },
      {
        type: 'choice',
        text: 'Идите прямо.',
        answer: 'Go straight on.',
        wrong: ['Go back.', 'Turn around.', 'Stop here.'],
        note: 'Straight on — «прямо». В США говорят go straight.'
      },
      {
        type: 'build',
        ru: 'Это далеко отсюда?',
        answers: ['Is it far from here?'],
        extra: ['there', 'does'],
        note: 'В вопросе is выходит вперёд: It is far → Is it far?'
      },
      {
        type: 'input',
        ru: 'Где автобусная остановка?',
        answers: [
          'Where is the bus stop?',
          '{Excuse me|} where is {the|a} {nearest|} bus stop {here|please|}',
          '{Excuse me|} where can I find {the|a} bus stop'
        ],
        note: 'Bus stop — автобусная остановка. The нужно, потому что вы ищете конкретную остановку.'
      },
      {
        type: 'reply',
        scene: 'Вы ищете вокзал. К вам подошёл прохожий.',
        line: 'Are you lost? Can I help you?',
        answer: 'Yes, please. I\'m looking for the station.',
        wrong: ['No, I\'m a driver.', 'Yes, it\'s Monday.'],
        note: 'Are you lost? — «Вы заблудились?» I\'m looking for… — «Я ищу…»'
      }
    ]
  },
  {
    title: 'Магазин',
    goal: 'Узнать цену и подобрать размер',
    words: [
      ['price', 'цена'], ['size', 'размер'], ['bigger', 'больше, побольше'], ['try on', 'примерить'],
      ['expensive', 'дорогой'], ['cheap', 'дешёвый'], ['cash', 'наличные'], ['card', 'карта']
    ],
    rule: {
      title: 'Вопрос о цене',
      text: 'Об одной вещи спрашивают How much is it?, о нескольких — How much are they? Сначала идёт is или are, потом предмет.',
      example: 'How much is it?',
      ru: 'Сколько это стоит?'
    },
    tasks: [
      {
        type: 'choice',
        text: 'How much is it?',
        answer: 'Сколько это стоит?',
        wrong: ['Сколько сейчас времени?', 'Что это такое?', 'Сколько вам нужно?'],
        note: 'How much is it? — вопрос о цене. О нескольких вещах: How much are they?'
      },
      {
        type: 'listen',
        text: 'It\'s fifteen pounds.',
        ru: 'Это стоит пятнадцать фунтов.',
        wrong: ['It\'s fifty pounds.', 'It\'s five pounds.'],
        note: 'Fifteen (15) — ударение в конце слова. Fifty (50) — ударение в начале.'
      },
      {
        type: 'build',
        ru: 'Можно это примерить?',
        answers: ['Can I try this on?'],
        extra: ['in', 'do'],
        note: 'Try on — «примерить». Слова this и it ставят в середину: try this on.'
      },
      {
        type: 'reply',
        scene: 'Вы просто смотрите товары.',
        line: 'Can I help you?',
        answer: 'No, thanks. I\'m just looking.',
        wrong: ['Yes, I can.', 'You\'re welcome.'],
        note: 'I\'m just looking — «Я просто смотрю». Так вежливо отказываются от помощи.'
      },
      {
        type: 'choice',
        text: 'Это слишком дорого.',
        answer: 'It\'s too expensive.',
        wrong: ['It\'s very cheap.', 'It\'s too small.', 'It\'s too long.'],
        note: 'Too — «слишком». Expensive — «дорогой», cheap — «дешёвый».'
      },
      {
        type: 'build',
        ru: 'У вас есть размер побольше?',
        answers: ['Do you have a bigger size?'],
        extra: ['big', 'are'],
        note: 'Bigger — «побольше», сравнительная форма от big.'
      },
      {
        type: 'input',
        ru: 'Сколько это стоит?',
        answers: [
          'How much is it?',
          'How much {is this|is that}',
          'How much does {it|this|that} cost',
          'What does {it|this|that} cost',
          'What is the price {of this|of it|}'
        ],
        note: 'Можно спросить и так: How much does it cost?'
      },
      {
        type: 'reply',
        scene: 'Вы хотите заплатить картой.',
        line: 'Cash or card?',
        answer: 'Card, please.',
        wrong: ['No, I\'m not.', 'It\'s my bag.'],
        note: 'Cash — «наличные», card — «карта». «Картой» по-английски by card.'
      }
    ]
  },
  {
    title: 'Врач',
    goal: 'Объяснить, что болит',
    words: [
      ['doctor', 'врач'], ['headache', 'головная боль'], ['sore throat', 'больное горло'], ['back', 'спина'],
      ['hurt', 'болеть'], ['medicine', 'лекарство'], ['twice a day', 'два раза в день'], ['feel', 'чувствовать себя']
    ],
    rule: {
      title: 'Как сказать, что болит',
      text: 'Есть два способа. Первый: I have a… и название симптома, например I have a headache. Второй: my, часть тела и hurts.',
      example: 'My back hurts.',
      ru: 'У меня болит спина.'
    },
    tasks: [
      {
        type: 'choice',
        text: 'I have a headache.',
        answer: 'У меня болит голова.',
        wrong: ['У меня болит живот.', 'У меня температура.', 'Мне нужно поспать.'],
        note: 'Headache — головная боль. Похоже устроено toothache — зубная боль.'
      },
      {
        type: 'listen',
        text: 'How do you feel?',
        ru: 'Как вы себя чувствуете?',
        wrong: ['What do you need?', 'Where do you live?'],
        note: 'Feel — «чувствовать себя». Слово «себя» отдельно не переводится.'
      },
      {
        type: 'build',
        ru: 'У меня болит горло.',
        answers: ['I have a sore throat.'],
        extra: ['am', 'hurts'],
        note: 'Sore throat — «больное горло». О таких симптомах говорят I have a…'
      },
      {
        type: 'reply',
        scene: 'У вас второй день болит спина.',
        line: 'What\'s wrong?',
        answer: 'My back hurts.',
        wrong: ['I\'m a doctor.', 'Yes, that\'s right.'],
        note: 'Так говорят о любой боли: my + часть тела + hurts. What\'s wrong? — «Что случилось?»'
      },
      {
        type: 'choice',
        text: 'Мне нужен врач.',
        answer: 'I need a doctor.',
        wrong: ['I am a doctor.', 'I know a doctor.', 'I like my doctor.'],
        note: 'I need… — «Мне нужен…». По-английски начинаем с I, а не с «мне».'
      },
      {
        type: 'build',
        ru: 'Принимайте это лекарство два раза в день.',
        answers: ['Take this medicine twice a day.'],
        extra: ['drink', 'in'],
        note: 'С лекарствами говорят take, а не drink. Twice — «дважды».'
      },
      {
        type: 'input',
        ru: 'У меня болит голова.',
        answers: [
          'I have a headache.',
          'I have got a headache',
          'My head {hurts|aches|is hurting|is aching}'
        ],
        note: 'Можно сказать и My head hurts.'
      },
      {
        type: 'reply',
        scene: 'У вас нет аллергии.',
        line: 'Do you have any allergies?',
        answer: 'No, I don\'t.',
        wrong: ['No, I\'m not.', 'No, I can\'t.'],
        note: 'Вопрос начинается с do, поэтому и ответ с do: Yes, I do или No, I don\'t.'
      }
    ]
  },
  {
    title: 'Отель',
    goal: 'Заселиться и попросить о мелочах',
    words: [
      ['room', 'номер, комната'], ['reservation', 'бронь'], ['breakfast', 'завтрак'], ['towel', 'полотенце'],
      ['another', 'ещё один'], ['password', 'пароль'], ['night', 'ночь'], ['check in', 'заселиться']
    ],
    rule: {
      title: 'There is… — «Есть…»',
      text: 'Когда что-то где-то есть, говорят There is. Когда чего-то нет — There is no. Слово there здесь не переводится.',
      example: 'There\'s no hot water in the room.',
      ru: 'В номере нет горячей воды.'
    },
    tasks: [
      {
        type: 'choice',
        text: 'I have a reservation.',
        answer: 'У меня забронирован номер.',
        wrong: ['У меня есть вопрос.', 'Я хочу отменить бронь.', 'Я потерял ключ.'],
        note: 'Reservation — «бронь». Британцы часто говорят booking.'
      },
      {
        type: 'listen',
        text: 'Breakfast is at eight.',
        ru: 'Завтрак в восемь.',
        wrong: ['Breakfast is at nine.', 'Dinner is at eight.'],
        note: 'At eight — «в восемь». Когда называют время по часам, нужен предлог at.'
      },
      {
        type: 'build',
        ru: 'Во сколько завтрак?',
        answers: ['What time is breakfast?'],
        extra: ['how', 'does'],
        note: 'What time…? — «Во сколько…?» Перед breakfast артикль здесь не нужен.'
      },
      {
        type: 'reply',
        scene: 'Вы приехали в отель, номер уже забронирован.',
        line: 'Good evening. How can I help you?',
        answer: 'Hello. I\'d like to check in.',
        wrong: ['Goodbye. See you soon.', 'Hello. It\'s a hotel.'],
        note: 'Check in — «заселиться», check out — «выехать».'
      },
      {
        type: 'choice',
        text: 'В номере нет горячей воды.',
        answer: 'There\'s no hot water in the room.',
        wrong: ['The water in the room is too hot.', 'I don\'t drink hot water.', 'There\'s no water in the pool.'],
        note: 'There\'s no… — «Нет…». Так говорят, когда чего-то где-то нет.'
      },
      {
        type: 'build',
        ru: 'Можно мне ещё одно полотенце?',
        answers: ['Can I have another towel?'],
        extra: ['more', 'is'],
        note: 'Another — «ещё один». Пишется слитно, артикль перед ним не нужен.'
      },
      {
        type: 'input',
        ru: 'Какой пароль от вайфая?',
        answers: [
          'What\'s the Wi-Fi password?',
          'What is {the|your} {wi fi|wifi} password {please|}',
          'What is the password {for|to|of} {the|your|} {wi fi|wifi} {please|}',
          'What is the {wi fi|wifi} code {please|}'
        ],
        note: 'Password — «пароль». The нужно, потому что вы спрашиваете о пароле этого отеля.'
      },
      {
        type: 'reply',
        scene: 'Вы хотите остановиться на три ночи.',
        line: 'How many nights?',
        answer: 'Three nights, please.',
        wrong: ['At three o\'clock.', 'Three people.'],
        note: 'How many…? — «Сколько…?» о том, что можно посчитать.'
      }
    ]
  },
  {
    title: 'Аэропорт',
    goal: 'Пройти регистрацию и найти свой выход',
    words: [
      ['gate', 'выход на посадку'], ['flight', 'рейс'], ['boarding', 'посадка'], ['delayed', 'задержан'],
      ['luggage', 'багаж'], ['hand luggage', 'ручная кладь'], ['window seat', 'место у окна'], ['passport', 'паспорт']
    ],
    rule: {
      title: 'Вопросы с do и does',
      text: 'Если в вопросе нет is или are, нужен помощник do. Для he, she, it и одного предмета берут does, и глагол теряет окончание -s: starts → does start.',
      example: 'When does boarding start?',
      ru: 'Когда начинается посадка?'
    },
    tasks: [
      {
        type: 'choice',
        text: 'Where is gate twelve?',
        answer: 'Где двенадцатый выход на посадку?',
        wrong: ['Где останавливается двенадцатый автобус?', 'Где выдают багаж?', 'Когда начнётся посадка?'],
        note: 'Gate — выход на посадку. Выход из здания — exit.'
      },
      {
        type: 'listen',
        text: 'The flight is delayed.',
        ru: 'Рейс задерживается.',
        wrong: ['The flight is on time.', 'The flight is cancelled.'],
        note: 'Delayed — «задержан», cancelled — «отменён», on time — «вовремя».'
      },
      {
        type: 'build',
        ru: 'Мне хотелось бы место у окна.',
        answers: ['I\'d like a window seat.'],
        extra: ['on', 'sit'],
        note: 'Window seat — место у окна, aisle seat — место у прохода.'
      },
      {
        type: 'reply',
        scene: 'Вы летите только с ручной кладью.',
        line: 'Do you have any bags to check in?',
        answer: 'No, just hand luggage.',
        wrong: ['No, it isn\'t.', 'Yes, at gate five.'],
        note: 'Hand luggage — «ручная кладь». Check in a bag — «сдать сумку в багаж».'
      },
      {
        type: 'choice',
        text: 'Вот мой паспорт.',
        answer: 'Here\'s my passport.',
        wrong: ['Where\'s my passport?', 'It\'s not my passport.', 'I need a passport.'],
        note: 'Here\'s… — «Вот…». Так говорят, когда что-нибудь протягивают.'
      },
      {
        type: 'build',
        ru: 'Когда начинается посадка?',
        answers: ['When does boarding start?'],
        extra: ['is', 'do'],
        note: 'Boarding — «посадка». Does забирает окончание -s: starts → does start.'
      },
      {
        type: 'input',
        ru: 'Где мой багаж?',
        answers: [
          'Where is my luggage?',
          'Where is my {baggage|bag|suitcase}',
          'Where are my {bags|suitcases}'
        ],
        note: 'Luggage не бывает во множественном числе: Where is my luggage? В США чаще говорят baggage.'
      },
      {
        type: 'reply',
        scene: 'Вы прилетели в отпуск.',
        line: 'What is the purpose of your visit?',
        answer: 'I\'m on holiday.',
        wrong: ['I\'m on time.', 'I\'m at home.'],
        note: 'Purpose of your visit — «цель поездки». В командировке отвечают: I\'m here on business.'
      }
    ]
  },
  {
    title: 'Работа',
    goal: 'Рассказать о профессии и назначить встречу',
    words: [
      ['work', 'работать; работа'], ['office', 'офис'], ['meeting', 'встреча'], ['report', 'отчёт'],
      ['file', 'файл'], ['send', 'прислать, отправить'], ['ready', 'готов'], ['free', 'свободен']
    ],
    rule: {
      title: 'A или an',
      text: 'A и an значат «один, какой-то». An ставят перед гласным звуком: an office, an hour. Перед согласным — a: a bank.',
      example: 'I work in an office.',
      ru: 'Я работаю в офисе.'
    },
    tasks: [
      {
        type: 'choice',
        text: 'What do you do?',
        answer: 'Кем вы работаете?',
        wrong: ['Что вы сейчас делаете?', 'Как у вас дела?', 'Что будем делать?'],
        note: 'What do you do? — вопрос о профессии. «Что вы сейчас делаете?» — What are you doing?'
      },
      {
        type: 'listen',
        text: 'The meeting is on Tuesday.',
        ru: 'Встреча во вторник.',
        wrong: ['The meeting is on Thursday.', 'The meeting is today.'],
        note: 'Tuesday — «вторник», Thursday — «четверг». С днями недели нужен предлог on.'
      },
      {
        type: 'build',
        ru: 'Я работаю в банке.',
        answers: ['I work in a bank.'],
        extra: ['on', 'am'],
        note: 'Перед глаголом work слово am не нужно: I work, а не I am work.'
      },
      {
        type: 'reply',
        scene: 'Вы отправите отчёт завтра.',
        line: 'Is the report ready?',
        answer: 'Not yet. I\'ll send it tomorrow.',
        wrong: ['Yes, I\'m a reporter.', 'I like this office.'],
        note: 'Not yet — «ещё нет». I\'ll = I will: так обещают что-то сделать.'
      },
      {
        type: 'choice',
        text: 'У меня сегодня много работы.',
        answer: 'I have a lot of work today.',
        wrong: ['I don\'t work today.', 'I like my work.', 'I work every day.'],
        note: 'A lot of — «много». Work в значении «работа» идёт без артикля a.'
      },
      {
        type: 'build',
        ru: 'Вы можете прислать мне файл?',
        answers: ['Can you send me the file?'],
        extra: ['my', 'does'],
        note: 'Send me — без предлога to: сначала кому, потом что.'
      },
      {
        type: 'input',
        ru: 'Я работаю в офисе.',
        answers: ['I work in an office.', 'I work {in|at} {an|the} office', 'I am working in an office'],
        note: 'Перед гласным звуком вместо a ставят an: an office.'
      },
      {
        type: 'reply',
        scene: 'Вам удобно встретиться в понедельник утром.',
        line: 'Are you free on Monday morning?',
        answer: 'Yes, I am. Ten o\'clock is fine.',
        wrong: ['Yes, I do. It\'s Sunday.', 'No, I\'m not. I\'m busy.'],
        note: 'На вопрос с Are you…? отвечают Yes, I am. Free здесь значит «свободен».'
      }
    ]
  },
  {
    title: 'Телефонный разговор',
    goal: 'Позвонить и оставить сообщение',
    words: [
      ['speak', 'говорить'], ['call back', 'перезвонить'], ['message', 'сообщение'], ['leave', 'оставить'],
      ['wrong number', 'не тот номер'], ['slowly', 'медленно'], ['hear', 'слышать'], ['again', 'ещё раз']
    ],
    rule: {
      title: 'Просьбы с can',
      text: 'Can you…? — «Вы можете…?» Can I…? — «Можно мне…?» После can глагол идёт без to: can speak, can leave.',
      example: 'Can you speak more slowly?',
      ru: 'Вы можете говорить медленнее?'
    },
    tasks: [
      {
        type: 'choice',
        text: 'Can I speak to Tom, please?',
        answer: 'Можно поговорить с Томом?',
        wrong: ['Том уже говорил с вами?', 'Том говорит по-английски?', 'Том может перезвонить?'],
        note: 'Speak to — «поговорить с». Так обычно просят кого-нибудь к телефону.'
      },
      {
        type: 'listen',
        text: 'I\'ll call you back.',
        ru: 'Я вам перезвоню.',
        wrong: ['I\'ll call you tomorrow.', 'I\'ll be back soon.'],
        note: 'Call back — «перезвонить». Слово you ставится в середину: call you back.'
      },
      {
        type: 'build',
        ru: 'Вы можете говорить медленнее?',
        answers: ['Can you speak more slowly?'],
        extra: ['slow', 'to'],
        note: 'More slowly — «медленнее». Slowly отвечает на вопрос «как?», slow — «какой?»'
      },
      {
        type: 'reply',
        scene: 'Вас зовут Анна. Вам звонят.',
        line: 'Hello, can I speak to Anna?',
        answer: 'Yes, this is Anna speaking.',
        wrong: ['Yes, you are Anna.', 'Anna speaks English.'],
        note: 'По телефону представляются через This is…, а не I am…'
      },
      {
        type: 'choice',
        text: 'Вы ошиблись номером.',
        answer: 'You have the wrong number.',
        wrong: ['You have a new number.', 'What\'s your number?', 'The number is correct.'],
        note: 'Wrong number — «не тот номер». Вежливее начать с Sorry.'
      },
      {
        type: 'build',
        ru: 'Можно оставить сообщение?',
        answers: ['Can I leave a message?'],
        extra: ['take', 'live'],
        note: 'Leave a message — «оставить сообщение», take a message — «принять сообщение».'
      },
      {
        type: 'input',
        ru: 'Перезвоните мне, пожалуйста.',
        answers: [
          'Please call me back.',
          '{Please|} {call|phone|ring} me back {please|}',
          '{Can|Could|Would} you {please|} {call|phone|ring} me back {please|}'
        ],
        note: 'Please можно поставить и в начало, и в конец: Call me back, please.'
      },
      {
        type: 'reply',
        scene: 'Связь плохая, вы почти не слышите собеседника.',
        line: 'Can you hear me?',
        answer: 'Sorry, it\'s a bad line. Can you say that again?',
        wrong: ['Yes, I can hear you well.', 'No, I\'m not here.'],
        note: 'A bad line — «плохая связь». Can you say that again? — «Можете повторить?»'
      }
    ]
  },
  {
    title: 'Планы с друзьями',
    goal: 'Позвать, согласиться и выбрать время',
    words: [
      ['weekend', 'выходные'], ['tonight', 'сегодня вечером'], ['cinema', 'кино, кинотеатр'], ['meet', 'встретиться'],
      ['come', 'прийти'], ['busy', 'занят'], ['Friday', 'пятница'], ['Saturday', 'суббота']
    ],
    rule: {
      title: 'At или on',
      text: 'Со временем по часам говорят at: at seven. С днями недели — on: on Saturday.',
      example: 'Let\'s meet on Friday at seven.',
      ru: 'Давай встретимся в пятницу в семь.'
    },
    tasks: [
      {
        type: 'choice',
        text: 'Let\'s go to the cinema.',
        answer: 'Давай сходим в кино.',
        wrong: ['Мы были в кино.', 'Где здесь кинотеатр?', 'Я люблю кино.'],
        note: 'Let\'s — «давай». Дальше глагол без to: let\'s go, let\'s eat.'
      },
      {
        type: 'listen',
        text: 'See you on Friday.',
        ru: 'Увидимся в пятницу.',
        wrong: ['See you on Sunday.', 'See you at five.'],
        note: 'See you… — «Увидимся…». С днём недели нужен on, со временем — at.'
      },
      {
        type: 'build',
        ru: 'Что ты делаешь в выходные?',
        answers: ['What are you doing at the weekend?'],
        extra: ['do', 'in'],
        note: 'О ближайших планах говорят are you doing. В США скажут on the weekend.'
      },
      {
        type: 'reply',
        scene: 'Вам нравится идея друга.',
        line: 'Let\'s have pizza tonight.',
        answer: 'Great idea!',
        wrong: ['I\'m sorry to hear that.', 'Yes, it is.'],
        note: 'Great idea! — «Отличная идея!» Можно ответить и Sounds good!'
      },
      {
        type: 'choice',
        text: 'Во сколько встречаемся?',
        answer: 'What time shall we meet?',
        wrong: ['Where shall we meet?', 'When did we meet?', 'What time is it?'],
        note: 'Shall we…? — предложение сделать что-то вместе.'
      },
      {
        type: 'build',
        ru: 'Я не могу прийти в субботу.',
        answers: ['I can\'t come on Saturday.'],
        extra: ['in', 'don\'t'],
        note: 'Can\'t = cannot. С днями недели всегда on: on Saturday.'
      },
      {
        type: 'input',
        ru: 'Давай встретимся в семь.',
        answers: [
          'Let\'s meet at seven.',
          'Let us meet {up|} at {seven|7} {o\'clock|pm|}',
          'Let us meet {up|} at 7pm',
          'Shall we meet {up|} at {seven|7} {o\'clock|pm|}'
        ],
        note: 'Со временем по часам нужен at: at seven, at half past six.'
      },
      {
        type: 'reply',
        scene: 'В воскресенье вы заняты, но встретиться хотите.',
        line: 'Are you free on Sunday?',
        answer: 'Sorry, I\'m busy. How about Monday?',
        wrong: ['Yes, Sunday is fine.', 'I was free yesterday.'],
        note: 'How about…? — «Как насчёт…?» Так удобно предложить другой день.'
      }
    ]
  }
];
