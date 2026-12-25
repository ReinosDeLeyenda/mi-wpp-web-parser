window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11352", {
  opcode: "OP_11352",
  guessedName: "SMSG_EMOTE",
  parse(bytes) {
    if (bytes.length < 24) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const emoteId = readU32(bytes, 20);
    return {
      title: "SMSG_EMOTE [11352 / 0x2C58] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Emote ID", `${emoteId}`]]
    };
  }
});