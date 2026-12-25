window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2192", {
  opcode: "OP_2192",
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
    return { title: "SMSG_SPELL_COOLDOWN [2192 / 0x0890] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});