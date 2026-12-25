window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2220", {
  opcode: "OP_2220",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Value", bytes.length >= 4 ? `${readU32(bytes, 0)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_CLEAR_TARGET_ACK [2220 / 0x08AC] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});