window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_209", {
  opcode: "OP_209",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Flags", `0x${bytes[0].toString(16).toUpperCase()}`], ["Timestamp", bytes.length >= 6 ? `${readU32(bytes, 2)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "CMSG_TIME_SYNC_RESPONSE_ALT [209 / 0x00D1] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});