// Create the fixed HUD and weather/time controls without coupling them to
// the Three.js scene or its animation loop.
export function createInterface({ formatClock, onTimeChange, onCycleToggle }) {
  // Minimal unobtrusive labels and interaction hint.
const hud=document.createElement('div');hud.className='hud';hud.innerHTML='<div class="eyebrow"><span></span> ROMA · ITALIA</div><h1>The<br><em>Colosseum</em></h1><p>FLAVIAN AMPHITHEATRE · c. 80 AD</p><div class="rule"></div><div class="hint">DRAG TO EXPLORE <b>·</b> SCROLL TO APPROACH</div><div class="credit">AN IMMERSIVE RECONSTRUCTION</div>';
document.querySelector('#app').appendChild(hud);
const weatherBadge=document.createElement('section');weatherBadge.className='weather';weatherBadge.setAttribute('aria-label','Rome weather and time of day');
weatherBadge.innerHTML='<div class="weather-top"><span class="weather-mark"></span><div class="weather-copy"><strong>ROME · WEATHER</strong><small>CLEAR · HIGH CLOUDS</small></div><time class="clock-time">11:00</time></div><div class="weather-controls"><input class="time-dial" type="range" min="0" max="1439" step="1" value="660" aria-label="Time of day"><button class="cycle-toggle" type="button">PAUSE</button></div><div class="time-labels"><span>00:00</span><span>12:00</span><span>24:00</span></div>';
document.querySelector('#app').appendChild(weatherBadge);
const weatherStatus=weatherBadge.querySelector('small');
const timeDial=weatherBadge.querySelector('.time-dial'),clockReadout=weatherBadge.querySelector('.clock-time'),cycleToggle=weatherBadge.querySelector('.cycle-toggle');
let dayMinute=660,cyclePlaying=true,lastFrameTime=0;
timeDial.addEventListener('input',()=>{dayMinute=Number(timeDial.value);cyclePlaying=false;cycleToggle.textContent='PLAY';clockReadout.textContent=formatClock(dayMinute);});
cycleToggle.addEventListener('click',()=>{cyclePlaying=!cyclePlaying;cycleToggle.textContent=cyclePlaying?'PAUSE':'PLAY';});

  return { weatherStatus, timeDial, clockReadout, cycleToggle };
}
