window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2130", {
  opcode: "OP_2130",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Ack Value", bytes.length >= 4 ? `${readU32(bytes, 0)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_COMBAT_LOG_ACK [2130 / 0x0852] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});