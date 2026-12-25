window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_27995", {
  opcode: "OP_27995",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Spell / Reason", `${readU32(bytes, 0)}`], ["Unit GUID", readFullGuid(bytes, 4)?.formatted || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_FAILED_OTHER [27995 / 0x6D5B] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});