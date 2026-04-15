const canvas = document.getElementById('fireworksCanvas');
const ctx = canvas.getContext('2d');
let particles = [];
let animationFrame = null;
let animating = false;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function randomRange(min, max) {
  return Math.random() * (max - min) + min;
}

function createFirework(x, y) {
  const hue = randomRange(0, 360);
  const count = 42;

  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + randomRange(-0.22, 0.22);
    const speed = randomRange(9, 28);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      alpha: 1,
      size: randomRange(1.8, 5),
      hue: hue + randomRange(-18, 18),
      decay: randomRange(0.005, 0.022),
    });
  }
}

function updateParticles() {
  particles = particles.filter((particle) => particle.alpha > 0.02);

  particles.forEach((particle) => {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += 0.055;
    particle.alpha -= particle.decay;
    particle.vx *= 0.997;
    particle.vy *= 0.997;
  });
}

function drawParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'lighter';

  particles.forEach((particle) => {
    ctx.beginPath();
    ctx.fillStyle = `hsla(${particle.hue}, 100%, 72%, ${particle.alpha})`;
    ctx.shadowColor = `hsla(${particle.hue}, 100%, 78%, ${particle.alpha})`;
    ctx.shadowBlur = 18;
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  });
}

function animate() {
  updateParticles();
  drawParticles();

  if (particles.length > 0) {
    animationFrame = requestAnimationFrame(animate);
  } else {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (animationFrame != null) {
      cancelAnimationFrame(animationFrame);
    }
    animationFrame = null;
    animating = false;
  }
}

function startFireworksLoop() {
  if (!animating) {
    animating = true;
    animationFrame = requestAnimationFrame(animate);
  }
}

function launchFireworks() {
  const w = canvas.width;
  const h = canvas.height;
  const marginX = w * 0.06;
  const marginY = h * 0.06;
  const bursts = 14;

  for (let i = 0; i < bursts; i += 1) {
    setTimeout(() => {
      const x = randomRange(marginX, w - marginX);
      const y = randomRange(marginY, h - marginY);
      createFirework(x, y);
      startFireworksLoop();
    }, i * 42);
  }
}

const giftButton = document.getElementById('giftButton');
const giftModal = document.getElementById('giftModal');
const giftModalClose = document.getElementById('giftModalClose');
const giftModalDismiss = document.getElementById('giftModalDismiss');
const giftModalDialog = giftModal.querySelector('.gift-modal__dialog');

function openGiftModal() {
  giftModal.classList.add('is-open');
  giftModal.setAttribute('aria-hidden', 'false');
  setGiftFormError('');
  setGiftFormFeedback('');
}

function stopFireworks() {
  particles = [];
  if (animationFrame != null) {
    cancelAnimationFrame(animationFrame);
    animationFrame = null;
  }
  animating = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function closeGiftModal() {
  giftModal.classList.remove('is-open');
  giftModal.setAttribute('aria-hidden', 'true');
  stopFireworks();
}

giftButton.addEventListener('click', () => {
  launchFireworks();
  openGiftModal();
  giftButton.classList.add('active');
  setTimeout(() => giftButton.classList.remove('active'), 200);
});

giftModal.addEventListener('click', (e) => {
  if (e.target === giftModal) {
    closeGiftModal();
  }
});

giftModalDialog.addEventListener('click', (e) => {
  e.stopPropagation();
});

giftModalClose.addEventListener('click', () => {
  closeGiftModal();
});

giftModalDismiss.addEventListener('click', () => {
  closeGiftModal();
});

const flappyModal = document.getElementById('flappyModal');

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (flappyModal && flappyModal.classList.contains('is-open')) {
    flappyModal.classList.remove('is-open');
    flappyModal.setAttribute('aria-hidden', 'true');
    window.dispatchEvent(new CustomEvent('flappystop'));
    return;
  }
  if (giftModal.classList.contains('is-open')) {
    closeGiftModal();
  }
});

/**
 * URL API gửi Telegram. Ưu tiên window.__TELEGRAM_API_URL__ (đặt trong index.html).
 * Cùng domain Vercel: để trống → '/api/telegram'.
 */
