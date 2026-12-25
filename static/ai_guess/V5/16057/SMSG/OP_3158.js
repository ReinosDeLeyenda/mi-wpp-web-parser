window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3158", {
  opcode: "OP_3158",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 4);
  return [["Text ID", `${readU32(bytes, 0)}`], ["NPC GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUERY_NPC_TEXT_RESPONSE [3158 / 0x0C56] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});