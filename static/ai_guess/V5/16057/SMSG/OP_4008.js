window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_4008", {
  opcode: "OP_4008",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Value", bytes.length >= 4 ? `${readU32(bytes, 0)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_CANCEL_AUTO_REPEAT_ALT [4008 / 0x0FA8] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});