window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10058", {
  opcode: "OP_10058",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_QUEST_UPDATE_COMPLETE [10058 / 0x274A] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Quest ID", `${readU32(bytes, 0)}`],
        ["Objective / Count", `${readU32(bytes, 4)}`]
      ]
    };
  }
});