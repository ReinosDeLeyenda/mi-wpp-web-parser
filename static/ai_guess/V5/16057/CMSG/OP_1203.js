window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1203", {
  opcode: "OP_1203",
  parse(bytes) {
    if (bytes.length < 12) return null;
    const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
    const x = readF32(bytes, 0).toFixed(3);
    const y = readF32(bytes, 4).toFixed(3);
    const z = readF32(bytes, 8).toFixed(3);
    const fl = 16 <= bytes.length ? readU32(bytes, 12) : 0;
    return {
      title: "CMSG_MOVE_START_STRAFE_RIGHT [1203 / 0x04B3] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Position (X, Y, Z)", `${x}, ${y}, ${z}`], ["Movement Flags", `0x${fl.toString(16).toUpperCase()} (${fl})`]]
    };
  }
});