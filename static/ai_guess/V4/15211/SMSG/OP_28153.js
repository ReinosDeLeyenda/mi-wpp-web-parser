window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_28153", {
  opcode: "OP_28153",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Target GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Caster GUID", readFullGuid(bytes, 8)?.formatted || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_ENERGIZE_LOG [28153 / 0x6DF9] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});