function getTelegramSendUrl() {
  const custom =
    typeof window !== 'undefined' && window.__TELEGRAM_API_URL__ != null
      ? String(window.__TELEGRAM_API_URL__).trim()
      : '';
  if (custom) return custom;
  return '/api/telegram';
}

const giftMessageForm = document.getElementById('giftMessageForm');
const giftSenderName = document.getElementById('giftSenderName');
const giftMessageText = document.getElementById('giftMessageText');
const giftFormError = document.getElementById('giftFormError');
const giftFormFeedback = document.getElementById('giftFormFeedback');

function setGiftFormError(msg) {
  giftFormError.textContent = msg || '';
  giftFormError.hidden = !msg;
}

function setGiftFormFeedback(msg) {
  giftFormFeedback.textContent = msg || '';
  giftFormFeedback.hidden = !msg;
}

const giftFormSubmit = document.getElementById('giftFormSubmit');

async function sendMessageToTelegram(sender, message) {
  const url = getTelegramSendUrl();
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sender, message }),
  });
  const raw = await res.text();
  let data = {};
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = { error: raw ? raw.slice(0, 300) : res.statusText || 'Phản hồi không hợp lệ' };
  }
  return { ok: res.ok && data.ok === true, status: res.status, data };
}

async function copyMessageFallback(sender, message) {
  const body = `Tên người gửi: ${sender}\n\nLời nhắn:\n${message}`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(body);
    return true;
  }
  return false;
}

giftMessageForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  setGiftFormFeedback('');
  const name = giftSenderName.value.trim();
  const message = giftMessageText.value.trim();
  if (!name) {
    setGiftFormError('Vui lòng nhập tên người gửi.');
    giftSenderName.focus();
    return;
  }
  if (!message) {
    setGiftFormError('Vui lòng nhập lời nhắn.');
    giftMessageText.focus();
    return;
  }
  setGiftFormError('');

  giftFormSubmit.disabled = true;
  giftFormSubmit.setAttribute('aria-busy', 'true');

  try {
    const result = await sendMessageToTelegram(name, message);
    if (result.ok) {
      setGiftFormFeedback('Đã gửi lời nhắn tới Telegram.');
      giftSenderName.value = '';
      giftMessageText.value = '';
    } else {
      const copied = await copyMessageFallback(name, message);
      const hint = result.data && result.data.error ? ` (${result.data.error})` : '';
      if (copied) {
        setGiftFormFeedback(
          `Không gửi được Telegram${hint}. Đã sao chép nội dung — bạn gửi tay giúp mình (Ctrl+V).`
        );
      } else {
        setGiftFormFeedback(
          `Không gửi được Telegram${hint}. Hãy thử lại sau hoặc liên hệ chủ trang qua các link bên trên.`
        );
      }
    }
  } catch {
    const copied = await copyMessageFallback(name, message);
    const isFile = typeof location !== 'undefined' && location.protocol === 'file:';
    const hint = isFile
      ? " Đang mở file trực tiếp — không gọi được API. Deploy lên Vercel và mở bằng link https://…, hoặc trong index.html gán window.__TELEGRAM_API_URL__ = 'https://<project>.vercel.app/api/telegram'."
      : ' Kiểm tra đã deploy thư mục api/ lên Vercel và biến TELEGRAM_*; nếu trang host khác domain API, gán __TELEGRAM_API_URL__ trong index.html.';
    if (copied) {
      setGiftFormFeedback(
        `Không kết nối được máy chủ gửi tin.${hint} Đã sao chép nội dung — bạn gửi tay giúp mình (Ctrl+V).`
      );
    } else {
      setGiftFormFeedback(`Không kết nối được máy chủ gửi tin.${hint}`);
    }
  } finally {
    giftFormSubmit.disabled = false;
    giftFormSubmit.removeAttribute('aria-busy');
  }
});

[giftSenderName, giftMessageText].forEach((el) => {
  el.addEventListener('input', () => {
    setGiftFormError('');
  });
});
