window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9782", {
  opcode: "OP_9782",
  guessedName: "SMSG_WORLD_SERVER_INFO",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const flags = readU32(bytes, 0);
    const val2 = bytes.length >= 8 ? readU32(bytes, 4) : 0;
    return {
      title: "SMSG_WORLD_SERVER_INFO [9782 / 0x2636] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Flags / State", `${flags}`],
        ["Param / Instance ID", `${val2}`]
      ]
    };
  }
});