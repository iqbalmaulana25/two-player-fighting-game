// Boot and the one loop: input is read every frame, the match advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, paused
// and match over. On the title screen the two fighters spar on their own, so the
// arena is alive before anyone presses a key.
//
// ?seed=N fixes the match's random pattern. ?shot=title|clash|special|ko (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { FIGHTER, RECORD_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { bannerText, createMatch, EVENT_KO, EVENT_MATCH_END, startRound, stepMatch } from './match.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const match = createMatch(random);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readRecord() {
  try {
    return JSON.parse(window.localStorage.getItem(RECORD_KEY) ?? '{"wins":0,"losses":0,"draws":0}');
  } catch {
    return { wins: 0, losses: 0, draws: 0 };
  }
}

function saveRecord(record) {
  try {
    window.localStorage.setItem(RECORD_KEY, JSON.stringify(record));
  } catch {
    // Storage can be off (private windows): the record then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, match, random);
  let painted = 0;
  function paint() {
    const banner = match.phase === 'ko' ? { text: 'K.O.!', subtext: `${match.fighters[match.roundWinner]?.def.name ?? ''} takes the round` } : null;
    renderer.draw(match, scene.screen, performance.now() / 1000, banner, readRecord());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let record = readRecord();
  let accumulator = 0;
  let last = performance.now();
  let demoTime = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each round's result.
  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    match.round = 1;
    match.winner = -1;
    match.loser = -1;
    startRound(match);
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.bell();
    announce('Round 1. Kira versus Bram. Fight!');
  }

  function endMatch() {
    screen = SCREEN_OVER;
    if (match.winner === 0) record.wins += 1;
    else if (match.winner === 1) record.losses += 1;
    else record.draws += 1;
    saveRecord(record);
    audio.gong();
    announce(match.winner >= 0 ? `${match.fighters[match.winner].def.name} wins the match.` : 'Draw.');
  }

  // The title screen's demo: both fighters spar with the autopilot, forever.
  function demoInput(index) {
    const me = match.fighters[index];
    const rival = match.fighters[1 - index];
    const distance = Math.abs(rival.x - me.x);
    const toward = rival.x > me.x ? 1 : -1;
    const input = { move: 0, jump: false, block: false, jab: false, kick: false, uppercut: false };
    if (me.state === 'hit' || me.state === 'ko' || me.state === 'down') return input;
    if (distance > 150) input.move = toward;
    else if (random.next() < 0.5) input.jab = true;
    else if (random.next() < 0.3) input.kick = true;
    if (me.meter >= 50 && distance < 110 && random.next() < 0.4) input.uppercut = true;
    return input;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions !== 0) audio.unlock();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startMatch();
    else if (actions & ACTION_RESTART && screen === SCREEN_OVER) startMatch();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      demoTime += STEP;
      if (match.phase === 'fight') {
        stepMatch(match, [demoInput(0), demoInput(1)]);
        if (match.phase === 'ko' && match.winner < 0 && match.phaseTime > 2.2) {
          match.round = 1;
          startRound(match);
        }
      } else if (match.phase === 'over') {
        match.round = 1;
        startRound(match);
      } else {
        stepMatch(match, [
          { move: 0, jump: false, block: false, jab: false, kick: false, uppercut: false },
          { move: 0, jump: false, block: false, jab: false, kick: false, uppercut: false },
        ]);
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const inputs = [input.fighter(0), input.fighter(1)];
    const events = stepMatch(match, inputs);
    input.endStep();
    if (events.includes(EVENT_KO)) {
      const loser = match.fighters[match.roundWinner === 0 ? 1 : 0];
      announce(`K.O.! ${match.fighters[match.roundWinner].def.name} takes round ${match.round}.`);
      audio.gong();
    }
    if (events.includes(EVENT_MATCH_END)) endMatch();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const time = now / 1000;
    const banner = screen === SCREEN_PLAY && (match.phase === 'intro' || match.phase === 'ko')
      ? { text: bannerText(match), subtext: match.phase === 'intro' && match.phaseTime >= 0.9 ? 'First to two rounds takes the rooftop' : null }
      : null;
    renderer.draw(match, screen, time, banner, record);
  }

  // Leaving the tab pauses a running match rather than letting the timer run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Clash. Two players, one keyboard. Press Enter or click to fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
