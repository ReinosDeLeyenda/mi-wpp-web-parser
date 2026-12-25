window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_25883", {
  opcode: "OP_25883",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Rank ID", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_GUILD_PERMISSIONS_QUERY [25883 / 0x651B] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});