window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10376", {
  opcode: "OP_10376",
  guessedName: "SMSG_TIME_SYNC_REQUEST",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const counter = readU32(bytes, 0);
    return {
      title: "SMSG_TIME_SYNC_REQUEST [10376 / 0x2888] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Sync Counter", `${counter}`]]
    };
  }
});