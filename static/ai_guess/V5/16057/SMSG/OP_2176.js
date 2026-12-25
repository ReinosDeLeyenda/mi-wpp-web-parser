window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2176", {
  opcode: "OP_2176",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  const sp = g && g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Unit GUID", g ? g.formatted : "Unknown"], ["Spell ID", `${sp}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_AURA_UPDATE_ALT [2176 / 0x0880] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});