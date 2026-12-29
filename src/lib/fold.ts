/** Makes "フォン・ノイマン", "フォンノイマン" and "ﾌｫﾝﾉｲﾏﾝ" match, "ぱすきー" match "パスキー", and "Bôcher" match "bocher". */
export const fold = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f・=＝‐-]/g, '')
    .normalize('NFC')
    .replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))
    .toLowerCase();
