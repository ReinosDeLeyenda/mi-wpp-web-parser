window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_27961", {
  opcode: "OP_27961",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Player GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Count", `${readU32(bytes, 8)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_STATUS_MULTIPLE [27961 / 0x6D39] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});