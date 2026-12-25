window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3455", {
  opcode: "OP_3455",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readFullGuid } = window.WPP_AI_GUESS.helpers;
  const g = readFullGuid(bytes, 0);
  return [["NPC GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUEST_GIVER_STATUS_QUERY [3455 / 0x0D7F] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});