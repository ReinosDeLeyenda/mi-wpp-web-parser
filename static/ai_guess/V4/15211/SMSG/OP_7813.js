window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_7813", {
  opcode: "OP_7813",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Value 1 / Value 2", `${readU32(bytes, 0)} / ${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_COMBAT_LOG_MULTIPLE_ACK [7813 / 0x1E85] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});