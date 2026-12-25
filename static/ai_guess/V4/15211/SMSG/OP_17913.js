window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_17913", {
  opcode: "OP_17913",
  parse(bytes) {
    if (bytes.length < 12) return null;
    const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_LOGIN_SETTIMESPEED [17913 / 0x45F9] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Packed GameTime", `0x${readU32(bytes, 0).toString(16).toUpperCase()} (${readU32(bytes, 0)})`],
        ["Time Speed", `${readF32(bytes, 4).toFixed(6)}`],
        ["Flags / Unk", `${readU32(bytes, 8)}`]
      ]
    };
  }
});