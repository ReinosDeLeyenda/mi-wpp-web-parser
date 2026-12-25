window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2221", {
  opcode: "OP_2221",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Faction / Value", `${readU32(bytes, 0)}`], ["Unit GUID", readFullGuid(bytes, 4)?.formatted || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_SET_FORCED_REACTIONS [2221 / 0x08AD] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});