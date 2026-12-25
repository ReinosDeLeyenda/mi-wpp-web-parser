window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_17763", {
  opcode: "OP_17763",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Quest / Entry ID", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUEST_GIVER_QUERY_QUEST_ALT [17763 / 0x4563] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});