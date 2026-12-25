window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_27967", {
  opcode: "OP_27967",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const id = readU32(bytes, 0);
    return {
      title: "CMSG_QUERY_QUEST_COMPLETION_NPCS [27967 / 0x6D3F] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Entry / Quest ID", `${id}`]
      ]
    };
  }
});