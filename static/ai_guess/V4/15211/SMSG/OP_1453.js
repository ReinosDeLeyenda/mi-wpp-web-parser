window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1453", {
  opcode: "OP_1453",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const questId = readU32(bytes, 0);
    const entry = readU32(bytes, 4);
    const count = readU32(bytes, 8);
    const required = readU32(bytes, 12);
    return {
      title: "SMSG_QUEST_UPDATE_ADD_KILL [1453 / 0x05AD] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Quest ID", `${questId}`],
        ["Creature / GO Entry", `${entry}`],
        ["Progress", `${count} / ${required}`]
      ]
    };
  }
});