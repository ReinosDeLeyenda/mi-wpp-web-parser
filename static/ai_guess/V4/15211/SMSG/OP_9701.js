window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_9701", {
  opcode: "OP_9701",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  const val = g && g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Unit GUID", g ? g.formatted : "Unknown"], ["Power Value", `${val}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_UNIT_POWER_UPDATE [9701 / 0x25E5] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});