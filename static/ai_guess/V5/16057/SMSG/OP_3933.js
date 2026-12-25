window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3933", {
  opcode: "OP_3933",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 10) return null;
  const ranks = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(6)).match(/[A-Za-zÀ-ÿ0-9 ']{3,20}/g) || [];
  return [["Rank Count", `${readU32(bytes, 2)}`], ["Ranks", Array.from(new Set(ranks)).slice(0, 10).join(", ") || "None"]];
})();
    if (!fields) return null;
    return { title: "SMSG_GUILD_RANKS [3933 / 0x0F5D] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});