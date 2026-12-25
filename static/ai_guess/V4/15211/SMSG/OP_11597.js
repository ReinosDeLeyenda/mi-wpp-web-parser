window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_11597", {
  opcode: "OP_11597",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g1 = readPackedGuid(bytes, 0); if (!g1) return null;
  const g2 = readPackedGuid(bytes, g1.offset);
  const cnt = g2 && g2.offset + 4 <= bytes.length ? readU32(bytes, g2.offset) : 0;
  return [["Unit GUID", g1.formatted], ["Highest Target", g2 ? g2.formatted : "None"], ["Count", `${cnt}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_HIGHEST_THREAT_UPDATE [11597 / 0x2D4D] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});