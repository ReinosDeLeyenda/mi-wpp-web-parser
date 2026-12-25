window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_19869", {
  opcode: "OP_19869",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  const val = g && g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Unit GUID", g ? g.formatted : "Unknown"], ["Threat Value", `${val}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_THREAT_CLEAR [19869 / 0x4D9D] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});