window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11318", {
  opcode: "OP_11318",
  guessedName: "SMSG_UPDATE_WORLD_STATE",
  parse(bytes) {
    if (bytes.length < 13) return null;
    const { readU32, readI32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_UPDATE_WORLD_STATE [11318 / 0x2C36] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Variable ID", `${readU32(bytes, 5)}`],
        ["Value", `${readI32(bytes, 9)}`]
      ]
    };
  }
});