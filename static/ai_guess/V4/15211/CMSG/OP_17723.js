window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_17723", {
  opcode: "OP_17723",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readFullGuid } = window.WPP_AI_GUESS.helpers;
  const g = readFullGuid(bytes, 0);
  return [["Target GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_REQUEST_INSPECT_ACHIEVEMENTS_V2 [17723 / 0x453B] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});