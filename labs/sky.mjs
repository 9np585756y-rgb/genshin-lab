// Original procedural sky and oscillator score. No media is fetched here.
import { $, esc, image, notice, images } from "./common.mjs";
const key = "gl/wish/audio/v1",
  channels = { bgm: "BGM", se: "効果音", voice: "名前読み上げ" };
export function presentation(items, art) {
  const settings = {
    speed: "normal",
    calm: matchMedia("(prefers-reduced-motion: reduce)").matches,
    bgm: false,
    se: false,
    voice: false,
    bgmVol: 20,
    seVol: 36,
    voiceVol: 60,
  };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    for (const k in settings)
      if (
        typeof saved?.[k] === typeof settings[k] &&
        (typeof settings[k] !== "number" || (saved[k] >= 0 && saved[k] <= 100))
      )
        settings[k] = saved[k];
  } catch {}
  let ctx,
    score,
    frame,
    rows,
    pos,
    pulse = 0;
  const dialog = $("show"),
    sky = $("sky"),
    reveal = $("reveal");
  function unlock() {
    try {
      if (settings.se || settings.bgm) {
        ctx ??= new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
      }
    } catch {}
  }
  function tone(f, time = 0.25, lag = 0, ch = "se", end = f) {
    if (!ctx || !settings[ch] || document.hidden) return;
    try {
      const start = ctx.currentTime + lag,
        g = ctx.createGain(),
        o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(f, start);
      o.frequency.exponentialRampToValueAtTime(end, start + time);
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(
        settings[ch + "Vol"] * 0.0014,
        start + 0.02,
      );
      g.gain.exponentialRampToValueAtTime(0.00001, start + time);
      o.connect(g).connect(ctx.destination);
      o.start(start);
      o.stop(start + time + 0.05);
    } catch {}
  }
  function music() {
    clearInterval(score);
    if (!settings.bgm || document.hidden) return;
    const play = () => {
      const n = [
        220, 330, 440, 494, 392, 330, 293.66, 246.94, 196, 293.66, 392, 493.88,
        370, 294, 329.63, 246.94,
      ][pulse++ % 16];
      tone(n, 1.9, 0, "bgm");
      if (pulse % 4 === 1) tone(n / 2, 3, 0, "bgm");
    };
    play();
    score = setInterval(play, 680);
  }
  document.addEventListener("visibilitychange", () => {
    music();
    if (document.hidden) {
      ctx?.suspend().catch(() => {});
      if (settings.voice) window.speechSynthesis?.cancel();
    } else unlock();
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest("button")) return;
    unlock();
    if (!score && settings.bgm) music();
    tone(600, 0.07, 0, "se", 800);
  });
  $("audio").innerHTML = Object.entries(channels)
    .map(
      ([k, name]) =>
        '<div class="line"><label><input type="checkbox" id="' +
        k +
        '"> ' +
        name +
        '</label><input type="range" id="' +
        k +
        'Vol" min="0" max="100" aria-label="' +
        name +
        'の音量"><output id="' +
        k +
        'Val"></output></div>',
    )
    .join("");
  for (const k in settings) {
    const el = $(k);
    if (el.type === "checkbox") el.checked = settings[k];
    else el.value = settings[k];
    if (k.endsWith("Vol")) $(k.slice(0, -3) + "Val").value = settings[k];
    el.oninput = () => {
      settings[k] =
        el.type === "checkbox"
          ? el.checked
          : el.type === "range"
            ? +el.value
            : el.value;
      if (k.endsWith("Vol")) $(k.slice(0, -3) + "Val").value = el.value;
      unlock();
      if (k === "bgm") music();
      if (k === "se" && el.checked) tone(720);
      if (k === "voice") {
        if (!el.checked) window.speechSynthesis?.cancel();
        else if (!window.speechSynthesis) {
          el.checked = settings.voice = false;
          alert("この端末は読み上げ未対応です。");
        }
      }
      try {
        localStorage.setItem(key, JSON.stringify(settings));
      } catch {
        $("warning").textContent = "音声設定を保存できませんでした。";
      }
    };
  }
  $("settings").onclick = () => $("fx").showModal();
  $("fx").querySelector("button").onclick = () => $("fx").close();
  const stop = () => {
    cancelAnimationFrame(frame);
    if (settings.voice) window.speechSynthesis?.cancel();
  };
  function show() {
    stop();
    if (!rows[pos]) return dialog.close();
    const r = rows[pos],
      x = items.get(r.id);
    sky.hidden = true;
    reveal.hidden = false;
    reveal.className = "s" + r.star;
    reveal.innerHTML =
      (r.first ? '<span class="new">NEW</span>' : "") +
      image(x, true, art) +
      "<b>" +
      "★".repeat(r.star) +
      "</b><h2>" +
      esc(x.name) +
      "</h2><span>" +
      esc(r.reason) +
      "　" +
      (pos + 1) +
      " / " +
      rows.length +
      "</span>";
    images(reveal);
    $("next").textContent = pos + 1 === rows.length ? "一覧へ" : "次へ";
    const base = [0, 0, 0, 294, 392, 523.25][r.star];
    [1, 1.25, 1.5, 2, 2.5]
      .slice(0, r.star)
      .forEach((v, i) => tone(base * v, 0.6, 0.065 * i));
    if (settings.voice && window.speechSynthesis)
      try {
        const voice = new SpeechSynthesisUtterance(x.name);
        voice.lang = "ja-JP";
        voice.volume = settings.voiceVol / 100;
        speechSynthesis.speak(voice);
      } catch {}
  }
  $("skip").onclick = () => dialog.close();
  $("next").onclick = () => {
    if (!sky.hidden) show();
    else {
      pos++;
      show();
    }
  };
  dialog.onclose = () => {
    stop();
    $("results").scrollIntoView({ block: "nearest" });
  };
  return function start(list, inspect = false) {
    rows = list;
    pos = 0;
    unlock();
    if (!inspect) {
      tone(330, 0.42);
      tone(660, 0.52, 0.11);
    }
    if (!inspect && settings.speed === "off") return;
    dialog.showModal();
    if (inspect || settings.calm) return show();
    sky.hidden = false;
    reveal.hidden = true;
    $("next").textContent = "獲得へ";
    const c = sky.getContext("2d");
    if (!c) return show();
    const w = (sky.width = Math.round(sky.clientWidth * 1.5)),
      h = (sky.height = Math.round(sky.clientHeight * 1.5));
    const stars = Array.from({ length: 130 }, () => [
      Math.random() * w,
      Math.random() * h,
      Math.random() * 2 + 0.35,
    ]);
    const hue = ["", "", "", "#72c4ff", "#c88aff", "#ffd070"][
      Math.max(...rows.map((r) => r.star))
    ];
    const duration = settings.speed === "fast" ? 540 : 1850,
      t0 = performance.now();
    tone(140, duration / 1000, 0, "se", 1110);
    function paint(t) {
      if (!dialog.open) return;
      const u = Math.min(1, (t - t0) / duration);
      if (u >= 1) return show();
      const bg = c.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#080f2b");
      bg.addColorStop(0.8, "#245283");
      bg.addColorStop(1, "#7099ae");
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#e4faff";
      for (const [x, y, r] of stars) {
        c.globalAlpha = 0.25 + r * 0.2;
        c.beginPath();
        c.arc(x, (y + h * u * 0.12) % h, r, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
      c.globalCompositeOperation = "lighter";
      const v = 0.08 + 0.85 * (1 - (1 - u) ** 1.65),
        x = w * (1.02 - v * 0.83),
        y = h * (0.01 + v * 0.8);
      const col = u < 0.33 ? "#7dcfff" : hue;
      const grad = c.createLinearGradient(x, y, x + w * 0.64, y - h * 0.62);
      grad.addColorStop(0, "#faffff");
      grad.addColorStop(0.2, col);
      grad.addColorStop(1, col + "00");
      c.strokeStyle = grad;
      c.lineCap = "round";
      for (const n of [1, 3, 7]) {
        c.globalAlpha = 0.92 / n;
        c.lineWidth = 5 * n;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(
          x + w * 0.24,
          y - h * 0.32,
          x + w * 0.64,
          y - h * 0.62,
        );
        c.stroke();
      }
      for (let i = 0; i < 65; i++) {
        const a = (i * 0.327 + u * 2) % 1;
        c.globalAlpha = 1 - a;
        c.fillStyle = col;
        c.beginPath();
        c.arc(
          x + w * 0.42 * a + Math.cos(i) * a * 72,
          y - h * 0.5 * a + Math.sin(i) * a * 64,
          3 * (1 - a) + 0.5,
          0,
          7,
        );
        c.fill();
      }
      const R = 36 + Math.pow(u, 7) * Math.max(w, h) * 0.95,
        glow = c.createRadialGradient(x, y, 0, x, y, R);
      glow.addColorStop(0, "#ffffff");
      glow.addColorStop(0.22, col + "be");
      glow.addColorStop(1, col + "00");
      c.globalAlpha = 0.94;
      c.fillStyle = glow;
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = "source-over";
      frame = requestAnimationFrame(paint);
    }
    frame = requestAnimationFrame(paint);
  };
}
