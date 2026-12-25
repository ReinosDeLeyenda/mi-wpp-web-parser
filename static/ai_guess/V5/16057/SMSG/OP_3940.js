window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3940", {
  opcode: "OP_3940",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Header", `${readU32(bytes, 0)}`], ["Param", `${readU32(bytes, 12)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_UPDATE_TELEPORT_ALT [3940 / 0x0F64] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});