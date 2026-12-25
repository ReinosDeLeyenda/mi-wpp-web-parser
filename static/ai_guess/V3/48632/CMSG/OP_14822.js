window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14822", {
  opcode: "OP_14822",
  parse(bytes) {
    if (bytes.length < 35) return null;
    const { readU32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    let off = 0;
    const mover = readPackedGuid128(bytes, off); if (!mover) return null; off = mover.offset;
    if (off + 28 > bytes.length) return null;
    const mFlags1 = readU32(bytes, off); off += 4;
    const mFlags2 = readU32(bytes, off); off += 4;
    const timeMs = readU32(bytes, off); off += 4;
    const x = readF32(bytes, off).toFixed(3); off += 4;
    const y = readF32(bytes, off).toFixed(3); off += 4;
    const z = readF32(bytes, off).toFixed(3); off += 4;
    const o = readF32(bytes, off).toFixed(3); off += 4;
    return {
      title: "CMSG_MOVE_START_STRAFE_RIGHT [14822] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Mover GUID (128-bit)", mover.formatted],
        ["Position (X, Y, Z, O)", `${x}, ${y}, ${z} | O: ${o}`],
        ["Movement Flags", `0x${mFlags1.toString(16).toUpperCase()} / 0x${mFlags2.toString(16).toUpperCase()}`],
        ["Timestamp", `${timeMs}`]
      ]
    };
  }
});