window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9758", {
  opcode: "OP_9758",
  guessedName: "SMSG_TIME_SYNC_REQUEST",
  parse(bytes) {
    if (bytes.length < 12) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_TIME_SYNC_REQUEST [9758 / 0x261E] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Sequence / Counter", `${readU32(bytes, 0)}`], ["Server Tick", `${readU32(bytes, 8)}`]]
    };
  }
});