window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3095", {
  opcode: "OP_3095",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0); if (!g) return null;
  const val = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Unit GUID", g.formatted], ["Power / Value", `${val}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_UNIT_POWER_FREQUENT [3095 / 0x0C17] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});