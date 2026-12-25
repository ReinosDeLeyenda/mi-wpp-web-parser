window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9612", {
  opcode: "OP_9612",
  parse(bytes) {
    if (bytes.length < 17) return null;
    const { readF32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_NEW_WORLD_POS [9612 / 0x258C] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Position (X, Y, Z)", `${readF32(bytes, 0).toFixed(3)}, ${readF32(bytes, 4).toFixed(3)}, ${readF32(bytes, 8).toFixed(3)}`],
        ["Orientation", `${readF32(bytes, 12).toFixed(4)}`],
        ["Map / Flags (Uint8)", `${bytes[16]}`]
      ]
    };
  }
});