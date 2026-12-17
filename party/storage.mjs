import { planOf } from "./rotation.mjs?v=0.23";
import { decode, stateOf } from "./profiles.mjs?v=0.20";
const key = "genshin-lab/parties/v1";
export function pack(records) {
  return JSON.stringify(
    {
      version: 1,
      parties: records.map((r) => ({
        name: r.name,
        members: stateOf(r.p),
        ...(r.plan?.steps?.length ? { rotation: planOf(r.plan, r.p) } : {}),
      })),
    },
    null,
    2,
  );
}
export function unpack(data, all) {
  let obj = JSON.parse(data);
  if (obj?.version !== 1 || !Array.isArray(obj.parties))
    throw Error("PARTY LABの形式ではありません。");
  return obj.parties.map((r) => {
    if (typeof r.name !== "string" || !r.name.trim() || r.name.length > 60)
      throw Error("編成名は1〜60文字です。");
    const p = decode(r.members, all);
    if (!p.some(Boolean)) throw Error("空の編成は登録できません。");
    return {
      name: r.name.trim(),
      p,
      ...(r.rotation === undefined ? {} : { plan: planOf(r.rotation, p) }),
    };
  });
}
export function collection(all, report) {
  let data = [],
    previous = null,
    blocked = false;
  try {
    previous = localStorage.getItem(key);
    if (previous) data = unpack(previous, all);
  } catch {
    blocked = true;
    report(
      "保存領域を読み込めません。既存データを保護するため、この画面では一時保存のみです。JSONで書き出してください。",
    );
  }
  return {
    get list() {
      return data;
    },
    update(next) {
      let saved = false;
      if (!blocked)
        try {
          if (localStorage.getItem(key) !== previous) {
            blocked = true;
            report(
              "別の画面で保存内容が変わりました。現在の変更は一時保存です。JSONを書き出して再読み込みしてください。",
            );
          } else {
            const raw = pack(next);
            localStorage.setItem(key, raw);
            previous = raw;
            saved = true;
            report("");
          }
        } catch {
          report(
            "容量不足またはブラウザ制限のため一時保存です。画面を閉じる前にJSONを書き出してください。",
          );
        }
      data = next;
      return saved;
    },
  };
}
