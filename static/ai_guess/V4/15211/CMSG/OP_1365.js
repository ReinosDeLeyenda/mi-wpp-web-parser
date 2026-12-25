window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_1365", {
  opcode: "OP_1365",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  const cnt = readU32(bytes, 0);
  const qIds = new Array();
  for (let i = 0; i < Math.min(cnt, 10) && 4 + (i + 1) * 4 <= bytes.length; i++) {
    qIds.push(readU32(bytes, 4 + i * 4));
  }
  return [["Quest Count", `${cnt}`], ["Quest IDs", qIds.join(", ") || "None"]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUEST_POI_QUERY_BULK [1365 / 0x0555] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});