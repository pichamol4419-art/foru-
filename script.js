// =========================================================
// ตั้งค่ารหัสผ่านและวันครบรอบได้ที่นี่
// =========================================================
const ACCESS_PASSWORD = "6102025";
const ANNIVERSARY_DATE = "2024-02-14T00:00:00";
const SESSION_KEY = "private_archive_unlocked";
const YOUTUBE_VIDEO_ID = "QhWArWvpqDM";

// Elements สำหรับหน้าจอล็อก
const lockScreen = document.getElementById("lock-screen");
const lockCard = document.getElementById("lock-card");
const pinDots = document.querySelectorAll("#pin-display .pin-dot");
const keyButtons = document.querySelectorAll(".key-btn[data-digit]");
const pinClearBtn = document.getElementById("pin-clear-btn");
const pinBackBtn = document.getElementById("pin-back-btn");
const lockError = document.getElementById("lock-error");
const hintBtn = document.getElementById("hint-btn");
const hintText = document.getElementById("hint-text");
const mainApp = document.getElementById("main-app");
const relockBtn = document.getElementById("relock-btn");
const ytPlayerWrap = document.getElementById("yt-player-wrap");
const musicToggleBtn = document.getElementById("music-toggle-btn");
const musicToggleLabel = document.getElementById("music-toggle-label");

let enteredPin = "";
let isCheckingPin = false;
let audioCtx = null;
let isMusicPlaying = false;

// =========================================================
// เสียงกดปุ่มน่ารักๆ (Web Audio API)
// =========================================================
function getAudioContext() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function playCuteTone(freq, duration = 0.14, type = "sine", volume = 0.16, delay = 0) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const startTime = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

function playDigitSound(digit) {
  const pentatonic = [784, 880, 988, 1047, 1175, 1319, 1047, 1175, 880, 988];
  const idx = Number(digit) || 0;
  playCuteTone(pentatonic[idx], 0.14, "sine", 0.18);
}

function playBackSound() {
  playCuteTone(520, 0.1, "triangle", 0.12);
}

function playErrorSound() {
  playCuteTone(340, 0.12, "triangle", 0.14, 0);
  playCuteTone(270, 0.16, "triangle", 0.14, 0.11);
}

function playUnlockSound() {
  playCuteTone(784, 0.14, "sine", 0.16, 0);
  playCuteTone(988, 0.14, "sine", 0.16, 0.09);
  playCuteTone(1175, 0.24, "sine", 0.18, 0.18);
}

function playGlobalCuteSound() {
  playCuteTone(988, 0.09, "sine", 0.11, 0);
  playCuteTone(1319, 0.11, "sine", 0.09, 0.045);
}

// เสียงกดน่ารักๆ ตลอดเวลาเมื่อคลิกหรือแตะบนหน้าเว็บ
document.addEventListener("pointerdown", (event) => {
  const target = event.target;
  if (target && target.closest && target.closest(".key-btn")) {
    return;
  }
  playGlobalCuteSound();
});

// =========================================================
// เพลง YouTube เมื่อปลดล็อกสำเร็จ
// =========================================================
function startBgMusic() {
  if (!ytPlayerWrap) return;
  ytPlayerWrap.innerHTML = `<iframe
    width="200"
    height="200"
    src="https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?autoplay=1&loop=1&playlist=${YOUTUBE_VIDEO_ID}&playsinline=1&enablejsapi=1"
    title="Background Music"
    allow="autoplay; encrypted-media"
    referrerpolicy="strict-origin-when-cross-origin"
    frameborder="0"
  ></iframe>`;
  isMusicPlaying = true;
  if (musicToggleBtn && musicToggleLabel) {
    musicToggleBtn.classList.remove("hidden");
    musicToggleLabel.textContent = "เพลง: เล่นอยู่";
  }
}

function stopBgMusic() {
  if (ytPlayerWrap) {
    ytPlayerWrap.innerHTML = "";
  }
  isMusicPlaying = false;
  if (musicToggleLabel) {
    musicToggleLabel.textContent = "เพลง: ปิดอยู่";
  }
}

