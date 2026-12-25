window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2495", {
  opcode: "OP_2495",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g1 = readPackedGuid(bytes, 0); if (!g1) return null;
  const g2 = readPackedGuid(bytes, g1.offset);
  return [["Caster GUID", g1.formatted], ["Target GUID", g2 ? g2.formatted : "None"]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_INSTAKILL_LOG [2495 / 0x09BF] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});