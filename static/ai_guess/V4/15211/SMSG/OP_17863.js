window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_17863", {
  opcode: "OP_17863",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["State", bytes.length >= 4 ? `${readU32(bytes, 0)}` : `${bytes[0]}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_COMBAT_EVENT_FAILED [17863 / 0x45C7] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});