// =========================================================
// 1. ระบบรหัสผ่านแบบกดตัวเลขก่อนเข้าหน้าหลัก
// =========================================================
function updatePinDots() {
  pinDots.forEach((dot, idx) => {
    dot.classList.toggle("filled", idx < enteredPin.length);
  });
}

function resetPinInput(clearError = true) {
  enteredPin = "";
  isCheckingPin = false;
  updatePinDots();
  if (clearError) {
    lockError.textContent = "";
  }
}

function unlockPage(withMusic = true) {
  sessionStorage.setItem(SESSION_KEY, "true");
  resetPinInput(true);
  lockScreen.classList.add("unlocking");
  mainApp.classList.remove("locked-hidden");
  observeRevealElements();
  if (withMusic) {
    startBgMusic();
  } else if (musicToggleBtn && musicToggleLabel) {
    musicToggleBtn.classList.remove("hidden");
    musicToggleLabel.textContent = "เพลง: กดเพื่อเล่น";
  }
}

function lockPage() {
  sessionStorage.removeItem(SESSION_KEY);
  stopBgMusic();
  resetPinInput(true);
  mainApp.classList.add("locked-hidden");
  lockScreen.classList.remove("unlocking");
}

function handleDigitInput(digit) {
  if (isCheckingPin || enteredPin.length >= ACCESS_PASSWORD.length) return;
  playDigitSound(digit);
  lockError.textContent = "";
  enteredPin += digit;
  updatePinDots();

  if (enteredPin.length === ACCESS_PASSWORD.length) {
    isCheckingPin = true;
    if (enteredPin === ACCESS_PASSWORD) {
      playUnlockSound();
      // เรียกเล่นเพลงทันทีในจังหวะเดียวกับการกดปุ่ม เพื่อให้เบราว์เซอร์อนุญาต autoplay
      startBgMusic();
      setTimeout(() => {
        unlockPage(false);
      }, 150);
    } else {
      setTimeout(() => {
        playErrorSound();
        lockError.textContent = "รหัสผ่านไม่ถูกต้อง กรุณากดใหม่อีกครั้ง";
        lockCard.classList.remove("shake");
        void lockCard.offsetWidth;
        lockCard.classList.add("shake");
        setTimeout(() => {
          resetPinInput(false);
        }, 380);
      }, 150);
    }
  }
}

// ตรวจสอบสถานะการปลดล็อกใน session ปัจจุบัน
if (lockScreen) {
  if (sessionStorage.getItem(SESSION_KEY) === "true") {
    unlockPage(true);
  }

  keyButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const digit = btn.getAttribute("data-digit");
      if (digit !== null) {
        handleDigitInput(digit);
      }
    });
  });

  if (pinClearBtn) {
    pinClearBtn.addEventListener("click", () => {
      playBackSound();
      resetPinInput(true);
    });
  }

  if (pinBackBtn) {
    pinBackBtn.addEventListener("click", () => {
      if (isCheckingPin || enteredPin.length === 0) return;
      playBackSound();
      enteredPin = enteredPin.slice(0, -1);
      lockError.textContent = "";
      updatePinDots();
    });
  }

  if (musicToggleBtn) {
    musicToggleBtn.addEventListener("click", () => {
      if (isMusicPlaying) {
        stopBgMusic();
      } else {
        startBgMusic();
      }
    });
  }

  // รองรับการกดตัวเลขจากคีย์บอร์ดเมื่อหน้าจอล็อกเปิดอยู่
  document.addEventListener("keydown", (event) => {
    if (lockScreen.classList.contains("unlocking")) return;
    if (/^[0-9]$/.test(event.key)) {
      handleDigitInput(event.key);
    } else if (event.key === "Backspace") {
      if (!isCheckingPin && enteredPin.length > 0) {
        enteredPin = enteredPin.slice(0, -1);
        lockError.textContent = "";
        updatePinDots();
      }
    } else if (event.key === "Escape") {
      resetPinInput(true);
    }
  });

  if (hintBtn) {
    hintBtn.addEventListener("click", () => {
      hintText.classList.toggle("hidden");
      hintBtn.textContent = hintText.classList.contains("hidden")
        ? "ดูคำใบ้รหัสผ่าน"
        : "ซ่อนคำใบ้";
    });
  }

  if (relockBtn) {
    relockBtn.addEventListener("click", lockPage);
  }
} else if (ytPlayerWrap && sessionStorage.getItem(SESSION_KEY) === "true") {
  // สำหรับหน้า next.html: เล่นเพลงต่อเนื่องอัตโนมัติ (หรือเริ่มเมื่อแตะหน้าจอครั้งแรกหากเบราว์เซอร์บล็อก)
  startBgMusic();
  document.addEventListener(
    "pointerdown",
    () => {
      if (!isMusicPlaying) {
        startBgMusic();
      }
    },
    { once: true }
  );
}

