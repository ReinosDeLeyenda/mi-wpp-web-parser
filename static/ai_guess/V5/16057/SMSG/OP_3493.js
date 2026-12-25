window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3493", {
  opcode: "OP_3493",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 20) return null;
  return [["Quest ID", `${readU32(bytes, 0)}`], ["Target GUID", readFullGuid(bytes, 8)?.formatted || "Unknown"], ["Criteria / Spell", `${readU32(bytes, 16)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_UPDATE_ADD_CREDIT [3493 / 0x0DA5] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});