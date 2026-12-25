window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_622", {
  opcode: "OP_622",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["State / Param", bytes.length >= 5 ? `${readU32(bytes, 1)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "CMSG_GUILD_REQUEST_PARTY_STATE [622 / 0x026E] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});