window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9626", {
  opcode: "OP_9626",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
    const mapId = readU32(bytes, 0);
    const x = readF32(bytes, 4).toFixed(3);
    const y = readF32(bytes, 8).toFixed(3);
    const z = readF32(bytes, 12).toFixed(3);
    const o = readF32(bytes, 16).toFixed(3);
    return {
      title: "SMSG_NEW_WORLD [9626 / 0x259A] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Map ID", `${mapId}`],
        ["Destination (X, Y, Z, O)", `${x}, ${y}, ${z} (Facing: ${o})`]
      ]
    };
  }
});