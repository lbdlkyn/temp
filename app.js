'use strict';

const $ = (selector, root=document) => root.querySelector(selector);
const page = document.body.dataset.page;
const main = $('#main');
const params = new URLSearchParams(location.search);
const validKey = (object, key, fallback) => Object.hasOwn(object,key) ? key : fallback;
const areaKey = validKey(areas, params.get('area'), 'all');
const classKey = validKey(classes, params.get('id'), 'all');
const plan = validKey(plans, params.get('plan'), 'trial');
const editing = params.has('edit') && Boolean(stored());
const editFlag = editing ? '1' : null;
const safe = str => String(str).replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
function url(name, input={}) {
  const values = new URLSearchParams(Object.entries(input).filter(([,v])=>v && v!=='all'));
  return name+'.html'+(values.size?'?'+values.toString():'');
}
function bookingLink(s, selected=plan) {
  return url('booking',{id:s.id, day:s.day, time:s.time, plan:selected, edit:editFlag});
}
const link = (href,label,style='',arrow='arrow') => `<a href="${href}" class="btn ${style}">${label}${arrow?icon(arrow):''}</a>`;
const head = (title,copy='') => `<div class="pagehead"><h1>${title}</h1>${copy?`<p>${copy}</p>`:''}</div>`;
const areaIcon = key=>`<span class="area-icon ${key}">${icon(key)}</span>`;

const menu = $('#hamburger');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded',open);
  menu.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
  $('#nav').classList.toggle('open',open);
}
menu.onclick=()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true');
document.addEventListener('keydown',e=>{
  if(menu.getAttribute('aria-expanded')==='true' && e.key==='Escape'){toggleMenu(false);menu.focus()}
});
document.addEventListener('click',e=>{ if(!e.target.closest('#hamburger, #nav')) toggleMenu(false) });
document.addEventListener('focusin',e=>{ if(!e.target.closest('#hamburger, #nav')) toggleMenu(false) });
menu.addEventListener('click',()=>{ if(menu.getAttribute('aria-expanded')==='true') $('#nav a').focus() });
const theme=$('#theme');
function setTheme(dark) {
  document.documentElement.dataset.theme = dark?'dark':'light';
  theme.title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
  theme.setAttribute('aria-label',theme.title);
}
setTheme(document.documentElement.dataset.theme==='dark');
theme.onclick=()=>{
  document.documentElement.classList.add('changing');
  setTheme(document.documentElement.dataset.theme!=='dark');
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.remove('changing')));
  try {localStorage.setItem('temp.theme',document.documentElement.dataset.theme)} catch {}
};
function markVisit() {
  $('.account').classList.toggle('has-visit',!!stored());
}
markVisit();
window.addEventListener('pageshow',e=>{
  markVisit();
  if (e.persisted && ['pass','schedule','booking','index'].includes(page)) location.reload();
});

