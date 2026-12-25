window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14861", {
  opcode: "OP_14861", guessedName: "CMSG_MOVE_START_FORWARD",
  parse(bytes) {
    const { readPackedGuid128, readU32, readF32 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0);
    if (!g) return null;
    const fields = [["Mover GUID (128-bit)", g.formatted]];
    if (g.offset + 28 <= bytes.length) {
      const time = readU32(bytes, g.offset);
      const x = readF32(bytes, g.offset + 12).toFixed(3);
      const y = readF32(bytes, g.offset + 16).toFixed(3);
      const z = readF32(bytes, g.offset + 20).toFixed(3);
      const o = readF32(bytes, g.offset + 24).toFixed(3);
      fields.push(["Timestamp", `${time}`], ["Position (X, Y, Z, O)", `${x}, ${y}, ${z} (O: ${o})`]);
    } else if (g.offset + 4 <= bytes.length) {
      fields.push(["Facing / Value", `${readF32(bytes, g.offset).toFixed(4)}`]);
    }
    return { title: "CMSG_MOVE_START_FORWARD [14861] (V3 / Build 48632)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});