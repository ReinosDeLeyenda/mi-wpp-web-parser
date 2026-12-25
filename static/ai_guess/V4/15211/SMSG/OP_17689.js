window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_17689", {
  opcode: "OP_17689",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU16 } = window.WPP_AI_GUESS.helpers;
  return [["Amount", bytes.length >= 2 ? `${readU16(bytes, 0)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_GUILD_BANK_MONEY_WITHDRAWN [17689 / 0x4519] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});