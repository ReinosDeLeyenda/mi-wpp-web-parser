window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1716", {
  opcode: "OP_1716",
  guessedName: "CMSG_MOVE_TIME_SKIPPED",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readF32, readU32 } = window.WPP_AI_GUESS.helpers;
    const x = readF32(bytes, 0).toFixed(3);
    const y = readF32(bytes, 4).toFixed(3);
    const z = readF32(bytes, 8).toFixed(3);
    const extra = readU32(bytes, 12);
    return {
      title: "CMSG_MOVE_TIME_SKIPPED [1716] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Position (X, Y, Z)", `${x}, ${y}, ${z}`],
        ["Timestamp / Flags", `0x${extra.toString(16).toUpperCase()} (${extra})`]
      ]
    };
  }
});