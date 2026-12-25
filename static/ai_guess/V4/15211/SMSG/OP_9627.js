window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_9627", {
  opcode: "OP_9627",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Caster GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Spell ID", `${readU32(bytes, 8)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_CAST_FAILED [9627 / 0x259B] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});