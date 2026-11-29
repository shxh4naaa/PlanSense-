let tourItems = [], tourStop = 0;
function openDemo(home = 1) {
  tourItems = template(home);
  tourStop = 0;
  $('tourHome').value = home;
  show('demo');
  drawTour();
}
function tourMove(delta) {
  tourStop = Math.max(0, Math.min(2, tourStop + delta));
  drawTour();
}
function copyTour() {
  start($('tourHome').selectedOptions[0].text + ' — copy', tourItems);
}
function drawTour() {
  const spaces = tourItems.filter(a => rooms.includes(a.type));
  const living = spaces.find(a => a.type === 'Living');
  const windows = tourItems.filter(a => a.type === 'Window');
  const stops = [
    ['Follow the corridor', 'The highlighted corridor connects the living area to the private rooms. Trace its edges to see which spaces share a wall.', a => a.type === 'Corridor'],
    ['Find the daylight', 'The gold marks show the ' + windows.length + ' windows. Look for rooms with an opening on an outside edge and compare them with the bathroom.', a => a.type === 'Window'],
    ['Measure the living room', 'The highlighted living room measures ' + living.w/scale + ' m by ' + living.h/scale + ' m. Multiply those lengths to get ' + living.w*living.h/scale**2 + ' m². Open a copy to try a different size.', a => a === living]
  ];
  const [title, description, highlight] = stops[tourStop];
  $('tourStep').textContent = 'STOP ' + (tourStop+1) + ' OF ' + stops.length;
  $('tourTitle').textContent = title;
  $('tourText').textContent = description;
  $('tourBack').disabled = tourStop === 0;
  $('tourNext').hidden = tourStop === stops.length-1;
  $('tourPlan').setAttribute('viewBox', [55, 55, Math.max(...spaces.map(a => a.x+a.w))-30, 410].join(' '));
  $('tourPlan').innerHTML = [...spaces,...windows].map(a => {
    const isWindow = a.type === 'Window', active = highlight(a);
    const fill = active ? (isWindow ? 'sun' : 'accent') : (isWindow ? 'outline' : 'room');
    return `<rect x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" fill="var(--${fill})" stroke="var(--outline)"/>
      ${isWindow ? '' : `<text x="${a.x+a.w/2}" y="${a.y+a.h/2}" text-anchor="middle" dominant-baseline="central" fill="var(--${active?'on-accent':'ink'})" font-size="13">${a.type}</text>`}`;
  }).join('');
}

let activeChallenge = null;
const floorArea = room => room.w * room.h / scale ** 2;
const lessons = [
  {name:'Daylight explorer', goal:'Add a window along the bedroom wall.',
   setup:()=>[item('Bedroom',150,120,180,160)],
   done:p=>p.some(r=>r.type==='Bedroom' && p.some(w=>w.type==='Window' && near(r,w)))},
  {name:'Accessible home', goal:'Widen the corridor until its shorter side measures at least 1.2 m.',
   setup:()=>[item('Living',100,100),item('Corridor',100,260,200,32)],
   done:p=>p.some(r=>r.type==='Corridor' && Math.min(r.w,r.h)>=1.2*scale)},
  {name:'Space planner', goal:'Resize the bedroom to give it at least 9.5 m² of floor area.',
   setup:()=>[item('Bedroom',140,120,120,100)],
   done:p=>p.some(r=>r.type==='Bedroom' && floorArea(r)>=9.5)},
  {name:'Study for one', goal:'Add a table and drag it completely inside the study.',
   setup:()=>[item('Study',320,180)],
   done:p=>p.some(r=>r.type==='Study' && p.some(t=>t.type==='Table' && t.x>=r.x && t.y>=r.y && t.x+t.w<=r.x+r.w && t.y+t.h<=r.y+r.h))},
  {name:'Door dimensions', goal:'Resize the existing door so its longer side measures 0.90 m and its shorter side stays at 0.20 m.',
   setup:()=>[item('Living',120,100),item('Door',200,100,24,8)],
   done:p=>p.some(r=>r.type==='Door' && Math.max(r.w,r.h)===36 && Math.min(r.w,r.h)===8)},
  {name:'Compact kitchen', goal:'Keep the kitchen between 8 and 9 m², with each side at least 2.5 m long.',
   setup:()=>[item('Kitchen',150,150,180,160)],
   done:p=>p.some(r=>r.type==='Kitchen' && floorArea(r)>=8 && floorArea(r)<=9 && Math.min(r.w,r.h)>=100)},
  {name:'Opposite openings', goal:'Place a horizontal window on both the top and bottom edges of the living room.',
   setup:()=>[item('Living',200,140,240,180),item('Window',250,140)],
   done:p=>p.some(r=>r.type==='Living' && [r.y,r.y+r.h].every(y=>p.some(w=>w.type==='Window' && w.w>w.h && w.x>=r.x && w.x+w.w<=r.x+r.w && Math.abs(w.y+w.h/2-y)<=8)))},
  {name:'Square footprint', goal:'Use the sliders to make a square study with exactly 16 m² of floor area.',
   setup:()=>[item('Study',200,150,120,180)],
   done:p=>p.some(r=>r.type==='Study' && r.w===160 && r.h===160)}
];
function updateChallenge() {
  $('brief').hidden = !activeChallenge;
  if (!activeChallenge) return;
  $('briefName').textContent = activeChallenge.name;
  $('briefGoal').textContent = activeChallenge.goal;
  const status = activeChallenge.done(plan) ? 'Goal met ✓' : 'In progress';
  if ($('briefStatus').textContent !== status) $('briefStatus').textContent = status;
}
for (const lesson of lessons) {
  const card = document.createElement('article');
  card.className = 'panel';
  card.innerHTML = `<h2>${lesson.name}</h2><p>${lesson.goal}</p><button>Start challenge</button>`;
  card.querySelector('button').onclick = () => start(lesson.name, lesson.setup(), null, lesson);
  $('challenges').append(card);
}
