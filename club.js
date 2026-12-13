'use strict';

const areas = {
  gym: { name: 'Тренажёрный зал', intro: 'Силовые и кардио', description: 'Познакомься с тренажёрами или попробуй круговую тренировку в небольшой группе.' },
  studio: { name: 'Йога и пилатес', intro: 'Гибкость и баланс', description: 'Спокойные занятия в светлой студии. Коврики, блоки и ремешки уже в зале.' },
  pool: { name: 'Бассейн', intro: 'Плавание и аквааэробика', description: 'Четыре дорожки по 25 метров и отдельная зона для групповых занятий в воде.' }
};

const classes = {
  intro: { name: 'Знакомство с залом', area: 'gym', level: 'Для начинающих', length: 45, coach: 'Марк Серов', price: 800, description: 'Тренер покажет, как настроить тренажёры, и поможет подобрать первые упражнения.' },
  circuit: { name: 'Круговая тренировка', area: 'gym', level: 'Средний уровень', length: 50, coach: 'Ирина Белова', price: 900, description: 'Чередуем упражнения с гантелями, на велотренажёре и с собственным весом.' },
  yoga: { name: 'Мягкая йога', area: 'studio', level: 'Любой уровень', length: 60, coach: 'Софья Левина', price: 850, description: 'Начнём с дыхательной практики, разомнём шею и плечи, затем перейдём к плавным связкам асан.' },
  pilates: { name: 'Пилатес', area: 'studio', level: 'Любой уровень', length: 55, coach: 'Вера Литвина', price: 950, description: 'Работаем на коврике в ровном ритме. Уделяем внимание балансу и мышцам корпуса.' },
  swim: { name: 'Техника плавания', area: 'pool', level: 'Для начинающих', length: 45, coach: 'Антон Орлов', price: 1000, description: 'На отдельной дорожке учимся дышать в воде, скользить и плавать кролем с тренером.' },
  aqua: { name: 'Аквааэробика', area: 'pool', level: 'Любой уровень', length: 50, coach: 'Анна Волкова', price: 900, description: 'Групповая тренировка под музыку на небольшой глубине. Плавать уметь необязательно.' }
};
const plans = {
  trial: { title: 'Пробный визит', price: 0, unit: 'Первое занятие', details: ['Одна тренировка на выбор', 'Знакомство с тренером', 'Без покупки абонемента'] },
  eight: { title: '8 занятий', price: 4600, unit: 'На 30 дней', details: ['8 тренировок в любом зале', 'Включая бассейн и студию', 'До 7 дней заморозки'] },
  unlimited: { title: 'Безлимит', price: 6200, unit: 'На 30 дней', details: ['Все направления клуба', 'Занятия каждый день', 'До 14 дней заморозки'] },
  single: { title: 'Разовое занятие', unit: 'Одно посещение' }
};
const address = 'Москва, Тихая аллея, 7';
const rooms = {studio: 'Студия, 2 этаж', gym:'Тренажёрный зал, 1 этаж', pool:'Бассейн, 1 этаж'};
const timeZone = 'Europe/Moscow';
const rightNow = () => Date.now();
const isoDay = (stamp = rightNow()) => new Date(stamp + 3*3600000).toISOString().slice(0,10);
const stampAt = (day, time = '12:00') => Date.parse(day+'T'+time+':00+03:00');
const days = Array.from({ length: 7 }, (_,i) => isoDay(rightNow() + i*86400000));
function dayText(day, weekday = true, short = false) {
  return new Date(stampAt(day)).toLocaleDateString('ru-RU', {
    timeZone, weekday: weekday ? 'short' : undefined, day: 'numeric', month: short ? 'short' : 'long'
  });
}
function dayLabel(day) {
  return (day===days[0]?'Сегодня, ':day===days[1]?'Завтра, ':'')+dayText(day,day!==days[0] && day!==days[1]);
}
const order = ['yoga','swim','intro','pilates','aqua','circuit','yoga','swim','intro','pilates','aqua','circuit'];
const times = ['07:30','08:45','10:00','11:30','13:00','14:30','16:00','17:00','18:00','19:00','20:00','21:00'];
function sessions(day) {
  const offset = new Date(stampAt(day)).getUTCDay();
  return times.map((time,i) => {
    const id=order[(i+offset)%order.length];
    return { day,time,id,...classes[id] };
  });
}
function upcoming(day,area='all',id='all') {
  return sessions(day).filter(s=> stampAt(day,s.time)>rightNow() && (area==='all'||area===s.area) && (id==='all'||id===s.id));
}
function nextSessions(area='all',id='all') {
  return days.flatMap(d=>upcoming(d,area,id));
}
function getSession(day,time,id) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(stampAt(day))) return;
  return sessions(day).find(s=>s.id===id && s.time===time);
}
function stored() {
  try {
    const entry = JSON.parse(localStorage.getItem('temp.visit'));
    if(entry && getSession(entry.day,entry.time,entry.id) && Object.hasOwn(plans,entry.plan) && typeof entry.name==='string') return entry;
  } catch {}
  return null;
}
function money(n) {
  return n.toLocaleString('ru-RU')+' ₽';
}
const cost = (s,p) => plans[p].price ?? s.price;
