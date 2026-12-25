window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9688", {
  opcode: "OP_9688",
  parse(bytes) {
    if (bytes.length < 13) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const flags = readU32(bytes, 0);
    const count = readU32(bytes, 5);
    return {
      title: "SMSG_UPDATE_TALENT_DATA [9688 / 0x25D8] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Talent Group Flags", `0x${flags.toString(16).toUpperCase()}`],
        ["Entries Count", `${count}`]
      ]
    };
  }
});