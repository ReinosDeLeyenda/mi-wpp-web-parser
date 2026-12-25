window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_12958", {
  opcode: "OP_12958",
  parse(bytes) {
    if (bytes.length < 6) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    const qid = (g && g.offset + 4 <= bytes.length) ? readU32(bytes, g.offset) : 0;
    return {
      title: "CMSG_QUEST_GIVER_ACCEPT_QUEST [12958 / 0x329E] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["QuestGiver GUID", g ? g.formatted : "Unknown"],
        ["Quest ID", `${qid}`]
      ]
    };
  }
});