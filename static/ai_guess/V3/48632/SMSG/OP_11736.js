window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11736", {
  opcode: "OP_11736",
  guessedName: "SMSG_MOVE_UPDATE",
  parse(bytes) {
    if (bytes.length < 36) return null;
    const { readGuid128, readF32 } = window.WPP_AI_GUESS.helpers;
    const mover = readGuid128(bytes, 0);
    return {
      title: "SMSG_MOVE_UPDATE [11736 / 0x2DD8] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", mover ? mover.formatted : "Unknown"],
        ["Coords (X, Y, Z)", `${readF32(bytes, 24).toFixed(3)}, ${readF32(bytes, 28).toFixed(3)}, ${readF32(bytes, 32).toFixed(3)}`]
      ]
    };
  }
});