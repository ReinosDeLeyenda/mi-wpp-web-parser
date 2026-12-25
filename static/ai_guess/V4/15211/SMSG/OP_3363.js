window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3363", {
  opcode: "OP_3363",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g1 = readPackedGuid(bytes, 0); if (!g1) return null;
  const g2 = readPackedGuid(bytes, g1.offset);
  const sp = g2 && g2.offset + 4 <= bytes.length ? readU32(bytes, g2.offset) : 0;
  return [["Caster GUID", g1.formatted], ["Unit GUID", g2 ? g2.formatted : "Unknown"], ["Spell ID", `${sp}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_DELAYED [3363 / 0x0D23] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});