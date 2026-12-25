window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_17737", {
  opcode: "OP_17737",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 10) return null;
  const sp = readU32(bytes, 0);
  const g = readPackedGuid(bytes, 4);
  return [["Spell ID", `${sp}`], ["Unit GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_LEARNED_SPELL [17737 / 0x4549] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});