// Everything the player sees, painted on one canvas: the Cinder Rooftop stage at
// sunset, two fighters drawn as vector characters with a pose per state, the HUD
// (health, timer, round pips, meter), hit sparks, and the title, pause and
// match-over screens.

import { FIELD, FIGHTER, FONT, PALETTE, ROUND_SECONDS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
    canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
    canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  }

  function fit() {
    resize();
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }

  function drawSky(time) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
    // The low sun, pulsing gently.
    const pulse = 1 + Math.sin(time * 1.4) * 0.03;
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(640, 430, 86 * pulse, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 209, 102, 0.25)';
    ctx.beginPath();
    ctx.arc(640, 430, 120 * pulse, 0, TAU);
    ctx.fill();
    // The volcano, smoking on the horizon.
    ctx.fillStyle = PALETTE.volcano;
    ctx.beginPath();
    ctx.moveTo(60, FIELD.groundY);
    ctx.lineTo(210, 300);
    ctx.lineTo(360, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.volcanoGlow;
    ctx.beginPath();
    ctx.moveTo(186, 330);
    ctx.lineTo(210, 300);
    ctx.lineTo(234, 330);
    ctx.lineTo(210, 348);
    ctx.closePath();
    ctx.fill();
    // Far rooftops, flat against the sky.
    ctx.fillStyle = PALETTE.farRoof;
    ctx.fillRect(0, 540, 180, 74);
    ctx.fillRect(1040, 556, 240, 58);
    ctx.fillRect(880, 570, 120, 44);
  }

  function drawFloor() {
    ctx.fillStyle = PALETTE.roof;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.roofEdge;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    ctx.strokeStyle = PALETTE.floorLine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY + 42);
    ctx.lineTo(FIELD.width, FIELD.groundY + 42);
    ctx.moveTo(0, FIELD.groundY + 78);
    ctx.lineTo(FIELD.width, FIELD.groundY + 78);
    ctx.stroke();
    // Arena edge marks: the fighters stay between these lines.
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(24, FIELD.groundY + 4, 6, 100);
    ctx.fillRect(FIELD.width - 30, FIELD.groundY + 4, 6, 100);
  }

  function limb(fromX, fromY, toX, toY, width, colour) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();
  }

  /** One fighter, drawn from its state: idle bob, walk cycle, jump tuck, the three attacks, block, hit recoil, down and KO. All sizes scale with FIGHTER.height so the fighters read at a glance. */
  function drawFighter(fighter, time) {
    const def = fighter.def;
    const dir = fighter.facing;
    const x = fighter.x;
    const ground = fighter.y;
    // Scale: the poses were drawn for a 132px fighter; S stretches every limb.
    const S = FIGHTER.height / 132;
    const bob = fighter.state === 'idle' ? Math.sin(time * 3 + x) * 3 * S : 0;
    const top = ground - FIGHTER.height + bob;
    const hipY = ground - 62 * S + bob;
    const shoulderY = top + 34 * S;
    const headY = top + 14 * S;
    const headR = 17 * S;

    ctx.save();
    if (fighter.state === 'ko' || fighter.state === 'down') {
      // Lying flat on the roof, facing up.
      ctx.translate(x, ground - 14 * S);
      ctx.rotate(dir * 0.08);
      ctx.fillStyle = def.dark;
      ctx.fillRect(-58 * S, -12 * S, 116 * S, 24 * S);
      ctx.fillStyle = def.skin;
      ctx.beginPath();
      ctx.arc(dir * 68 * S, -2 * S, 15 * S, 0, TAU);
      ctx.fill();
      ctx.fillStyle = def.hair;
      ctx.beginPath();
      ctx.arc(dir * 68 * S - dir * 6 * S, -8 * S, 13 * S, 0, TAU);
      ctx.fill();
      ctx.restore();
      return;
    }

    const swing = fighter.state === 'walk' ? Math.sin(time * 12) * 18 * S : 0;
    const lean = fighter.state === 'hit' ? -dir * 0.22 : fighter.state === 'attack' && fighter.attack?.key === 'uppercut' ? -dir * 0.18 : 0;
    ctx.translate(x, 0);
    ctx.rotate(lean);

    // Legs.
    const legSpread = fighter.state === 'jump' ? 14 * S : 20 * S;
    limb(-8 * S, hipY, -8 * S - legSpread + swing, ground, 11 * S, def.dark);
    limb(8 * S, hipY, 8 * S + legSpread - swing, ground, 11 * S, def.dark);
    // Torso: a gi top in the fighter's colour, belted.
    ctx.fillStyle = def.body;
    ctx.beginPath();
    ctx.moveTo(-24 * S, shoulderY);
    ctx.lineTo(24 * S, shoulderY);
    ctx.lineTo(20 * S, hipY + 4 * S);
    ctx.lineTo(-20 * S, hipY + 4 * S);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.trim;
    ctx.fillRect(-22 * S, hipY - 2 * S, 44 * S, 7 * S);
    // Head with hair: Kira's spiked crest, Bram's tied-back headband.
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(0, headY, headR, 0, TAU);
    ctx.fill();
    ctx.fillStyle = def.hair;
    if (def.id === 'kira') {
      ctx.beginPath();
      ctx.moveTo(-16 * S, headY - 4 * S);
      ctx.lineTo(-20 * S, headY - 26 * S);
      ctx.lineTo(-8 * S, headY - 14 * S);
      ctx.lineTo(0, headY - 30 * S);
      ctx.lineTo(8 * S, headY - 14 * S);
      ctx.lineTo(18 * S, headY - 24 * S);
      ctx.lineTo(16 * S, headY - 2 * S);
      ctx.closePath();
      ctx.fill();
      // Kira's ember scarf, trailing behind.
      ctx.strokeStyle = def.accent;
      ctx.lineWidth = 7 * S;
      ctx.beginPath();
      ctx.moveTo(-dir * 10 * S, headY + 12 * S);
      ctx.quadraticCurveTo(-dir * 34 * S, headY + 16 * S + Math.sin(time * 5) * 5 * S, -dir * 52 * S, headY + 8 * S);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, headY - 6 * S, 15 * S, Math.PI, TAU);
      ctx.fill();
      ctx.fillStyle = def.accent;
      ctx.fillRect(-17 * S, headY - 12 * S, 34 * S, 5 * S);
      ctx.fillRect(dir * 14 * S, headY - 12 * S, 16 * S, 4 * S);
    }
    // Eyes: a determined slit, looking toward the rival.
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(dir * 4 * S, headY - 2 * S, 6 * S, 3 * S);

    // Arms, posed by state.
    const armY = shoulderY + 6 * S;
    if (fighter.state === 'attack' && fighter.attack !== null) {
      const key = fighter.attack.key;
      if (key === 'jab') {
        limb(dir * 14 * S, armY, dir * 62 * S, armY - 2 * S, 10 * S, def.body);
        ctx.fillStyle = def.skin;
        ctx.beginPath();
        ctx.arc(dir * 64 * S, armY - 2 * S, 8 * S, 0, TAU);
        ctx.fill();
        limb(-dir * 12 * S, armY, -dir * 22 * S, armY + 16 * S, 10 * S, def.body);
      } else if (key === 'kick') {
        limb(dir * 10 * S, armY, dir * 30 * S, armY + 12 * S, 10 * S, def.body);
        limb(-dir * 10 * S, armY, -dir * 26 * S, armY + 8 * S, 10 * S, def.body);
        // The extended leg, straight out at hip height.
        limb(0, hipY, dir * 74 * S, hipY - 26 * S, 12 * S, def.dark);
        ctx.fillStyle = def.trim;
        ctx.beginPath();
        ctx.arc(dir * 76 * S, hipY - 27 * S, 8 * S, 0, TAU);
        ctx.fill();
      } else {
        // Uppercut: fist driven up, body rising on its toes.
        limb(dir * 12 * S, armY, dir * 26 * S, armY - 52 * S, 11 * S, def.body);
        ctx.fillStyle = def.accent;
        ctx.beginPath();
        ctx.arc(dir * 27 * S, armY - 56 * S, 10 * S, 0, TAU);
        ctx.fill();
        limb(-dir * 12 * S, armY, -dir * 24 * S, armY + 14 * S, 10 * S, def.body);
      }
    } else if (fighter.state === 'block') {
      limb(dir * 12 * S, armY, dir * 30 * S, armY - 6 * S, 10 * S, def.body);
      limb(-dir * 12 * S, armY, dir * 28 * S, armY + 14 * S, 10 * S, def.body);
      ctx.fillStyle = def.skin;
      ctx.beginPath();
      ctx.arc(dir * 30 * S, armY - 6 * S, 7 * S, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(dir * 28 * S, armY + 14 * S, 7 * S, 0, TAU);
      ctx.fill();
    } else if (fighter.state === 'hit') {
      limb(dir * 10 * S, armY, dir * 26 * S, armY - 18 * S, 10 * S, def.body);
      limb(-dir * 10 * S, armY, -dir * 30 * S, armY - 10 * S, 10 * S, def.body);
    } else {
      const armSwing = fighter.state === 'walk' ? Math.sin(time * 12) * 8 * S : Math.sin(time * 3) * 2 * S;
      limb(dir * 12 * S, armY, dir * 22 * S, armY + 26 * S + armSwing, 10 * S, def.body);
      limb(-dir * 12 * S, armY, -dir * 20 * S, armY + 26 * S - armSwing, 10 * S, def.body);
    }
    ctx.restore();
  }

  function drawParticles(particles) {
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function bar(x, y, width, height, fraction, fill, flip) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(x - 3, y - 3, width + 6, height + 6);
    ctx.fillStyle = '#3a2028';
    ctx.fillRect(x, y, width, height);
    const w = Math.max(0, width * fraction);
    ctx.fillStyle = fill;
    if (flip) ctx.fillRect(x + width - w, y, w, height);
    else ctx.fillRect(x, y, w, height);
  }

  function drawHud(match) {
    const [a, b] = match.fighters;
    ctx.textBaseline = 'alphabetic';
    // Health bars.
    bar(40, 26, 480, 22, a.health / 100, a.health <= 25 ? PALETTE.healthLow : PALETTE.healthFull, false);
    bar(760, 26, 480, 22, b.health / 100, b.health <= 25 ? PALETTE.healthLow : PALETTE.healthFull, true);
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.fillText(a.def.name, 40, 78);
    ctx.textAlign = 'right';
    ctx.fillText(b.def.name, 1240, 78);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'left';
    ctx.fillText(a.def.title, 40, 100);
    ctx.textAlign = 'right';
    ctx.fillText(b.def.title, 1240, 100);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < a.roundsWon ? PALETTE.gold : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(556 + i * 26, 38, 9, 0, TAU);
      ctx.fill();
      ctx.fillStyle = i < b.roundsWon ? PALETTE.gold : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(724 - i * 26, 38, 9, 0, TAU);
      ctx.fill();
    }
    // Timer.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(600, 18, 80, 44);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(600, 18, 80, 44);
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillStyle = match.timer <= 10 ? '#ff5a4e' : PALETTE.timer;
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.ceil(match.timer)), 640, 50);
    // Meter bars, bottom corners; full meter glows gold.
    const meterLabel = (x, align, fighter) => {
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillStyle = fighter.meter >= 50 ? PALETTE.meterFull : PALETTE.muted;
      ctx.textAlign = align;
      ctx.fillText(fighter.meter >= 50 ? 'EMBER READY — UPPERCUT!' : 'EMBER METER', x, 668);
    };
    bar(40, 676, 300, 12, a.meter / 100, PALETTE.meter, false);
    bar(940, 676, 300, 12, b.meter / 100, PALETTE.meter, true);
    meterLabel(40, 'left', a);
    meterLabel(1240, 'right', b);
    ctx.textAlign = 'left';
  }

  function drawBanner(text, subtext) {
    ctx.textAlign = 'center';
    ctx.font = `900 92px ${FONT}`;
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(20, 8, 12, 0.85)';
    ctx.strokeText(text, 640, 330);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(text, 640, 330);
    if (subtext) {
      ctx.font = `bold 28px ${FONT}`;
      ctx.fillStyle = PALETTE.text;
      ctx.strokeStyle = 'rgba(20, 8, 12, 0.85)';
      ctx.lineWidth = 6;
      ctx.strokeText(subtext, 640, 380);
      ctx.fillText(subtext, 640, 380);
    }
    ctx.textAlign = 'left';
  }

  function drawTitle(match) {
    ctx.fillStyle = 'rgba(16, 8, 14, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.font = `900 110px ${FONT}`;
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(20, 8, 12, 0.9)';
    ctx.strokeText('EMBER CLASH', 640, 210);
    const grad = ctx.createLinearGradient(0, 120, 0, 220);
    grad.addColorStop(0, '#ffd166');
    grad.addColorStop(1, '#ff6b35');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', 640, 210);
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('A two-player fighting game — one keyboard, two fighters', 640, 262);
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('KIRA, the Ember Fist  vs  BRAM, the Storm Guard — best of 3 rounds', 640, 300);
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('P1:  A / D move   W jump   S block   F jab   G kick   H uppercut', 640, 430);
    ctx.fillText('P2:  ← / → move   ↑ jump   ↓ block   K jab   L kick   . uppercut', 640, 466);
    ctx.font = `bold 28px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText('Press ENTER or click to fight', 640, 540);
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(16, 8, 14, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawBanner('PAUSED', 'Press P to resume');
  }

  function drawOver(match, record) {
    ctx.fillStyle = 'rgba(16, 8, 14, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const winner = match.winner >= 0 ? match.fighters[match.winner] : null;
    drawBanner(winner ? `${winner.def.name} WINS` : 'DRAW', winner ? `${winner.def.title} takes the rooftop` : 'Nobody takes the rooftop');
    ctx.textAlign = 'center';
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    if (record) ctx.fillText(`Match record — You: ${record.wins}   Rival: ${record.losses}   Draws: ${record.draws}`, 640, 430);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('Press ENTER for a rematch', 640, 480);
    ctx.textAlign = 'left';
  }

  return {
    resize,
    draw(match, screen, time, banner, record) {
      fit();
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      const shakeX = match.shake > 0 ? (Math.random() - 0.5) * match.shake : 0;
      const shakeY = match.shake > 0 ? (Math.random() - 0.5) * match.shake : 0;
      ctx.save();
      ctx.translate(shakeX, shakeY);
      drawSky(time);
      drawFloor();
      if (screen === SCREEN_TITLE) {
        for (const fighter of match.fighters) drawFighter(fighter, time);
      } else {
        for (const fighter of match.fighters) drawFighter(fighter, time);
        drawParticles(match.effects.particles);
      }
      ctx.restore();
      if (screen !== SCREEN_TITLE) drawHud(match);
      if (banner) drawBanner(banner.text, banner.subtext);
      if (screen === SCREEN_TITLE) drawTitle(match);
      if (screen === SCREEN_PAUSED) drawPaused();
      if (screen === SCREEN_OVER) drawOver(match, record);
    },
  };
}
