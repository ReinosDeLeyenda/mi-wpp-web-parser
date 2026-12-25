window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "SMSG_ON_MONSTER_MOVE", {
  opcode: "SMSG_ON_MONSTER_MOVE",
  parse(bytes) {
    if (bytes.length < 21) return null;
    const { readU32, readF32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid(bytes, 0); if (!g) return null;
    const off = g.offset + 1;
    if (off + 16 > bytes.length) return null;
    const x = readF32(bytes, off).toFixed(3);
    const y = readF32(bytes, off + 4).toFixed(3);
    const z = readF32(bytes, off + 8).toFixed(3);
    const id = readU32(bytes, off + 12);
    return {
      title: "SMSG_ON_MONSTER_MOVE [0x2561] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Mover GUID", g.formatted],
        ["Start Position (X, Y, Z)", `${x}, ${y}, ${z}`],
        ["Spline ID", `${id}`]
      ]
    };
  }
});