window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3475", {
  opcode: "OP_3475",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0); if (!g) return null;
  const val = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Unit GUID", g.formatted], ["Health / Value", `${val}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_UNIT_HEALTH_FREQUENT [3475 / 0x0D93] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});