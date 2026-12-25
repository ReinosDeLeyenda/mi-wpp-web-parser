window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10058", {
  opcode: "OP_10058",
  guessedName: "SMSG_UPDATE_WORLD_STATE",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const stateId = readU32(bytes, 0);
    const stateVal = readU32(bytes, 4);
    return {
      title: "SMSG_UPDATE_WORLD_STATE [10058] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["WorldState ID", `${stateId}`],
        ["Value", `${stateVal}`]
      ]
    };
  }
});
