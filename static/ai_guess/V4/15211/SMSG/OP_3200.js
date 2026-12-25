window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3200", {
  opcode: "OP_3200",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  const dur = g && g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Caster GUID", g ? g.formatted : "Unknown"], ["Remaining Duration", `${dur}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_CHANNEL_UPDATE [3200 / 0x0C80] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});