// =========================================================
// 2. แอนิเมชันเมื่อเลื่อนหน้าจอ (Scroll Reveal)
// =========================================================
function observeRevealElements() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14 }
  );

  items.forEach((el) => observer.observe(el));
}

// =========================================================
// 4. ซองจดหมาย u got mail (กดเปิดอ่าน)
// =========================================================
const envelopeBtn = document.getElementById("envelope-btn");
const mailCard = document.getElementById("mail-card");
const envelopeTapHint = document.getElementById("envelope-tap-hint");

if (envelopeBtn && mailCard) {
  envelopeBtn.addEventListener("click", () => {
    const isOpen = envelopeBtn.classList.toggle("is-open");
    mailCard.classList.toggle("hidden", !isOpen);
    envelopeBtn.setAttribute("aria-expanded", String(isOpen));
    if (envelopeTapHint) {
      envelopeTapHint.textContent = isOpen
        ? "click again to close"
        : "pls click meeee !!!!!";
    }
  });
}

// =========================================================
// 5. ปุ่มเปิดอ่านข้อความเพิ่มเติม
// =========================================================
const secretMsgBtn = document.getElementById("secret-msg-btn");
const secretMsgBody = document.getElementById("secret-msg-body");

if (secretMsgBtn && secretMsgBody) {
  secretMsgBtn.addEventListener("click", () => {
    const isHidden = secretMsgBody.classList.contains("hidden");
    secretMsgBody.classList.toggle("hidden");
    secretMsgBtn.textContent = isHidden ? "less" : "more";
  });
}

// =========================================================
// 6. เอฟเฟกต์หิมะตกเล็กๆ ถี่ๆ บนพื้นหลัง
// =========================================================
(function initSnowfall() {
  const canvas = document.getElementById("snow-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  let flakes = [];
  const FLAKE_COUNT = 150;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createFlake(startTop = false) {
    return {
      x: Math.random() * width,
      y: startTop ? -Math.random() * 40 : Math.random() * height,
      r: 1.1 + Math.random() * 2.1,
      speedY: 0.75 + Math.random() * 1.45,
      swayAmp: 0.25 + Math.random() * 0.55,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.015 + Math.random() * 0.02,
      alpha: 0.55 + Math.random() * 0.4,
    };
  }

  function setupFlakes() {
    flakes = [];
    for (let i = 0; i < FLAKE_COUNT; i++) {
      flakes.push(createFlake(false));
    }
  }

  function animateSnow() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.speedY;
      f.swayPhase += f.swaySpeed;
      f.x += Math.sin(f.swayPhase) * f.swayAmp;

      if (f.y > height + 8) {
        flakes[i] = createFlake(true);
      } else if (f.x > width + 8) {
        f.x = -8;
      } else if (f.x < -8) {
        f.x = width + 8;
      }

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      ctx.shadowColor = "rgba(233, 109, 155, 0.28)";
      ctx.shadowBlur = 4;
      ctx.fill();
    }

    requestAnimationFrame(animateSnow);
  }

  resizeCanvas();
  setupFlakes();
  window.addEventListener("resize", () => {
    resizeCanvas();
    setupFlakes();
  });
  requestAnimationFrame(animateSnow);
})();
