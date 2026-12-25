window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3090", {
  opcode: "OP_3090",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g1 = readPackedGuid(bytes, 0);
  const g2 = g1 ? readPackedGuid(bytes, g1.offset) : null;
  const sp = g2 && g2.offset + 4 <= bytes.length ? readU32(bytes, g2.offset) : 0;
  return [["Caster GUID", g1 ? g1.formatted : "Unknown"], ["Target GUID", g2 ? g2.formatted : "None"], ["Spell / Effect ID", `${sp}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_EXECUTE_LOG [3090 / 0x0C12] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});