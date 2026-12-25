window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3581", {
  opcode: "OP_3581",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 17) return null;
  return [["Trainer GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Spell Count", `${readU32(bytes, 13)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_TRAINER_LIST [3581 / 0x0DFD] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});