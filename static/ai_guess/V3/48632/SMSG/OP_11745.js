window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11745", {
  opcode: "OP_11745",
  guessedName: "SMSG_ON_MONSTER_MOVE",
  parse(bytes) {
    if (bytes.length < 36) return null;
    const { readF32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const mover = readGuid128(bytes, 0);
    const x = readF32(bytes, 24).toFixed(3);
    const y = readF32(bytes, 28).toFixed(3);
    const z = readF32(bytes, 32).toFixed(3);
    return {
      title: "SMSG_ON_MONSTER_MOVE [11745 / 0x2DE1] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Mover GUID", mover ? mover.formatted : "Unknown"],
        ["Position (X, Y, Z)", `${x}, ${y}, ${z}`]
      ]
    };
  }
});