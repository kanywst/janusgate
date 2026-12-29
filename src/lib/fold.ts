/** Makes "フォン・ノイマン", "フォンノイマン" and "ﾌｫﾝﾉｲﾏﾝ" match, and "Bôcher" match "bocher". */
export const fold = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f・=＝‐-]/g, '')
    .normalize('NFC')
    .toLowerCase();
