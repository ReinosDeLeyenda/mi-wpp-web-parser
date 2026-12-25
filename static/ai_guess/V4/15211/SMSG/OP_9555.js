window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_9555", {
  opcode: "OP_9555",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 13) return null;
  return [["Spec / Points", `${readU32(bytes, 9)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_TALENT_UPDATE [9555 / 0x2553] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});