window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2517", {
  opcode: "OP_2517",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Value", bytes.length >= 4 ? `${readU32(bytes, 0)}` : "Empty"]];
})();
    if (!fields) return null;
    return { title: "SMSG_CLEAR_COOLDOWN_ACK [2517 / 0x09D5] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});