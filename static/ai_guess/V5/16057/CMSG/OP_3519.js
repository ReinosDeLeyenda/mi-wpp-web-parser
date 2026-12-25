window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3519", {
  opcode: "OP_3519",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 5);
  return [["Text ID", `${readU32(bytes, 1)}`], ["NPC GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUERY_NPC_TEXT [3519 / 0x0DBF] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});