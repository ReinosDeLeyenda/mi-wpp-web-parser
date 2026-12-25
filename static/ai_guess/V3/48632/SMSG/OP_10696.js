window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10696", {
  opcode: "OP_10696", guessedName: "SMSG_GUILD_RANKS",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const rankCount = readU32(bytes, 0);
    const asciiNames = (new TextDecoder("latin1").decode(bytes).match(/[A-Za-z][A-Za-z0-9 ]{2,24}/g) || []).join(", ");
    return {
      title: "SMSG_GUILD_RANKS [10696 / 0x29C8] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Rank Count", `${rankCount}`], ["Detected Rank Names", asciiNames || "None"]]
    };
  }
});