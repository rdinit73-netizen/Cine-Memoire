// Lightweight pure HTML5 Canvas celebration particles with zero external dependencies
export function fireConfetti() {
  try {
    const canvas = document.createElement('canvas');
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '9999';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      document.body.removeChild(canvas);
      return;
    }

    const width = (canvas.width = window.innerWidth);
    const height = (canvas.height = window.innerHeight);

    const colors = ['#F59E0B', '#FCD34D', '#10B981', '#3B82F6', '#EC4899'];
    const particles = Array.from({ length: 70 }).map(() => ({
      x: width * (0.4 + Math.random() * 0.2),
      y: height * 0.8,
      vx: (Math.random() - 0.5) * 12,
      vy: -(Math.random() * 14 + 10),
      size: Math.random() * 6 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
      rotation: Math.random() * 360,
      vRotation: (Math.random() - 0.5) * 10,
    }));

    let animationFrame: number;
    let elapsed = 0;

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      let alive = false;

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.45; // gravity
        p.vx *= 0.98; // friction
        p.rotation += p.vRotation;
        p.alpha -= 0.012;

        if (p.alpha > 0) {
          alive = true;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.6);
          ctx.restore();
        }
      });

      elapsed++;
      if (alive && elapsed < 160) {
        animationFrame = requestAnimationFrame(animate);
      } else {
        if (canvas.parentNode) {
          document.body.removeChild(canvas);
        }
      }
    };

    animationFrame = requestAnimationFrame(animate);
  } catch (e) {
    console.warn('Confetti effect skipped:', e);
  }
}
