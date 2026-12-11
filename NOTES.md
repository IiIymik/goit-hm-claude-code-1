# Notes

## Feature 1

### Prompt

Створи сторінку-каталог з картками персонажів, ми бачимо картинку з ім’ям персонажа при ховері чи фокусі ми бачемо додаткову інформацію про персонажа.
Дані бери з https://rickandmortyapi.com/api.
Документація API: https://rickandmortyapi.com/documentation.
Стек: Next.js, Tailwind styling, Typescript, Github Pages deployment, shadcn/ui for components.
Готово, коли сторінка відкривається без помилок, є респонсів, картки мають всі поля, заповнені необхідною інформацією, також працює анімація та переходи за допомогою клавіатури(TAB) і є опрацювання помилок  якщо сервер не відповідає або API, перевірити це за допомогою браузера 
Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 1» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.

### Plan changes

- Додати лоадер: він має бути видимий під час першого завантаження даних і при кліку на «Load more», зокрема при слабкому інтернеті, поки чекаємо на завантаження.
- Наявність лоадера входить у критерії готовності й перевіряється в браузері (емуляція повільної мережі).

### Plan

#### Rick and Morty — каталог персонажів

##### Context
Репозиторій порожній (лише `NOTES.md` з `# Notes`, remote `IiIymik/goit-hm-claude-code-1`). Потрібна сторінка-каталог карток персонажів із https://rickandmortyapi.com/api/character: на картці видно картинку й ім'я, при hover або focus (TAB) знизу вгору виїжджає overlay з додатковою інформацією. Стек: Next.js (App Router) + TypeScript + Tailwind + shadcn/ui, static export під GitHub Pages. Дані тягнуться в браузері, щоб помилки сервера/API показувались користувачу.

Узгоджені рішення:
- Спочатку 10 карток, кнопка «Load more» додає ще 10 (API віддає 20 на сторінку: друга половина сторінки береться з буфера, наступна сторінка API запитується лише коли буфер порожній). Сітка адаптивна: 1 / 2 / 3 / 4–5 колонок залежно від ширини екрана.
- Overlay знизу вгору + легкий zoom картинки.
- Client-side fetch.
- Деплой лише налаштувати (workflow), без коміту/пушу без дозволу.
- Лоадер під час першого завантаження і при кліку Load more (видно при слабкому інтернеті) — входить у критерії готовності.

##### Steps

###### 0. NOTES.md
Першим кроком після затвердження додати в `NOTES.md` розділ `## Feature 1` з підрозділами `### Prompt` (промпт без змін), `### Plan changes` (українською, що просили змінити в плані, або None), `### Plan` (цей план без змін, заголовки на три рівні нижчі: `#` → `####`, `##` → `#####`, `###` → `######`).

###### 1. Scaffold
- `pnpm create next-app@latest` у поточну теку (TypeScript, Tailwind, ESLint, App Router, `src/`, alias `@/*`), зберігши `NOTES.md`.
- `pnpm dlx shadcn@latest init`, далі додати компоненти: `card`, `button`, `badge`, `skeleton`, `alert`.

###### 2. Конфіг під GitHub Pages
- `next.config.ts`: `output: 'export'`, `basePath`/`assetPrefix` = `/goit-hm-claude-code-1` лише в production, `images: { unoptimized: true }`, `trailingSlash: true`.
- `public/.nojekyll`.
- `.github/workflows/deploy.yml`: pnpm install → `pnpm build` → `actions/upload-pages-artifact` (`out/`) → `actions/deploy-pages`. Тригер: push у `main` + `workflow_dispatch`.

###### 3. Дані та API-шар
- `src/lib/types.ts` — типи `Character`, `ApiInfo`, `CharactersResponse` за документацією.
- `src/lib/api.ts` — `fetchCharacters(page, signal)`:
  - базовий URL з `NEXT_PUBLIC_API_BASE` (дефолт `https://rickandmortyapi.com/api`) — дає змогу перевірити помилки, підмінивши URL;
  - timeout ~10 с через `AbortController`;
  - типізований `ApiError` з видами: `network` (сервер не відповідає / offline), `timeout`, `http` (статус 4xx/5xx), `invalid` (відповідь не того формату);
  - перевірка `res.ok` і базова валідація форми JSON.
