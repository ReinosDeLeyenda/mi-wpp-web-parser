window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10552", {
  opcode: "OP_10552",
  parse(bytes) {
    if (bytes.length < 66) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_PVP_SEASON_STATS [10552 / 0x2938] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Season / Rating", `${readU32(bytes, 4)} / ${readU32(bytes, 16)}`],
        ["Season Games / Wins", `${readU32(bytes, 24)} / ${readU32(bytes, 28)}`],
        ["Week Games / Wins", `${readU32(bytes, 32)} / ${readU32(bytes, 60)}`]
      ]
    };
  }
});