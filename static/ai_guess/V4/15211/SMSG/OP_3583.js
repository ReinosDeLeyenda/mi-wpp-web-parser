window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3583", {
  opcode: "OP_3583",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Caster GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Spell ID", `${readU32(bytes, 8)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_CHANNEL_START [3583 / 0x0DFF] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});