window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2378", {
  opcode: "OP_2378",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0); if (!g) return null;
  const cnt = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  const sp = g.offset + 9 <= bytes.length ? readU32(bytes, g.offset + 5) : 0;
  return [["Unit GUID", g.formatted], ["Chain Count", `${cnt}`], ["Spell ID", `${sp}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_UPDATE_CHAIN_TARGETS [2378 / 0x094A] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});