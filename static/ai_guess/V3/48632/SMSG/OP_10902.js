window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10902", {
  opcode: "OP_10902",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const questId = readU32(bytes, 0);
    if (bytes.length <= 8) {
      return {
        title: "SMSG_QUERY_QUEST_INFO_RESPONSE [10902 / 0x2A96] (V3 / Build 48632)",
        consumed: `${bytes.length} / ${bytes.length} bytes`,
        fields: [["Quest ID (Not Found / Empty)", `${questId}`]]
      };
    }
    const textChunk = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(480));
    const cleanText = textChunk.replace(/[\x00-\x1F]+/g, " ").trim().slice(0, 260);
    return {
      title: "SMSG_QUERY_QUEST_INFO_RESPONSE [10902 / 0x2A96] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Quest ID", `${questId}`],
        ["Quest Text Preview", cleanText || "(Binary data)"]
      ]
    };
  }
});