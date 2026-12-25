window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_19741", {
  opcode: "OP_19741",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  const react = g && g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Unit GUID", g ? g.formatted : "Unknown"], ["Reaction", `${react}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_AI_REACTION [19741 / 0x4D1D] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});