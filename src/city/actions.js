const dock = document.querySelector('#mode');
const paths = {
  sky:'M8 8L16 16M16 8L8 16M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M3 6a3 3 0 1 0 6 0a3 3 0 1 0-6 0M15 6a3 3 0 1 0 6 0a3 3 0 1 0-6 0M3 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0M15 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  walk:'M12 4a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6 12L9 8L13 8L16 12L20 13M13 8L11 14L16 17L17 22M11 14L9 19L5 22',
  bike:'M1 16a4 4 0 1 0 8 0a4 4 0 1 0-8 0M15 16a4 4 0 1 0 8 0a4 4 0 1 0-8 0M5 16L9 9H16L12 16H5M12 16L8 6H6M19 16L15 5H18',
  river:'M3 16H21L18 20H6ZM12 2V14H5ZM15 7V14H20ZM3 22H21'
};
for (const b of dock.children) {
  const mode=b.dataset.mode;
  b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[mode]}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${mode==='sky'?'Drone':mode}</span>`;
  const sync=()=>b.setAttribute('aria-pressed',b.classList.contains('on'));
  new MutationObserver(sync).observe(b,{attributes:true,attributeFilter:['class']});
  sync();
}

const byId = id => document.getElementById(id);
const lights = byId('light');
const gameMode = byId('game-mode');
let gameAudio;
async function playButton(enabled = null) {
  if (!window.AudioContext) return;
  try {
    gameAudio ??= new AudioContext();
    if (gameAudio.state === 'suspended') await gameAudio.resume();
    const start = gameAudio.currentTime + 0.01;
    if (enabled === null) {
      // Short pitched tap, with a quick decay so repeated clicks stay distinct.
      const tone = gameAudio.createOscillator(), gain = gameAudio.createGain();
      tone.frequency.setValueAtTime(1050, start);
      tone.frequency.exponentialRampToValueAtTime(390, start + 0.045);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.075, start + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.084);
      tone.connect(gain).connect(gameAudio.destination);
      tone.start(start);
      tone.stop(start + 0.09);
      tone.onended = () => { tone.disconnect(); gain.disconnect(); };
      return;
    }
    const notes = enabled ? [587.33, 880] : [739.99, 493.88];
    notes.forEach((hz, i) => {
      const tone = gameAudio.createOscillator(), gain = gameAudio.createGain();
      const t = start + i * 0.069;
      tone.frequency.value = hz;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.055, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      tone.connect(gain).connect(gameAudio.destination);
      tone.start(t);
      tone.stop(t + 0.17);
      tone.onended = () => { tone.disconnect(); gain.disconnect(); };
    });
  } catch { /* The switch still works if audio is blocked. */ }
}
document.addEventListener('click', event => {
  const button = event.target.closest('#mode button, #bar button, #light button, #next, #view-back, #corner-tools button, #ride button');
  if (button && !button.disabled && event.isTrusted) playButton();
}, true);
gameMode.onclick = () => {
  const enabled = document.body.classList.toggle('game-on');
  playButton(enabled);
  gameMode.setAttribute('aria-checked', String(enabled));
  gameMode.querySelector('b').textContent = enabled ? 'On' : 'Off';
};
lights.classList.add('glass');
const icons = [
  'M9 5a4 4 0 1 0 0 8a4 4 0 1 0 0-8M9 1v2M9 15v2M1 9h2M15 9h2M3 3l1.5 1.5M13.5 13.5L15 15M3 15l1.5-1.5M13.5 4.5L15 3',
  'M1 12h16M4 15h10M5 12a4 4 0 1 1 8 0M9 3v2M3 6l1.5 1.5M15 6l-1.5 1.5',
  'M8 2a7 7 0 1 0 8 9A7 7 0 0 1 8 2Z'
];
[...lights.children].forEach((button,i)=>{
  const text=['Day','Evening','Night'][i];
  button.title=text+' (Z)';
  button.innerHTML=`<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="${icons[i]}" stroke="currentColor" fill="none" stroke-width="1.35" stroke-linecap="round"/></svg>${text}`;
});
const tools=document.createElement('div');
tools.id='corner-tools';
tools.innerHTML='<button class="glass" aria-label="Help" title="Controls" popovertarget="city-help">?</button>';
document.body.append(tools);
tools.append(byId('words'));
byId('words').classList.add('glass');
const help=document.createElement('div');
help.id='city-help';
help.popover='auto';
help.innerHTML=`<strong>Explore Ba Son</strong>
<p><b>Game</b> puts you on the ground as a tourist: Walk goes on foot, Bike rides a motorbike, anywhere on land and over the bridge. Bike works with Game off too. Turn Game off, or press Esc, to return to sightseeing. The numbered shortcuts select views in either mode.</p><p>Drag to look around. Scroll to zoom.</p>
<p><b>Walk</b> · W A S D to move, Shift to hurry. Drag or use ← → to swing the camera. B gets on the motorbike.</p>
<p><b>Bike</b> · W to go, S to brake, A and D to steer, Shift for speed. B gets off; the bike stays parked.</p>
<p><b>Z</b> changes the light. The eye button hides or restores controls while keeping the scene caption.</p>`;
document.body.append(help);
const compass=document.createElement('div');
compass.id='heading';
compass.className='glass';
compass.setAttribute('role','img');
const tape=document.createElement('div');
compass.append(tape);
for(let i=-9;i<=9;i++){
  const label=document.createElement('span');
  label.textContent=['N','NE','E','SE','S','SW','W','NW'][(i+16)%8];
  label.style.left=i*108+'px';
  if(i%8===0) label.className='north';
  tape.append(label);
}
lights.after(compass);
let lastHeading;
export function updateHeading(camera){
  const m=camera.matrixWorld.elements;
  const angle=Math.round(Math.atan2(-m[8],m[10])*1800/Math.PI)/10;
  if(angle===lastHeading) return;
  lastHeading=angle;
  tape.style.transform='translateX('+(-angle*2.4)+'px)';
  compass.setAttribute('aria-label','Heading '+Math.round((angle+360)%360)%360+' degrees');
}
