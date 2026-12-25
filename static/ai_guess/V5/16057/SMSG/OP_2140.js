window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2140", {
  opcode: "OP_2140",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 24) return null;
  const g = readFullGuid(bytes, 0);
  const qId = readU32(bytes, 8);
  const texts = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(16)).match(/[\x20-\x7E]{5,}/g) || [];
  return [["NPC GUID", g ? g.formatted : "Unknown"], ["Quest ID", `${qId}`], ["Quest Title", texts[0] || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_OFFER_REWARD_FULL [2140 / 0x085C] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});