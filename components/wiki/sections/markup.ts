// The built-in wiki pages: one per sidebar tab at /wiki/<slug>. init.js fills
// in the lists. Admins can edit a section in /admin (lib/wiki-sections.ts),
// so read them through getWikiSections. Articles written in /admin live next to them.
export const WIKI_SECTIONS: {
  slug: string;
  group: string;
  title: string;
  heading: string;
  /** Cell in /guide/img/icons.png (20×20), drawn on the flower at /wiki. */
  icon: number;
  /** One line for the tooltip there. */
  hint: string;
  html: string;
}[] = [
  {
    slug: "kuhnia",
    group: "Їжа й напої",
    title: "Кухня",
    heading: "Кухня: з чого почати",
    icon: 215,
    hint: "З чого почати й що поставити",
    html: `<img class="hero" src="/guide/img/kitchen.png" width="1500" height="1150" alt="Кухня з плитою, казаном, дошкою, краном, дистилятором і накритим столом">
<p>Для більшості рецептів вистачить казана, дошки з ножем і миски. Їхні крафти є в розділі <a href="/wiki/krafty" style="color:var(--acc)">Крафти</a>.</p>
<div class="row">
<article class="fig"><img src="/guide/img/board.png" alt="Кухонна дошка"><div><h3>Дошка й ніж</h3><ol><li>ПКМ по дошці з продуктом у руці, щоб покласти його.</li><li>ПКМ ножем, щоб нарізати.</li></ol><p style="margin:10px 0 0">З одного шматка м'яса виходять дві порції, і в рецептах кожна з них замінює цілий шматок.</p></div></article>
<article class="fig"><img src="/guide/img/bowl.png" alt="Кухонна миска"><div><h3>Миска</h3><ol><li>ПКМ з продуктом у руці, до 4 предметів.</li><li>ПКМ порожньою рукою, щоб змішати.</li></ol><p style="margin:10px 0 0">Помилилися? Shift+ПКМ забирає все, а удар повертає останній предмет. Shift+ПКМ по порожній мисці повторює попередній рецепт.</p></div></article>
<article class="fig"><img src="/guide/img/pot.png" alt="Казан і плита"><div><h3>Казан або плита</h3><ol><li>ПКМ відкриває казан, складіть туди інгредієнти.</li><li>Приблизно за 2,5 секунди страва вискочить згори.</li></ol><p style="margin:10px 0 0">Паливо не потрібне. Поклали продуктів на кілька порцій? Казан варитиме, доки вони не закінчаться.</p></div></article>
<article class="fig"><img src="/guide/img/faucet.png" alt="Кран над ванільним казаном"><div><h3>Вода й молоко</h3><ul><li>Кран на стіні над ванільним казаном наповнює його водою за один ПКМ.</li><li>Відро молока й 8 пляшечок у верстаку дають 8 порцій молока.</li><li>Мідне відро вміщує 32 пляшечки, і ним можна доїти корів.</li></ul></div></article>
</div>
<div class="note"><p><b>Книга рецептів у грі.</b> З книги й пшениці виходить «Мистецтво кулінарії». Воно відкриває рецепти, коли ви знаходите інгредієнти. Щоб відкрити одразу все: Esc, Data Packs, Crop &amp; Kettle, Settings.</p></div>`,
  },
  {
    slug: "stravy",
    group: "Їжа й напої",
    title: "Страви",
    heading: "Страви",
    icon: 121,
    hint: "Понад 140 страв і заготовок",
    html: `<p>Шукайте за назвою страви або продуктом, який у вас є, наприклад «картопля». Порядок інгредієнтів у казані не важливий.</p>
<div class="tools"><input type="search" id="q" placeholder="Назва страви або продукт" aria-label="Пошук страв"></div>
<div class="tools" id="secs" style="margin-top:0" role="group" aria-label="Тип страви"></div>
<p class="count" id="cnt" aria-live="polite"></p>
<div id="dishes"></div>
<details><summary>Секретні рецепти (спойлер)</summary><p>Їх немає в книзі рецептів. Підказки іноді продають м'ясники в селах.</p><div class="grid" id="secret"></div></details>

<dialog id="dlg" aria-labelledby="dt"></dialog>
<p class="count">Датапак Crop &amp; Kettle 1.4, рецепти на 26 грудня 2026.</p>`,
  },
  {
    slug: "hriadky",
    group: "Їжа й напої",
    title: "Грядки",
    heading: "Нові культури",
    icon: 40,
    hint: "Нові культури та їхнє насіння",
    html: `<p>Достиглу рослину збирайте через ПКМ, пересаджувати не треба. Коса робить те саме одразу на площі 3×3. Фермери в селах купують урожай за смарагди, <a href="/wiki/istoty" style="color:var(--acc)">Шипук</a> теж.</p><p>Щоб не витоптувати грядки, зробіть черевики фермера: шкіряні черевики й сніп сіна у верстаку.</p><div class="row" id="crops"></div>`,
  },
  {
    slug: "istoty",
    group: "Їжа й напої",
    title: "Істоти",
    heading: "Істоти Crop & Kettle",
    icon: 394,
    hint: "Шипук, хлопчик із закваски й боси",
    html: `<p>Разом зі стравами на сервері оселилися торговець-жаба, банка із закваскою, двоє босів та їхні друзі.</p>
<div class="row">
<article class="fig"><img src="/guide/img/mob_fizz.png" alt="Шипук: жаба в червоній фесці, окулярах і жилеті"><div><h3>Шипук <small lang="en">Fizz</small></h3><p>Жаба-торговець. Живе в хатинці на болоті, у мангровому болоті, темному лісі, на засніжених рівнинах, у засніженій тайзі або серед льодяних шипів.</p><ul><li>За 16 овочів або 16 плодів нової культури дає 2 смарагди.</li><li>За 1 смарагд продає 16 штук сирого м'яса чи риби.</li><li>За страву, яку ви вже відкрили в «Мистецтві кулінарії», дає пакунок із латаття.</li><li>Товари оновлюються через 3 ігрові дні.</li></ul></div></article>
<article class="fig"><img src="/guide/img/mob_doughboy.png" alt="Хлопчик із закваски: скляна банка з тістом, руками й ногами"><div><h3>Хлопчик із закваски <small lang="en">Sourdough Boy</small></h3><p>Жива банка, яка вирощує вам заквашене тісто.</p><ol><li>Поставте порожню посудину (Hollow Vessel) і клацніть по ній ПКМ із тістом.</li><li>Нагодуйте хлопчика пшеницею.</li><li>Почекайте, доки тісто підніметься. Зазвичай це до кількох хвилин.</li><li>Заберіть його через ПКМ і годуйте знову.</li></ol><p style="margin:10px 0 0">У казані з такого тіста виходить хліб на 7 ситості.</p></div></article>
<article class="fig"><img src="/guide/img/mob_chef.png" alt="Поборник у білому кухарському ковпаку з великою ложкою"><div><h3>Шеф-поборник</h3><p>Кожен двадцятий поборник приходить у кухарському ковпаку й з бойовою ложкою замість сокири.</p><p>З нього може випасти ложка (20%) або ковпак (10%).</p></div></article>
</div>
<h3 class="sub">Як знайти Шипука</h3>
<ul><li>Картограф другого рівня може продати карту до його хатинки за 8 смарагдів і компас.</li>
<li>Свисток Шипука (Fizz Whistle) кличе його просто до вас на 10 хвилин. Свистіти можна раз на 40 хвилин.</li></ul>
<h3 class="sub">Що в пакунку з латаття</h3>
<p>Відкривається через ПКМ. Усередині інгредієнт, якого ви ще не знаходили, а ще смарагди, золото, аметист або діамант. З імовірністю 20% випаде й особлива річ:</p>
<ul><li><b>Свисток Шипука</b> <small lang="en">Fizz Whistle</small>, щоб кликати торговця;</li>
<li><b>Феска Шипука</b> <small lang="en">Fizz's Fez</small>, капелюх;</li>
<li><b>Жаб'яча плита</b> <small lang="en">Toadstove</small>, готує як казан;</li>
<li><b>Порожня посудина</b> <small lang="en">Hollow Vessel</small>, з неї виходить хлопчик із закваски;</li>
<li><b>Платівка</b> <small lang="en">Froggy Business</small>.</li></ul>
<details><summary>Боси та як їх викликати (спойлер)</summary>
<div class="row">
<article class="fig"><img src="/guide/img/mob_scarecrow.png" alt="Опудало з гарбузовою головою, у брилі та картатій сорочці"><div><h3>Опудало <small lang="en">Scarecrow</small></h3><p>Звичайне опудало для поля може ожити й напасти. У нього 80 здоров'я, тобто 40 сердець.</p><ol><li>Змішайте в мисці 3 гнилі плоті й сніп сіна, вийде «Порожня макітра».</li><li>Клацніть нею по опудалу.</li></ol><p style="margin:10px 0 0">Зблизька крутиться й б'є всіх поруч, здалеку кидає гарбузи. Блоків вони не ламають. Залишає бриль і платівку.</p></div></article>
<article class="fig"><img src="/guide/img/mob_booze.png" alt="Гуляк: велика жива пляшка вина й чотири малі навколо"><div><h3>Гуляк <small lang="en">Booze</small></h3><p>Жива пляшка вина на 100 здоров'я, тобто 50 сердець.</p><ol><li>Покладіть у дистилятор виноград і зловісну пляшку.</li><li>Коли напій збереться в чані, спробуйте набрати його. Замість вина вискочить бос.</li></ol><p style="margin:10px 0 0">Стріляє корками й кидає пляшки, після яких лишається хмара. Завжди залишає духа-помічника, а зрідка й «Хмільну голову» (10%, із Грабунком від 21%).</p></div></article>
<article class="fig"><img src="/guide/img/mob_sprite.png" alt="Дух-помічник: маленький бордовий привид із жовтими очима"><div><h3>Дух-помічник <small lang="en">Spirit Sprite</small></h3><p>Здобич із Гуляка. Його можна витратити один раз:</p><ul><li>на дистилятор, що працює: напій буде готовий одразу;</li><li>на винну полицю: вино постаршає на рік. Якщо пляшок кілька, рік ділиться між ними.</li></ul><p style="margin:10px 0 0">А можна просто випустити його політати поруч. Удар повертає духа в предмет.</p></div></article>
</div></details>
<p class="count">Датапак Crop &amp; Kettle 1.4, дані на 26 грудня 2026.</p>`,
  },
  {
    slug: "vyno",
    group: "Їжа й напої",
    title: "Вино",
    heading: "Вино з дистилятора",
    icon: 290,
    hint: "Дистилятор і витримка",
    html: `<div class="row" style="grid-template-columns:repeat(auto-fit,minmax(290px,1fr))">
<article class="fig"><img src="/guide/img/distiller.png" alt="Бочка, дистилятор і чан, поставлені в ряд"><div><h3>Як поставити</h3><ol><li>Станьте обличчям до дистилятора: чан має бути справа від нього. Зліва можна поставити бочку або скриню для пляшок.</li><li>Покладіть воду й фрукти за рецептом нижче.</li><li>Вино вариться один ігровий день (20 хвилин), пиво 15 секунд.</li><li>Напій збереться в чані. Розлийте його в скляні пляшечки.</li></ol></div></article>
<article class="fig"><img src="/guide/img/cellar.png" alt="Винні полиці, бочка й календар"><div><h3>Витримка</h3><p>Що старше вино, то довший ефект. Один винний рік триває 16 ігрових днів, тобто 5 годин 20 хвилин реального часу.</p><p>Вино дозріває будь-де: в інвентарі, скрині чи на полиці. Натисніть ПКМ по календарю з пляшкою в руці, щоб дізнатися її вік.</p></div></article></div>
<div class="list" id="wines"></div>
<p class="count">Датапак Crop &amp; Kettle 1.4, рецепти на 26 грудня 2026.</p>`,
  },
  {
    slug: "brovarnia",
    group: "Їжа й напої",
    title: "Броварня",
    heading: "Броварня: пиво, міцне й чаї",
    icon: 133,
    hint: "Пиво, міцне й чаї",
    html: `<p>Це окрема система зі звичайними казаном, варильною стійкою та бочкою. Якість залежить від точності: кількість, хвилини, деревина й вік мають збігатися з рецептом.</p>
<div class="row">
<article class="fig"><img src="/guide/img/brew_cook.png" alt="Казан із водою над багаттям"><div><h3>Варіння</h3><ol><li>Поставте повний казан води над багаттям, вогнем, лавою чи магматичним блоком.</li><li>Кидайте інгредієнти через ПКМ.</li><li>ПКМ годинником показує, скільки хвилин минуло.</li><li>Коли час вийшов, наберіть 3 пляшечки.</li></ol></div></article>
<article class="fig"><img src="/guide/img/brew_still.png" alt="Варильна стійка з пляшками"><div><h3>Перегонка</h3><p>Потрібна лише напоям, де вказано «перегнати». Поставте пляшки у варильну стійку, а згори покладіть світлокам'яний пил. Один прохід триває близько 40 секунд, якщо в рецепті не сказано інше.</p></div></article>
<article class="fig"><img src="/guide/img/brew_barrel.png" alt="Маленька бочка з восьми ялинових сходів із табличкою"><div><h3>Витримка в бочці</h3><p>Звичайна бочка рахується як дубова й тримає 6 напоїв, велика збірна бочка вміщує 27. Для іншої деревини складіть бочку з 8 сходів: 4 перевернуті внизу, 4 звичайні згори. На нижню частину почепіть табличку зі словом «Бочка». Один рік тут триває 20 хвилин.</p></div></article>
<article class="fig"><div><h3>Запечатування</h3><p>Хочете продавати напої, але не видавати рецепт? Запечатайте їх, і деталі рецепта зникнуть з опису. Станція для цього крафтиться з 4 дощок і 2 скляних пляшечок.</p></div></article></div>
<div class="note"><p><b>Це лише гра.</b> Справжній алкоголь шкодить здоров'ю й має обмеження 18+. Краще пийте чай або Кікі колу.</p></div>
<div class="tools" id="bf" role="group" aria-label="Тип напою"></div>
<div class="list" id="brews"></div>
<p class="count">Перебрали? Хліб і молоко протверезять.</p>
<p class="count">Плагін BreweryX, рецепти на 23 грудня 2026.</p>`,
  },
  {
    slug: "krafty",
    group: "Предмети",
    title: "Крафти",
    heading: "Кастомні крафти",
    icon: 248,
    hint: "Рецепти, яких немає у ванілі",
    html: `<p>Схеми взято прямо з файлів сервера. Там, де написано «без форми», предмети можна класти в будь-які клітинки.</p>
<div class="tools" id="cf" role="group" aria-label="Група крафтів"></div><div class="grid" id="crafts" style="grid-template-columns:repeat(auto-fill,minmax(262px,1fr))"></div>
<h3 class="sub">Каменеріз уміє більше</h3><p>На сервері стоїть OmniCut, тож у каменерізі можна:</p>
<ul><li>різати колоди одразу на дошки, сходи, плити, двері, паркани, люки, таблички та човни;</li><li>робити мідні сходи, плити, двері, люки, ґрати й ланцюги будь-якої окисненості;</li><li>повертати оброблений камінь і дерев'яні вироби назад у блоки, дошки чи палиці;</li><li>змінювати яскравість невидимого світла: покладіть блок світла й виберіть потрібний рівень.</li></ul>
<p><b>Стійка для інструментів:</b> три дошки у верхньому ряду верстака, під крайніми по палиці.</p>
<p>Дві однакові дерев'яні плити одна над одною у верстаку дають дошки. Дві плити поруч дають тарілку, тож не переплутайте.</p>`,
  },
  {
    slug: "elitry",
    group: "Предмети",
    title: "Елітри",
    heading: "Оздоблені елітри",
    icon: 298,
    hint: "Візерунки для крил",
    html: `<p>Елітри можна прикрасити в ковальському столі, як броню. Чари й міцність зберігаються, а шаблон витрачається.</p>
<div class="smith" id="smith"></div><div class="tools" id="mats" role="group" aria-label="Матеріал оздоблення"></div><div class="wing" id="wing"></div>
<p class="count">Енд поки закритий, тож нові елітри з'являться після його відкриття.</p>`,
  },
  {
    slug: "knyhy",
    group: "Предмети",
    title: "Бібліотекарі",
    heading: "Бібліотекарі за біомами",
    icon: 233,
    hint: "Які книги в якому біомі",
    html: `<p>Які зачаровані книги продає бібліотекар, залежить від типу жителя, а тип залежить від біому, де він з'явився. Його видно з одягу. Перевезений в інше місце житель типу не змінює.</p>
<div class="grid vils">
<div class="vil"><div class="top"><i class="face" style="background-position:-0px 0"></i><div><h3>Рівнини</h3><small>Село: рівнини, лука</small></div></div>
<p class="best"><i class="i" style="background-position:-416px -352px;background-size:640px"></i><span><b>Захист III</b> <small lang="en">Protection</small><br><small>Рівень 5, майстер</small></span></p>
<p class="m">Рівні 1–3, випадкова з трьох:</p><ul><li>Поштовх <small lang="en">Punch</small></li><li>Небесна кара <small lang="en">Smite</small></li><li>Загибель членистоногих <small lang="en">Bane of Arthropods</small></li></ul>
<p class="where"><small>Біоми</small>Рівнини, лука та <b>всі біоми, яких немає в інших картках:</b> ліси, вишневий гай, звичайний пляж і океан, грибні поля, печери</p></div>
<div class="vil"><div class="top"><i class="face" style="background-position:-64px 0"></i><div><h3>Пустеля</h3><small>Село: пустеля</small></div></div>
<p class="best"><i class="i" style="background-position:-416px -352px;background-size:640px"></i><span><b>Ефективність III</b> <small lang="en">Efficiency</small><br><small>Рівень 5, майстер</small></span></p>
<p class="m">Рівні 1–3, випадкова з трьох:</p><ul><li>Захист від вогню <small lang="en">Fire Protection</small></li><li>Шипи <small lang="en">Thorns</small></li><li>Нескінченність <small lang="en">Infinity</small></li></ul>
<p class="where"><small>Біоми</small>Пустеля, безплідні землі (також лісисті й вивітрені)</p></div>
<div class="vil"><div class="top"><i class="face" style="background-position:-128px 0"></i><div><h3>Савана</h3><small>Село: савана</small></div></div>
<p class="best"><i class="i" style="background-position:-416px -352px;background-size:640px"></i><span><b>Гострота III</b> <small lang="en">Sharpness</small><br><small>Рівень 5, майстер</small></span></p>
<p class="m">Рівні 1–3, випадкова з трьох:</p><ul><li>Відкидання <small lang="en">Knockback</small></li><li>Нищівне лезо <small lang="en">Sweeping Edge</small></li><li>Прокляття прив'язування <small lang="en">Curse of Binding</small></li></ul>
<p class="where"><small>Біоми</small>Савана, саванне плато, вітряна савана</p></div>
<div class="vil"><div class="top"><i class="face" style="background-position:-192px 0"></i><div><h3>Тайга</h3><small>Село: тайга</small></div></div>
<p class="best"><i class="i" style="background-position:-416px -352px;background-size:640px"></i><span><b>Удача II</b> <small lang="en">Fortune</small><br><small>Рівень 5, майстер</small></span></p>
<p class="m">Рівні 1–3, випадкова з трьох:</p><ul><li>Захист від вибухів <small lang="en">Blast Protection</small></li><li>Сила вогню <small lang="en">Fire Aspect</small></li><li>Полум'я <small lang="en">Flame</small></li></ul>
<p class="where"><small>Біоми</small>Тайга, одвічна соснова й смерекова тайга, вітряні пагорби (також гравійні), вітряний ліс</p></div>
<div class="vil"><div class="top"><i class="face" style="background-position:-256px 0"></i><div><h3>Сніги</h3><small>Село: засніжені рівнини</small></div></div>
<p class="best"><i class="i" style="background-position:-416px -352px;background-size:640px"></i><span><b>Шовковий дотик</b> <small lang="en">Silk Touch</small><br><small>Рівень 5, майстер</small></span></p>
<p class="m">Рівні 1–3, випадкова з трьох:</p><ul><li>Рідність води <small lang="en">Aqua Affinity</small></li><li>Грабунок <small lang="en">Looting</small></li><li>Льодохід <small lang="en">Frost Walker</small></li></ul>
<p class="where"><small>Біоми</small>Засніжені рівнини, тайга й пляж, льодяні шипи, замерзла річка, замерзлий океан (також глибокий), гай, засніжені схили, крижані та гострі вершини</p></div>
<div class="vil"><div class="top"><i class="face" style="background-position:-320px 0"></i><div><h3>Джунглі</h3><small>Сіл немає</small></div></div>
<p class="best"><i class="i" style="background-position:-416px -352px;background-size:640px"></i><span><b>Незламність II</b> <small lang="en">Unbreaking</small><br><small>Рівень 5, майстер</small></span></p>
<p class="m">Рівні 1–3, випадкова з трьох:</p><ul><li>Невагомість <small lang="en">Feather Falling</small></li><li>Захист від снарядів <small lang="en">Projectile Protection</small></li><li>Сила <small lang="en">Power</small></li></ul>
<p class="where"><small>Біоми</small>Джунглі, рідкі джунглі, бамбукові джунглі</p></div>
<div class="vil"><div class="top"><i class="face" style="background-position:-384px 0"></i><div><h3>Болото</h3><small>Сіл немає</small></div></div>
<p class="best"><i class="i" style="background-position:-416px -352px;background-size:640px"></i><span><b>Лагодження</b> <small lang="en">Mending</small><br><small>Рівень 5, майстер</small></span></p>
<p class="m">Рівні 1–3, випадкова з трьох:</p><ul><li>Глибинний бігун <small lang="en">Depth Strider</small></li><li>Дихання <small lang="en">Respiration</small></li><li>Прокляття зникнення <small lang="en">Curse of Vanishing</small></li></ul>
<p class="where"><small>Біоми</small>Болото, мангрове болото</p></div>
</div>
<h3 class="sub">Як отримати потрібного жителя</h3>
<ul><li><b>Знайти в селі.</b> Села є лише в рівнинах, луках, пустелі, савані, тайзі та засніжених рівнинах.</li>
<li><b>Розвести в потрібному біомі.</b> З імовірністю 50% дитина буде місцевого типу, інакше візьме тип одного з батьків. Тож на болоті перша дитина може вийти не болотною: розводьте далі.</li>
<li><b>Вилікувати зомбі-жителя.</b> Важливо, у якому біомі він з'явився, а не де ви його лікуєте. Якщо зомбі заразив звичайного жителя, той збереже свій тип.</li></ul>
<div class="note"><p><b>Печери мають власні біоми.</b> Гра дивиться на біом саме там, де стоїть житель. Якщо розводити під землею, наприклад у пишній печері під джунглями, місцевим типом буде рівнинний. Перевірте біом на екрані F3.</p>
<p><b>На рівнях 1–3</b> книга трапляється не завжди, бо гра вибирає дві угоди з трьох. На рівні 4 книг немає, а на рівні 5 головна книга є завжди.</p></div>
<p>Коли житель купує предмет за смарагди, угода витримує до 16 обмінів поспіль.</p>`,
  },
  {
    slug: "kvitky",
    group: "Сервер",
    title: "Квітки й магазин",
    heading: "Квітки й магазин",
    icon: 346,
    hint: "Як заробити й витратити",
    html: `<p>Квітки (✿) є валютою сервера. За них купують меблі, капелюхи, рюкзаки й кульки.</p>
<div class="row">
<article class="fig"><div><h3>Як заробити</h3><ul><li><b>Голосуйте за сервер:</b> 1 квітка за кожен голос на <a href="https://allmc.in.ua/mc-kvitkovyi-pp-ua" target="_blank" rel="noopener" style="color:var(--acc)">AllMC</a> і <a href="https://monicore.com.ua/server/34/%D0%BA%D0%B2%D1%96%D1%82%D0%BA%D0%BE%D0%B2%D0%B8%D0%B9" target="_blank" rel="noopener" style="color:var(--acc)">MoniCore</a>. Вкажіть там свій нік із гри. Посилання є і в <code>/vote</code>.</li><li><b>Грайте:</b> 1 квітка за кожні 60 хвилин активної гри, до 3 на день. Час в AFK не рахується.</li></ul></div></article>
<article class="fig"><div><h3>Як витратити</h3><ol><li>Відкрийте <a href="/shop/cosmetics" style="color:var(--acc)">магазин</a> або напишіть у грі <code>/kvshop</code>.</li><li>Увійдіть через Discord. Він має бути прив'язаний до вашого ніка на сервері.</li><li>Додайте речі в кошик і оформіть покупку.</li></ol></div></article>
<article class="fig"><div><h3>Де шукати покупку</h3><ul><li><b>Меблі</b> з'являться в інвентарі. Якщо вас немає в грі, отримаєте їх після входу.</li><li><b>Капелюхи, рюкзаки й кульки</b> вдягають через <code>/cosmetics</code>.</li></ul></div></article>
</div>
<dl class="cmd">
<div><dt><code>/kv</code></dt><dd>Скільки у вас квіток.</dd></div>
<div><dt><code>/kvshop</code></dt><dd>Підказка, як заробити квітки, і посилання на магазин.</dd></div>
<div><dt><code>/vote</code></dt><dd>Сайти, де можна проголосувати за сервер.</dd></div>
<div><dt><code>/cosmetics</code></dt><dd>Гардероб із вашими капелюхами, рюкзаками й кульками.</dd></div>
</dl>`,
  },
  {
    slug: "rozvahy",
    group: "Сервер",
    title: "Розваги й команди",
    heading: "Розваги й команди",
    icon: 261,
    hint: "Музика, картинки, гурти, жести",
    html: `<dl class="cmd">
<div><dt><code>/imageframe create назва посилання ширина висота</code></dt><dd>Лише для <b>Мецената</b>. Картинка з інтернету на картах для рамок. Візьміть порожні карти, по одній на кожну рамку: для 3×2 потрібно 6. Посилання має вести прямо на файл PNG, JPG або WEBP. Анімовані GIF недоступні. Додайте в кінці <code>combined</code>, щоб отримати всю картинку одним предметом: клацніть ним по лівій верхній рамці.</dd></div>
<div><dt><code>/imageframe list</code> <code>/imageframe get назва</code> <code>/imageframe delete назва</code></dt><dd>Список ваших картинок, ще одна копія (знову потрібні порожні карти) і видалення. Можна мати до 10 картинок, видалена звільняє місце.</dd></div>
<div><dt><code>/cd create remote "посилання" "назва"</code></dt><dd>Лише для <b>Мецената</b>. Записує на платівку в руці трек із YouTube або SoundCloud до 20 хвилин. Звучить на 64 блоки. Потрібен мод Simple Voice Chat.</dd></div>
<div><dt><code>/vn</code> <code>/vn to нік</code> <code>/vn reply</code></dt><dd>Голосове повідомлення в чат або особисто, до 60 секунд. Теж через Simple Voice Chat.</dd></div>
<div><dt><code>/sit</code> <code>/lay</code> <code>/crawl</code> <code>/spin</code> <code>/bellyflop</code></dt><dd>Сісти, лягти, повзти, крутитися або впасти на живіт. На сходи, плити й килими сідають через ПКМ порожньою рукою, на іншого гравця теж.</dd></div>
<div><dt><code>/size 0.5</code> … <code>/size 1.3</code></dt><dd>Змінює зріст персонажа. Раз на тиждень.</dd></div>
<div><dt><code>/band create</code> <code>/band invite нік</code> <code>/band menu</code></dt><dd>Гурт і музична гра на влучність: піаніно, гітара, бас, ударні, флейта, ксилофон і дзвіночки. Подвійний Shift, щоб вийти.</dd></div>
<div><dt><b>Мандрівний торговець</b></dt><dd>Продає мініблоки для декору: смарагд і блок міняє на 8 мініатюр. Щоразу до 6 випадкових пропозицій.</dd></div>
</dl>
<h3 class="sub">Меблі, декор і плюшеві іграшки</h3><p>На сервері понад 500 таких моделей. Рецептів крафту для них немає.</p>
<div class="gal" id="gal"></div>`,
  },
];

export const WIKI_GROUPS = [...new Set(WIKI_SECTIONS.map((s) => s.group))];
