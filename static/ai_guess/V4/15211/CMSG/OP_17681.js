window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_17681", {
  opcode: "OP_17681",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 5) return null;
  return [["Quest ID", `${readU32(bytes, 1)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUEST_POI_QUERY_SINGLE [17681 / 0x4511] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});