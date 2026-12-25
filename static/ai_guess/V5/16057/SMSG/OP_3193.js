window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3193", {
  opcode: "OP_3193",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0); if (!g) return null;
  const val = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Unit GUID", g.formatted], ["Value / Spell", `${val}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_HEAL_ABSORB_LOG [3193 / 0x0C79] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});