window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3540", {
  opcode: "OP_3540",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  const achId = bytes.length >= 13 ? readU32(bytes, 9) : 0;
  return [["Guild / Player GUID", g ? g.formatted : "Unknown"], ["Achievement / Value", `${achId}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_GUILD_ACHIEVEMENT_DATA [3540 / 0x0DD4] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});