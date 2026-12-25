window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3357", {
  opcode: "OP_3357",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g1 = readPackedGuid(bytes, 0); if (!g1) return null;
  const g2 = readPackedGuid(bytes, g1.offset); if (!g2) return null;
  const sp = g2.offset + 4 <= bytes.length ? readU32(bytes, g2.offset) : 0;
  const cd = g2.offset + 8 <= bytes.length ? readU32(bytes, g2.offset + 4) : 0;
  return [["Caster GUID", g1.formatted], ["Unit GUID", g2.formatted], ["Spell ID", `${sp}`], ["Cooldown (ms)", `${cd}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_COOLDOWN [3357 / 0x0D1D] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});