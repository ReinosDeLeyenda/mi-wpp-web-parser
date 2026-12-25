window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_25911", {
  opcode: "OP_25911",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g1 = readPackedGuid(bytes, 0); if (!g1) return null;
  const g2 = readPackedGuid(bytes, g1.offset);
  return [["Unit GUID", g1.formatted], ["Target GUID", g2 ? g2.formatted : "None"]];
})();
    if (!fields) return null;
    return { title: "SMSG_AI_REACTION_V2 [25911 / 0x6537] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});