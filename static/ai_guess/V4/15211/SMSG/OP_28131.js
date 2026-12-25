window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_28131", {
  opcode: "OP_28131",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU16 } = window.WPP_AI_GUESS.helpers;
  return [["Amount", bytes.length >= 2 ? `${readU16(bytes, 0)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_GUILD_BANK_REMAINING_WITHDRAW_MONEY [28131 / 0x6DE3] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});