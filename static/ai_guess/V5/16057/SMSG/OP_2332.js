window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2332", {
  opcode: "OP_2332",
  guessedName: "SMSG_PLAY_SOUND",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const soundId = readU32(bytes, 1);
    return {
      title: "SMSG_PLAY_SOUND [2332 / 0x091C] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Sound / Value ID", `${soundId}`]]
    };
  }
});