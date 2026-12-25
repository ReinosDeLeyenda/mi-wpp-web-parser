window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_16458", {
  opcode: "OP_16458",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Param 1 / Param 2", `${readU32(bytes, 0)} / ${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_REQUEST_GUILD_ROSTER [16458 / 0x404A] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});