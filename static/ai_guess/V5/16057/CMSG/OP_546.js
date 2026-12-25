window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_546", {
  opcode: "OP_546",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readFullGuid } = window.WPP_AI_GUESS.helpers;
  const g = readFullGuid(bytes, 0);
  return [["Guild GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_GUILD_QUERY_RANKS [546 / 0x0222] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});