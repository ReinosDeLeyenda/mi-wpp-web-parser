window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3127", {
  opcode: "OP_3127",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 4);
  return [["Reaction / Flags", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Unit GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_AI_REACTION_ALT [3127 / 0x0C37] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});