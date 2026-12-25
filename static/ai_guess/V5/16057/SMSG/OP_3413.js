window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3413", {
  opcode: "OP_3413",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Weather State", `${readU32(bytes, 0)}`], ["Param", `0x${readU32(bytes, 4).toString(16).toUpperCase()}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_WEATHER [3413 / 0x0D55] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});