window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2503", {
  opcode: "OP_2503",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Quest ID", `${readU32(bytes, 0)}`], ["QuestGiver GUID", readFullGuid(bytes, 4)?.formatted || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_QUEST_DETAILS [2503 / 0x09C7] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});