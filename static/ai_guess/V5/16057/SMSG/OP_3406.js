window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3406", {
  opcode: "OP_3406",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 24) return null;
  const g = readFullGuid(bytes, 0);
  const qId = readU32(bytes, 16);
  const texts = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(24)).match(/[\x20-\x7E]{5,}/g) || [];
  return [["QuestGiver GUID", g ? g.formatted : "Unknown"], ["Quest ID", `${qId}`], ["Quest Title", texts[0] || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_QUEST_DETAILS_FULL [3406 / 0x0D4E] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});