window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_4010", {
  opcode: "OP_4010",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  return [["Unit GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_AURA_POINTS_DEPLETED_ALT [4010 / 0x0FAA] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});