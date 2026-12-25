window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11333", {
  opcode: "OP_11333",
  guessedName: "SMSG_HIGHEST_THREAT_UPDATE",
  parse(bytes) {
    if (bytes.length < 32) return null;
    const { readGuid128, readF32 } = window.WPP_AI_GUESS.helpers;
    const unit = readGuid128(bytes, 0);
    const target = unit ? readGuid128(bytes, unit.offset) : null;
    return {
      title: "SMSG_HIGHEST_THREAT_UPDATE [11333 / 0x2C45] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", unit ? unit.formatted : "Unknown"],
        ["Target GUID", target ? target.formatted : "Unknown"],
        ["Coords (X, Y, Z)", `${readF32(bytes, 20).toFixed(2)}, ${readF32(bytes, 24).toFixed(2)}, ${readF32(bytes, 28).toFixed(2)}`]
      ]
    };
  }
});