window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_12361", {
  opcode: "OP_12361",
  parse(bytes) {
    if (bytes.length < 65) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const hex = (s, e) => Array.from(bytes.slice(s, e)).map(b => b.toString(16).padStart(2, "0").toUpperCase()).join("");
    return {
      title: "SMSG_AUTH_CHALLENGE [12361 / 0x3049] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["ServerSeed (16B)", hex(32, 48)],
        ["Challenge (16B)", hex(48, 64)],
        ["DosZeroBits", `0x${bytes[64].toString(16).toUpperCase()} (${bytes[64]})`],
        ["DosChallenge[0]", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`]
      ]
    };
  }
});