window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1455", {
  opcode: "OP_1455",
  parse(bytes) {
    if (bytes.length < 9) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_SEASON_INFO [1455 / 0x05AF] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Season / Param 1", `${readU32(bytes, 0)}`],
        ["Duration / Param 2", `${readU32(bytes, 4)}`],
        ["Flags (Uint8)", `${bytes[8]}`]
      ]
    };
  }
});