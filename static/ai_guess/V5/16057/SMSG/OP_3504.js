window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3504", {
  opcode: "OP_3504",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g1 = readPackedGuid(bytes, 0); if (!g1) return null;
  const fl = g1.offset + 4 <= bytes.length ? readU32(bytes, g1.offset) : 0;
  const g2 = g1.offset + 4 < bytes.length ? readPackedGuid(bytes, g1.offset + 4) : null;
  return [["Attacker GUID", g1.formatted], ["Flags", `${fl}`], ["Target GUID", g2 ? g2.formatted : "None"]];
})();
    if (!fields) return null;
    return { title: "SMSG_ATTACK_START [3504 / 0x0DB0] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});