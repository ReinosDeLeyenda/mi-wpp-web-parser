window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_11701", {
  opcode: "OP_11701",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Param", bytes.length >= 4 ? `0x${readU32(bytes, 0).toString(16).toUpperCase()}` : "Empty"]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUEST_LOG_SWAP_QUEST [11701 / 0x2DB5] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});