window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11780", {
  opcode: "OP_11780",
  guessedName: "SMSG_MOVE_TELEPORT",
  parse(bytes) {
    if (bytes.length < 28) return null;
    const { readGuid128, readF32 } = window.WPP_AI_GUESS.helpers;
    const unit = readGuid128(bytes, 0);
    return {
      title: "SMSG_MOVE_TELEPORT [11780 / 0x2E04] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", unit ? unit.formatted : "Unknown"],
        ["Destination (X, Y, Z)", `${readF32(bytes, 16).toFixed(3)}, ${readF32(bytes, 20).toFixed(3)}, ${readF32(bytes, 24).toFixed(3)}`]
      ]
    };
  }
});