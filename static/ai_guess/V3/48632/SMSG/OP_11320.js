window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11320", {
  opcode: "OP_11320",
  guessedName: "SMSG_NEW_WORLD",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readF32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_NEW_WORLD [11320 / 0x2C38] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Coords (X, Y, Z)", `${readF32(bytes, 4).toFixed(3)}, ${readF32(bytes, 8).toFixed(3)}, ${readF32(bytes, 12).toFixed(3)}`]
      ]
    };
  }
});