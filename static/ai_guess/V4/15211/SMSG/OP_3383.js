window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3383", {
  opcode: "OP_3383",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g1 = readPackedGuid(bytes, 0); if (!g1) return null;
  const g2 = readPackedGuid(bytes, g1.offset); if (!g2) return null;
  const sp = g2.offset + 4 <= bytes.length ? readU32(bytes, g2.offset) : 0;
  return [["Caster GUID", g1.formatted], ["Target GUID", g2.formatted], ["Spell ID", `${sp}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_EXECUTE_LOG [3383 / 0x0D37] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});