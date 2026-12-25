window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1511", {
  opcode: "OP_1511",
  parse(bytes) {
    if (bytes.length < 11) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_ARENA_TEAM_COMMAND_RESULT [1511 / 0x05E7] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Status / Type", `${bytes[0]}`],
        ["Value 1 (Uint32)", `${readU32(bytes, 1)}`],
        ["Value 2 (Uint32)", `${readU32(bytes, 5)}`]
      ]
    };
  }
});