// Hit sparks, embers and the drifting ash of the arena: short-lived particles
// the renderer draws over the fighters. Nothing here touches the rules; it only
// makes a landed blow read.

export function createEffects(random) {
  const particles = [];
  return {
    particles,
    /** A burst of sparks at (x, y); a big one for the uppercut. */
    burst(x, y, colour, count, big) {
      for (let i = 0; i < count; i += 1) {
        const angle = random.next() * Math.PI * 2;
        const speed = random.range(big ? 260 : 120, big ? 620 : 380);
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 120,
          life: random.range(0.18, big ? 0.6 : 0.4),
          maxLife: 0.6,
          size: random.range(3, big ? 11 : 7),
          colour,
        });
      }
    },
    /** A few embers rising from the volcano, for the title screen's backdrop. */
    ember(x, y) {
      particles.push({
        x,
        y,
        vx: random.range(-12, 12),
        vy: random.range(-70, -30),
        life: random.range(1.2, 2.4),
        maxLife: 2.4,
        size: random.range(2, 5),
        colour: random.pick(['#ff6b35', '#ffb347', '#ff8c42']),
      });
    },
    /** Age every particle one step and drop the dead ones. */
    step() {
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.life -= 1 / 60;
        p.x += p.vx / 60;
        p.y += p.vy / 60;
        p.vy += 300 / 60;
        if (p.life <= 0) particles.splice(i, 1);
      }
    },
  };
}
