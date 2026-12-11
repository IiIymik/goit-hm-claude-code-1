# Notes

[Опублікований каталог на GitHub Pages](https://iiiymik.github.io/goit-hm-claude-code-1/)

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

## Feature 3

### Prompt

Додай перемикач світлої і темної теми.
Вибрана тема зберігається після перезавантаження сторінки.
Готово, коли перемикач реалізован та при зміні теми всі текста картки та елемнти залишаются видимі для юзера та читабельні, вибіл теми зберігаєтся в локал сторедж та ініцілізуєтся при першому завантажені дефолтнім значенням темної теми якщо локал сторедж пустий то темна і в коді дефолтна.
Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 3» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.

### Plan changes

None

### Plan

#### Перемикач світлої і темної теми

##### Context
Зараз тема залежить лише від системи (`@media (prefers-color-scheme: dark)` у `src/app/globals.css` і `@custom-variant dark` на тому ж media query). Користувач не може її змінити. Потрібен перемикач, вибір зберігається в `localStorage`. Якщо там порожньо або значення некоректне, тема темна, і вона ж дефолтна в коді (SSR/static export). Після зміни теми всі тексти й елементи лишаються видимими та читабельними.

Узгоджені рішення:
- Перемикач — кругла outline-кнопка-іконка (☀/☾) у хедері праворуч від заголовка.
- При першому завантаженні з порожнім `localStorage` одразу записується `theme=dark`.
- Плавна зміна кольорів ~200 мс (View Transitions API); при `prefers-reduced-motion` або без підтримки API — миттєва зміна.

Підхід — за гайдом `node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md` (розділ Themes): inline-скрипт у `<head>` ставить тему до першого paint, `suppressHydrationWarning` на `<html>`.

##### Steps

###### 0. NOTES.md
Першим кроком після затвердження додати в `NOTES.md` розділ `## Feature 3` з підрозділами `### Prompt` (промпт без змін), `### Plan changes` (українською, що просили змінити, або None), `### Plan` (цей план без змін, заголовки на три рівні нижчі: `#` → `####`, `##` → `#####`, `###` → `######`).

###### 1. `src/lib/theme.ts` (новий)
- `type Theme = "light" | "dark"`, `THEME_STORAGE_KEY = "theme"`, `DEFAULT_THEME: Theme = "dark"`.
- `isTheme(value)` — type guard.
- `applyTheme(theme)` — `document.documentElement.classList.toggle("dark", theme === "dark")` + `style.colorScheme = theme`.
- `themeInitScript` — рядок IIFE для `<head>`: читає `localStorage.theme`; якщо не `light`/`dark` → `dark` і записує його в `localStorage`; застосовує клас і `color-scheme`; усе в `try/catch` (якщо storage недоступний, лишається дефолтна темна тема з серверного HTML).

###### 2. `src/app/globals.css`
- `@custom-variant dark (&:where(.dark, .dark *));` замість media query (shadcn-компоненти використовують `dark:`).
- Світлі змінні лишаються в `:root` (+ `color-scheme: light`), темні переносяться з `@media (prefers-color-scheme: dark) { :root {…} }` у `.dark {…}` (+ `color-scheme: dark`).
- Анімація: `::view-transition-old(root), ::view-transition-new(root) { animation-duration: 200ms; }`.

###### 3. `src/app/layout.tsx`
- `<html>`: додати клас `dark` (дефолт у коді) і `suppressHydrationWarning`.
- `<head><script dangerouslySetInnerHTML={{ __html: themeInitScript }} /></head>`.

###### 4. `src/hooks/use-theme.ts` (новий)
- `useSyncExternalStore`: snapshot = клас `dark` на `<html>`; server snapshot = `DEFAULT_THEME` (без hydration mismatch); підписка через `MutationObserver` на `class` у `<html>` + подія `storage` (синхронізація між вкладками: застосувати нове значення).
- `setTheme(theme)` — `localStorage.setItem` (у `try/catch`) і `applyTheme`; якщо є `document.startViewTransition` і немає `prefers-reduced-motion: reduce`, зміна йде всередині view transition, інакше миттєво.
- Повертає `{ theme, setTheme, toggleTheme }`.

###### 5. `src/components/theme-toggle.tsx` (новий, `"use client"`)
- shadcn `Button` `variant="outline"` `size="icon"` (перевірити, що варіант є в `src/components/ui/button.tsx`), `rounded-full`, `shrink-0`.
- Іконка `Sun` у темній темі (дія: «увімкнути світлу»), `Moon` у світлій — `lucide-react`, `aria-hidden`.
- `aria-label`/`title`: «Switch to light theme» / «Switch to dark theme».

###### 6. `src/app/page.tsx`
- `<header>`: рядок `flex items-start justify-between gap-4` — заголовок і опис ліворуч, `ThemeToggle` праворуч.

###### 7. Аудит читабельності
Пройтися по компонентах і перевірити кольори в обох темах. Виправити все, що в світлій темі погано видно.
- `character-card.tsx`: overlay має свій чорний градієнт і білий текст, тому в обох темах контраст однаковий. Inline-режим (мобільний) використовує токени.
- `character-search.tsx`, `ui/select.tsx` (popup), `error-state.tsx` / `ui/alert.tsx`, `loader.tsx`, skeleton, кнопки, focus ring, «No characters found».
- Hardcoded-кольори в `src/components` (крапки статусу `emerald/red/zinc`): перевірити видимість на `bg-secondary` у світлій темі.

###### 8. Перевірка збірки
`pnpm lint`, `pnpm build`. В `out/index.html` перевірити, що `<html class="… dark">` і inline-скрипт є в `<head>`.

##### Verification (у браузері через Chrome DevTools MCP, `pnpm dev`)
1. Очистити `localStorage` → reload: тема темна, `localStorage.theme === "dark"`.
2. Клік по перемикачу (мишею і з клавіатури: Tab + Enter/Space): тема світла, `localStorage.theme === "light"`, `aria-label` змінився, анімація кольорів.
3. Reload: світла тема збереглась, без спалаху темної (`class` на `<html>` до гідратації).
4. Некоректне значення `localStorage.theme = "foo"` → reload: тема темна.
5. Скріншоти в обох темах: хедер, форма пошуку, відкритий Select, картки з hover/focus overlay, мобільна ширина (деталі inline), лоадер/skeleton (повільна мережа), error state (offline), «No characters found».
6. Емуляція `prefers-color-scheme: light` при збереженому `dark`: тема лишається темною (не залежить від системи).
7. Консоль: зібрати й навести всі помилки/попередження (зокрема hydration).
8. У звіті окремо: що перевірив, що побачив, чого не перевірив.

### Code review

`/code-review` перевірив незакомічені зміни (перемикач теми) і знайшов 3 дрібні проблеми. Рішення щодо всіх: «так, виправ усі три» — усі виправлено.

1. **Дрібна, `src/hooks/use-theme.ts`:** під час 200-мс анімації клас на `<html>` ще старий, тож швидкий подвійний клік двічі вмикав ту саму тему замість повернення назад. Рішення: виправити — хук пам'ятає тему, на яку вже перемикається, і наступний клік рахує від неї (пізніше перероблено, див. «After review»).
2. **Дрібна, `src/components/character-card.tsx`:** сіра крапка статусу «unknown» (`bg-zinc-400`) у світлій темі майже зливалась зі світло-сірим бейджем (контраст ≈2.3:1). Рішення: виправити — `bg-zinc-500 dark:bg-zinc-400`.
3. **Дрібна, `src/lib/theme.ts`:** `applyTheme` і inline-скрипт не ставили `style.colorScheme`, хоча так було в затвердженому плані. Рішення: виправити — `color-scheme` тепер ставиться inline і в скрипті в `<head>`, і при перемиканні.

### After review

- «так, виправ усі три» — виправити всі 3 знахідки `/code-review` (див. «Code review»).
- «виправи проблему з швидким кліком на зміну» — кожен швидкий клік запускав нову 200-мс анімацію і обривав попередню, тож сторінка блимала. Виправлено: якщо анімація ще йде, наступний клік завершує її і перемикає тему миттєво; колбек анімації застосовує останню вибрану тему, тож пропущена анімація не повертає стару.

### Browser check

Dev-сервер на localhost:3001, окремий ізольований контекст Chrome (порожній `localStorage`):
- Відкрив сторінку → тема темна, у `localStorage` записалось `theme=dark`, хедер, форма й картки читабельні.
- Натиснув Tab → фокус на перемикачі з підписом «Switch to light theme».
- Натиснув Enter → світла тема, `theme=light`, підпис «Switch to dark theme», фокус лишився на кнопці з видимим кільцем.
- Навів курсор на картку Rick Sanchez (десктоп, світла тема) → overlay з деталями читабельний, форма пошуку й текст видно.
- Перезавантажив → світла тема збереглась; коли з'явився `<body>`, клас уже світлий, спалаху темної немає.
- Емулював системну світлу тему, записав `theme=foo` і перезавантажив → тема темна, у `localStorage` знову `theme=dark`.
- Перемкнув ширину на мобільну (390 px) і клікнув перемикач → світла тема, деталі картки Rick Sanchez під іменем читабельні.
- Відкрив Select «Status» (мобільна, світла) → список опцій читабельний, заголовок не накладається на перемикач.
- Ввів «zzzqqq» у Name і натиснув Enter → «No characters found» у світлій темі читабельне.
- Увімкнув офлайн, ввів «Rick» і натиснув Enter → помилка «Can't reach the server» у світлій темі читабельна.
- Клікнув перемикач на екрані помилки → темна тема, помилка, форма й `×` у полі пошуку читабельні.
- Увімкнув Slow 3G, повернув світлу тему й натиснув «Try again» → видно «Loading characters…» і скелетони (бліді, але з рамкою й пульсацією).
- Увімкнув reduced motion і клікнув перемикач → тема змінилась без view transition.
- Вимкнув reduced motion і клікнув перемикач → view transition запустився, тема змінилась.
- Прочитав консоль → лише 404 від API на «zzzqqq» і `ERR_INTERNET_DISCONNECTED` в офлайні (навмисні перевірки), помилок React і гідратації немає.
- Після виправлень з code review перезавантажив і клікнув перемикач двічі поспіль (скриптом) → тема повернулась до початкової, третій клік її змінив, `style.colorScheme` стояв з першого завантаження.
- Прокрутив до картки Abradolf Lincler у світлій темі → крапка статусу «unknown» добре видна.
- Прочитав консоль після подвійного кліку → `Uncaught (in promise) AbortError: Transition was skipped`; після перехоплення відмови `transition.ready` повторні 2 і 3 кліки помилок не дали.
- На прохання про швидкий клік запустив серії 1–6 кліків з інтервалами 0–190 мс (скриптом) → тема в кінці правильна, але кожен клік запускав нову анімацію.
- Після виправлення перезавантажив і повторив серії → клас на `<html>`, `localStorage`, `color-scheme` і підпис кнопки відповідають кількості кліків, у серії анімується лише перший клік.
- Прочитав консоль після виправлення → лише давнє попередження LCP про `loading="eager"` для картки №7, нових помилок немає.

Не перевірено: інші браузери (Safari, Firefox), заблокований `localStorage`, синхронізація між двома вкладками, зібрана версія для GitHub Pages у браузері, контраст інструментом.

## Feature 4

### Prompt

Додай можливысть при кліку на картку відкривати модельне вікно персонажа з більш детальною інформацією, в нас є можливість взяти інформацію про декілька епізодів та локації. Готово, коли модальне вікно відкриваєтся та закривается, на мобілці робимо відкритя на весь вьюпорт, клік на зовні або на кнопку ESC закрівает модалку, при відкритій модалці скрол головної сторінки не працює
Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 3» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.

### Plan changes

None

### Plan

#### Модальне вікно з деталями персонажа

##### Context
Зараз картка (`src/components/character-card.tsx`) показує деталі лише в hover/focus overlay. Потрібно: клік по картці (або Enter/Space з клавіатури) відкриває модальне вікно з розширеною інформацією — дані з картки + перші 5 епізодів і деталі локацій Origin та Last location, підтягнуті з API. Готово, коли модалка відкривається й закривається; на мобільних вона займає весь viewport; закривається кліком назовні, кнопкою ESC і кнопкою «×»; поки модалка відкрита, сторінка під нею не скролиться.

Узгоджені рішення:
- Розділ у NOTES.md — `## Feature 4` (бо `Feature 3` уже зайнятий темою).
- Епізоди: перші 5 (назва, код `S01E01`, дата ефіру) + «and N more».
- Локації: Origin і Last location — назва, тип, dimension, кількість жителів.
- Hover/focus overlay на картці лишається.

##### Steps

###### 0. NOTES.md
Першим кроком після затвердження додати в кінець `NOTES.md` розділ `## Feature 4` з підрозділами `### Prompt` (промпт без змін), `### Plan changes` (українською, що просили змінити, або None), `### Plan` (цей план без змін, заголовки на три рівні нижчі: `#` → `####`, `##` → `#####`, `###` → `######`).

###### 1. Dialog-компонент
- `pnpm dlx shadcn@latest add dialog` (стиль `base-nova` → обгортка над `@base-ui/react/dialog`) → `src/components/ui/dialog.tsx`.
- Base UI Dialog у режимі `modal` з коробки: закриття по ESC і кліку на backdrop, focus trap, повернення фокусу на тригер, блокування скролу сторінки. Перевірити в згенерованому коді / доках `node_modules/@base-ui/react` і, якщо треба, підправити класи Popup:
  - mobile (< `sm`): `inset-0 h-dvh w-screen max-w-none rounded-none` — на весь viewport, контент скролиться всередині;
  - `sm+`: по центру, `max-w-2xl`, `max-h-[90dvh]`, `overflow-y-auto`, заокруглення.
  - Анімація відкриття/закриття через `data-[starting-style]`/`data-[ending-style]`, `motion-reduce` — без руху.

###### 2. Типи та API (`src/lib/types.ts`, `src/lib/api.ts`)
- Типи `Episode { id, name, air_date, episode, url }` і `Location { id, name, type, dimension, residents, url }`.
- Узагальнити наявний fetch (timeout, `ApiError`, `linkSignals`) у приватний `fetchJson(path, signal)`; `fetchCharactersPage` переходить на нього без зміни поведінки.
- `fetchEpisodes(ids, signal)` — `/episode/1,2,3` (один id → API повертає об'єкт, а не масив — нормалізувати в масив), валідація полів.
- `fetchLocations(ids, signal)` — `/location/a,b` аналогічно; id беруться з `url` (`.../location/20`); порожній `url` (unknown) → без запиту, показуємо «Unknown».
- Хелпер `idFromUrl(url)`.

###### 3. Хук `src/hooks/use-character-details.ts`
- На вхід `character | null`; паралельно тягне перші 5 епізодів і локації; стан `{ status: loading|success|error, episodes, origin, location, error, retry }`; `AbortController` при зміні персонажа/закритті; простий in-memory кеш за id персонажа, щоб повторне відкриття було миттєвим.

###### 4. `src/components/character-details-dialog.tsx` (новий, `"use client"`)
- Шапка: велике фото + ім'я (`Dialog.Title`), Status badge (перевикористати `statusDot`, `orFallback`, `dateFormat` — винести з `character-card.tsx` у `src/lib/character-format.ts`).
- Блок основних полів (Species, Type, Gender, Created, кількість епізодів) — `dl`, як на картці.
- Блок «Locations»: дві міні-картки Origin / Last location (name, type, dimension, residents).
- Блок «Episodes»: список із 5 епізодів (`S01E01 · Name · air date`) + «and N more episodes».
- Під час завантаження — `Skeleton`-рядки в блоках локацій/епізодів (основна інформація видна одразу); помилка — компактний `ErrorState` з «Try again» лише для цих блоків.
- Кнопка закриття `Dialog.Close` (іконка `X`, `aria-label="Close"`), видима й на мобільному.

###### 5. Інтеграція
- `character-card.tsx`: новий проп `onOpen(character)`; `onClick` і `onKeyDown` (Enter/Space, `preventDefault` для Space) викликають його; `cursor-pointer`; `aria-haspopup="dialog"`. Overlay лишається.
- `character-catalog.tsx` (`CharacterResults`): стан `selected: Character | null`, один `CharacterDetailsDialog` на сторінку з `open={!!selected}` і `onOpenChange`. Повернення фокусу на картку після закриття — через `finalFocus`/запамʼятований елемент, якщо Base UI не зробить сам (картка — не `Dialog.Trigger`).

###### 6. Перевірка збірки
`pnpm lint` і `pnpm build` без помилок.

##### Verification (у браузері через Chrome DevTools MCP, `pnpm dev`)
1. Десктоп: клік по картці → модалка по центру, видно фото, поля, 5 епізодів, обидві локації (у Network — запити `/episode/…` і `/location/…`).
2. Закриття: ESC; клік по backdrop; кнопка «×» — щоразу модалка зникає, фокус повертається на картку.
3. Клавіатура: TAB до картки → Enter відкриває, фокус усередині модалки, TAB не виходить за її межі.
4. Скрол: при відкритій модалці `wheel`/`window.scrollTo` не зсуває сторінку (`scrollY` незмінний, `overflow` на `html/body` заблокований); після закриття скрол працює.
5. Мобілка (`resize_page`/emulate 375×812): модалка займає весь viewport (перевірити `getBoundingClientRect` = розміри вікна), внутрішній скрол працює, кнопка закриття видна.
6. Персонаж з 1 епізодом і з `unknown` origin — немає помилок, показується «Unknown».
7. Помилка API для деталей (offline / заблокувати запит) — показується ErrorState у блоці, «Try again» працює.
8. Темна тема — читабельність модалки.
9. Console — зібрати всі помилки/попередження і навести у звіті; у звіті перелічити, що перевірено, що побачив і що не перевірено.

### Code review

- Картка мала роль `article`, тому її дія могла бути недоступною під час навігації за кнопками в програмі зчитування з екрана. Користувач вирішив виправити це й додати нативну кнопку з `aria-haspopup="dialog"`.
- На ширині меншій за `sm` модальне вікно приховувало дати ефіру епізодів. Користувач вирішив показувати дати й на вузьких екранах.
- Відповідь `HTTP 200` з тілом `null` показувала «No characters found», як і дозволена відповідь `404`. Користувач вирішив обробляти `200` з `null` як помилку даних.
- Якщо у відповіді для єдиного епізоду бракувало `air_date`, модальне вікно показувало «No episodes listed» і кешувало порожній результат. Користувач вирішив вважати неповні відповіді для епізодів і локацій помилкою та дозволити повторити запит.

### After review

- Користувач написав «fix all» і попросив виправити всі чотири знахідки рев’ю.

### Browser check

- Відкрив локальний каталог → побачив «Showing 10 of 826 characters», а в дереві доступності картки Rick Sanchez — кнопку «View details for Rick Sanchez».
- Натиснув Enter на кнопці «View details for Rick Sanchez» → модальне вікно відкрилося, фокус перейшов усередину.
- Натиснув Escape у модальному вікні → воно закрилося, фокус повернувся на кнопку картки.
- Встановив розмір області перегляду 375 × 812 px і натиснув пробіл на кнопці картки → модальне вікно відкрилося, дата «December 2, 2013» була видна під назвою епізоду.
- Клікнув «Close» на ширині 375 px → модальне вікно закрилося.
- Клікнув кнопку картки на ширині 375 px → модальне вікно знову відкрилося.
- Переглянув консоль браузера після перевірок → помилок і попереджень у журналі не було.
