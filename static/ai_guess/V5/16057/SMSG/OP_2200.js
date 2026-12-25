window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2200", {
  opcode: "OP_2200",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Ack Value", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_COMBAT_LOG_MULTIPLE_ACK [2200 / 0x0898] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});