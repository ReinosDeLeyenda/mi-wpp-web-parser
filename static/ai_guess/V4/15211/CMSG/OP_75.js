window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_75", {
  opcode: "OP_75",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Tab ID", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_GUILD_BANK_QUERY_TAB [75 / 0x004B] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});