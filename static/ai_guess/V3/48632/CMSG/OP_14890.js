window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14890", {
  opcode: "OP_14890",
  guessedName: "CMSG_MOVE_HEARTBEAT",
  parse(bytes) {
    if (bytes.length < 44) return null;
    const { readF32 } = window.WPP_AI_GUESS.helpers;
    const x = readF32(bytes, 21).toFixed(3);
    const y = readF32(bytes, 25).toFixed(3);
    const z = readF32(bytes, 29).toFixed(3);
    const o = readF32(bytes, 33).toFixed(3);
    return {
      title: "CMSG_MOVE_HEARTBEAT [14890 / 0x3A2A] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Position (X, Y, Z, O)", `${x}, ${y}, ${z}, ${o}`]]
    };
  }
});