function row(s,chosen=plan) {
  return `<a class="session" href="${bookingLink(s,chosen)}">
    <span class="when"><strong>${s.time}</strong><small>${s.length} мин</small></span>
    <span class="what">${areaIcon(s.area)}<span><strong>${s.name}</strong><small>${areas[s.area].name}</small></span></span>
    <span class="who">${s.coach}<small>${s.level}</small></span>
    <span class="price">${chosen==='trial'?'Бесплатно':chosen==='single'?money(s.price):'По абонементу'}</span>
    <span class="round">${icon('ne')}</span>
  </a>`;
}
function hero(){
  return `<section class="hero">
    <div class="lanes" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
    <div class="lead">
      <a class="location" href="club.html">${icon('pin')} Москва, м. Динамо</a>
      <h1>Фитнес<br>в своём <em>темпе</em></h1>
      <p>Зал, йога и бассейн в одном клубе.<br>Первая тренировка бесплатно.</p>
      <div class="actions">${link('schedule.html?plan=trial','Пробная тренировка')}${link('schedule.html',icon('calendar')+'Расписание','white',null)}</div>
    </div>
    <div class="hero-visual">
      <img class="runner" src="assets/duck.webp" alt="Утёнок в синей спортивной форме бежит вприпрыжку" width="1518" height="1036" fetchpriority="high">
    </div>
  </section>`;
}
function areaTiles(){
  return Object.entries(areas).map(([k,a])=>`
    <a class="tile ${k}" href="directions.html#${k}">
      <span class="tile-head">
        <span class="area-icon"><img class="gear" src="assets/${k}.webp" width="56" height="56" alt=""></span>
        <span class="round">${icon('ne')}</span>
      </span>
      <span class="tile-copy"><strong>${a.name}</strong><span>${a.intro}</span></span>
    </a>`).join('');
}
function home(){
  const initialDay = nextSessions()[0].day;
  const start = days.indexOf(initialDay);
  const shortly = days.slice(start,start+3);
  main.innerHTML=hero()+`
    <section class="tiles" aria-label="Направления">${areaTiles()}</section>
    <section class="soon">
      <div class="section-top"><h2>Ближайшие занятия</h2><a href="schedule.html" class="text-link">Всё расписание ${icon('arrow')}</a></div>
      <div class="date-tabs" role="group" aria-label="День занятия">
        ${shortly.map((d,i)=>`<button data-day="${d}" aria-pressed="${!i}">${d===days[0]?'Сегодня':d===days[1]?'Завтра':dayText(d,false)}</button>`).join('')}
      </div>
      <div id="near" class="rows" aria-live="polite"></div>
    </section>
    <section class="closing"><div><h2>Хочется заниматься чаще?</h2><p>Выбери 8 занятий или безлимит на месяц.</p></div>${link('plans.html','Сравнить абонементы','dark')}</section>`;
  function display(d){
    $('#near').innerHTML=upcoming(d).slice(0,3).map(s=>row(s)).join('') || '<p>На сегодня занятия закончились. Выбери другой день.</p>';
    document.querySelectorAll('.date-tabs button').forEach(b=>b.setAttribute('aria-pressed',String(d===b.dataset.day)));
  }
  $('.date-tabs').onclick=e=>{if(e.target.dataset.day)display(e.target.dataset.day)};
  display(initialDay);
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const stage=$('.hero');
  let scheduled=false;
  function paint() {
    scheduled=false;
    const distance = Math.min(1,Math.max(0,window.scrollY/stage.offsetHeight));
    stage.style.setProperty('--shift',motion.matches?0:distance.toFixed(3));
  }
  window.addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(paint)}},{passive:true});
  motion.addEventListener('change',paint);
  paint();
}
function directions(){
  main.innerHTML=head('Направления','Шесть тренировок в трёх зонах клуба. Первое занятие в любом направлении бесплатно.')+
  `<div class="chips jumps">${Object.entries(areas).map(([k,a])=>`<a href="#${k}">${icon(k)}${a.name}</a>`).join('')}</div>`+
  Object.entries(areas).map(([key,area])=>`<section id="${key}" class="direction ${key}">
    <div class="overview">${areaIcon(key)}<h2>${area.name}</h2><p>${area.description}</p>
    <a class="text-link" href="${url('schedule',{area:key})}">Всё расписание ${icon('arrow')}</a></div>
    <div class="class-pair">${Object.entries(classes).filter(([,c])=>c.area===key).map(([id,c])=>{
      const s=nextSessions(key,id)[0];
      return `<article><h3>${c.name}</h3>
        <span class="meta">${c.level} · ${c.length} мин</span><p>${c.description}</p>
        <span class="small">Разовое занятие · ${money(c.price)}</span>
        <a class="text-link" href="${url('schedule',{area:key,id})}">Выбрать время ${icon('arrow')}</a>
        <small>Ближайшее — ${dayText(s.day,false)}, ${s.time}</small>
      </article>`;
    }).join('')}</div>
  </section>`).join('');
  if (Object.hasOwn(areas,location.hash.slice(1))) requestAnimationFrame(()=>$(location.hash).scrollIntoView({behavior:'instant'}));
}
function memberships(){
  main.innerHTML=head('Абонементы','Можно начать с пробного визита. Все абонементы действуют с первого занятия.')+
    `<div class="plans">${['trial','eight','unlimited'].map((key,i)=>{
      const p=plans[key];
      return `<article class="plan ${['pool','studio','gym'][i]}"><h2>${p.title}</h2><p>${p.unit}</p>
      <strong>${money(p.price)}</strong>
      <ul>${p.details.map(line=>`<li>${icon('check')}${line}</li>`).join('')}</ul>
      ${link(url('schedule',{plan:key}),'Выбрать занятие','dark')}</article>`;
    }).join('')}</div>
    <div class="closing"><div><h2>Разовое занятие</h2><p>От 800 до 1 000 ₽ в зависимости от тренировки.</p></div>${link('schedule.html?plan=single','Посмотреть цены')}</div>`;
}
function club(){
  const faq=[
    ['Что взять на первую тренировку?', 'Для зала и студии подойдут спортивная форма, чистая обувь и бутылка воды. Для бассейна возьми купальный костюм, шапочку, очки и нескользящие тапочки. Полотенце выдадим в клубе.'],
    ['Можно прийти без опыта?', 'Да. Для старта подойдут «Знакомство с залом», «Мягкая йога» или «Техника плавания». Приходи за 15 минут до начала, чтобы переодеться и познакомиться с тренером.'],
    ['Как устроена запись?', '«Темп» — вымышленный клуб. На сайте можно выбрать занятие и сохранить демонстрационную запись в браузере. Мы не принимаем оплату и не бронируем реальные места.'],
    ['Как изменить или отменить занятие?', 'Открой «Моя запись» в этом же браузере. Нажми «Изменить» для выбора нового времени или «Отменить запись», чтобы удалить её.']
  ];
  main.innerHTML=head('О клубе','«Темп» — фитнес-клуб в Москве. Здесь можно освоиться в тренажёрном зале, попробовать йогу или начать плавать с тренером.')+
    `<div class="facts"><div class="pool">${icon('pin')}<h2>${address}</h2><p>5 минут пешком от метро «Динамо»</p></div>
    <div class="studio">${icon('clock')}<h2>С 7:00 до 23:00</h2><p>Каждый день, включая выходные</p></div></div>
    <section class="faq"><h2>Перед первым визитом</h2>
      ${faq.map(([q,a])=>`<details><summary>${q}${icon('plus')}</summary><p>${a}</p></details>`).join('')}
    </section>
    <div class="closing"><h2>Первое занятие бесплатно</h2>${link('schedule.html?plan=trial','Выбрать тренировку')}</div>`;
}
function schedule(){
  let id = classKey;
  let area = id==='all' ? areaKey : classes[id].area;
  let chosen = plan;
  let day = days.includes(params.get('day')) ? params.get('day') : nextSessions(area,id)[0].day;
  const slots = days.map((d,i)=>{
    const date=new Date(stampAt(d));
    const week=date.toLocaleDateString('ru-RU',{weekday:'short',timeZone});
    return `<button data-day="${d}" aria-label="${dayLabel(d)}"><span class="wide">${i===0?'Сегодня':i===1?'Завтра':week}</span><span class="narrow">${week}</span><b><span class="wide">${dayText(d,false,true).replace('.','')}</span><span class="narrow">${date.getUTCDate()}</span></b></button>`;
  }).join('');
  main.innerHTML=head('Расписание','Занятия на ближайшие 7 дней. Время московское.')+`
    <div class="schedule-head">
      <div class="chips filters" role="group" aria-label="Направление">
        ${[['all',{name:'Все'}],...Object.entries(areas)].map(([k,a])=>`<button data-area="${k}">${a.name}</button>`).join('')}
      </div>
      <label class="price-select"><span>Тариф</span><select id="tariff">${Object.entries(plans).map(([k,p])=>`<option value="${k}" ${k===plan?'selected':''}>${p.title}</option>`).join('')}</select></label>
    </div>
    <div class="days" role="group" aria-label="Дата тренировки">${slots}</div>
    <div class="section-top timetable"><h2 id="date-label"></h2><button id="clear" class="chip" hidden></button></div>
    <div id="list" aria-live="polite"></div>`;
  function update(){
    document.querySelectorAll('.filters button').forEach(b=>b.setAttribute('aria-pressed',String(area===b.dataset.area)));
    document.querySelectorAll('.days button').forEach(b=>b.setAttribute('aria-pressed',String(day===b.dataset.day)));
    const dates=upcoming(day,area,id);
    $('#date-label').textContent=dayLabel(day);
    $('#clear').hidden=id==='all';
    if(id!=='all') {
      $('#clear').innerHTML=classes[id].name+icon('close');
      $('#clear').setAttribute('aria-label','Сбросить фильтр «'+classes[id].name+'»');
    }
    const next=nextSessions(area,id).find(s=>s.day!==day);
    $('#list').innerHTML = dates.length?`<div class="rows">${dates.map(s=>row(s,chosen)).join('')}</div>`:
      `<div class="empty"><h3>На этот день свободных занятий нет</h3><button data-day="${next.day}" class="btn">Посмотреть ${dayText(next.day,false)}${icon('arrow')}</button></div>`;
    if(location.protocol!=='file:') history.replaceState(null,'',url('schedule',{area,id,plan:chosen,day,edit:editFlag}));
  }
  main.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button) return;
    if(button.dataset.area) { area=button.dataset.area;id='all' }
    else if(button.dataset.day) {day=button.dataset.day;}
    else if(button.id==='clear') {id='all';area='all';$('.filters button').focus()}
    else return;
    update();
    if(!button.isConnected) $('[data-day="'+day+'"]').focus();
  });
  $('#tariff').onchange=e=>{chosen=e.target.value;update()};
  update();
}
function detail(s,p,visitor=''){
  return `<article class="detail ${s.area}">
    ${areaIcon(s.area)}
    <h2>${s.name}</h2><p>${s.level}</p>
    <dl>
      ${visitor?`<div><dt>Имя</dt><dd>${safe(visitor)}</dd></div>`:''}
      <div><dt>Дата</dt><dd>${dayText(s.day)}</dd></div>
      <div><dt>Время</dt><dd>${s.time} МСК · ${s.length} мин</dd></div>
      <div><dt>Тренер</dt><dd>${s.coach}</dd></div>
      <div><dt>Место</dt><dd>${rooms[s.area]}</dd></div>
      <div><dt>Адрес</dt><dd>${address}</dd></div>
      <div><dt>Тариф</dt><dd id="rate">${plans[p].title}</dd></div>
      <div class="total"><dt>Стоимость</dt><dd id="total">${money(cost(s,p))}</dd></div>
    </dl></article>`;
}
const notice = text=>`<div class="notice">${icon('info')}<p>${text}</p></div>`;
function empty(title,description){
  main.innerHTML=`<section class="empty">${icon('calendar')}<h1>${title}</h1><p>${description}</p>${link('schedule.html','Выбрать занятие')}</section>`;
}
function booking(){
  const s=getSession(params.get('day'),params.get('time'),classKey);
  if (!s || !days.includes(s.day) || stampAt(s.day,s.time)<=rightNow()) return empty('Выбери другое время','Это занятие уже прошло или недоступно для записи.');
  const previous=stored();
  const back=p=>url('schedule',{day:s.day,area:s.area,plan:p,edit:editFlag});
  main.innerHTML=`<a href="${back(plan)}" class="text-link" id="return">${icon('back')} Изменить занятие или время</a>`+
    head(editing?'Изменить запись':'Запись на тренировку')+
    `<div class="booking-layout">
      ${detail(s,plan)}
      <form class="booking-form" novalidate>
        <label for="visitor">Твоё имя</label>
        <input id="visitor" name="visitor" type="text" required maxlength="45" autocomplete="given-name" placeholder="Например, Саша" value="${editing?safe(previous.name):''}" aria-describedby="name-error">
        <p id="name-error" class="error" role="alert"></p>
        <label for="rate-select">Тариф</label>
        <select id="rate-select">${Object.entries(plans).map(([k,p])=>`<option value="${k}" ${k===plan?'selected':''}>${p.title} · ${money(cost(s,k))}</option>`).join('')}</select>
        <p class="hint" id="terms"></p>
        ${notice('Демозапись сохранится только в этом браузере. Место в клубе не бронируется, оплата не нужна.'+(previous&&!editing?' Новая запись заменит предыдущую.':''))}
        <p class="error" role="alert" id="form-error"></p>
        <button class="btn" type="submit">${editing?'Сохранить изменения':'Подтвердить запись'} ${icon('check')}</button>
      </form>
    </div>`;
  const field=$('#visitor'), select=$('#rate-select');
  function choose(){
    const p=select.value;
    $('#rate').textContent=plans[p].title;
    $('#total').textContent=money(cost(s,p));
    $('#terms').textContent=({trial:'Первое занятие в клубе бесплатно.',single:'Цена за одно занятие без абонемента.',eight:'Стоимость за 8 занятий в течение 30 дней.',unlimited:'Стоимость за 30 дней без ограничений.'})[p];
    $('#return').href=back(p);
  }
  select.onchange=choose;
  choose();
  field.oninput=()=>{field.removeAttribute('aria-invalid');$('#name-error').textContent=''};
  $('.booking-form').onsubmit=e=>{
    e.preventDefault();
    const name=field.value.trim().replace(/\s+/g,' ');
    if(!/^\p{L}[\p{L}\p{M}'’ -]*$/u.test(name) || !/\p{L}$/u.test(name)) {
      $('#name-error').textContent=name?'Введи имя буквами, например Саша.':'Введи имя, чтобы сохранить запись.';
      field.setAttribute('aria-invalid','true');field.focus();return;
    }
    if(stampAt(s.day,s.time)<=rightNow()) {
      $('#form-error').textContent='Тренировка уже началась. Вернись в расписание и выбери другое время.';return;
    }
    try {
      localStorage.setItem('temp.visit',JSON.stringify({name,id:s.id,time:s.time,day:s.day,plan:select.value}));
      location.assign('pass.html#saved');
    }catch{
      $('#form-error').textContent='Браузер блокирует сохранение. Разреши хранение данных для этого сайта и попробуй снова.';
    }
  };
}
function pass(){
  const data=stored();
  if(!data) return empty('Пока нет записей','Выбери пробную тренировку, и здесь появятся её дата, время и адрес.');
  const s=getSession(data.day,data.time,data.id);
  const expired=stampAt(s.day,s.time)<=rightNow();
  const saved=location.hash==='#saved';
  const editHref=expired?url('schedule',{area:s.area,plan:data.plan,edit:1}):url('booking',{day:s.day,id:s.id,time:s.time,plan:data.plan,edit:1});
  main.innerHTML=head(saved?'Запись сохранена':'Моя запись')+
    `<div class="booking-layout">${detail(s,data.plan,data.name)}
      <div class="pass-actions">
        <h2>${expired?'Занятие уже началось':'Что взять с собой'}</h2>
        <p>${expired?'Можно выбрать новую тренировку.':s.area==='pool'?'Купальный костюм, шапочку, очки и тапочки. Полотенце выдадим в клубе.':'Удобную спортивную форму, сменную обувь и бутылку воды. Полотенце выдадим в клубе.'}</p>
        ${notice('Это демозапись. Она видна только в этом браузере. Реальное место в клубе не забронировано.')}
        <div class="actions">${link(editHref,icon('edit')+(expired?'Выбрать время':'Изменить'),'',null)}
        <button class="btn muted" id="cancel">${expired?'Удалить':'Отменить запись'}</button></div>
      </div>
    </div>
    <dialog aria-labelledby="confirm-title">
      <h2 id="confirm-title">Удалить запись?</h2>
      <p>${s.name} · ${dayText(s.day,false)}, ${s.time}</p>
      <div class="actions"><button class="btn muted" id="keep" autofocus>Оставить</button><button class="btn" id="remove">Да, удалить</button></div>
    </dialog>`;
  if(saved && location.protocol!=='file:')history.replaceState(null,'','pass.html');
  $('#cancel').onclick=()=>$('dialog').showModal();
  $('#keep').onclick=()=>$('dialog').close();
  $('#remove').onclick=()=>{
    localStorage.removeItem('temp.visit');
    $('dialog').close();
    markVisit();pass();main.focus();
  };
}
({ index:home, directions, schedule, plans:memberships, club, booking, pass })[page]();
