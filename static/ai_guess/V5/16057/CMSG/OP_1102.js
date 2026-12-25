window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1102", {
  opcode: "OP_1102",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 1);
  return [["Selected Target GUID", g ? g.formatted : "None"]];
})();
    if (!fields) return null;
    return { title: "CMSG_SET_SELECTION [1102 / 0x044E] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});