"use strict";

const $ = selector => document.querySelector(selector);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const visible = new Set();
const music = $(".music-control");
const wish = $("#birthday-wish");
const wishButton = $(".wish-button");
const hint = $("#wish-hint");
let inFinale = false;
let context, volume, timer, nextPhrase;
let enabled = false;
let muted = false;

const fallbackTimers = new WeakMap();

function playVideo(video) {
  const play = () => video.play().catch(() => {});
  play();
  if (!video.dataset.backup || fallbackTimers.has(video) || video.readyState >= 2) return;
  // Use the original silent video only if the optimized copy hasn't started loading.
  const timer = setTimeout(() => {
    fallbackTimers.delete(video);
    if (video.readyState >= 2 || !visible.has(video) || document.hidden || reduced.matches) return;
    if (navigator.connection?.saveData) return;
    const local = video.src;
    video.src = video.dataset.backup;
    delete video.dataset.backup;
    video.addEventListener("error", () => {
      video.src = local;
      if (visible.has(video) && !document.hidden && !reduced.matches) play();
    }, {once: true});
    play();
  }, 5500);
  fallbackTimers.set(video, timer);
}


function updatePlayback() {
  for (const video of document.querySelectorAll("video")) {
    if (visible.has(video) && !document.hidden && !reduced.matches) {
      playVideo(video);
    } else {
      clearTimeout(fallbackTimers.get(video));
      fallbackTimers.delete(video);
      video.pause();
    }
  }
  if (context) {
    if (enabled && !document.hidden && !inFinale) context.resume().catch(() => setMusic(false));
    else context.suspend().catch(() => {});
  }
}

if ("IntersectionObserver" in window) {
  document.documentElement.classList.add("js");
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (target.tagName === "VIDEO") {
        if (isIntersecting) visible.add(target);
        else visible.delete(target);
      } else if (isIntersecting) {
        target.classList.add("is-visible");
        observer.unobserve(target);
      }
    }
    updatePlayback();
  }, {threshold: 0.06});
  document.querySelectorAll("[data-reveal], video").forEach(el => observer.observe(el));
} else {
  document.querySelectorAll("video").forEach(el => visible.add(el));
  updatePlayback();
}
document.addEventListener("visibilitychange", updatePlayback);
reduced.addEventListener("change", updatePlayback);

function setMusic(on) {
  if (on && !context) {
    try {
      context = new AudioContext();
      const compressor = context.createDynamicsCompressor();
      volume = context.createGain();
      volume.gain.setValueAtTime(0.4, context.currentTime);
      volume.connect(compressor);
      compressor.connect(context.destination);
      nextPhrase = 0;
    } catch {
      music.hidden = true;
      return;
    }
  }
  clearInterval(timer);
  enabled = on;
  muted = !on;
  renderControl();
  updatePlayback();
  if (on) {
    const tick = () => {
      if (document.hidden || inFinale || context.currentTime < nextPhrase) return;
      scheduleWarmPhrase(context, volume);
      nextPhrase = context.currentTime + 12;
    };
    tick();
    timer = setInterval(tick, 50);
  }
}
function renderControl() {
  music.classList.toggle("is-playing", enabled && !inFinale);
  music.classList.toggle("is-finale", inFinale);
  music.setAttribute("aria-pressed", String(inFinale || enabled));
  music.setAttribute("aria-label", inFinale ? "停止生日彩蛋" : enabled ? "暂停祝福音乐" : "播放祝福音乐");
  music.querySelector("strong").textContent = inFinale ? "停止生日彩蛋" : enabled ? "祝福音乐播放中" : "播放祝福音乐";
  music.querySelector("small").textContent = inFinale ? "TAP TO STOP" : enabled ? "TAP TO PAUSE" : "TAP TO START";
}
const start = () => { if (!enabled && !muted && !inFinale) setMusic(true); };
music.onclick = () => inFinale ? finishWish() : setMusic(!enabled);
$(".primary-cta").onclick = () => { $("#story").scrollIntoView(); start(); };
$(".header-note").onclick = () => $("#finale").scrollIntoView();

