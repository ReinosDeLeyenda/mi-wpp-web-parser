window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3104", {
  opcode: "OP_3104",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Ack Value", bytes.length >= 4 ? `${readU32(bytes, 0)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_COMBAT_LOG_ACK [3104 / 0x0C20] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});