window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_19857", {
  opcode: "OP_19857",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0); if (!g) return null;
  const slot = g.offset < bytes.length ? bytes[g.offset] : 0;
  const sp = g.offset + 5 <= bytes.length ? readU32(bytes, g.offset + 1) : 0;
  return [["Unit GUID", g.formatted], ["[0] Slot", `${slot}`], ["[0] Spell ID", `${sp}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_AURA_UPDATE [19857 / 0x4D91] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});