function piece(parent, props, tag = "i", cls = "") {
  const item = document.createElement(tag);
  item.className = cls;
  for (const [key, value] of Object.entries(props)) item.style.setProperty(key, value);
  parent.append(item);
  return item;
}
for (let i = 0; i < 16; i++) {
  piece($(".ambient-blessing-field"), {
    "--ambient-index": i, "--ambient-x": (i * 41 % 100) + "%", "--ambient-delay": (i % 8 * -1.7) + "s"
  });
}

function burst(card, index) {
  const rect = card.querySelector(".gift-media").getBoundingClientRect();
  if (rect.bottom < 0 || rect.top > innerHeight) return;
  const node = piece($(".burst-layer"), {
    left: (rect.left + rect.width / 2) + "px", top: (rect.top + 42) + "px"
  }, "div", "wish-burst");
  piece(node, {}, "i", "burst-ring");
  for (let i = 0; i < 10; i++) piece(node, {"--ray": i}, "i", "burst-ray");
  blessingSets[index].forEach((word, i) => {
    piece(node, {"--word": i}, "span").textContent = word;
  });
  setTimeout(() => node.remove(), 2200);
}
const cards = document.querySelectorAll(".gift-card");
let pendingBurst;
cards.forEach((card, index) => {
  card.onclick = () => {
    const opening = !card.classList.contains("is-open");
    clearTimeout(pendingBurst);
    $(".burst-layer").replaceChildren();
    cards.forEach(other => {
      const active = opening && card === other;
      const button = other.querySelector("button");
      other.classList.toggle("is-open", active);
      other.querySelector(".gift-message").setAttribute("aria-hidden", String(!active));
      button.setAttribute("aria-expanded", String(active));
      button.setAttribute("aria-label", (active ? "收起" : "打开") + other.querySelector("h3").textContent);
      button.firstElementChild.textContent = active ? "×" : "+";
    });
    if (opening) {
      if (!reduced.matches) pendingBurst = setTimeout(() => burst(card, index), 1200);
      start();
    }
  };
});

let finaleTimer;
function celebrate() {
  const stage = $("#celebration");
  clearTimeout(finaleTimer);
  $("#finale").classList.add("wish-is-lit");
  stage.replaceChildren($("#surprise").content.cloneNode(true));
  celebrationPieces.forEach(style => piece($(".celebration-pieces"), style));
  for (let i = 0; i < 28; i++) {
    piece($(".confetti-field"), {
      "--x": (i * 37 % 100) + "%", "--delay": (i % 7 * 90) + "ms", "--spin": (i % 2 ? 520 : -520) + "deg"
    });
  }
  finaleTimer = setTimeout(() => stage.replaceChildren(), 5500);
}

// Suspend the background loop without changing the listener's music preference.
let requestId = 0;
let celebrated = false;
function finishWish(failed = false) {
  if (!inFinale) return;
  inFinale = false;
  requestId++;
  wish.pause();
  clearTimeout(finaleTimer);
  $("#celebration").replaceChildren();
  wishButton.firstElementChild.textContent = failed ? "重新加载生日彩蛋" : "再次播放生日彩蛋";
  hint.textContent = failed ? "音频未能播放，请点击重试" : "再听一次 · 00:24";
  renderControl();
  updatePlayback();
}

function playWish() {
  const current = ++requestId;
  wish.play().catch(() => {
    if (current === requestId && !document.hidden) finishWish(true);
  });
}

wishButton.onclick = () => {
  inFinale = true;
  celebrated = false;
  renderControl();
  updatePlayback();
  wishButton.firstElementChild.textContent = "从头播放生日彩蛋";
  hint.textContent = "正在加载生日彩蛋…";
  if (wish.error) wish.load();
  wish.pause();
  wish.currentTime = 0;
  wish.volume = 0.88;
  playWish();
};
wish.addEventListener("playing", () => {
  if (!inFinale || document.hidden) return;
  hint.textContent = "生日彩蛋播放中 · 点击右下角停止";
  if (!celebrated) {
    celebrated = true;
    celebrate();
  }
});
wish.addEventListener("ended", () => finishWish());
wish.addEventListener("error", () => finishWish(true));
document.addEventListener("visibilitychange", () => {
  if (!inFinale) return;
  if (document.hidden) wish.pause();
  else playWish();
});
