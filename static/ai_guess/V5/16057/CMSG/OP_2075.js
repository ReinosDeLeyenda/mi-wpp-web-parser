window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2075", {
  opcode: "OP_2075",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Tab / Type", bytes.length >= 4 ? `0x${readU32(bytes, 0).toString(16).toUpperCase()}` : `${bytes[0]}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_GUILD_BANK_LOG_QUERY [2075 / 0x081B] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});