window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_13963", {
  opcode: "OP_13963",
  parse(bytes) {
    if (bytes.length < 6) return null;
    const { readU32, readF32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    if (!g) return null;
    const fields = [["Mover / Target GUID (128-bit)", g.formatted]];
    if (g.offset + 24 <= bytes.length) {
      const moveTime = readU32(bytes, g.offset);
      const x = readF32(bytes, g.offset + 12).toFixed(3);
      const y = readF32(bytes, g.offset + 16).toFixed(3);
      const z = readF32(bytes, g.offset + 20).toFixed(3);
      fields.push(["Move Time / Tick", `${moveTime}`]);
      fields.push(["Position (X, Y, Z)", `${x}, ${y}, ${z}`]);
    }
    return {
      title: "CMSG_CLIENT_PACKET [13963] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields
    };
  }
});