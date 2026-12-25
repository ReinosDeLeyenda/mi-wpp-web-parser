window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_7316", {
  opcode: "OP_7316",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Map / Area", `${readU32(bytes, 0)}`], ["Zone ID", `${readU32(bytes, 8)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_INITIAL_WORLD_STATES [7316 / 0x1C94] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});