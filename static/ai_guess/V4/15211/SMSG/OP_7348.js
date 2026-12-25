window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_7348", {
  opcode: "OP_7348",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Weather State", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_WEATHER_UPDATE [7348 / 0x1CB4] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});