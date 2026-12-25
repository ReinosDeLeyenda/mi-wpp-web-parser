window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_17889", {
  opcode: "OP_17889",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Flag", `${readU32(bytes, 0)}`], ["Ranks Count", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_GUILD_RANKS [17889 / 0x45E1] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});