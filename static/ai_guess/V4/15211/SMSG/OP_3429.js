window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3429", {
  opcode: "OP_3429",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Value", bytes.length >= 4 ? `0x${readU32(bytes, 0).toString(16).toUpperCase()}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_REALM_SPLIT [3429 / 0x0D65] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});