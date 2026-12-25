window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_17903", {
  opcode: "OP_17903",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const firstId = readU32(bytes, 0);
    return {
      title: "SMSG_INITIAL_FACTIONS_TABLE [17903 / 0x45EF] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["First Entry ID", `${firstId}`],
        ["Table Size", `${bytes.length} bytes`]
      ]
    };
  }
});