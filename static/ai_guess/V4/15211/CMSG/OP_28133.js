window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_28133", {
  opcode: "OP_28133",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 4);
  return [["Queried GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUERY_PLAYER_NAME [28133 / 0x6DE5] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});