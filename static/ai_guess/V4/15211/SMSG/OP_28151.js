window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_28151", {
  opcode: "OP_28151",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 2);
  return [["Spell Count", `${bytes[0]}`], ["First Unit GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_COOLDOWN_LIST [28151 / 0x6DF7] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});