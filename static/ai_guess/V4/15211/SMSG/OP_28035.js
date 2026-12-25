window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_28035", {
  opcode: "OP_28035",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  const dmg = g && g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Attacker GUID", g ? g.formatted : "Unknown"], ["Damage / Info", `${dmg}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_ATTACKER_STATE_UPDATE [28035 / 0x6D83] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});