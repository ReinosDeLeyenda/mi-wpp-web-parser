window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2716", {
  opcode: "OP_2716",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Variable / State ID", `${readU32(bytes, 0)}`], ["Value", `${readU32(bytes, 4)} (0x${readU32(bytes, 4).toString(16).toUpperCase()})`]];
})();
    if (!fields) return null;
    return { title: "SMSG_UPDATE_WORLD_STATE [2716 / 0x0A9C] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});