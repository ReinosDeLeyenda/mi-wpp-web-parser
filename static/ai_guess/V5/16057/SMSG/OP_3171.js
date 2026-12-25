window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3171", {
  opcode: "OP_3171",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  return [["Loot GUID", g ? g.formatted : "Unknown"], ["Item / State", bytes.length >= 12 ? `${readU32(bytes, 8)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_LOOT_RELEASE_RESPONSE [3171 / 0x0C63] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});