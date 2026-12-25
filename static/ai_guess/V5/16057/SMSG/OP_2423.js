window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2423", {
  opcode: "OP_2423",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 14) return null;
  const qId = readU32(bytes, 0);
  const g = readPackedGuid(bytes, 8);
  return [["Quest ID", `${qId}`], ["Object GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_POI_QUERY_RESPONSE_ALT [2423 / 0x0977] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});