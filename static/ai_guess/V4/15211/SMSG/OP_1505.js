window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1505", {
  opcode: "OP_1505",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0); if (!g) return null;
  const val = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Unit GUID", g.formatted], ["Power Value", `${val}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_UNIT_POWER_UPDATE_ALT [1505 / 0x05E1] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});