window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_7825", {
  opcode: "OP_7825",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Count", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_GUILD_EVENT_LOG_COUNT [7825 / 0x1E91] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});