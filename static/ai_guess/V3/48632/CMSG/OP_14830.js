window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14830", {
  opcode: "OP_14830",
  guessedName: "CMSG_MOVE_HEARTBEAT",
  parse(bytes) {
    if (bytes.length < 40) return null;
    const { readF32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const mover = readGuid128(bytes, 0);
    const x = readF32(bytes, 24).toFixed(3);
    const y = readF32(bytes, 28).toFixed(3);
    const z = readF32(bytes, 32).toFixed(3);
    const o = readF32(bytes, 36).toFixed(3);
    return {
      title: "CMSG_MOVE_HEARTBEAT [14830 / 0x39EE] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Player GUID", mover ? mover.formatted : "Unknown"],
        ["Position (X, Y, Z, O)", `${x}, ${y}, ${z} (O: ${o})`]
      ]
    };
  }
});