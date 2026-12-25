window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_19943", {
  opcode: "OP_19943",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  const heal = g && g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Target GUID", g ? g.formatted : "Unknown"], ["Heal / Spell", `${heal}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_HEAL_LOG [19943 / 0x4DE7] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});