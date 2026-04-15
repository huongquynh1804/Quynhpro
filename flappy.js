/**
 * Flappy Bird mini — canvas, theme khớp profile.
 */
(function () {
  const modal = document.getElementById('flappyModal');
  const canvas = document.getElementById('flappyCanvas');
  const openBtn = document.getElementById('flappyButton');
  const dismissBtns = modal ? modal.querySelectorAll('[data-flappy-dismiss]') : [];

  if (!modal || !canvas || !openBtn) return;

  const ctx = canvas.getContext('2d');
  let W = 360;
  let H = 560;
  let scale = 1;
  canvas.width = W;
  canvas.height = H;

  const G = 0.2;    // chỉnh tốc độ rơi
  const FLAP = -5.5;
  const BASE_SPEED = 2; // Thay đổi giá trị này để điều chỉnh tốc độ game
  let SPEED = BASE_SPEED;
  let GAP = 128;
  let PIPE_W = 52;
  let BIRD_X = 78;
  let FLOOR = 10;
  let CEIL = 10;

  let pipes = [];
  let bird = { y: H * 0.45, vy: 0, r: 15 };
  let score = 0;
  let phase = 'idle';
  let raf = null;
  let best = 0;
  let spawnCooldown = 0;

  try {
    best = Number(localStorage.getItem('flappyBest') || '0') || 0;
  } catch {
    best = 0;
  }

  function initCanvas() {
    const isDesktop = window.innerWidth >= 1024;
    const BASE_W = isDesktop ? 800 : 360;
    const BASE_H = isDesktop ? 400 : 560;
    const newW = canvas.offsetWidth;
    const newH = newW * (BASE_H / BASE_W);
    canvas.width = newW;
    canvas.height = newH;
    scale = newW / BASE_W;
    W = BASE_W;
    H = BASE_H;
    SPEED = BASE_SPEED;
    GAP = 128;
    PIPE_W = 52;
    BIRD_X = 78;
    FLOOR = 10;
    CEIL = 10;
    bird = { y: H * 0.45, vy: 0, r: 15 };
  }

  function resetGame() {
    pipes = [];
    bird.y = H * 0.42;
    bird.vy = 0;
    score = 0;
    phase = 'idle';
    spawnCooldown = 0;
  }

  function spawnPipe() {
    const lo = CEIL + GAP * 0.55;
    const hi = H - FLOOR - GAP * 0.55;
    const gapY = lo + Math.random() * (hi - lo);
    pipes.push({ x: W + 24, gapY, passed: false });
  }

  function hitTest() {
    if (bird.y + bird.r > H - FLOOR) return true;
    if (bird.y - bird.r < CEIL) return true;
    for (let i = 0; i < pipes.length; i += 1) {
      const p = pipes[i];
      if (BIRD_X + bird.r <= p.x || BIRD_X - bird.r >= p.x + PIPE_W) continue;
      const top = p.gapY - GAP / 2;
      const bot = p.gapY + GAP / 2;
      if (bird.y - bird.r < top || bird.y + bird.r > bot) return true;
    }
    return false;
  }

  function flap() {
    if (phase === 'over') {
      resetGame();
      return;
    }
    if (phase === 'idle') {
      phase = 'playing';
      spawnPipe();
      spawnCooldown = 52;
    }
    bird.vy = FLAP;
  }

  function tick() {
    if (phase === 'playing') {
      bird.vy += G;
      bird.y += bird.vy;

      if (spawnCooldown > 0) spawnCooldown -= 1;
      else {
        const last = pipes[pipes.length - 1];
        const needPipe =
          pipes.length === 0 || (last && last.x < W - 228);
        if (needPipe) {
          spawnPipe();
          spawnCooldown = 50;
        }
      }

      for (let i = 0; i < pipes.length; i += 1) {
        const p = pipes[i];
        p.x -= SPEED;
        if (!p.passed && p.x + PIPE_W < BIRD_X - bird.r) {
          p.passed = true;
          score += 1;
          if (score > best) {
            best = score;
            try {
              localStorage.setItem('flappyBest', String(best));
            } catch {
              /* ignore */
            }
          }
        }
      }
      pipes = pipes.filter((p) => p.x > -PIPE_W - 40);

      if (hitTest()) phase = 'over';
    }

    draw();
    raf = requestAnimationFrame(tick);
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1a2250');
    g.addColorStop(0.45, '#12183a');
    g.addColorStop(1, '#0a0e24');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawPipes() {
    pipes.forEach((p) => {
      const top = p.gapY - GAP / 2;
      const bot = p.gapY + GAP / 2;
      const gr = ctx.createLinearGradient(p.x, 0, p.x + PIPE_W, 0);
      gr.addColorStop(0, '#2a6a5c');
      gr.addColorStop(0.5, '#3dd9b0');
      gr.addColorStop(1, '#1e4d55');
      ctx.fillStyle = gr;
      ctx.fillRect(p.x, 0, PIPE_W, top);
      ctx.fillRect(p.x, bot, PIPE_W, H - bot);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x + 1, 1, PIPE_W - 2, top - 2);
      ctx.strokeRect(p.x + 1, bot + 1, PIPE_W - 2, H - bot - 2);
    });
  }

  function drawBird() {
    const t = performance.now() * 0.012;
    const wing = Math.sin(t) * 3;
    ctx.save();
    ctx.translate(BIRD_X, bird.y);
    ctx.rotate(Math.min(Math.max(bird.vy * 0.045, -0.85), 1.1));
    const body = ctx.createRadialGradient(-4, -4, 2, 0, 0, bird.r + 4);
    body.addColorStop(0, '#ffe566');
    body.addColorStop(0.65, '#f5b41a');
    body.addColorStop(1, '#c9780a');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, bird.r, bird.r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(6, -4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a2e';
    ctx.beginPath();
    ctx.arc(8, -4, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,180,80,0.95)';
    ctx.beginPath();
    ctx.moveTo(bird.r - 2, 2);
    ctx.lineTo(bird.r + 10, 5);
    ctx.lineTo(bird.r - 2, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,200,120,0.5)';
    ctx.beginPath();
    ctx.ellipse(-10, wing * 0.5, 12, 8 + wing * 0.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFloor() {
    const g = ctx.createLinearGradient(0, H - FLOOR, 0, H);
    g.addColorStop(0, '#2d1f4a');
    g.addColorStop(1, '#120a22');
    ctx.fillStyle = g;
    ctx.fillRect(0, H - FLOOR, W, FLOOR);
  }

  function drawHud() {
    ctx.font = '700 22px Outfit, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.textAlign = 'left';
    ctx.fillText(String(score), 18, 36);
    ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillText(`Kỷ lục ${best}`, 18, 54);

    if (phase === 'idle') {
      ctx.font = '700 18px Outfit, system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.textAlign = 'center';
      ctx.fillText('Chạm hoặc Space để bay', W / 2, H * 0.38);
      ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillText('Tránh cột — điểm khi vượt qua', W / 2, H * 0.38 + 26);
    }
    if (phase === 'over') {
      ctx.fillStyle = 'rgba(6, 8, 22, 0.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.font = '700 24px Outfit, system-ui, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText('Hết lượt', W / 2, H * 0.42);
      ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText(`Điểm: ${score}`, W / 2, H * 0.42 + 34);
      ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillText('Chạm / Space — chơi lại', W / 2, H * 0.42 + 64);
    }
  }

  function draw() {
    ctx.save();
    ctx.scale(scale, scale);
    drawSky();
    drawPipes();
    drawFloor();
    drawBird();
    drawHud();
    ctx.restore();
  }

  function startLoop() {
    if (raf != null) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (raf != null) {
      cancelAnimationFrame(raf);
      raf = null;
    }
  }

  function openModal() {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    setTimeout(() => {
      initCanvas();
      resetGame();
      draw();
      startLoop();
    }, 50);
  }

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    stopLoop();
  }

  window.addEventListener('resize', () => {
    if (!modal.classList.contains('is-open')) return;
    initCanvas();
    draw();
  });

  openBtn.addEventListener('click', () => {
    openModal();
  });

  dismissBtns.forEach((btn) => {
    btn.addEventListener('click', () => closeModal());
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  const dialog = modal.querySelector('.flappy-modal__dialog');
  if (dialog) {
    dialog.addEventListener('click', (e) => e.stopPropagation());
  }

  canvas.addEventListener('click', () => flap());

  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('is-open')) return;
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      flap();
    }
  });

  window.addEventListener('flappystop', () => {
    stopLoop();
  });
})();
