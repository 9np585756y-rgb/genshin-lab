export const $ = (id) => document.getElementById(id);
export const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const fmt = (n) =>
  n.toLocaleString("ja-JP", { maximumFractionDigits: 1 });
export const option = (id, name) =>
  '<option value="' + esc(id) + '">' + esc(name) + "</option>";
export const get = async (k) => {
  const r = await fetch("data/" + k + ".json", { cache: "no-cache" });
  if (!r.ok) throw Error(k + "の読込に失敗しました。再読込してください。");
  return r.json();
};
export function image(x, big = false, art) {
  const url = (big && art?.[x.id]?.splash) || x.icon?.url || x.icon;
  const backup = big && x.element ? x.icon : x.icon?.fallback || x.fallback;
  return (
    '<span class="portrait"><i>' +
    esc(x.name[0]) +
    '</i><img alt="' +
    esc(x.name) +
    '" loading="lazy" data-url="' +
    esc(url || "") +
    '" data-alt="' +
    esc(backup || "") +
    '"></span>'
  );
}
const observer = new IntersectionObserver(
  (entries) => {
    for (const e of entries)
      if (e.isIntersecting) {
        const img = e.target;
        observer.unobserve(img);
        const { url, alt } = img.dataset;
        if (!url) continue;
        LabImages.load(
          img,
          LabImages.candidates(url, alt),
          (ok) => {
            if (ok) img.classList.add("ready");
            else img.hidden = true;
          },
          20000,
        );
      }
  },
  { rootMargin: "160px" },
);
export function images(parent = document) {
  parent.querySelectorAll("img[data-url]:not([data-seen])").forEach((i) => {
    i.dataset.seen = 1;
    observer.observe(i);
  });
}
export function saveFile(name, data) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data)], { type: "application/json" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function notice(s) {
  $("notice").textContent = s;
  clearTimeout(notice.timer);
  notice.timer = setTimeout(() => ($("notice").textContent = ""), 5500);
}
export function vault(key, initial, parse) {
  let before = null,
    failed = false,
    active = initial();
  try {
    before = localStorage.getItem(key);
    if (before !== null) active = parse(before);
  } catch {
    failed = true;
  }
  function warn() {
    if (failed)
      $("warning").textContent =
        "保存領域が使えないか、別タブで更新されました。現在の変更は一時的です。JSONで保存してください。";
  }
  warn();
  return {
    get data() {
      return active;
    },
    save(next = active) {
      active = next;
      try {
        if (failed || localStorage.getItem(key) !== before) throw Error();
        const raw = JSON.stringify(active);
        localStorage.setItem(key, raw);
        before = raw;
      } catch {
        failed = true;
        warn();
      }
    },
  };
}