- `src/hooks/use-characters.ts` — стан `{ items, visibleCount, status: 'idle'|'loading'|'error'|'success', error, hasMore }`, `loadMore()` (+10, догружає наступну сторінку API за потреби), `retry()`; скасування запиту при unmount.

###### 4. UI
- `src/app/page.tsx` (`'use client'` контейнер або client-компонент `CharacterCatalog`): заголовок, сітка, стани.
- `src/components/character-card.tsx` (shadcn `Card`):
  - `<article tabIndex={0}>` з `aria-label` = ім'я, видимий `focus-visible` ring;
  - картинка (`next/image`, `alt` = ім'я, fallback-плейсхолдер при `onError`) + ім'я;
  - overlay: `translate-y-full → translate-y-0`, `opacity`, `transition` ~300 мс, тригер `group-hover` і `group-focus-within`/`group-focus-visible`; zoom картинки `scale-105`;
  - поля overlay: Status (`Badge` з кольоровою крапкою Alive/Dead/unknown), Species, Type (порожній → «Not specified»), Gender, Origin, Last known location, Episodes (кількість), Created (дата);
  - `motion-reduce:` — без translate/zoom, лише показ;
  - деталі також доступні скрінрідеру (overlay не `aria-hidden`).
- Лоадер (обов'язковий, входить у критерії готовності):
  - `src/components/loader.tsx` — анімований спінер (`role="status"`, `aria-live="polite"`, прихований текст «Loading…»);
  - перше завантаження: спінер + `src/components/character-grid-skeleton.tsx` (10 `Skeleton`-карток), поки чекаємо відповідь API;
  - Load more: під час запиту кнопка `disabled` зі спінером і текстом «Loading…», під сіткою — skeleton-картки для наступних 10; при повільному інтернеті лоадер видно весь час очікування;
  - картинки: skeleton-фон, поки зображення картки не завантажилось.
- `src/components/error-state.tsx` — shadcn `Alert` (destructive) з людським текстом за видом помилки + кнопка «Try again».
- Load more: `Button` під сіткою; під час догрузки — спінер/disabled; помилка догрузки показується інлайн над кнопкою, вже завантажені картки лишаються; коли `hasMore=false` — текст «That's everyone».
- Адаптивність: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5`, контейнер з відступами, світла/темна тема за системою.
- Порядок TAB: картки → кнопка Load more; після Load more фокус лишається на кнопці (нові картки стають доступні через Shift+TAB/TAB у природному порядку).

###### 5. Перевірка збірки
- `pnpm lint`, `pnpm build` (static export без помилок, з `basePath`), `npx serve out` для перевірки експортованої версії.

##### Verification (у браузері через Chrome DevTools MCP)
1. `pnpm dev` → відкрити сторінку: є 10 карток з картинками й іменами, без помилок у консолі (`list_console_messages`), запит до API 200 (`list_network_requests`).
2. Hover на картку → скріншот з відкритим overlay, перевірити наявність усіх полів.
3. TAB кілька разів (`press_key`) → скріншоти: видно focus ring і overlay на сфокусованій картці, фокус доходить до Load more; Enter на Load more → 20 карток.
4. Лоадер при слабкому інтернеті: `emulate` network throttling (Slow 3G) → reload → скріншот: видно спінер і skeleton, поки дані вантажаться; клік Load more під throttling → скріншот: кнопка в стані «Loading…» зі спінером + skeleton-картки; після завантаження лоадер зникає.
5. Респонсив: `resize_page`/`emulate` 375px, 768px, 1440px → скріншоти.
6. Помилки:
   - мережа offline (`emulate` network offline) + reload → Alert «server not responding» + Try again; повернути online → Try again відновлює список;
   - перезапуск з `NEXT_PUBLIC_API_BASE` на неіснуючий шлях (404) → Alert з HTTP-помилкою;
   - offline під час Load more → інлайн-помилка, старі картки лишаються.
7. Production-збірка `out/` через `serve` з basePath — сторінка відкривається, асети вантажаться.
8. Звіт: що перевірено, що побачено (скріншоти), чого не перевірено (напр., реальний деплой на GitHub Pages, бо не пушимо), і всі помилки/попередження консолі дослівно.

### Code review

`/code-review` знайшов 6 проблем: 1 важливу і 5 дрібних. Рішення щодо всіх: «так виправи всі 6» — усі виправлено.

1. **Важлива, `src/lib/api.ts`:** `AbortSignal.any` немає в Safari/iOS до 17.4 і Chrome до 116. Каталог там не завантажувався і завжди показував «Can't reach the server». Рішення: виправити — сигнал скасування і таймер тепер об'єднуються вручну.
2. **Дрібна, `src/hooks/use-characters.ts`:** коли каталог зникав зі сторінки, запит від Load more або Try again не скасовувався. Рішення: виправити — при очищенні скасовується поточний запит.
3. **Дрібна, `src/lib/api.ts`:** якщо 10-секундний тайм-аут спрацьовував, поки тіло відповіді ще вантажилось, показувалось «Unexpected response from the API» замість повідомлення про тайм-аут. Рішення: виправити.
4. **Дрібна, `src/components/character-catalog.tsx`:** коли вантажилась остання сторінка, кнопка Load more зникала разом із фокусом. Рішення: виправити — фокус переходить на текст «That's everyone…».
5. **Дрібна, `src/lib/api.ts`:** перевірялась лише загальна форма відповіді API, тож один зламаний запис міг обвалити сторінку. Рішення: виправити — кожен персонаж перевіряється окремо, зламані записи пропускаються.
6. **Дрібна, `src/lib/api.ts`:** якщо `NEXT_PUBLIC_API_BASE` порожня або закінчується на `/`, запит ішов на неправильну адресу. Рішення: виправити — порожнє значення повертає до стандартного API, слеші в кінці прибираються.

Окремо від знахідок рев'ю: повідомлення «That's everyone — all N characters loaded» тепер рахує фактично показані картки, а не загальну кількість від API.

### After review

- На мобільному одразу показувати додаткову інформацію про персонажа.
- На десктопі зробити плавнішу анімацію переходу при hover.
- Виправити всі 6 знахідок `/code-review` (див. «Code review»).

### Browser check

Перша реалізація (dev-сервер, 1440px):
- Відкрив сторінку → 10 карток з картинками та іменами, «Showing 10 of 826 characters», запит до API — 200.
- Прочитав консоль → було попередження LCP для `avatar/1.jpeg`. Після виправлення (`loading="eager"` для перших 5 картинок) перезавантажив — попереджень немає.
- Навів курсор на картку Rick Sanchez → знизу виїхав overlay з усіма полями: Status, Species, Type, Gender, Origin, Last seen, Episodes, Created.
- Натиснув Tab двічі → фокус на картці Morty Smith, видно рамку фокуса й відкритий overlay.
- Натискав Tab далі → фокус дійшов до кнопки Load more.
- Натиснув Enter на Load more → 20 карток, фокус лишився на кнопці.
- Увімкнув Slow 3G і перезавантажив → «Loading characters…» і 10 карток-заготовок; після завантаження даних картинки ще мали сірий фон-заготовку.
- Перезавантажив на Slow 3G з додатковою затримкою запиту 4 с → на скріншоті видно спінер «Loading characters…» і заготовки.
- Двічі натиснув Load more на Slow 3G із затримкою 4 с (перше натискання показало 20 карток з уже завантажених даних, друге пішло в мережу) → кнопка «Loading…» зі спінером і неактивна, знизу 10 заготовок; після завантаження 30 карток, лоадер зник.
- Відкрив сторінку, натиснув Load more (20 карток), увімкнув Offline і натиснув Load more ще раз → 30 карток, бо сторінка 2 прийшла з кешу браузера.
- Ще двічі натиснув Load more, щоб знадобилась сторінка 3 → «Can't reach the server», 40 карток лишились, кнопка змінилась на «Try again»; картинки, що не завантажились, показують «Image unavailable».
- Вимкнув Offline і натиснув Try again → 50 карток, помилка зникла.
- Тестовий сервер повертає 500, перезавантажив → «The API returned an error (HTTP 500)» і кнопка Try again; у консолі лише браузерне `Failed to load resource: ... 500`.
- Тестовий сервер повертає 404, натиснув Try again → «The API returned an error (HTTP 404)».
- Тестовий сервер повертає не-JSON, натиснув Try again → «Unexpected response from the API».
- Тестовий сервер обриває з'єднання, натиснув Try again → «Can't reach the server».
- Тестовий сервер не відповідає, натиснув Try again → лоадер, через 10.2 с «The server is taking too long».
- Тестовий сервер знову проксує API, натиснув Try again → 10 карток.
- Зупинив тестовий сервер і перезавантажив → «Can't reach the server»; у консолі `Failed to load resource: net::ERR_CONNECTION_REFUSED`.
- Відкрив production-збірку під `/goit-hm-claude-code-1/` на 375px (мобільний, тач) → 1 колонка, без горизонтального скролу, усі файли 200, консоль порожня.
- Тапнув картку Rick Sanchez на 375px → відкрився overlay з деталями.
- Перезавантажив на 768px у світлій темі → 2 колонки, без горизонтального скролу, світла тема.

Після правок з рев'ю (dev-сервер на порту 3001):
- Відкрив сторінку на 375px (мобільний, тач) → деталі одразу видно під іменем без тапу, підзаголовок «Every card shows the character's details.», консоль порожня.
- Перезавантажив на 1440px → режим overlay: панель прихована (opacity 0, зсунута вниз), анімація 0.5 с з кривою `cubic-bezier(0.22, 1, 0.36, 1)`.
- Навів курсор на картку Rick Sanchez і записав кадри → 67 кадрів за 1.1 с: панель плавно виїжджає, рядки з'являються по черзі, картинка збільшується до 1.05, консоль порожня.
- Натиснув Tab двічі → фокус на Morty Smith, рамка фокуса, overlay відкритий; на інших картках overlay закритий.
- Увімкнув емуляцію зменшеної анімації → прихована панель без зсуву, лише прозорість.

Після виправлень з `/code-review` (статична збірка з тестовим сервером):
- Відкрив сторінку з видаленими `AbortSignal.any` і `AbortSignal.timeout` → 10 карток, консоль порожня; запит пішов на `/api/character?page=1` без `//`, хоча адреса в `NEXT_PUBLIC_API_BASE` закінчувалась на `/`.
- Тестовий сервер віддає 3 зламані записи, перезавантажив → JS-файл не завантажився (`ERR_CONNECTION_RESET` від Python-сервера); перезавантажив ще раз → 10 карток без зламаних Rick, Morty і Summer, консоль порожня.
- Тестовий сервер затримує тіло відповіді, перезавантажив → «Loading characters…», через 10.1 с «The server is taking too long».
- Тестовий сервер каже, що наступної сторінки немає; натиснув Try again, сфокусував Load more і натиснув Enter → 20 карток, кнопка зникла, фокус на «That's everyone…».
- Натиснув Shift+Tab → фокус перейшов на останню картку «Ants in my Eyes Johnson».

Не перевірялось у браузері: скасування запиту, коли каталог зникає зі сторінки (знахідка №2), і реальний деплой на GitHub Pages.

## Feature 2

### Prompt

Додай над каталогом поле пошуку за імям, статусом, віком, species.
Коли нічого не знайдено, сторінка показує повідомлення про це.
Готово, коли є скільки знайдено і картки коли не має то текст про те що не знайдето за таким * запитом.
Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 2» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.

### Plan changes

None

### Plan

#### Пошук персонажів над каталогом

##### Context
Каталог (`src/components/character-catalog.tsx` + хук `src/hooks/use-characters.ts`) зараз завантажує `/character?page=N` і показує картки по 10 з кнопкою «Load more». Над каталогом потрібна форма пошуку, яка фільтрує персонажів за name, status, species і gender. Gender замінює «вік», бо в API немає поля віку. Пошук іде через API (`/character?page=N&name=…&status=…&species=…&gender=…`), тобто по всіх персонажах, а не лише по завантажених. Якщо нічого не знайдено, API повертає 404. Ми показуємо це як порожній результат, а не як помилку.

Узгоджені рішення:
- Поля: Name (text), Status (select: Any / Alive / Dead / unknown), Species (text), Gender (select: Any / Female / Male / Genderless / unknown), кнопка «Reset».
- Live-пошук: debounce 400 мс для текстових полів, select-и застосовуються одразу.
- Текст UI англійською.
- Над картками лічильник «Found N characters» (без фільтрів лишається «Showing X of Y characters»). Load more працює і для результатів пошуку.
- Коли нічого не знайдено: замість сітки повідомлення `No characters found for name “xyz”, status “Dead”…` з переліком лише заповнених фільтрів і кнопкою «Reset filters».

##### Steps

###### 0. NOTES.md
Додати розділ `## Feature 2` з підрозділами `### Prompt` (промпт без змін), `### Plan changes` (українською або None) і `### Plan` (цей план, заголовки на три рівні нижчі).

###### 1. Документація та shadcn-компоненти
- Перед кодом переглянути релевантні сторінки в `node_modules/next/dist/docs/` (client components), як вимагає AGENTS.md.
- `pnpm dlx shadcn@latest add input label select`.

###### 2. API (`src/lib/api.ts`, `src/lib/types.ts`)
- Тип `CharacterFilters = { name, status, species, gender }` (порожній рядок = без фільтра).
- `fetchCharacters(page, filters, signal)` будує запит через `URLSearchParams` і передає лише непорожні параметри (з trim).
- Відповідь 404 при активних фільтрах → повертати порожній результат `{ info: { count: 0, … }, results: [] }`, а не кидати `ApiError`.

###### 3. Хук (`src/hooks/use-characters.ts`)
- Приймає `filters`. Коли фільтри змінюються, скидає items/visibleCount/nextPage, переходить у `loading`, скасовує попередній запит (AbortController, що вже є) і запитує сторінку 1 з новими фільтрами.
- `retry` і `loadMore` використовують поточні фільтри.

###### 4. Компонент пошуку (`src/components/character-search.tsx`)
- Форма (`role="search"`, `onSubmit` preventDefault) з 4 полями з `<Label>` і кнопкою Reset (неактивна, коли фільтри порожні). Адаптивна сітка: 1 колонка на мобільному, 2 на `sm`, 4 + Reset в один рядок на `lg`.
- Локальний стан полів + хук `useDebouncedValue` (400 мс) для name/species. Назовні віддає вже «осілі» фільтри.

###### 5. Каталог (`src/components/character-catalog.tsx`, `src/app/page.tsx`)
- `CharacterCatalog` тримає стан фільтрів і рендерить `CharacterSearch` над списком.
- Лічильник з `aria-live="polite"`: «Found {total} characters» при активних фільтрах, інакше як зараз.
- Порожній стан (`status === "success" && total === 0`): блок `No characters found for …` + кнопка «Reset filters». Load more і кінцеве повідомлення приховані.
- Під час нового пошуку показуються лоадер і скелетони (як при першому завантаженні), форма лишається на місці і не втрачає фокус.

###### 6. Перевірка
- `pnpm lint`, `pnpm build` (static export).
- У браузері (`pnpm dev`):
  - name «rick» → лічильник «Found N», картки; Load more додає ще.
  - status Dead + species Alien → відфільтровані картки.
  - gender Genderless → результати.
  - name «zzzxx» → повідомлення «No characters found for name “zzzxx”», 404 у Network, без error-стану.
  - Reset → повернення до повного каталогу.
  - Debounce: під час швидкого набору лише один запит.
  - Клавіатура: TAB по полях → картки.
  - Консоль: перелік помилок (якщо є). Окремо зазначити, що 404 у консолі браузера від fetch очікуваний.
- Звіт: що перевірено, що побачено, що не перевірено.

### Code review

`/code-review` перевірив незакомічені зміни (пошук і Species-дропдаун) і знайшов 5 проблем: 3 важливі і 2 дрібні. Рішення щодо всіх: «виправ всі 5» — усі виправлено.

1. **Важлива, `src/lib/api.ts`:** для species «Human» результати Humanoid відкидались уже після завантаження сторінки API, тож могла бути порожня сітка під «Found N characters», а Load more — не додавати нічого. Рішення: виправити — `fetchCharacters` догружає наступні сторінки, поки не набереться 10 карток або список не закінчиться.
2. **Важлива, `src/hooks/use-characters.ts`:** Load more перезаписував загальну кількість, а 404 на будь-якій сторінці ставав «нічого не знайдено», тож уже показані картки могли змінитися на «No characters found». Рішення: виправити — 404 як «нічого не знайдено» лише на першій сторінці, загальну кількість бере тільки перша сторінка.
3. **Важлива, `src/lib/api.ts`:** запит Humanoid для поправки кількості йшов з кожною сторінкою Human, і його помилка ламала весь пошук. Рішення: виправити — запит лише для першої сторінки, при помилці показується кількість без поправки.
4. **Дрібна, `src/components/character-catalog.tsx`:** після «Reset filters» фокус клавіатури падав на початок сторінки. Рішення: виправити — обидві кнопки Reset переводять фокус у поле Name.
5. **Дрібна, `src/components/character-catalog.tsx`:** кнопка Reset вмикалась, коли в Name були лише пробіли. Рішення: виправити — Reset активна лише при хоча б одному непорожньому фільтрі.

### After review

- Виправити всі 5 знахідок `/code-review` (див. «Code review»).

### Browser check

Перша реалізація (dev-сервер на localhost:3001):
- Відкрив сторінку → над каталогом форма з полями Name, Status, Species, Gender і кнопкою Reset, «Showing 10 of 826 characters».
- Ввів «rick» у Name → «Found 107 characters», 10 карток; пішов один запит `name=rick` (плюс скасований дубль від StrictMode у dev), а не по запиту на кожну літеру.
- Клікнув Load more → 20 карток, лічильник «Found 107 characters».
- Клікнув Reset → поле Name порожнє, «Showing 10 of 826 characters».
- Вибрав у Status «Dead» і ввів «Alien» у Species → «Found 85 characters»; прямий запит до API дав 85, усі Dead і Alien.
- Вибрав у Gender «Genderless» → «Found 1 character», картка «Ghost in a Jar», внизу «all 1 characters loaded» (текст потім виправлено).
- Ввів «zzzxx» у Name → відповідь 404, «No characters found» з переліком name, status, species, gender; блоку помилки немає, курсор лишився в полі.
- Клікнув «Reset filters» → «Showing 10 of 826 characters».
- Натиснув Tab чотири рази з поля Name → фокус пройшов Status → Species → Gender → перша картка з відкритим overlay; вимкнений Reset пропущено.
- Перезавантажив, ввів «qqqqq», потім «Ghost in a Jar» → «Found 1 character», «That’s the only match — 1 character loaded.»; у консолі лише hydration mismatch через атрибути розширення Grammarly на `<body>`.

Species-дропдаун:
- Перезавантажив, клікнув Species → 11 варіантів: Any, Human, Alien, Humanoid, Poopybutthole, Mythological Creature, Animal, Robot, Cronenberg, Disease, Unknown.
- Вибрав «Human» → «Found 366 characters», 10 карток, усі Human.
- Клікнув Load more тричі → 40 карток, усі Human, лічильник 366; у консолі помилок немає.

Після рев'ю:
- Перезавантажив, ввів три пробіли в Name → «Showing 10 of 826 characters», Reset вимкнений.
- Ввів «Rick» у Name і вибрав «Human» у Species → «Found 80 characters» (збігається з підрахунком напряму з API), 10 карток, усі Human; Humanoid запитано один раз.
- Натискав Load more (через JS) до кінця → карток ставало 20, 30 … 80, потім «That’s everyone — all 80 characters loaded.»; повторних запитів Humanoid немає.
- Ввів «zzzxx» у Name, поставив фокус на «Reset filters» і натиснув Enter → «Showing 10 of 826 characters», фокус у полі Name.
- Ввів «Morty», поставив фокус на верхній Reset і натиснув Enter → фокус у полі Name; у консолі помилок немає.
