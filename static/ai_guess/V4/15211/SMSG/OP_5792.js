window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5792", {
  opcode: "OP_5792",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  return [["Unit GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_COOLDOWN_CLEAR [5792 / 0x16A0] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});