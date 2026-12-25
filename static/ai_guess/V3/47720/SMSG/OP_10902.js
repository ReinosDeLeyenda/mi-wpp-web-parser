window.WPP_AI_GUESS.register("V3", "47720", "SMSG", "OP_10902", {
  opcode: "OP_10902",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readU32, readI32 } = window.WPP_AI_GUESS.helpers;
    const questId = readU32(bytes, 0);
    if (bytes.length === 5) {
      return {
        title: "SMSG_QUERY_QUEST_INFO_RESPONSE [10902 / 0x2A96] (V3 / Build 47720)",
        consumed: "5 / 5 bytes",
        fields: [["Quest ID", `${questId}`], ["Status", "Quest Not Found / Empty Response"]]
      };
    }
    const questType = bytes.length >= 13 ? readU32(bytes, 9) : 0;
    const questLevel = bytes.length >= 17 ? readI32(bytes, 13) : 0;
    const minLevel = bytes.length >= 25 ? readI32(bytes, 21) : 0;
    const asciiMatches = new TextDecoder("latin1").decode(bytes.slice(400)).match(/[A-Za-z0-9][A-Za-z0-9 '.,:;!?$<>-]{12,}/g) || [];
    const titlePreview = asciiMatches.length ? asciiMatches[0].slice(0, 90) : "N/A";
    return {
      title: "SMSG_QUERY_QUEST_INFO_RESPONSE [10902 / 0x2A96] (V3 / Build 47720)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Quest ID", `${questId}`],
        ["Quest Type / Level / MinLevel", `Type: ${questType} | Level: ${questLevel} | MinLevel: ${minLevel}`],
        ["Text Preview", titlePreview]
      ]
    };
  }
});