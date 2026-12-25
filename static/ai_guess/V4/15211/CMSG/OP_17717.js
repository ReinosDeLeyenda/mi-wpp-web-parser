window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_17717", {
  opcode: "OP_17717",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Quest ID", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUERY_QUEST_INFO [17717 / 0x4535] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});