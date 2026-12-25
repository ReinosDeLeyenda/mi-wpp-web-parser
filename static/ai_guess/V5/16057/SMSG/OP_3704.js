window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3704", {
  opcode: "OP_3704",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Money / Value", `${readU32(bytes, 0)}`], ["Flags / Tab", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_GUILD_BANK_LIST_UPDATE [3704 / 0x0E78] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});