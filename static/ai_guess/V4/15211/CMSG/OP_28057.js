window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_28057", {
  opcode: "OP_28057",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readFullGuid } = window.WPP_AI_GUESS.helpers;
  const g = readFullGuid(bytes, 0);
  return [["NPC GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_GOSSIP_HELLO [28057 / 0x6D99] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});