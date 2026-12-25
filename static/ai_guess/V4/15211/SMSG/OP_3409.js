window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3409", {
  opcode: "OP_3409",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0); if (!g) return null;
  const hp = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Unit GUID", g.formatted], ["Health / Value", `${hp}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_UNIT_HEALTH_FREQUENT [3409 / 0x0D51] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});