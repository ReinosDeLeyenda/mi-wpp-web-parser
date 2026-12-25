window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3557", {
  opcode: "OP_3557",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g1 = readPackedGuid(bytes, 0);
  const g2 = g1 ? readPackedGuid(bytes, g1.offset) : null;
  return [["Loot GUID", g1 ? g1.formatted : "Unknown"], ["Owner GUID", g2 ? g2.formatted : "None"]];
})();
    if (!fields) return null;
    return { title: "SMSG_LOOT_RESPONSE [3557 / 0x0DE5] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});