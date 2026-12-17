import './style.css';
import { Slalom, standMax, standMin, topSpeed } from './slalom';
import type { Phase } from './slalom';
import { makeRiver } from './river';

const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = document.querySelector('canvas')!;
const renderRiver = makeRiver(canvas);
const prompt = element('prompt');
const action = element<HTMLButtonElement>('action');
const touchAction = element<HTMLButtonElement>('touch-action');
const cue = element('cue');
const lift = element('lift');
const buoys = Array.from(element('buoys').children);
const meter = element('speed-meter');
const needle = element('needle');
const keys = new Set<string>();
const touches = new Map<number, number>();
let run = new Slalom();
let shownPhase: Phase | undefined;
let shownCount = -1;
let shownSpeed = -1;

function score() {
  element('pass').textContent = String(run.pass + 1).padStart(2, '0');
  element('off').textContent = run.line.off + ' OFF';
  element('rope').textContent = run.line.length.toFixed(2);
  element('count').textContent = run.count + ' / 6';
  buoys.forEach((buoy, index) => buoy.classList.toggle('made', index < run.count));
  shownCount = run.count;
}

function status() {
  const views: Partial<Record<Phase, [string, string, string, string]>> = {
    ready: ['Deep-water start', 'Ready for the pull?',
      'Stay tucked as the boat takes up the line. Stand when the meter reaches the green.', 'Start tow'],
    clear: ['Six buoys', 'Clean pass.',
      'The boat turns around. Take the next pass at the same speed on a shorter rope.', 'Shorten the line'],
    over: [run.count + ' / 6 buoys · ' + run.line.length + ' m', 'Run over.', run.result, 'Try again'],
    won: ['Session complete', 'Course record.',
      'You cleared all eight passes, finishing at 41 off.', 'Ski again'],
  };
  const view = views[run.phase];
  prompt.hidden = !view;
  lift.hidden = run.phase !== 'tow';
  cue.hidden = run.phase !== 'approach' && run.phase !== 'course';
  if (view) {
    const [phase, heading, detail, label] = view;
    element('phase').textContent = phase;
    element('message').textContent = heading;
    element('detail').textContent = detail;
    action.firstChild!.textContent = label + ' ';
    touchAction.textContent = label;
  } else {
    touchAction.textContent = run.phase === 'tow' ? 'Stand' : 'Tow / Stand';
  }
  touchAction.disabled = !view && run.phase !== 'tow';
  shownPhase = run.phase;
}

function update() {
  if (shownPhase !== run.phase) status();
  if (shownCount !== run.count) score();
  const speed = Math.round(run.speed * 3.6);
  if (shownSpeed !== speed) {
    element('speed').textContent = String(speed);
    shownSpeed = speed;
  }

  if (run.phase === 'tow') {
    const fraction = Math.min(1, run.speed / topSpeed);
    needle.style.left = (fraction * 100) + '%';
    meter.setAttribute('aria-valuenow', String(Math.round(fraction * 100)));
    touchAction.classList.toggle('stand-now', fraction >= standMin && fraction <= standMax);
  } else {
    touchAction.classList.remove('stand-now');
  }

  const next = run.phase === 'approach' ? 'Centre the ski for the entry gate'
    : run.count === 6 ? 'Centre the ski for the exit gate'
    : 'Buoy ' + (run.count + 1) + ' · edge ' + (run.count % 2 === 0 ? 'right →' : '← left');
  if (!cue.hidden && cue.textContent !== next) cue.textContent = next;
}

function reset() {
  run = new Slalom();
  score();
  status();
  update();
}

function act() {
  if (run.phase === 'over' || run.phase === 'won') reset();
  else run.act();
  score();
  update();
}

action.addEventListener('click', act);
touchAction.addEventListener('click', act);
element('reset').addEventListener('click', reset);

window.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLAnchorElement) return;
  if (event.code === 'Space') {
    if (event.target instanceof HTMLButtonElement && event.target !== action && event.target !== touchAction) return;
    event.preventDefault();
    if (!event.repeat) act();
  }
  if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(event.code)) {
    event.preventDefault();
    keys.add(event.code);
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => { keys.clear(); touches.clear(); });
document.querySelectorAll<HTMLButtonElement>('[data-edge]').forEach((button) => {
  button.addEventListener('pointerdown', (event) => {
    button.setPointerCapture(event.pointerId);
    touches.set(event.pointerId, Number(button.dataset.edge));
  });
  for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    button.addEventListener(eventName, (event) => touches.delete(event.pointerId));
  }
});

let previous = performance.now();
let carry = 0;
const interval = 1 / 120;
function frame(now: number) {
  const touch = [...touches.values()];
  const left = keys.has('ArrowLeft') || keys.has('KeyA') || touch.includes(-1);
  const right = keys.has('ArrowRight') || keys.has('KeyD') || touch.includes(1);
  carry += Math.min(.05, (now - previous) / 1000);
  previous = now;
  while (carry >= interval) {
    run.step(interval, Number(right) - Number(left));
    carry -= interval;
  }
  update();
  renderRiver(run, now / 1000);
  requestAnimationFrame(frame);
}

reset();
requestAnimationFrame(frame);
