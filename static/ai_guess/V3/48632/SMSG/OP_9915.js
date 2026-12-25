window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9915", {
  opcode: "OP_9915",
  guessedName: "SMSG_PLAY_SOUND",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_PLAY_SOUND [9915 / 0x26BB] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Sound Kit / Value ID", `${readU32(bytes, 0)}`]]
    };
  }
});