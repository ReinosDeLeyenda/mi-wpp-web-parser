window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1307", {
  opcode: "OP_1307",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  const val = readU32(bytes, 0);
  const g = readPackedGuid(bytes, 6);
  return [["Unit GUID", g ? g.formatted : "Unknown"], ["Power Value", `${val}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_POWER_UPDATE [1307 / 0x051B] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});