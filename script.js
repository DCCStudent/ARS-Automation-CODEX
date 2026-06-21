const root = document.documentElement;
const glow = document.querySelector(".cursor-glow");
const canvas = document.querySelector("#hero-canvas");
const ctx = canvas.getContext("2d", { alpha: true });

let width = 0;
let height = 0;
let ratio = Math.min(window.devicePixelRatio || 1, 2);
let pointerX = 0;
let pointerY = 0;
let targetX = 0;
let targetY = 0;
let scrollY = 0;
let particles = [];

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  width = rect.width;
  height = rect.height;
  ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  seedParticles();
}

function seedParticles() {
  const count = Math.max(70, Math.min(170, Math.floor(width / 9)));
  particles = Array.from({ length: count }, (_, index) => ({
    angle: (Math.PI * 2 * index) / count + Math.random() * 0.7,
    orbit: 120 + Math.random() * Math.min(width, height) * 0.38,
    speed: 0.00025 + Math.random() * 0.00055,
    radius: 0.7 + Math.random() * 2.1,
    hue: Math.random() > 0.58 ? "255, 157, 77" : "85, 188, 255",
    depth: Math.random() * 1.2 + 0.35,
  }));
}

function drawRing(cx, cy, rx, ry, rotation, color, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(${color}, ${alpha})`;
  ctx.lineWidth = 1.2;
  ctx.shadowBlur = 18;
  ctx.shadowColor = `rgba(${color}, ${alpha})`;
  ctx.stroke();
  ctx.restore();
}

function drawCore(time) {
  ctx.clearRect(0, 0, width, height);

  const parallaxX = pointerX * 48;
  const parallaxY = pointerY * 32;
  const cx = width * 0.69 + parallaxX;
  const cy = height * 0.42 + parallaxY + scrollY * 0.04;
  const base = Math.min(width, height) * 0.2;

  const glowGradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, base * 3.1);
  glowGradient.addColorStop(0, "rgba(85, 188, 255, 0.26)");
  glowGradient.addColorStop(0.32, "rgba(255, 157, 77, 0.12)");
  glowGradient.addColorStop(1, "rgba(3, 4, 6, 0)");
  ctx.fillStyle = glowGradient;
  ctx.fillRect(0, 0, width, height);

  const t = time * 0.001;
  drawRing(cx, cy, base * 1.35, base * 0.34, t * 0.46, "85, 188, 255", 0.42);
  drawRing(cx, cy, base * 1.02, base * 0.5, -t * 0.38, "255, 157, 77", 0.34);
  drawRing(cx, cy, base * 0.72, base * 0.72, t * 0.26, "255, 255, 255", 0.12);
  drawRing(cx, cy, base * 1.72, base * 0.17, -t * 0.22, "85, 188, 255", 0.22);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 0.32);
  const polyRadius = base * 0.55;
  const nodes = 9;
  const points = [];

  for (let i = 0; i < nodes; i += 1) {
    const angle = (Math.PI * 2 * i) / nodes;
    const wobble = Math.sin(t * 2 + i) * 10;
    points.push({
      x: Math.cos(angle) * (polyRadius + wobble),
      y: Math.sin(angle) * (polyRadius * 0.74 + wobble * 0.44),
    });
  }

  ctx.lineWidth = 1;
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      const distance = Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y);
      if (distance < polyRadius * 1.16) {
        ctx.strokeStyle = `rgba(85, 188, 255, ${0.18 + Math.sin(t + i + j) * 0.04})`;
        ctx.beginPath();
        ctx.moveTo(points[i].x, points[i].y);
        ctx.lineTo(points[j].x, points[j].y);
        ctx.stroke();
      }
    }
  }

  points.forEach((point, index) => {
    const nodeGradient = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, 15);
    const color = index % 3 === 0 ? "255, 157, 77" : "85, 188, 255";
    nodeGradient.addColorStop(0, `rgba(${color}, 0.95)`);
    nodeGradient.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = nodeGradient;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 13, 0, Math.PI * 2);
    ctx.fill();
  });

  const coreGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, base * 0.42);
  coreGradient.addColorStop(0, "rgba(255, 255, 255, 0.96)");
  coreGradient.addColorStop(0.35, "rgba(85, 188, 255, 0.72)");
  coreGradient.addColorStop(1, "rgba(85, 188, 255, 0)");
  ctx.fillStyle = coreGradient;
  ctx.beginPath();
  ctx.arc(0, 0, base * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  particles.forEach((particle) => {
    const angle = particle.angle + time * particle.speed;
    const px = cx + Math.cos(angle) * particle.orbit * particle.depth + pointerX * 20 * particle.depth;
    const py = cy + Math.sin(angle * 0.72) * particle.orbit * 0.42 * particle.depth + pointerY * 18;
    const alpha = 0.24 + Math.sin(angle * 2 + t) * 0.18;
    ctx.fillStyle = `rgba(${particle.hue}, ${alpha})`;
    ctx.shadowBlur = 12;
    ctx.shadowColor = `rgba(${particle.hue}, 0.65)`;
    ctx.beginPath();
    ctx.arc(px, py, particle.radius, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.shadowBlur = 0;

  if (!prefersReducedMotion) {
    requestAnimationFrame(drawCore);
  }
}

function updatePointer(clientX, clientY) {
  targetX = (clientX / window.innerWidth - 0.5) * 2;
  targetY = (clientY / window.innerHeight - 0.5) * 2;

  if (glow) {
    glow.style.transform = `translate3d(${clientX - 180}px, ${clientY - 180}px, 0)`;
  }
}

function smoothPointer() {
  pointerX += (targetX - pointerX) * 0.065;
  pointerY += (targetY - pointerY) * 0.065;
  root.style.setProperty("--pointer-x", pointerX.toFixed(3));
  root.style.setProperty("--pointer-y", pointerY.toFixed(3));

  if (!prefersReducedMotion) {
    requestAnimationFrame(smoothPointer);
  }
}

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.16, rootMargin: "0px 0px -8% 0px" }
);

document.querySelectorAll("[data-reveal]").forEach((item, index) => {
  item.style.transitionDelay = `${Math.min(index * 45, 220)}ms`;
  revealObserver.observe(item);
});

const statObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const stat = entry.target;
      const target = Number(stat.dataset.count);
      const duration = prefersReducedMotion ? 1 : 1300;
      const start = performance.now();

      function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        stat.textContent = Math.round(target * eased);

        if (progress < 1) {
          requestAnimationFrame(tick);
        }
      }

      requestAnimationFrame(tick);
      statObserver.unobserve(stat);
    });
  },
  { threshold: 0.42 }
);

document.querySelectorAll(".stat").forEach((stat) => statObserver.observe(stat));

document.querySelectorAll(".service-card").forEach((card) => {
  card.addEventListener("pointermove", (event) => {
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `translateY(-8px) rotateX(${-y * 5}deg) rotateY(${x * 5}deg)`;
  });

  card.addEventListener("pointerleave", () => {
    card.style.transform = "";
  });

  card.addEventListener("focus", () => {
    document.querySelectorAll(".service-card").forEach((item) => item.classList.remove("expanded"));
    card.classList.add("expanded");
  });

  card.addEventListener("click", () => {
    document.querySelectorAll(".service-card").forEach((item) => item.classList.remove("expanded"));
    card.classList.add("expanded");
  });
});

document.addEventListener("pointermove", (event) => updatePointer(event.clientX, event.clientY), {
  passive: true,
});

window.addEventListener(
  "scroll",
  () => {
    scrollY = window.scrollY;
  },
  { passive: true }
);

document.querySelector(".contact-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const status = form.querySelector(".form-status");
  status.textContent = "Received. ARS Automation will map your first AI workflow next.";
  form.reset();
});

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
updatePointer(window.innerWidth * 0.7, window.innerHeight * 0.35);
smoothPointer();
drawCore(performance.now());

if (prefersReducedMotion) {
  document.querySelectorAll("[data-reveal]").forEach((item) => item.classList.add("is-visible"));
}
